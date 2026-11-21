import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express from 'express';
import Stripe from 'stripe';
import { GoogleGenAI, Type } from '@google/genai';
import { getApps as getAdminApps, initializeApp as initAdminApp } from 'firebase-admin/app';
import { FieldValue, getFirestore as getAdminFirestore } from 'firebase-admin/firestore';
import type { AppMode, ByokAiProvider, PlanId, StripeStatus } from '../src/types.ts';
import {
  ECB_RATES_METADATA,
  ECB_RATES_TO_EUR,
  MAX_INVOICE_UPLOAD_BYTES,
  normalizeInvoiceMimeType,
  validateInvoiceUpload,
} from '../src/utils/finance.ts';
import { validateAdminIdentity } from '../src/utils/adminAuth.ts';
import {
  createAdminRouter,
  getGlobalAiKillswitch,
  verifyDeveloperCoverageKey,
  type AdminFirestoreAdapter,
  type VerifiedTokenUser,
} from './adminRoutes.ts';
import {
  processStripeWebhookEvent,
  QuotaHttpError,
  reserveAiQuota,
  validateModeConfiguration,
  type BillingStoreAdapter,
  type QuotaStoreAdapter,
  type ServerUserQuotaRecord,
} from './billingEngine.ts';

interface FirebaseConfigFile {
  projectId: string;
  firestoreDatabaseId?: string;
}

export function loadFirebaseConfig(): FirebaseConfigFile {
  const cfgPath = path.resolve(process.cwd(), 'firebase-applet-config.json');
  const raw = fs.readFileSync(cfgPath, 'utf8');
  return JSON.parse(raw) as FirebaseConfigFile;
}

interface FirestoreFieldValue {
  stringValue?: string;
  integerValue?: string;
  doubleValue?: number;
  booleanValue?: boolean;
  timestampValue?: string;
}

function parseFirestoreField(f?: FirestoreFieldValue): unknown {
  if (!f) return undefined;
  if ('stringValue' in f) return f.stringValue;
  if ('integerValue' in f) return Number(f.integerValue);
  if ('doubleValue' in f) return Number(f.doubleValue);
  if ('booleanValue' in f) return Boolean(f.booleanValue);
  if ('timestampValue' in f) return f.timestampValue;
  return undefined;
}

function toFirestoreField(v: unknown): FirestoreFieldValue {
  if (typeof v === 'boolean') return { booleanValue: v };
  if (typeof v === 'number') {
    return Number.isInteger(v) ? { integerValue: String(v) } : { doubleValue: v };
  }
  return { stringValue: String(v ?? '') };
}

function parseFirestoreDocFields(fields: Record<string, FirestoreFieldValue> = {}): Record<string, unknown> {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(fields)) {
    out[k] = parseFirestoreField(v);
  }
  return out;
}

let certCache: { certs: Record<string, string>; expiresAt: number } = {
  certs: {},
  expiresAt: 0,
};

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  if (Date.now() < certCache.expiresAt && Object.keys(certCache.certs).length > 0) {
    return certCache.certs;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com',
  );
  if (!resp.ok) {
    throw new Error('Failed to fetch Firebase public certificates');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  const certs = (await resp.json()) as Record<string, string>;
  certCache = { certs, expiresAt: Date.now() + maxAgeSec * 1000 };
  return certs;
}

function base64UrlDecode(str: string): Buffer {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/').padEnd(Math.ceil(str.length / 4) * 4, '=');
  return Buffer.from(padded, 'base64');
}

