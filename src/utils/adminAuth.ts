export interface AdminTokenIdentity {
  uid: string;
  email?: string | null;
  emailVerified: boolean;
  claims?: Record<string, unknown> | null;
}

export type AdminValidationResult =
  | { ok: true; uid: string; email: string }
  | { ok: false; status: 401 | 403; reason: string };

/**
 * Verifies that an authenticated Firebase identity satisfies ALL three admin requirements:
 * 1) Verified email (`email_verified === true`)
 * 2) Custom claim `admin: true`
 * 3) Strict match with configured `ADMIN_EMAIL`
 */
export function validateAdminIdentity(
  identity: AdminTokenIdentity | null | undefined,
  configuredAdminEmail: string | undefined | null,
): AdminValidationResult {
  if (!identity || !identity.uid) {
    return { ok: false, status: 401, reason: 'Token Firebase ausente ou inválido.' };
  }

  const normalizedAdminEmail = (configuredAdminEmail || '').trim().toLowerCase();
  if (!normalizedAdminEmail) {
    return { ok: false, status: 403, reason: 'ADMIN_EMAIL não configurado no servidor.' };
  }

  if (!identity.emailVerified) {
    return { ok: false, status: 403, reason: 'E-mail do administrador não verificado.' };
  }

  if (identity.claims?.admin !== true) {
    return { ok: false, status: 403, reason: 'Custom claim admin: true ausente no token Firebase.' };
  }

  const normalizedTokenEmail = (identity.email || '').trim().toLowerCase();
  if (!normalizedTokenEmail || normalizedTokenEmail !== normalizedAdminEmail) {
    return { ok: false, status: 403, reason: 'E-mail autenticado diverge do ADMIN_EMAIL configurado.' };
  }

  return {
    ok: true,
    uid: identity.uid,
    email: normalizedTokenEmail,
  };
}

/**
 * Merges or removes the `admin` custom claim while preserving all other custom claims.
 */
export function buildAdminCustomClaims(
  existingClaims: Record<string, unknown> | undefined | null,
  grant: boolean,
): Record<string, unknown> {
  const preserved: Record<string, unknown> = existingClaims ? { ...existingClaims } : {};
  if (grant) {
    preserved.admin = true;
  } else {
    delete preserved.admin;
  }
  return preserved;
}

/**
 * Projects ONLY GDPR-compliant operational metadata for /admin.
 * Never returns private invoice content, bank transactions, or inventory items.
 */
export function projectAdminUserMetadata(raw: Record<string, unknown>): Record<string, unknown> {
  return {
    uid: typeof raw.uid === 'string' ? raw.uid : '',
    email: typeof raw.email === 'string' ? raw.email : '',
    displayName: typeof raw.displayName === 'string' ? raw.displayName : '',
    plan: typeof raw.plan === 'string' ? raw.plan : 'free',
    stripeStatus: typeof raw.stripeStatus === 'string' ? raw.stripeStatus : 'none',
    monthlyInvoicesUsed: Number(raw.monthlyInvoicesUsed || 0),
    usageMonth: typeof raw.usageMonth === 'string' ? raw.usageMonth : '',
    vipCode: typeof raw.vipCode === 'string' ? raw.vipCode : undefined,
    vipExpiresAt: typeof raw.vipExpiresAt === 'string' ? raw.vipExpiresAt : undefined,
    vipQuotaLimit: typeof raw.vipQuotaLimit === 'number' ? raw.vipQuotaLimit : undefined,
    gdprConsent: Boolean(raw.gdprConsent),
    gdprConsentAt: typeof raw.gdprConsentAt === 'string' ? raw.gdprConsentAt : '',
    preferredCurrency: typeof raw.preferredCurrency === 'string' ? raw.preferredCurrency : 'EUR',
    preferredLanguage: typeof raw.preferredLanguage === 'string' ? raw.preferredLanguage : 'pt',
  };
}

/**
 * Determines whether client UI may display the /admin navigation entry.
 * Demo sessions, unverified emails, mismatched emails, or missing claim/server verification always return false.
 */
export function canDisplayAdminUi(params: {
  isDemoSession: boolean;
  emailVerified?: boolean;
  email?: string | null;
  claims?: Record<string, unknown> | null;
  serverAuthorized: boolean;
  configuredAdminEmail: string;
}): boolean {
  if (params.isDemoSession) return false;
  if (!params.serverAuthorized) return false;
  const check = validateAdminIdentity(
    {
      uid: 'client-check',
      email: params.email,
      emailVerified: Boolean(params.emailVerified),
      claims: params.claims,
    },
    params.configuredAdminEmail,
  );
  return check.ok;
}

export const OWNER_EMAIL = 'micheldasilvaapp@gmail.com';
export const OWNER_UID = 'XBTtKwB4eBVMloFhVVR7zGxdIXf1';

export function isVerifiedOwner(identity: {
  uid?: string | null;
  email?: string | null;
  emailVerified?: boolean;
} | null | undefined): boolean {
  if (!identity || !identity.uid) return false;
  const normEmail = (identity.email || '').trim().toLowerCase();
  return (
    identity.uid === OWNER_UID &&
    normEmail === OWNER_EMAIL &&
    identity.emailVerified === true
  );
}

export interface DeveloperPermissions {
  developerUid: string;
  developerEmail: string;
  canViewMetadata: boolean;
  canViewAudit: boolean;
  canManageVip: boolean;
  canUseAi: boolean;
  canViewTickets: boolean;
  grantedBy: string;
  grantedAt: string;
}

export interface DeveloperCredential {
  id: string;
  prefix: string;
  tokenHash: string;
  developerUid: string;
  developerEmail: string;
  scopes: string[];
  maxQuota: number;
  usedCount: number;
  expiresAt: string;
  active: boolean;
  createdAt: string;
}

