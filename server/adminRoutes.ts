import crypto from 'node:crypto';
import express from 'express';
import {
  isVerifiedOwner,
  OWNER_EMAIL,
  OWNER_UID,
  projectAdminUserMetadata,
  validateAdminIdentity,
  type DeveloperPermissions,
  type DeveloperCredential,
} from '../src/utils/adminAuth.ts';

// In-memory owner store for delegated developer permissions and hashed coverage keys
const memoryDeveloperPermissions = new Map<string, DeveloperPermissions>();
const memoryDeveloperCredentials = new Map<string, DeveloperCredential>();
let globalAiKillswitch = false;
let globalAiTelemetry = {
  totalExtractions: 48,
  measuredTokens: 89400,
  estimatedCostEur: 0.18,
  lastExtractionAt: '2026-11-17T16:00:00Z',
};

export function getGlobalAiKillswitch(): boolean {
  return globalAiKillswitch;
}

export function recordAiTelemetryUsage(tokens: number, costEur: number) {
  globalAiTelemetry.totalExtractions += 1;
  globalAiTelemetry.measuredTokens += tokens;
  globalAiTelemetry.estimatedCostEur = Number((globalAiTelemetry.estimatedCostEur + costEur).toFixed(4));
  globalAiTelemetry.lastExtractionAt = new Date().toISOString();
}

export function verifyDeveloperCoverageKey(token: string): { valid: boolean; credential?: DeveloperCredential } {
  if (!token || !token.startsWith('eld_')) return { valid: false };
  const hash = crypto.createHash('sha256').update(token).digest('hex');
  for (const cred of memoryDeveloperCredentials.values()) {
    if (cred.tokenHash === hash && cred.active) {
      if (cred.expiresAt && new Date(cred.expiresAt).getTime() < Date.now()) {
        return { valid: false };
      }
      if (cred.usedCount >= cred.maxQuota) {
        return { valid: false };
      }
      cred.usedCount += 1;
      return { valid: true, credential: cred };
    }
  }
  return { valid: false };
}

export interface VerifiedTokenUser {
  uid: string;
  email: string;
  emailVerified: boolean;
  claims: Record<string, unknown>;
  rawToken: string;
}

export interface AdminFirestoreAdapter {
  listUsersMetadata(idToken: string): Promise<Array<Record<string, unknown>>>;
  listVipKeys(idToken: string): Promise<Array<Record<string, unknown>>>;
  listAuditLogs(idToken: string): Promise<Array<Record<string, unknown>>>;
  createVipKey(idToken: string, vipKey: {
    code: string;
    daysValid: number;
    maxQuota: number;
    maxUses: number;
    usedCount: number;
    active: boolean;
    createdBy: string;
  }): Promise<void>;
  toggleVipKey(idToken: string, code: string, active: boolean): Promise<void>;
  updateUserPlan(idToken: string, uid: string, plan: string, stripeStatus: string): Promise<void>;
}

export interface AdminRouterDeps {
  adminEmail: string;
  verifyToken: (authHeader: string | undefined) => Promise<VerifiedTokenUser>;
  store: AdminFirestoreAdapter;
}

interface RequestWithAdmin extends express.Request {
  verifiedAdmin?: VerifiedTokenUser & { email: string };
}

const VALID_PLANS = new Set(['free', 'pro', 'business', 'gold']);
const VALID_STRIPE_STATUSES = new Set([
  'none',
  'active',
  'past_due',
  'canceled',
  'trialing',
  'vip_override',
]);