export function createFirebaseTokenVerifier(projectId: string) {
  return async function verifyFirebaseIdToken(authHeader: string | undefined): Promise<VerifiedTokenUser> {
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      throw new Error('Missing Authorization Bearer token');
    }
    const token = authHeader.slice(7).trim();
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Malformed JWT token');
    }
    const [headerB64, payloadB64, sigB64] = parts;
    const header = JSON.parse(base64UrlDecode(headerB64).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as Record<string, unknown> & {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      auth_time?: number;
      email?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) {
      throw new Error('Unsupported JWT algorithm or missing kid');
    }
    const expectedIssuer = `https://securetoken.google.com/${projectId}`;
    if (payload.aud !== projectId || payload.iss !== expectedIssuer) {
      throw new Error('Invalid Firebase token audience or issuer');
    }
    const nowSec = Math.floor(Date.now() / 1000);
    if (typeof payload.exp !== 'number' || payload.exp <= nowSec ||
        typeof payload.iat !== 'number' || payload.iat > nowSec + 30 ||
        typeof payload.auth_time !== 'number' || payload.auth_time > nowSec + 30 ||
        typeof payload.sub !== 'string' || !payload.sub || payload.sub.length > 128) {
      throw new Error('Firebase token expired or invalid claims');
    }

    const certs = await getFirebasePublicCerts();
    const certPem = certs[header.kid];
    if (!certPem) {
      throw new Error('Signing certificate not found for kid');
    }

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${headerB64}.${payloadB64}`);
    const valid = verifier.verify(certPem, base64UrlDecode(sigB64));
    if (!valid) {
      throw new Error('Invalid Firebase token signature');
    }

    return {
      uid: payload.sub,
      email: typeof payload.email === 'string' ? payload.email.toLowerCase() : '',
      emailVerified: payload.email_verified === true,
      claims: payload,
      rawToken: token,
    };
  };
}

function getOrInitAdminFirestore(projectId: string, firestoreDbId: string) {
  try {
    if (getAdminApps().length === 0) {
      initAdminApp({ projectId });
    }
    return getAdminFirestore(getAdminApps()[0], firestoreDbId);
  } catch {
    return null;
  }
}

function createFirestoreAdapters(projectId: string, firestoreDbId: string): {
  quotaStore: QuotaStoreAdapter;
  adminStore: AdminFirestoreAdapter;
} {
  const baseDocUrl = `https://firestore.googleapis.com/v1/projects/${projectId}/databases/${firestoreDbId}/documents`;
  const docNamePrefix = `projects/${projectId}/databases/${firestoreDbId}/documents`;

  const quotaStore: QuotaStoreAdapter = {
    async getUserProfile(uid, idToken) {
      const resp = await fetch(`${baseDocUrl}/users/${encodeURIComponent(uid)}`, {
        headers: { Authorization: `Bearer ${idToken}` },
      });
      if (resp.status === 404) return null;
      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(`Firestore read failed (${resp.status}): ${text}`);
      }
      const doc = (await resp.json()) as {
        updateTime?: string;
        fields?: Record<string, FirestoreFieldValue>;
      };
      const parsed = parseFirestoreDocFields(doc.fields);
      return {
        uid: String(parsed.uid || uid),
        email: String(parsed.email || ''),
        plan: (parsed.plan as PlanId) || 'free',
        stripeStatus: (parsed.stripeStatus as StripeStatus) || 'none',
        stripeCustomerId: typeof parsed.stripeCustomerId === 'string' ? parsed.stripeCustomerId : undefined,
        stripeSubscriptionId:
          typeof parsed.stripeSubscriptionId === 'string' ? parsed.stripeSubscriptionId : undefined,
        monthlyInvoicesUsed: Number(parsed.monthlyInvoicesUsed || 0),
        usageMonth: String(parsed.usageMonth || ''),
        goldOverageCapEur:
          typeof parsed.goldOverageCapEur === 'number' ? parsed.goldOverageCapEur : undefined,
        vipCode: typeof parsed.vipCode === 'string' ? parsed.vipCode : undefined,
        vipExpiresAt: typeof parsed.vipExpiresAt === 'string' ? parsed.vipExpiresAt : undefined,
        vipQuotaLimit: typeof parsed.vipQuotaLimit === 'number' ? parsed.vipQuotaLimit : undefined,
        updateTime: doc.updateTime,
      } satisfies ServerUserQuotaRecord;
    },

    async reserveMonthlySlot({ uid, idToken, usageMonth, nextCount, expectedUpdateTime }) {
      const write: Record<string, unknown> = {
        update: {
          name: `${docNamePrefix}/users/${uid}`,
          fields: {
            monthlyInvoicesUsed: toFirestoreField(nextCount),
            usageMonth: toFirestoreField(usageMonth),
          },
        },
        updateMask: { fieldPaths: ['monthlyInvoicesUsed', 'usageMonth'] },
        updateTransforms: [{ fieldPath: 'updatedAt', setToServerValue: 'REQUEST_TIME' }],
      };
      if (expectedUpdateTime) {
        write.currentDocument = { updateTime: expectedUpdateTime };
      }

      const resp = await fetch(`${baseDocUrl}:commit`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${idToken}`,
        },
        body: JSON.stringify({ writes: [write] }),
      });
      if (resp.status === 409 || resp.status === 412) {
        return false;
      }
      if (!resp.ok) {
        const text = await resp.text();
        throw new Error(`Firestore quota reservation failed (${resp.status}): ${text}`);
      }
      return true;
    },
  };

  // Admin collections are denied to client rules and served strictly via Firebase Admin SDK
  // after server-side token + admin:true claim + emailVerified + ADMIN_EMAIL verification.
  const requireAdminDb = () => {
    const db = getOrInitAdminFirestore(projectId, firestoreDbId);
    if (!db) {
      throw new Error('Firebase Admin SDK não inicializado neste ambiente.');
    }
    return db;
  };

  const adminStore: AdminFirestoreAdapter = {
    async listUsersMetadata() {
      const snap = await requireAdminDb().collection('users').limit(200).get();
      return snap.docs.map((d) => d.data() as Record<string, unknown>);
    },
    async listVipKeys() {
      const snap = await requireAdminDb().collection('vipKeys').limit(200).get();
      return snap.docs.map((d) => d.data() as Record<string, unknown>);
    },
    async listAuditLogs() {
      const snap = await requireAdminDb()
        .collection('auditLogs')
        .orderBy('createdAt', 'desc')
        .limit(200)
        .get();
      return snap.docs.map((d) => d.data() as Record<string, unknown>);
    },
    async createVipKey(_idToken, vipKey) {
      await requireAdminDb()
        .collection('vipKeys')
        .doc(vipKey.code)
        .create({
          ...vipKey,
          createdAt: FieldValue.serverTimestamp(),
          updatedAt: FieldValue.serverTimestamp(),
        });
    },
    async toggleVipKey(_idToken, code, active) {
      await requireAdminDb().collection('vipKeys').doc(code).update({
        active,
        updatedAt: FieldValue.serverTimestamp(),
      });
    },
    async updateUserPlan(_idToken, uid, plan, stripeStatus) {
      await requireAdminDb().collection('users').doc(uid).update({
        plan,
        stripeStatus,
        updatedAt: FieldValue.serverTimestamp(),
      });
    },
  };

  return { quotaStore, adminStore };
}

function createPrivilegedBillingStore(projectId: string, firestoreDbId: string): BillingStoreAdapter {
  const memoryEvents = new Set<string>();
  const memoryCustomerMap = new Map<string, string>();

  const getAdminDb = () => {
    try {
      if (getAdminApps().length === 0) {
        initAdminApp({ projectId });
      }
      return getAdminFirestore(getAdminApps()[0], firestoreDbId);
    } catch {
      return null;
    }
  };

  return {
    async hasProcessedStripeEvent(eventId) {
      if (memoryEvents.has(eventId)) return true;
      try {
        const db = getAdminDb();
        if (!db) return false;
        const snap = await db.collection('stripeEvents').doc(eventId).get();
        return snap.exists;
      } catch {
        return false;
      }
    },
    async markStripeEventProcessed(eventId, eventType) {
      memoryEvents.add(eventId);
      try {
        const db = getAdminDb();
        if (!db) return;
        await db.collection('stripeEvents').doc(eventId).set({
          eventId,
          type: eventType,
          processedAt: FieldValue.serverTimestamp(),
        });
      } catch {
        // Preview without ADC falls back safely to in-memory event dedup
      }
    },
    async findUidByStripeCustomerId(customerId) {
      const cached = memoryCustomerMap.get(customerId);
      if (cached) return cached;
      try {
        const db = getAdminDb();
        if (!db) return null;
        const q = await db.collection('users').where('stripeCustomerId', '==', customerId).limit(1).get();
        if (q.empty) return null;
        return q.docs[0].id;
      } catch {
        return null;
      }
    },
    async updateUserEntitlement({ uid, plan, stripeStatus, stripeCustomerId, stripeSubscriptionId }) {
      if (stripeCustomerId) memoryCustomerMap.set(stripeCustomerId, uid);
      const db = getAdminDb();
      if (!db) return;
      const patch: Record<string, unknown> = {
        stripeStatus,
        updatedAt: FieldValue.serverTimestamp(),
      };
      if (plan) patch.plan = plan;
      if (stripeCustomerId) patch.stripeCustomerId = stripeCustomerId;
      if (stripeSubscriptionId) patch.stripeSubscriptionId = stripeSubscriptionId;
      await db.collection('users').doc(uid).set(patch, { merge: true });
    },
  };
}

export interface ApiAppDependencies {
  appMode?: AppMode;
  adminEmail?: string;
  appUrl?: string;
  geminiApiKey?: string;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
  outlookClientId?: string;
  projectId?: string;
  firestoreDatabaseId?: string;
  verifyToken?: (authHeader: string | undefined) => Promise<VerifiedTokenUser>;
  quotaStore?: QuotaStoreAdapter;
  adminStore?: AdminFirestoreAdapter;
  billingStore?: BillingStoreAdapter;
  extractWithGemini?: (params: {
    apiKey: string;
    model?: string;
    base64Data?: string;
    mimeType?: string;
    textContent?: string;
    filename?: string;
  }) => Promise<Record<string, unknown>>;
  extractWithByokProvider?: (params: {
    provider: ByokAiProvider;
    apiKey: string;
    model?: string;
    endpoint?: string;
    base64Data?: string;
    mimeType?: string;
    textContent?: string;
    filename?: string;
  }) => Promise<Record<string, unknown>>;
}

export function createApiExpressApp(deps: ApiAppDependencies = {}): express.Express {
  const fbConfig = loadFirebaseConfig();
  const projectId = deps.projectId || fbConfig.projectId;
  const firestoreDbId = deps.firestoreDatabaseId || fbConfig.firestoreDatabaseId || '(default)';

  const appMode: AppMode =
    deps.appMode || (process.env.APP_MODE === 'production' ? 'production' : 'demo');
  const adminEmail = (deps.adminEmail ?? process.env.ADMIN_EMAIL ?? '').trim().toLowerCase();
  const appUrl = deps.appUrl || process.env.APP_URL || 'http://localhost:3000';
  const stripeSecretKey = deps.stripeSecretKey ?? process.env.STRIPE_SECRET_KEY ?? '';
  const stripeWebhookSecret = deps.stripeWebhookSecret ?? process.env.STRIPE_WEBHOOK_SECRET ?? '';
  const outlookClientId = deps.outlookClientId ?? process.env.VITE_MICROSOFT_CLIENT_ID ?? '';

  const modeValidation = validateModeConfiguration({
    appMode,
    stripeSecretKey,
    stripeWebhookSecret,
    adminEmail,
  });

  const stripeClient =
    stripeSecretKey && modeValidation.stripeEnabled
      ? new Stripe(stripeSecretKey, {
          apiVersion: '2025-02-24.acacia' as Stripe.LatestApiVersion,
        })
      : null;

  const verifyToken = deps.verifyToken || createFirebaseTokenVerifier(projectId);
  const firestoreAdapters = createFirestoreAdapters(projectId, firestoreDbId);
  const quotaStore = deps.quotaStore || firestoreAdapters.quotaStore;
  const adminStore = deps.adminStore || firestoreAdapters.adminStore;
  const billingStore = deps.billingStore || createPrivilegedBillingStore(projectId, firestoreDbId);

  const app = express();

  // Stripe webhook MUST receive raw body BEFORE express.json
  app.post('/api/billing/webhook', express.raw({ type: 'application/json' }), async (req, res) => {
    if (appMode === 'production' && (!stripeClient || !stripeWebhookSecret)) {
      res.status(503).json({
        error: 'Stripe webhook não configurado em produção (STRIPE_SECRET_KEY / STRIPE_WEBHOOK_SECRET).',
      });
      return;
    }

    if (!stripeClient || !stripeWebhookSecret) {
      res.status(200).json({ received: true, mode: appMode, simulated: true });
      return;
    }

    const sig = req.headers['stripe-signature'];
    if (typeof sig !== 'string') {
      res.status(400).json({ error: 'Missing Stripe signature' });
      return;
    }

    try {
      const event = stripeClient.webhooks.constructEvent(
        req.body as Buffer,
        sig,
        stripeWebhookSecret,
      );
      const result = await processStripeWebhookEvent(
        {
          id: event.id,
          type: event.type,
          data: { object: event.data.object as unknown as Record<string, unknown> },
        },
        billingStore,
      );
      res.json(result);
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Webhook error' });
    }
  });

  app.use(express.json({ limit: '15mb' }));

  // Public runtime configuration (never exposes secrets or admin personal email)
  app.get('/api/config/public', (_req, res) => {
    res.json({
      appMode,
      adminConfigured: Boolean(adminEmail),
      stripeConfigured: Boolean(stripeClient),
      ecbRates: ECB_RATES_TO_EUR,
      ecbRatesSource: ECB_RATES_METADATA.source,
      ecbRatesDate: ECB_RATES_METADATA.date,
      outlookClientId: outlookClientId || undefined,
    });
  });

  // Strict Admin API routes (token + admin: true claim + emailVerified + ADMIN_EMAIL)
  app.use(
    '/api/admin',
    createAdminRouter({
      adminEmail,
      verifyToken,
      store: adminStore,
    }),
  );

  // Server-side AI Invoice Extraction (Auth + atomic quota reservation + Gemini backend)
  app.post('/api/ai/extract-invoice', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      if (!user.emailVerified) {
        res.status(403).json({ error: 'E-mail não verificado. Confirme seu e-mail antes de processar faturas.' });
        return;
      }

      if (getGlobalAiKillswitch()) {
        res.status(503).json({
          error: 'Serviço de IA temporariamente pausado pelo administrador.',
        });
        return;
      }

      const devCredHeader = String(req.headers['x-developer-credential'] || '').trim();
      if (devCredHeader) {
        const credCheck = verifyDeveloperCoverageKey(devCredHeader);
        if (!credCheck.valid) {
          res.status(403).json({ error: 'Credencial secundária de desenvolvedor inválida, esgotada ou expirada.' });
          return;
        }
      }

      const { base64Data, mimeType, textContent, filename } = req.body as {
        base64Data?: string;
        mimeType?: string;
        textContent?: string;
        filename?: string;
      };

      if (!base64Data && !textContent) {
        res.status(400).json({ error: 'Envie um arquivo (PDF/imagem) ou conteúdo textual da fatura.' });
        return;
      }

      const normalizedMimeType = normalizeInvoiceMimeType(mimeType, filename || 'fatura.pdf');

      if (base64Data) {
        const approxBytes = Math.ceil((base64Data.length * 3) / 4);
        const check = validateInvoiceUpload({
          sizeBytes: approxBytes,
          mimeType: normalizedMimeType,
          filename: filename || 'fatura.pdf',
        });
        if (!check.ok) {
          res.status(413).json({
            error: `${check.reason} (máximo ${Math.round(MAX_INVOICE_UPLOAD_BYTES / (1024 * 1024))} MB).`,
          });
          return;
        }
      }

      const isAdminAccount = validateAdminIdentity(
        {
          uid: user.uid,
          email: user.email,
          emailVerified: user.emailVerified,
          claims: user.claims,
        },
        adminEmail,
      ).ok;

      // Read BYOK ONLY in memory for this request — NEVER logged or persisted
      const userByokKey = String(
        req.headers['x-user-ai-key'] || req.headers['x-user-gemini-key'] || '',
      ).trim();
      const rawProvider = String(req.headers['x-user-ai-provider'] || 'gemini')
        .trim()
        .toLowerCase();
      const byokProvider: ByokAiProvider =
        rawProvider === 'openai' || rawProvider === 'anthropic' || rawProvider === 'custom'
          ? rawProvider
          : 'gemini';
      const byokModel = String(req.headers['x-user-ai-model'] || '').trim().slice(0, 120) || undefined;
      const byokEndpoint =
        String(req.headers['x-user-ai-endpoint'] || '').trim().slice(0, 260) || undefined;

      const reserved = await reserveAiQuota({
        store: quotaStore,
        uid: user.uid,
        idToken: user.rawToken,
        appMode,
        hasByokKey: Boolean(userByokKey),
        isAdmin: isAdminAccount,
      });

      const systemGeminiKey = deps.geminiApiKey ?? process.env.GEMINI_API_KEY ?? '';
      const apiKeyToUse = reserved.apiKeyOrigin === 'byok' ? userByokKey : systemGeminiKey;
      if (!apiKeyToUse || apiKeyToUse === 'MY_GEMINI_API_KEY') {
        res.status(503).json({
          error: 'Chave IA do servidor não configurada nas Secrets.',
        });
        return;
      }

      let parsed: Record<string, unknown>;
      if (reserved.apiKeyOrigin === 'byok' && byokProvider !== 'gemini') {
        parsed = deps.extractWithByokProvider
          ? await deps.extractWithByokProvider({
              provider: byokProvider,
              apiKey: apiKeyToUse,
              model: byokModel,
              endpoint: byokEndpoint,
              base64Data,
              mimeType: normalizedMimeType,
              textContent,
              filename,
            })
          : await runMultiProviderByokExtraction({
              provider: byokProvider,
              apiKey: apiKeyToUse,
              model: byokModel,
              endpoint: byokEndpoint,
              base64Data,
              mimeType: normalizedMimeType,
              textContent,
              filename,
            });
      } else {
        parsed = deps.extractWithGemini
          ? await deps.extractWithGemini({
              apiKey: apiKeyToUse,
              model: reserved.apiKeyOrigin === 'byok' ? byokModel : undefined,
              base64Data,
              mimeType: normalizedMimeType,
              textContent,
              filename,
            })
          : await runDefaultGeminiExtraction({
              apiKey: apiKeyToUse,
              model: reserved.apiKeyOrigin === 'byok' ? byokModel : undefined,
              base64Data,
              mimeType: normalizedMimeType,
              textContent,
              filename,
            });
      }

      // Idempotent Gold metered usage event if slot exceeded 2.500
      let overageRecorded = false;
      if (reserved.isOverage && reserved.meteredIdempotencyKey && stripeClient) {
        try {
          const profile = await quotaStore.getUserProfile(user.uid, user.rawToken);
          if (profile?.stripeCustomerId) {
            await stripeClient.billing.meterEvents.create(
              {
                event_name: 'euroledger_invoice_overage',
                payload: {
                  stripe_customer_id: profile.stripeCustomerId,
                  value: '1',
                },
              },
              { idempotencyKey: reserved.meteredIdempotencyKey },
            );
            overageRecorded = true;
          }
        } catch {
          // Do not break extracted response if Stripe meter reporting fails transiently
        }
      }

      res.json({
        extracted: parsed,
        mode: reserved.mode,
        apiKeyOrigin: reserved.apiKeyOrigin,
        slotNumber: reserved.slotNumber,
        usageMonth: reserved.usageMonth,
        isOverage: reserved.isOverage,
        overageRecorded,
      });
    } catch (err) {
      if (err instanceof QuotaHttpError) {
        res.status(err.status).json({ error: err.message });
        return;
      }
      const msg = err instanceof Error ? err.message : 'Erro interno ao processar fatura';
      const status = msg.includes('token') || msg.includes('Bearer') ? 401 : 500;
      res.status(status).json({ error: msg });
    }
  });

  // Stripe Checkout Session Creation
  app.post('/api/billing/create-checkout-session', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const { planId } = req.body as { planId?: 'pro' | 'business' | 'gold' };
      if (!planId || !['pro', 'business', 'gold'].includes(planId)) {
        res.status(400).json({ error: 'Plano inválido para checkout.' });
        return;
      }

      const planPricesCents: Record<string, { name: string; cents: number }> = {
        pro: { name: 'EuroLedger Pro (300 faturas/mês)', cents: 990 },
        business: { name: 'EuroLedger Business (1.000 faturas/mês)', cents: 2490 },
        gold: { name: 'EuroLedger Gold (2.500 faturas/mês + 0,03 €/extra)', cents: 4990 },
      };

      if (stripeClient) {
        const session = await stripeClient.checkout.sessions.create({
          mode: 'subscription',
          customer_email: user.email || undefined,
          client_reference_id: user.uid,
          metadata: { uid: user.uid, planId },
          subscription_data: { metadata: { uid: user.uid, planId } },
          line_items: [
            {
              price_data: {
                currency: 'eur',
                product_data: { name: planPricesCents[planId].name },
                unit_amount: planPricesCents[planId].cents,
                recurring: { interval: 'month' },
              },
              quantity: 1,
            },
          ],
          automatic_tax: { enabled: false },
          invoice_creation: { enabled: false },
          success_url: `${appUrl}?checkout=success&plan=${planId}&session_id={CHECKOUT_SESSION_ID}`,
          cancel_url: `${appUrl}?checkout=canceled`,
        });
        res.json({ url: session.url, sessionId: session.id, simulated: false });
        return;
      }

      if (appMode === 'production') {
        res.status(503).json({
          error: 'STRIPE_SECRET_KEY (sk_live_...) e STRIPE_WEBHOOK_SECRET obrigatórios no modo production.',
        });
        return;
      }

      res.json({
        simulated: true,
        sessionId: `cs_test_demo_${crypto.randomUUID().slice(0, 12)}`,
        planId,
        message: 'Modo Demo Stripe ativo: assinatura de teste disponível sem cobrança real.',
      });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Checkout error' });
    }
  });

  // Stripe Customer Portal
  app.post('/api/billing/create-portal-session', async (req, res) => {
    try {
      await verifyToken(req.headers.authorization);
      const { stripeCustomerId } = req.body as { stripeCustomerId?: string };

      if (stripeClient && stripeCustomerId && stripeCustomerId.startsWith('cus_')) {
        const portal = await stripeClient.billingPortal.sessions.create({
          customer: stripeCustomerId,
          return_url: appUrl,
        });
        res.json({ url: portal.url, simulated: false });
        return;
      }

      if (appMode === 'production') {
        res.status(400).json({
          error: 'Nenhuma assinatura Stripe vinculada a esta conta ainda.',
          requiresSubscription: true,
        });
        return;
      }

      res.json({
        simulated: true,
        requiresSubscription: !stripeCustomerId,
        message:
          'Portal do Cliente Stripe (Modo Demo). Em produção com assinatura ativa, abre o portal oficial da Stripe.',
      });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Portal error' });
    }
  });

  // VIP Key Redemption Endpoint
  app.post('/api/billing/redeem-vip', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const { code } = req.body as { code?: string };
      const cleanCode = String(code || '').trim().toUpperCase();
      if (!cleanCode) {
        res.status(400).json({ error: 'Código VIP obrigatório.' });
        return;
      }

      const db = (() => {
        try {
          if (getAdminApps().length === 0) return null;
          return getAdminFirestore(getAdminApps()[0], firestoreDbId);
        } catch {
          return null;
        }
      })();

      if (db) {
        const keyRef = db.collection('vipKeys').doc(cleanCode);
        const userRef = db.collection('users').doc(user.uid);

        const result = await db.runTransaction(async (transaction: any) => {
          const keySnap = await transaction.get(keyRef);
          if (!keySnap.exists) {
            throw new Error('Código VIP/Demo não encontrado.');
          }
          const keyData = keySnap.data() as Record<string, unknown>;
          if (keyData.active !== true) {
            throw new Error('Esta chave VIP/Demo foi revogada ou está inativa.');
          }
          const usedCount = Number(keyData.usedCount || 0);
          const maxUses = Number(keyData.maxUses || 100);
          if (usedCount >= maxUses) {
            throw new Error('Esta chave VIP/Demo atingiu o limite máximo de utilizações.');
          }

          const daysValid = Number(keyData.daysValid || 30);
          const maxQuota = Number(keyData.maxQuota || 250);
          const expiresAt = new Date(Date.now() + daysValid * 86400000).toISOString();

          transaction.update(userRef, {
            vipCode: cleanCode,
            vipExpiresAt: expiresAt,
            vipQuotaLimit: maxQuota,
            stripeStatus: 'vip_override',
            updatedAt: FieldValue.serverTimestamp(),
          });

          transaction.update(keyRef, {
            usedCount: usedCount + 1,
            updatedAt: FieldValue.serverTimestamp(),
          });

          const auditRef = db.collection('auditLogs').doc();
          transaction.set(auditRef, {
            id: auditRef.id,
            userId: user.uid,
            action: 'vip_key_redeemed',
            plan: 'free',
            metadataSummary: `VIP ${cleanCode} ativado · cota ${maxQuota} faturas`,
            createdAt: FieldValue.serverTimestamp(),
          });

          return { success: true, code: cleanCode, daysValid, maxQuota, expiresAt };
        });

        res.json({
          ...result,
          message: `Chave VIP ${cleanCode} resgatada com sucesso (${result.maxQuota} faturas IA válidas por ${result.daysValid} dias).`,
        });
        return;
      }

      // Memory fallback for tests
      const vipKeys = await adminStore.listVipKeys(user.rawToken);
      const match = vipKeys.find((k) => String(k.code).trim().toUpperCase() === cleanCode && k.active === true);
      if (!match) {
        res.status(404).json({ error: 'Código VIP inválido, expirado ou inativo.' });
        return;
      }
      const usedCount = Number(match.usedCount || 0);
      const maxUses = Number(match.maxUses || 100);
      if (usedCount >= maxUses) {
        res.status(400).json({ error: 'Esta chave VIP/Demo atingiu o limite máximo de utilizações.' });
        return;
      }

      const daysValid = Number(match.daysValid || 30);
      const maxQuota = Number(match.maxQuota || 250);
      const expiresAt = new Date(Date.now() + daysValid * 86400000).toISOString();

      await adminStore.updateUserPlan(user.rawToken, user.uid, 'free', 'vip_override');
      res.json({
        success: true,
        code: cleanCode,
        daysValid,
        maxQuota,
        expiresAt,
        message: `Chave VIP ${cleanCode} resgatada com sucesso (${maxQuota} faturas IA válidas por ${daysValid} dias).`,
      });
    } catch (err) {
      res.status(400).json({ error: err instanceof Error ? err.message : 'Erro ao resgatar chave VIP.' });
    }
  });

  // Support Tickets API
  const memoryTickets = new Map<string, any>();
  const memoryFeedbacks: any[] = [];
  const memoryIncidents: any[] = [
    {
      id: 'inc-01',
      title: 'Latência pontual na OCR de imagens de baixa resolução',
      status: 'resolved',
      createdAt: '2026-11-15T10:00:00Z',
      updatedAt: '2026-11-15T12:30:00Z',
      message: 'Otimização dos pré-processadores concluída.',
      linkedTicketProtocols: ['TK-20261115-0012'],
    },
  ];

  app.get('/api/support/tickets', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const isAdmin = user.email === adminEmail && user.claims?.admin === true;
      const allTickets = Array.from(memoryTickets.values());
      const filtered = isAdmin
        ? allTickets
        : allTickets.filter((t) => t.userId === user.uid);

      // Hide internal notes from non-admin users
      const sanitized = filtered.map((t) => {
        if (isAdmin) return t;
        return {
          ...t,
          messages: t.messages.filter((m: any) => !m.isInternalNote),
        };
      });

      res.json({ tickets: sanitized });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Não autorizado.' });
    }
  });

  app.post('/api/support/tickets', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const body = req.body as {
        title?: string;
        category?: string;
        priority?: string;
        affectedModule?: string;
        diagnosticData?: any;
        initialMessage?: string;
        idempotencyKey?: string;
      };

      const title = String(body.title || '').trim();
      const initialMessage = String(body.initialMessage || '').trim();
      if (!title || !initialMessage) {
        res.status(400).json({ error: 'Título e mensagem são obrigatórios.' });
        return;
      }

      // Idempotency check: if ticket with this key was already created for this user, return original
      if (body.idempotencyKey) {
        for (const t of memoryTickets.values()) {
          if (t.userId === user.uid && t.idempotencyKey === body.idempotencyKey) {
            res.json({ ticket: t, replayed: true });
            return;
          }
        }
      }

      const now = new Date();
      const datePart = now.toISOString().slice(0, 10).replace(/-/g, '');
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const protocol = `TK-${datePart}-${randomSuffix}`;
      const id = `ticket-${Date.now()}`;

      const newTicket = {
        id,
        protocol,
        userId: user.uid,
        userEmail: user.email || '',
        title,
        category: body.category || 'other',
        priority: body.priority || 'medium',
        status: 'open',
        affectedModule: body.affectedModule || 'general',
        diagnosticData: body.diagnosticData,
        idempotencyKey: body.idempotencyKey,
        messages: [
          {
            id: `msg-${Date.now()}`,
            authorId: user.uid,
            authorRole: 'user',
            authorName: user.email?.split('@')[0] || 'Usuário',
            text: initialMessage,
            isInternalNote: false,
            createdAt: now.toISOString(),
          },
        ],
        statusHistory: [
          {
            status: 'open',
            changedBy: user.email || user.uid,
            changedAt: now.toISOString(),
            reason: 'Abertura do chamado pelo usuário',
          },
        ],
        createdAt: now.toISOString(),
        updatedAt: now.toISOString(),
      };

      memoryTickets.set(id, newTicket);
      res.status(201).json({ ticket: newTicket, replayed: false });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Erro ao criar chamado.' });
    }
  });

  app.post('/api/support/tickets/:id/reply', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const id = String(req.params.id);
      const ticket = memoryTickets.get(id);
      if (!ticket) {
        res.status(404).json({ error: 'Chamado não encontrado.' });
        return;
      }

      const isAdmin = user.email === adminEmail && user.claims?.admin === true;
      if (!isAdmin && ticket.userId !== user.uid) {
        res.status(403).json({ error: 'Acesso negado a este chamado.' });
        return;
      }

      const { text, isInternalNote } = req.body as { text?: string; isInternalNote?: boolean };
      if (!text || !text.trim()) {
        res.status(400).json({ error: 'Texto da resposta obrigatório.' });
        return;
      }

      const now = new Date().toISOString();
      const internalNote = Boolean(isAdmin && isInternalNote);
      const msg = {
        id: `msg-${Date.now()}`,
        authorId: user.uid,
        authorRole: isAdmin ? 'support' : 'user',
        authorName: isAdmin ? 'Suporte EuroLedger' : user.email?.split('@')[0] || 'Usuário',
        text: text.trim(),
        isInternalNote: internalNote,
        createdAt: now,
      };

      ticket.messages.push(msg);
      ticket.updatedAt = now;

      // Update status if needed
      if (isAdmin && !internalNote && ticket.status !== 'resolved' && ticket.status !== 'closed') {
        ticket.status = 'waiting_user';
        ticket.statusHistory.push({
          status: 'waiting_user',
          changedBy: user.email || 'Suporte',
          changedAt: now,
          reason: 'Resposta do suporte enviada ao usuário',
        });
      } else if (!isAdmin && ticket.status === 'waiting_user') {
        ticket.status = 'in_progress';
        ticket.statusHistory.push({
          status: 'in_progress',
          changedBy: user.email || 'Usuário',
          changedAt: now,
          reason: 'Resposta do usuário recebida',
        });
      }

      res.json({ ticket, message: msg });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Erro ao responder chamado.' });
    }
  });

  app.patch('/api/support/tickets/:id/reopen', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const id = String(req.params.id);
      const ticket = memoryTickets.get(id);
      if (!ticket) {
        res.status(404).json({ error: 'Chamado não encontrado.' });
        return;
      }

      const isAdmin = user.email === adminEmail && user.claims?.admin === true;
      if (!isAdmin && ticket.userId !== user.uid) {
        res.status(403).json({ error: 'Acesso negado.' });
        return;
      }

      const { reason } = req.body as { reason?: string };
      const cleanReason = String(reason || '').trim();
      if (!cleanReason) {
        res.status(400).json({ error: 'Motivo obrigatório para reabertura do chamado.' });
        return;
      }

      const now = new Date().toISOString();
      ticket.status = 'in_progress';
      ticket.statusHistory.push({
        status: 'in_progress',
        changedBy: user.email || 'Usuário',
        changedAt: now,
        reason: `Reabertura: ${cleanReason}`,
      });
      ticket.updatedAt = now;

      res.json({ ticket, success: true });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Erro ao reabrir chamado.' });
    }
  });

  app.patch('/api/support/tickets/:id/status', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const id = String(req.params.id);
      const ticket = memoryTickets.get(id);
      if (!ticket) {
        res.status(404).json({ error: 'Chamado não encontrado.' });
        return;
      }

      const isAdmin = user.email === adminEmail && user.claims?.admin === true;
      if (!isAdmin && ticket.userId !== user.uid) {
        res.status(403).json({ error: 'Acesso negado.' });
        return;
      }

      const { status, resolutionVersion, reason } = req.body as {
        status?: string;
        resolutionVersion?: string;
        reason?: string;
      };

      const now = new Date().toISOString();
      if (status) {
        ticket.status = status;
        ticket.statusHistory.push({
          status,
          changedBy: user.email || 'Admin',
          changedAt: now,
          reason: reason || 'Atualização de estado',
        });
      }
      if (resolutionVersion) {
        ticket.resolutionVersion = resolutionVersion;
      }
      ticket.updatedAt = now;

      res.json({ ticket });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Erro ao atualizar status.' });
    }
  });

  app.post('/api/support/tickets/:id/feedback', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const id = String(req.params.id);
      const ticket = memoryTickets.get(id);
      if (!ticket || ticket.userId !== user.uid) {
        res.status(404).json({ error: 'Chamado não encontrado.' });
        return;
      }

      const { score } = req.body as { score?: 'helpful' | 'not_helpful' };
      if (score === 'helpful' || score === 'not_helpful') {
        ticket.userFeedbackScore = score;
        ticket.updatedAt = new Date().toISOString();
      }
      res.json({ success: true, score: ticket.userFeedbackScore });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Erro ao registrar avaliação.' });
    }
  });

  // User App Feedback Endpoint
  app.post('/api/feedback', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const { type, module, description } = req.body as {
        type?: 'problem' | 'suggestion';
        module?: string;
        description?: string;
      };
      if (!description || !description.trim()) {
        res.status(400).json({ error: 'Descrição do feedback obrigatória.' });
        return;
      }

      const item = {
        id: `fb-${Date.now()}`,
        userId: user.uid,
        userEmail: user.email || '',
        type: type === 'suggestion' ? 'suggestion' : 'problem',
        module: module || 'geral',
        description: description.trim(),
        createdAt: new Date().toISOString(),
      };
      memoryFeedbacks.push(item);
      res.status(201).json({ feedback: item, success: true });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Erro ao enviar feedback.' });
    }
  });

  app.get('/api/feedback', async (req, res) => {
    try {
      const user = await verifyToken(req.headers.authorization);
      const isAdmin = user.email === adminEmail && user.claims?.admin === true;
      if (!isAdmin) {
        res.status(403).json({ error: 'Acesso restrito ao administrador.' });
        return;
      }
      res.json({ feedbacks: memoryFeedbacks });
    } catch (err) {
      res.status(401).json({ error: err instanceof Error ? err.message : 'Não autorizado.' });
    }
  });

  // Service Status & Incident Updates
  app.get('/api/status', (_req, res) => {
    const isPaused = getGlobalAiKillswitch();
    res.json({
      services: [
        { id: 'auth', nameKey: 'statusAuth', status: 'operational', updatedAt: '2026-11-17T16:00:00Z' },
        { id: 'ai_extraction', nameKey: 'statusAi', status: isPaused ? 'maintenance' : 'operational', updatedAt: new Date().toISOString() },
        { id: 'bank_import', nameKey: 'statusBank', status: 'operational', updatedAt: '2026-11-17T16:00:00Z' },
        { id: 'fec_saft', nameKey: 'statusExport', status: 'operational', updatedAt: '2026-11-17T16:00:00Z' },
      ],
      incidents: memoryIncidents,
      updatedAt: new Date().toISOString(),
    });
  });

  return app;
}

export function validateCustomAiEndpointUrl(rawUrl: string): string {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    throw new QuotaHttpError(400, 'Endpoint personalizado inválido.');
  }
  if (parsed.protocol !== 'https:') {
    throw new QuotaHttpError(400, 'O endpoint personalizado deve usar protocolo HTTPS.');
  }
  if (parsed.username || parsed.password) {
    throw new QuotaHttpError(400, 'Credenciais na URL do endpoint não são permitidas.');
  }
  const host = parsed.hostname.toLowerCase();
  if (
    host === 'localhost' ||
    host === '0.0.0.0' ||
    host === '::1' ||
    host.endsWith('.local') ||
    host.endsWith('.internal') ||
    /^127\./.test(host) ||
    /^10\./.test(host) ||
    /^192\.168\./.test(host) ||
    /^169\.254\./.test(host) ||
    /^172\.(1[6-9]|2\d|3[0-1])\./.test(host) ||
    /^(fc|fd|fe80)/i.test(host)
  ) {
    throw new QuotaHttpError(400, 'Host privado ou loopback não permitido em endpoint personalizado.');
  }
  return parsed.toString();
}

const INVOICE_JSON_PROMPT =
  'Extraia os dados contabilísticos desta fatura/recibo e devolva APENAS JSON válido com os campos: vendor (string), invoiceNumber (string), issueDate (YYYY-MM-DD), dueDate (YYYY-MM-DD opcional), type ("expense" ou "income"), category (string), currency ("EUR"|"BRL"|"USD"|"GBP"), subtotal (number), taxRate (number), taxAmount (number), totalAmount (number), lineItems (array de {description, quantity, unitPrice, sku}).';

function parseJsonFromLlmText(rawText: string): Record<string, unknown> {
  const cleaned = rawText
    .trim()
    .replace(/^```(?:json)?\s*/i, '')
    .replace(/\s*```$/i, '')
    .trim();
  return JSON.parse(cleaned || '{}') as Record<string, unknown>;
}

async function runMultiProviderByokExtraction(params: {
  provider: ByokAiProvider;
  apiKey: string;
  model?: string;
  endpoint?: string;
  base64Data?: string;
  mimeType?: string;
  textContent?: string;
  filename?: string;
}): Promise<Record<string, unknown>> {
  const userText = `${INVOICE_JSON_PROMPT}\nArquivo: ${params.filename || 'documento'}.${
    params.textContent ? `\nConteúdo:\n${params.textContent.slice(0, 20000)}` : ''
  }`;

  if (params.provider === 'anthropic') {
    const model = params.model || 'claude-3-5-sonnet-latest';
    const content: Array<Record<string, unknown>> = [];
    if (params.base64Data && params.mimeType?.startsWith('image/')) {
      content.push({
        type: 'image',
        source: { type: 'base64', media_type: params.mimeType, data: params.base64Data },
      });
    } else if (params.base64Data && params.mimeType === 'application/pdf') {
      content.push({
        type: 'document',
        source: { type: 'base64', media_type: 'application/pdf', data: params.base64Data },
      });
    }
    content.push({ type: 'text', text: userText });

    const resp = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-api-key': params.apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 1500,
        messages: [{ role: 'user', content }],
      }),
    });
    if (!resp.ok) {
      throw new QuotaHttpError(resp.status === 401 ? 401 : 502, 'Erro ao consultar provedor Anthropic BYOK.');
    }
    const payload = (await resp.json()) as { content?: Array<{ text?: string }> };
    const text = payload.content?.map((c) => c.text || '').join('\n') || '{}';
    return parseJsonFromLlmText(text);
  }

  // OpenAI or Custom OpenAI-compatible
  const endpointUrl =
    params.provider === 'custom'
      ? validateCustomAiEndpointUrl(params.endpoint || '')
      : 'https://api.openai.com/v1/chat/completions';
  const model = params.model || 'gpt-4o-mini';

  const messageContent: Array<Record<string, unknown>> = [{ type: 'text', text: userText }];
  if (params.base64Data && params.mimeType?.startsWith('image/')) {
    messageContent.push({
      type: 'image_url',
      image_url: { url: `data:${params.mimeType};base64,${params.base64Data}` },
    });
  }

  const resp = await fetch(endpointUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${params.apiKey}`,
    },
    body: JSON.stringify({
      model,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: 'Responda estritamente com um objeto JSON válido contendo os campos da fatura.',
        },
        { role: 'user', content: messageContent },
      ],
    }),
  });
  if (!resp.ok) {
    throw new QuotaHttpError(resp.status === 401 ? 401 : 502, `Erro ao consultar provedor ${params.provider} BYOK.`);
  }
  const payload = (await resp.json()) as {
    choices?: Array<{ message?: { content?: string } }>;
  };
  const text = payload.choices?.[0]?.message?.content || '{}';
  return parseJsonFromLlmText(text);
}

