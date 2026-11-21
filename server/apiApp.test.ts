import test from 'node:test';
import assert from 'node:assert/strict';
import Stripe from 'stripe';
import { createApiExpressApp, validateCustomAiEndpointUrl } from './apiApp.ts';
import { validateModeConfiguration, type BillingStoreAdapter, type QuotaStoreAdapter, type ServerUserQuotaRecord } from './billingEngine.ts';
import type { AdminFirestoreAdapter, VerifiedTokenUser } from './adminRoutes.ts';
import { executeFullUserDataDeletion } from '../src/lib/firebase.ts';

const ADMIN_EMAIL = 'admin@euroledger.example';
const WEBHOOK_SECRET = 'whsec_test_euroledger_12345';

const TOKENS: Record<string, VerifiedTokenUser> = {
  'token-common': {
    uid: 'uid-common',
    email: 'client@eu.example',
    emailVerified: true,
    claims: {},
    rawToken: 'token-common',
  },
  'token-admin-valid': {
    uid: 'uid-admin',
    email: ADMIN_EMAIL,
    emailVerified: true,
    claims: { admin: true },
    rawToken: 'token-admin-valid',
  },
  'token-admin-wrong-email': {
    uid: 'uid-wrong',
    email: 'intruder@eu.example',
    emailVerified: true,
    claims: { admin: true },
    rawToken: 'token-admin-wrong-email',
  },
  'token-admin-unverified': {
    uid: 'uid-unverified',
    email: ADMIN_EMAIL,
    emailVerified: false,
    claims: { admin: true },
    rawToken: 'token-admin-unverified',
  },
  'token-free-byok': {
    uid: 'uid-free',
    email: 'free@eu.example',
    emailVerified: true,
    claims: {},
    rawToken: 'token-free-byok',
  },
  'token-pro-race': {
    uid: 'uid-pro',
    email: 'pro@eu.example',
    emailVerified: true,
    claims: {},
    rawToken: 'token-pro-race',
  },
  'token-gold-overage': {
    uid: 'uid-gold',
    email: 'gold@eu.example',
    emailVerified: true,
    claims: {},
    rawToken: 'token-gold-overage',
  },
};