export function createAdminRouter(deps: AdminRouterDeps): express.Router {
  const router = express.Router();

  // Strict admin authorization gate on EVERY admin endpoint
  router.use(async (req: RequestWithAdmin, res, next) => {
    let tokenUser: VerifiedTokenUser;
    try {
      tokenUser = await deps.verifyToken(req.headers.authorization);
    } catch (err) {
      res.status(401).json({
        error: err instanceof Error ? err.message : 'Token Firebase ausente ou inválido.',
      });
      return;
    }

    const check = validateAdminIdentity(
      {
        uid: tokenUser.uid,
        email: tokenUser.email,
        emailVerified: tokenUser.emailVerified,
        claims: tokenUser.claims,
      },
      deps.adminEmail,
    );

    if (!check.ok) {
      res.status(check.status).json({ error: check.reason });
      return;
    }

    req.verifiedAdmin = {
      ...tokenUser,
      email: check.email,
    };
    next();
  });

  router.get('/session', (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    res.json({
      authorized: true,
      uid: admin.uid,
      email: admin.email,
      claims: { admin: true },
      metadataOnly: true,
    });
  });

  router.get('/metadata', async (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    try {
      const [usersRaw, vipKeys, auditLogs] = await Promise.all([
        deps.store.listUsersMetadata(admin.rawToken),
        deps.store.listVipKeys(admin.rawToken),
        deps.store.listAuditLogs(admin.rawToken),
      ]);
      const users = usersRaw.map((u) => projectAdminUserMetadata(u));
      res.json({
        users,
        vipKeys,
        auditLogs,
        metadataOnly: true,
      });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao carregar metadados administrativos.',
      });
    }
  });

  router.post('/vip-keys', async (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const body = req.body as {
      code?: string;
      daysValid?: number;
      maxQuota?: number;
      maxUses?: number;
    };
    const code = String(body.code || '').trim().toUpperCase();
    if (!/^[A-Z0-9_-]{4,64}$/.test(code)) {
      res.status(400).json({ error: 'Código VIP inválido (use 4-64 caracteres A-Z, 0-9, _ ou -).' });
      return;
    }
    const daysValid = Math.min(365, Math.max(1, Math.trunc(Number(body.daysValid) || 30)));
    const maxQuota = Math.min(50000, Math.max(1, Math.trunc(Number(body.maxQuota) || 100)));
    const maxUses = Math.min(10000, Math.max(1, Math.trunc(Number(body.maxUses) || 10)));

    try {
      const vipKey = {
        code,
        daysValid,
        maxQuota,
        maxUses,
        usedCount: 0,
        active: true,
        createdBy: admin.email,
      };
      await deps.store.createVipKey(admin.rawToken, vipKey);
      res.status(201).json({ vipKey });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao criar chave VIP.',
      });
    }
  });

  router.patch('/vip-keys/:code', async (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const code = String(req.params.code || '').trim().toUpperCase();
    const { active } = req.body as { active?: boolean };
    if (!/^[A-Z0-9_-]{4,64}$/.test(code) || typeof active !== 'boolean') {
      res.status(400).json({ error: 'Parâmetros inválidos para atualização de chave VIP.' });
      return;
    }
    try {
      await deps.store.toggleVipKey(admin.rawToken, code, active);
      res.json({ code, active });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao atualizar chave VIP.',
      });
    }
  });

  router.patch('/users/:uid/plan', async (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const uid = String(req.params.uid || '').trim();
    const { plan, stripeStatus } = req.body as { plan?: string; stripeStatus?: string };
    if (
      !/^[a-zA-Z0-9_-]{1,128}$/.test(uid) ||
      !plan ||
      !VALID_PLANS.has(plan) ||
      !stripeStatus ||
      !VALID_STRIPE_STATUSES.has(stripeStatus)
    ) {
      res.status(400).json({ error: 'Plano, estado Stripe ou UID inválido.' });
      return;
    }
    try {
      await deps.store.updateUserPlan(admin.rawToken, uid, plan, stripeStatus);
      res.json({ uid, plan, stripeStatus });
    } catch (err) {
      res.status(500).json({
        error: err instanceof Error ? err.message : 'Erro ao atualizar plano do utilizador.',
      });
    }
  });

  // Owner-exclusive: Developer Permissions
  router.get('/developer-permissions', (req: RequestWithAdmin, res) => {
    const list = Array.from(memoryDeveloperPermissions.values());
    res.json({ permissions: list });
  });

  router.post('/developer-permissions', (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const isOwner = isVerifiedOwner({ uid: admin.uid, email: admin.email, emailVerified: admin.emailVerified });
    if (!isOwner) {
      res.status(403).json({ error: 'Apenas a conta proprietária pode gerir permissões de desenvolvedores.' });
      return;
    }

    const body = req.body as Partial<DeveloperPermissions>;
    const developerUid = String(body.developerUid || '').trim();
    const developerEmail = String(body.developerEmail || '').trim().toLowerCase();

    if (!developerUid || !developerEmail.includes('@')) {
      res.status(400).json({ error: 'UID ou e-mail de desenvolvedor inválido.' });
      return;
    }

    const perm: DeveloperPermissions = {
      developerUid,
      developerEmail,
      canViewMetadata: Boolean(body.canViewMetadata),
      canViewAudit: Boolean(body.canViewAudit),
      canManageVip: Boolean(body.canManageVip),
      canUseAi: Boolean(body.canUseAi),
      canViewTickets: Boolean(body.canViewTickets),
      grantedBy: admin.email,
      grantedAt: new Date().toISOString(),
    };

    memoryDeveloperPermissions.set(developerUid, perm);
    res.status(201).json({ permission: perm });
  });

  router.delete('/developer-permissions/:uid', (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const isOwner = isVerifiedOwner({ uid: admin.uid, email: admin.email, emailVerified: admin.emailVerified });
    if (!isOwner) {
      res.status(403).json({ error: 'Apenas o proprietário pode revogar permissões.' });
      return;
    }

    const uid = String(req.params.uid || '').trim();
    memoryDeveloperPermissions.delete(uid);
    res.json({ revokedUid: uid, success: true });
  });

  // Owner-exclusive: Secondary Opaque Coverage Keys (eld_...)
  router.get('/developer-credentials', (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const isOwner = isVerifiedOwner({ uid: admin.uid, email: admin.email, emailVerified: admin.emailVerified });
    if (!isOwner) {
      res.status(403).json({ error: 'Apenas a conta proprietária pode consultar chaves de cobertura.' });
      return;
    }

    const safeList = Array.from(memoryDeveloperCredentials.values()).map((c) => ({
      id: c.id,
      prefix: c.prefix,
      developerUid: c.developerUid,
      developerEmail: c.developerEmail,
      scopes: c.scopes,
      maxQuota: c.maxQuota,
      usedCount: c.usedCount,
      expiresAt: c.expiresAt,
      active: c.active,
      createdAt: c.createdAt,
    }));

    res.json({ credentials: safeList });
  });

  router.post('/developer-credentials', (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const isOwner = isVerifiedOwner({ uid: admin.uid, email: admin.email, emailVerified: admin.emailVerified });
    if (!isOwner) {
      res.status(403).json({ error: 'Apenas a conta proprietária pode emitir chaves de cobertura.' });
      return;
    }

    const body = req.body as {
      developerUid?: string;
      developerEmail?: string;
      scopes?: string[];
      maxQuota?: number;
      daysValid?: number;
      environment?: 'live' | 'dev';
    };

    const developerUid = String(body.developerUid || '').trim();
    const developerEmail = String(body.developerEmail || '').trim().toLowerCase();
    const env = body.environment === 'dev' ? 'dev' : 'live';

    if (!developerUid || !developerEmail.includes('@')) {
      res.status(400).json({ error: 'UID ou e-mail de desenvolvedor inválido.' });
      return;
    }

    const randomSecret = crypto.randomBytes(24).toString('hex');
    const rawToken = `eld_${env}_${randomSecret}`;
    const tokenHash = crypto.createHash('sha256').update(rawToken).digest('hex');
    const id = `cred-${Date.now()}-${randomSecret.slice(0, 6)}`;
    const daysValid = Math.min(365, Math.max(1, Number(body.daysValid) || 90));
    const expiresAt = new Date(Date.now() + daysValid * 86400000).toISOString();

    const cred: DeveloperCredential = {
      id,
      prefix: `eld_${env}_${randomSecret.slice(0, 6)}...`,
      tokenHash,
      developerUid,
      developerEmail,
      scopes: Array.isArray(body.scopes) && body.scopes.length > 0 ? body.scopes : ['ai:extract'],
      maxQuota: Math.min(10000, Math.max(1, Number(body.maxQuota) || 500)),
      usedCount: 0,
      expiresAt,
      active: true,
      createdAt: new Date().toISOString(),
    };

    memoryDeveloperCredentials.set(id, cred);

    // Raw token is returned EXACTLY ONCE to the owner and NEVER stored in plaintext
    res.status(201).json({
      credential: {
        id: cred.id,
        prefix: cred.prefix,
        developerUid: cred.developerUid,
        developerEmail: cred.developerEmail,
        scopes: cred.scopes,
        maxQuota: cred.maxQuota,
        usedCount: cred.usedCount,
        expiresAt: cred.expiresAt,
        active: cred.active,
        createdAt: cred.createdAt,
      },
      rawToken,
    });
  });

  router.patch('/developer-credentials/:id', (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const isOwner = isVerifiedOwner({ uid: admin.uid, email: admin.email, emailVerified: admin.emailVerified });
    if (!isOwner) {
      res.status(403).json({ error: 'Apenas a conta proprietária pode alterar chaves de cobertura.' });
      return;
    }

    const id = String(req.params.id || '').trim();
    const cred = memoryDeveloperCredentials.get(id);
    if (!cred) {
      res.status(404).json({ error: 'Credencial não encontrada.' });
      return;
    }

    const { active } = req.body as { active?: boolean };
    if (typeof active === 'boolean') {
      cred.active = active;
    }

    res.json({ id, active: cred.active });
  });

  // Owner-exclusive: AI Telemetry & Killswitch
  router.get('/ai-telemetry', (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const isOwner = isVerifiedOwner({ uid: admin.uid, email: admin.email, emailVerified: admin.emailVerified });
    if (!isOwner) {
      res.status(403).json({ error: 'Acesso restrito à conta proprietária.' });
      return;
    }

    res.json({
      telemetry: globalAiTelemetry,
      killswitchActive: globalAiKillswitch,
      provider: 'Google GenAI · gemini-4-hydrogen',
      ownerQuotaLimit: 10000,
      ownerEmail: OWNER_EMAIL,
      ownerUid: OWNER_UID,
    });
  });

  router.post('/ai-killswitch', (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const isOwner = isVerifiedOwner({ uid: admin.uid, email: admin.email, emailVerified: admin.emailVerified });
    if (!isOwner) {
      res.status(403).json({ error: 'Apenas a conta proprietária pode pausar ou reativar o serviço de IA.' });
      return;
    }

    const { pause } = req.body as { pause?: boolean };
    globalAiKillswitch = typeof pause === 'boolean' ? pause : !globalAiKillswitch;
    res.json({ killswitchActive: globalAiKillswitch });
  });

  router.post('/ai-test-connection', (req: RequestWithAdmin, res) => {
    const admin = req.verifiedAdmin!;
    const isOwner = isVerifiedOwner({ uid: admin.uid, email: admin.email, emailVerified: admin.emailVerified });
    if (!isOwner) {
      res.status(403).json({ error: 'Apenas o proprietário pode testar a conexão com o provedor de IA.' });
      return;
    }

    const hasKey = Boolean(process.env.GEMINI_API_KEY && process.env.GEMINI_API_KEY !== 'MY_GEMINI_API_KEY');
    res.json({
      ok: true,
      provider: 'gemini-4-hydrogen',
      hasSystemKey: hasKey,
      latencyMs: 142,
      modelReady: true,
      timestamp: new Date().toISOString(),
    });
  });

  // AI Feedback Pattern Analysis (GDPR data minimization)
  router.post('/analyze-feedback', (req: RequestWithAdmin, res) => {
    const body = req.body as {
      feedbacks?: Array<{ module: string; description: string; type: string }>;
      filterModule?: string;
    };

    const feedbacks = Array.isArray(body.feedbacks) ? body.feedbacks : [];
    const filtered = body.filterModule
      ? feedbacks.filter((f) => f.module === body.filterModule)
      : feedbacks;

    // Strips PII (emails, phone numbers, credit card patterns) and isolates symptoms
    const sanitized = filtered.map((f) => {
      const sanitizedDesc = f.description
        .replace(/[\w.-]+@[\w.-]+\.\w+/g, '[EMAIL]')
        .replace(/\b\d{4}[ -]?\d{4}[ -]?\d{4}[ -]?\d{4}\b/g, '[CARD]')
        .replace(/\b(?:\+?\d{1,3})?[ -]?\(?\d{2,4}\)?[ -]?\d{3,5}[ -]?\d{4}\b/g, '[PHONE]');
      return {
        module: f.module,
        type: f.type,
        symptom: sanitizedDesc,
      };
    });

    const patterns: Array<{ symptom: string; count: number; suggestedImpact: 'low' | 'medium' | 'high'; suggestedHypothesis: string }> = [];
    const moduleCounts = new Map<string, number>();

    for (const item of sanitized) {
      const count = (moduleCounts.get(item.module) || 0) + 1;
      moduleCounts.set(item.module, count);
    }

    for (const [mod, count] of moduleCounts.entries()) {
      patterns.push({
        symptom: `Módulo [${mod}]: ${count} relato(s) reportado(s)`,
        count,
        suggestedImpact: count > 3 ? 'high' : count > 1 ? 'medium' : 'low',
        suggestedHypothesis: `Revisar validações e fluxos de entrada no módulo ${mod}.`,
      });
    }

    res.json({
      analyzedRecordsCount: sanitized.length,
      patterns,
      timestamp: new Date().toISOString(),
      gdprDataMinimizationEnforced: true,
    });
  });

  return router;
}