async function runDefaultGeminiExtraction(params: {
  apiKey: string;
  model?: string;
  base64Data?: string;
  mimeType?: string;
  textContent?: string;
  filename?: string;
}): Promise<Record<string, unknown>> {
  const ai = new GoogleGenAI({
    apiKey: params.apiKey,
    httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
  });

  const parts: Array<{ inlineData?: { mimeType: string; data: string }; text?: string }> = [];
  if (params.base64Data && params.mimeType) {
    parts.push({ inlineData: { mimeType: params.mimeType, data: params.base64Data } });
  }
  parts.push({
    text: `Extraia os dados contabilísticos desta fatura/recibo europeu (${params.filename || 'documento'}).${
      params.textContent ? `\n\nConteúdo:\n${params.textContent.slice(0, 20000)}` : ''
    }\nResponda estritamente no esquema JSON solicitado. Use data ISO YYYY-MM-DD, moeda entre EUR, BRL, USD, GBP.`,
  });

  const response = await ai.models.generateContent({
    model: params.model || 'gemini-4-hydrogen',
    contents: { parts },
    config: {
      systemInstruction:
        'Você é um motor de extração OCR contabilística europeu (TVA/IVA). Extraia com máxima precisão fornecedor, número da fatura, datas, tipo (expense ou income), categoria, moeda, subtotal sem imposto, taxa de IVA/TVA %, valor do imposto, total com imposto e lista de itens.',
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          vendor: { type: Type.STRING },
          invoiceNumber: { type: Type.STRING },
          issueDate: { type: Type.STRING },
          dueDate: { type: Type.STRING },
          type: { type: Type.STRING },
          category: { type: Type.STRING },
          currency: { type: Type.STRING },
          subtotal: { type: Type.NUMBER },
          taxRate: { type: Type.NUMBER },
          taxAmount: { type: Type.NUMBER },
          totalAmount: { type: Type.NUMBER },
          lineItems: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                description: { type: Type.STRING },
                quantity: { type: Type.NUMBER },
                unitPrice: { type: Type.NUMBER },
                sku: { type: Type.STRING },
              },
            },
          },
        },
        required: [
          'vendor',
          'invoiceNumber',
          'issueDate',
          'type',
          'category',
          'currency',
          'subtotal',
          'taxRate',
          'taxAmount',
          'totalAmount',
        ],
      },
    },
  });

  return JSON.parse((response.text ?? '{}').trim()) as Record<string, unknown>;
}