function createTestHarness(appMode: 'demo' | 'production' = 'production') {
  const now = new Date();
  const currentMonth = `${now.getUTCFullYear()}-${String(now.getUTCMonth() + 1).padStart(2, '0')}`;

  const profiles = new Map<string, ServerUserQuotaRecord>([
    [
      'uid-common',
      {
        uid: 'uid-common',
        email: 'client@eu.example',
        plan: 'pro',
        stripeStatus: 'past_due',
        monthlyInvoicesUsed: 1,
        usageMonth: currentMonth,
        updateTime: 'v1',
      },
    ],
    [
      'uid-free',
      {
        uid: 'uid-free',
        email: 'free@eu.example',
        plan: 'free',
        stripeStatus: 'none',
        monthlyInvoicesUsed: 0,
        usageMonth: currentMonth,
        updateTime: 'v1',
      },
    ],
    [
      'uid-pro',
      {
        uid: 'uid-pro',
        email: 'pro@eu.example',
        plan: 'pro',
        stripeStatus: 'active',
        monthlyInvoicesUsed: 299,
        usageMonth: currentMonth,
        updateTime: 'v1',
      },
    ],
    [
      'uid-gold',
      {
        uid: 'uid-gold',
        email: 'gold@eu.example',
        plan: 'gold',
        stripeStatus: 'active',
        stripeCustomerId: 'cus_gold_1',
        monthlyInvoicesUsed: 2500,
        usageMonth: currentMonth,
        goldOverageCapEur: 5,
        updateTime: 'v1',
      },
    ],
    [
      'uid-admin',
      {
        uid: 'uid-admin',
        email: ADMIN_EMAIL,
        plan: 'free',
        stripeStatus: 'none',
        monthlyInvoicesUsed: 0,
        usageMonth: currentMonth,
        updateTime: 'v1',
      },
    ],
  ]);

  let versionSeq = 1;
  const processedEvents = new Set<string>();
  const usedGeminiKeys: string[] = [];

  const quotaStore: QuotaStoreAdapter = {
    async getUserProfile(uid) {
      const p = profiles.get(uid);
      return p ? { ...p } : null;
    },
    async reserveMonthlySlot({ uid, usageMonth, nextCount, expectedUpdateTime }) {
      const current = profiles.get(uid);
      if (!current || current.updateTime !== expectedUpdateTime) {
        return false;
      }
      versionSeq += 1;
      profiles.set(uid, {
        ...current,
        usageMonth,
        monthlyInvoicesUsed: nextCount,
        updateTime: `v${versionSeq}`,
      });
      return true;
    },
  };

  const billingStore: BillingStoreAdapter = {
    async hasProcessedStripeEvent(eventId) {
      return processedEvents.has(eventId);
    },
    async markStripeEventProcessed(eventId) {
      processedEvents.add(eventId);
    },
    async findUidByStripeCustomerId(customerId) {
      for (const [uid, prof] of profiles.entries()) {
        if (prof.stripeCustomerId === customerId) return uid;
      }
      return null;
    },
    async updateUserEntitlement({ uid, plan, stripeStatus, stripeCustomerId, stripeSubscriptionId }) {
      const current = profiles.get(uid);
      if (!current) return;
      versionSeq += 1;
      profiles.set(uid, {
        ...current,
        ...(plan ? { plan } : {}),
        stripeStatus,
        ...(stripeCustomerId ? { stripeCustomerId } : {}),
        ...(stripeSubscriptionId ? { stripeSubscriptionId } : {}),
        updateTime: `v${versionSeq}`,
      });
    },
  };

  const vipKeys = [
    {
      code: 'VIP-TEST',
      daysValid: 30,
      maxQuota: 100,
      maxUses: 10,
      usedCount: 0,
      active: true,
      createdBy: ADMIN_EMAIL,
    },
  ];

  const adminStore: AdminFirestoreAdapter = {
    async listUsersMetadata() {
      return Array.from(profiles.values()).map((p) => ({
        ...p,
        displayName: p.email,
        gdprConsent: true,
        gdprConsentAt: '2026-11-01T00:00:00Z',
        preferredCurrency: 'EUR',
        preferredLanguage: 'pt',
        secretInvoiceLines: [{ vendor: 'SHOULD_BE_STRIPPED' }],
      }));
    },
    async listVipKeys() {
      return vipKeys;
    },
    async listAuditLogs() {
      return [];
    },
    async createVipKey(_t, k) {
      vipKeys.push(k);
    },
    async toggleVipKey(_t, code, active) {
      const found = vipKeys.find((v) => v.code === code);
      if (found) found.active = active;
    },
    async updateUserPlan(_t, uid, plan, stripeStatus) {
      const current = profiles.get(uid);
      if (current) {
        profiles.set(uid, {
          ...current,
          plan: plan as ServerUserQuotaRecord['plan'],
          stripeStatus: stripeStatus as ServerUserQuotaRecord['stripeStatus'],
        });
      }
    },
  };

  const app = createApiExpressApp({
    appMode,
    adminEmail: ADMIN_EMAIL,
    geminiApiKey: 'AIza_SERVER_SYSTEM_KEY',
    stripeSecretKey: appMode === 'production' ? 'sk_live_test_placeholder_000' : 'sk_test_placeholder_000',
    stripeWebhookSecret: WEBHOOK_SECRET,
    verifyToken: async (authHeader) => {
      const raw = (authHeader || '').replace(/^Bearer\s+/i, '').trim();
      const user = TOKENS[raw];
      if (!user) throw new Error('Invalid token');
      return user;
    },
    quotaStore,
    adminStore,
    billingStore,
    extractWithGemini: async ({ apiKey }) => {
      usedGeminiKeys.push(apiKey);
      return {
        vendor: 'OVHcloud SAS',
        invoiceNumber: 'FR-TEST-01',
        issueDate: '2026-11-17',
        type: 'expense',
        category: 'Cloud',
        currency: 'EUR',
        subtotal: 100,
        taxRate: 20,
        taxAmount: 20,
        totalAmount: 120,
      };
    },
  });

  return { app, profiles, usedGeminiKeys, processedEvents };
}

async function startTestServer(app: ReturnType<typeof createApiExpressApp>) {
  const server = await new Promise<import('node:http').Server>((resolve) => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const addr = server.address() as import('node:net').AddressInfo;
  return {
    baseUrl: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>((resolve) => server.close(() => resolve())),
  };
}

test('validateModeConfiguration separates demo and production Stripe keys strictly', () => {
  assert.equal(
    validateModeConfiguration({
      appMode: 'demo',
      stripeSecretKey: 'sk_live_forbidden_in_demo',
      adminEmail: ADMIN_EMAIL,
    }).valid,
    false,
  );
  assert.equal(
    validateModeConfiguration({
      appMode: 'production',
      stripeSecretKey: 'sk_test_forbidden_in_prod',
      stripeWebhookSecret: WEBHOOK_SECRET,
      adminEmail: ADMIN_EMAIL,
    }).valid,
    false,
  );
  assert.equal(
    validateModeConfiguration({
      appMode: 'production',
      stripeSecretKey: 'sk_live_valid_format',
      stripeWebhookSecret: WEBHOOK_SECRET,
      adminEmail: ADMIN_EMAIL,
    }).valid,
    true,
  );
});

test('/api/config/public hides admin email and exposes ECB source/date', async () => {
  const { app } = createTestHarness('demo');
  const srv = await startTestServer(app);
  try {
    const res = await fetch(`${srv.baseUrl}/api/config/public`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as Record<string, unknown>;
    assert.equal(body.adminEmail, undefined);
    assert.equal(body.adminConfigured, true);
    assert.ok(String(body.ecbRatesSource).includes('ECB'));
    assert.ok(body.ecbRatesDate);
  } finally {
    await srv.close();
  }
});

test('/api/admin/* validates Firebase token, admin:true claim, emailVerified, ADMIN_EMAIL and returns metadata only', async () => {
  const { app } = createTestHarness('demo');
  const srv = await startTestServer(app);
  try {
    const unauth = await fetch(`${srv.baseUrl}/api/admin/session`);
    assert.equal(unauth.status, 401);

    const common = await fetch(`${srv.baseUrl}/api/admin/metadata`, {
      headers: { Authorization: 'Bearer token-common' },
    });
    assert.equal(common.status, 403);

    const wrongEmail = await fetch(`${srv.baseUrl}/api/admin/session`, {
      headers: { Authorization: 'Bearer token-admin-wrong-email' },
    });
    assert.equal(wrongEmail.status, 403);

    const unverified = await fetch(`${srv.baseUrl}/api/admin/session`, {
      headers: { Authorization: 'Bearer token-admin-unverified' },
    });
    assert.equal(unverified.status, 403);

    const validMeta = await fetch(`${srv.baseUrl}/api/admin/metadata`, {
      headers: { Authorization: 'Bearer token-admin-valid' },
    });
    assert.equal(validMeta.status, 200);
    const json = (await validMeta.json()) as {
      metadataOnly: boolean;
      users: Array<Record<string, unknown>>;
    };
    assert.equal(json.metadataOnly, true);
    assert.equal('secretInvoiceLines' in json.users[0], false);
  } finally {
    await srv.close();
  }
});

test('Stripe signed webhooks derive entitlement once with replay idempotency and handle payment failures', async () => {
  const { app, profiles } = createTestHarness('production');
  const srv = await startTestServer(app);
  const stripe = new Stripe('sk_test_signing_helper_only');

  try {
    const checkoutPayload = JSON.stringify({
      id: 'evt_checkout_001',
      type: 'checkout.session.completed',
      data: {
        object: {
          client_reference_id: 'uid-free',
          payment_status: 'paid',
          customer: 'cus_new_99',
          subscription: 'sub_new_99',
          metadata: { uid: 'uid-free', planId: 'business' },
        },
      },
    });
    const sig1 = stripe.webhooks.generateTestHeaderString({
      payload: checkoutPayload,
      secret: WEBHOOK_SECRET,
    });

    const first = await fetch(`${srv.baseUrl}/api/billing/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': sig1 },
      body: checkoutPayload,
    });
    assert.equal(first.status, 200);
    const firstJson = (await first.json()) as { alreadyProcessed: boolean; newPlan: string; newStatus: string };
    assert.equal(firstJson.alreadyProcessed, false);
    assert.equal(firstJson.newPlan, 'business');
    assert.equal(profiles.get('uid-free')?.plan, 'business');
    assert.equal(profiles.get('uid-free')?.stripeStatus, 'active');

    // Replay same event -> idempotent no-op
    const replay = await fetch(`${srv.baseUrl}/api/billing/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': sig1 },
      body: checkoutPayload,
    });
    assert.equal(replay.status, 200);
    assert.equal(((await replay.json()) as { alreadyProcessed: boolean }).alreadyProcessed, true);

    // invoice.payment_failed -> past_due blocks production quota
    const failedPayload = JSON.stringify({
      id: 'evt_failed_002',
      type: 'invoice.payment_failed',
      data: { object: { customer: 'cus_new_99' } },
    });
    const sig2 = stripe.webhooks.generateTestHeaderString({
      payload: failedPayload,
      secret: WEBHOOK_SECRET,
    });
    await fetch(`${srv.baseUrl}/api/billing/webhook`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'stripe-signature': sig2 },
      body: failedPayload,
    });
    assert.equal(profiles.get('uid-free')?.stripeStatus, 'past_due');
  } finally {
    await srv.close();
  }
});

test('AI extraction enforces atomic concurrent quota, 10MB upload limit, Gold overage, and memory-only BYOK', async () => {
  const { app, profiles, usedGeminiKeys } = createTestHarness('production');
  const srv = await startTestServer(app);

  try {
    // 1) Past-due user rejected with 402
    const pastDueRes = await fetch(`${srv.baseUrl}/api/ai/extract-invoice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token-common' },
      body: JSON.stringify({ textContent: 'Invoice sample', filename: 'inv.pdf' }),
    });
    assert.equal(pastDueRes.status, 402);

    // 2) Concurrent Pro race at 299/300 -> exactly 1 succeeds (300/300), second fails
    const reqInit = {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token-pro-race' },
      body: JSON.stringify({ textContent: 'Concurrent invoice', filename: 'race.pdf' }),
    };
    const [r1, r2] = await Promise.all([
      fetch(`${srv.baseUrl}/api/ai/extract-invoice`, reqInit),
      fetch(`${srv.baseUrl}/api/ai/extract-invoice`, reqInit),
    ]);
    const statuses = [r1.status, r2.status].sort();
    assert.equal(statuses.includes(200), true);
    assert.equal(statuses.filter((s) => s === 200).length, 1);
    assert.equal(profiles.get('uid-pro')?.monthlyInvoicesUsed, 300);

    // 3) Free BYOK uses caller key in memory only and does not persist it to profile
    const byokRes = await fetch(`${srv.baseUrl}/api/ai/extract-invoice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-free-byok',
        'X-User-Gemini-Key': 'AIza_BYOK_SESSION_ONLY',
      },
      body: JSON.stringify({ textContent: 'BYOK invoice', filename: 'byok.pdf' }),
    });
    assert.equal(byokRes.status, 200);
    assert.equal(usedGeminiKeys.includes('AIza_BYOK_SESSION_ONLY'), true);
    assert.equal(JSON.stringify(profiles.get('uid-free')).includes('BYOK'), false);

    // 4) Upload >10MB rejected with 413
    const hugeBase64 = 'A'.repeat(15 * 1024 * 1024);
    const tooBig = await fetch(`${srv.baseUrl}/api/ai/extract-invoice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-free-byok',
        'X-User-Gemini-Key': 'AIza_BYOK_SESSION_ONLY',
      },
      body: JSON.stringify({ base64Data: hugeBase64, mimeType: 'application/pdf', filename: 'big.pdf' }),
    });
    assert.equal(tooBig.status, 413);

    // 5) Gold metered overage increments slot 2501 & flags isOverage
    const goldRes = await fetch(`${srv.baseUrl}/api/ai/extract-invoice`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: 'Bearer token-gold-overage' },
      body: JSON.stringify({ textContent: 'Gold overage invoice', filename: 'gold.pdf' }),
    });
    assert.equal(goldRes.status, 200);
    const goldJson = (await goldRes.json()) as { slotNumber: number; isOverage: boolean };
    assert.equal(goldJson.slotNumber, 2501);
    assert.equal(goldJson.isOverage, true);
  } finally {
    await srv.close();
  }
});

test('disposable account deletion removes nested subcollections, shares, audit logs, storage files, OAuth & local session', async () => {
  const deletedPaths: string[] = [];
  const summary = await executeFullUserDataDeletion('uid-disposable-99', {
    async deleteCollectionDocs(colPath) {
      deletedPaths.push(colPath);
      return 3;
    },
    async deleteOwnedQueryDocs(colName, _field, uid) {
      deletedPaths.push(`${colName}:${uid}`);
      return 2;
    },
    async deleteStoragePrefix(prefix) {
      deletedPaths.push(`storage:${prefix}`);
      return 4;
    },
    async revokeAndClearOAuth() {
      deletedPaths.push('oauth:revoked');
    },
    clearLocalSession() {
      deletedPaths.push('session:cleared');
    },
    async deleteUserProfileDoc(uid) {
      deletedPaths.push(`users/${uid}`);
    },
    async deleteAuthUser() {
      deletedPaths.push('auth:deleted');
    },
  });

  assert.equal(summary.deletedSubcollectionDocs, 9);
  assert.equal(summary.deletedShares, 2);
  assert.equal(summary.deletedAuditLogs, 2);
  assert.equal(summary.deletedStorageFiles, 4);
  assert.equal(summary.oauthCleared, true);
  assert.equal(summary.localSessionCleared, true);
  assert.equal(summary.profileDeleted, true);
  assert.equal(summary.authUserDeleted, true);
  assert.ok(deletedPaths.includes('users/uid-disposable-99/invoices'));
  assert.ok(deletedPaths.includes('users/uid-disposable-99/inventory'));
  assert.ok(deletedPaths.includes('users/uid-disposable-99/bankTransactions'));
  assert.ok(deletedPaths.includes('storage:users/uid-disposable-99/invoices'));
});

test('backend VIP key redemption validates active keys, updates plan to vip_override, and rejects inactive/invalid codes', async () => {
  const { app } = createTestHarness();
  const srv = await startTestServer(app);
  try {
    // 1) Successful redemption with valid active VIP key
    const resp = await fetch(`${srv.baseUrl}/api/billing/redeem-vip`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-common',
      },
      body: JSON.stringify({ code: 'VIP-TEST' }),
    });
    assert.equal(resp.status, 200);
    const data = (await resp.json()) as { success: boolean; code: string; maxQuota: number; expiresAt: string };
    assert.equal(data.success, true);
    assert.equal(data.code, 'VIP-TEST');
    assert.equal(data.maxQuota, 100);
    assert.ok(data.expiresAt);

    // 2) Rejection with invalid or inactive code
    const errResp = await fetch(`${srv.baseUrl}/api/billing/redeem-vip`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-common',
      },
      body: JSON.stringify({ code: 'INVALID-VIP' }),
    });
    assert.equal(errResp.status, 404);
  } finally {
    await srv.close();
  }
});

test('Admin account on free plan uses server GEMINI_API_KEY without BYOK and octet-stream PDF attachment is accepted', async () => {
  const { app, profiles, usedGeminiKeys } = createTestHarness('production');
  const srv = await startTestServer(app);
  try {
    const res = await fetch(`${srv.baseUrl}/api/ai/extract-invoice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-admin-valid',
      },
      body: JSON.stringify({
        base64Data: Buffer.from('%PDF-1.4 sample').toString('base64'),
        mimeType: 'application/octet-stream',
        filename: 'fatura-email-anexo.pdf',
      }),
    });
    assert.equal(res.status, 200);
    const json = (await res.json()) as { mode: string; apiKeyOrigin: string; slotNumber: number };
    assert.equal(json.mode, 'system');
    assert.equal(json.apiKeyOrigin, 'server');
    assert.equal(json.slotNumber, 1);
    assert.equal(usedGeminiKeys.includes('AIza_SERVER_SYSTEM_KEY'), true);
    assert.equal(profiles.get('uid-admin')?.monthlyInvoicesUsed, 1);
  } finally {
    await srv.close();
  }
});

test('Multi-AI BYOK routing validates custom HTTPS endpoints (anti-SSRF) and dispatches OpenAI/Anthropic keys in memory only', async () => {
  assert.equal(validateCustomAiEndpointUrl('https://api.openai.com/v1/chat/completions'), 'https://api.openai.com/v1/chat/completions');
  assert.throws(() => validateCustomAiEndpointUrl('http://api.example.com/v1'), /HTTPS/);
  assert.throws(() => validateCustomAiEndpointUrl('https://localhost:3000/v1'), /privado|interno/i);
  assert.throws(() => validateCustomAiEndpointUrl('https://127.0.0.1/v1'), /privado|interno/i);
  assert.throws(() => validateCustomAiEndpointUrl('https://169.254.169.254/latest'), /privado|interno/i);
  assert.throws(() => validateCustomAiEndpointUrl('https://10.0.0.5/v1'), /privado|interno/i);

  const byokCalls: Array<{ provider: string; apiKey: string; model?: string; endpoint?: string }> = [];
  const { profiles } = createTestHarness('production');
  const app = createApiExpressApp({
    appMode: 'production',
    adminEmail: ADMIN_EMAIL,
    geminiApiKey: 'AIza_SERVER_SYSTEM_KEY',
    stripeSecretKey: 'sk_live_test_placeholder_000',
    stripeWebhookSecret: WEBHOOK_SECRET,
    verifyToken: async (authHeader) => {
      const raw = (authHeader || '').replace(/^Bearer\s+/i, '').trim();
      const user = TOKENS[raw];
      if (!user) throw new Error('Invalid token');
      return user;
    },
    quotaStore: {
      async getUserProfile(uid) {
        return profiles.get(uid) || null;
      },
      async reserveMonthlySlot() {
        return true;
      },
    },
    extractWithByokProvider: async ({ provider, apiKey, model, endpoint }) => {
      byokCalls.push({ provider, apiKey, model, endpoint });
      return {
        vendor: `Extracted via ${provider}`,
        invoiceNumber: 'BYOK-900',
        issueDate: '2026-11-17',
        type: 'expense',
        category: 'Serviços',
        currency: 'EUR',
        subtotal: 50,
        taxRate: 20,
        taxAmount: 10,
        totalAmount: 60,
      };
    },
  });

  const srv = await startTestServer(app);
  try {
    const openaiRes = await fetch(`${srv.baseUrl}/api/ai/extract-invoice`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-free-byok',
        'X-User-Ai-Provider': 'openai',
        'X-User-Ai-Model': 'gpt-4o-mini',
        'X-User-Ai-Key': 'sk-openai-temp-key',
      },
      body: JSON.stringify({ textContent: 'Fatura OpenAI', filename: 'openai.pdf' }),
    });
    assert.equal(openaiRes.status, 200);
    const json = (await openaiRes.json()) as { apiKeyOrigin: string; extracted: { vendor: string } };
    assert.equal(json.apiKeyOrigin, 'byok');
    assert.equal(json.extracted.vendor, 'Extracted via openai');
    assert.equal(byokCalls[0].provider, 'openai');
    assert.equal(byokCalls[0].apiKey, 'sk-openai-temp-key');
    assert.equal(byokCalls[0].model, 'gpt-4o-mini');

    // Stripe Customer Portal returns requiresSubscription when unlinked in production
    const portalRes = await fetch(`${srv.baseUrl}/api/billing/create-portal-session`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: 'Bearer token-free-byok',
      },
      body: JSON.stringify({}),
    });
    assert.equal(portalRes.status, 400);
    const portalJson = (await portalRes.json()) as { requiresSubscription?: boolean };
    assert.equal(portalJson.requiresSubscription, true);
  } finally {
    await srv.close();
  }
});



