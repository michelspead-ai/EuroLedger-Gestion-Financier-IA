import type { AppMode, PlanId, StripeStatus } from '../src/types.ts';
import { checkQuotaEligibility, getCurrentYearMonth } from '../src/utils/finance.ts';
import { isVerifiedOwner } from '../src/utils/adminAuth.ts';

export interface ModeValidationResult {
  valid: boolean;
  appMode: AppMode;
  errors: string[];
  stripeEnabled: boolean;
}

export function validateModeConfiguration(params: {
  appMode: AppMode;
  stripeSecretKey?: string;
  stripeWebhookSecret?: string;
  adminEmail?: string;
}): ModeValidationResult {
  const errors: string[] = [];
  const key = (params.stripeSecretKey || '').trim();
  const whSecret = (params.stripeWebhookSecret || '').trim();
  const adminEmail = (params.adminEmail || '').trim();

  if (!adminEmail || !adminEmail.includes('@')) {
    errors.push('ADMIN_EMAIL deve ser um endereço de e-mail válido.');
  }

  if (params.appMode === 'demo') {
    if (key.startsWith('sk_live_')) {
      errors.push('Proibido usar chave Stripe live (sk_live_) quando APP_MODE=demo.');
    }
    return {
      valid: errors.length === 0,
      appMode: 'demo',
      errors,
      stripeEnabled: Boolean(key && key.startsWith('sk_test_')),
    };
  }

  // production mode checks
  if (!key) {
    errors.push('APP_MODE=production exige STRIPE_SECRET_KEY (sk_live_...).');
  } else if (!key.startsWith('sk_live_')) {
    errors.push('APP_MODE=production rejeita chaves de teste; use sk_live_...');
  }
  if (!whSecret) {
    errors.push('APP_MODE=production exige STRIPE_WEBHOOK_SECRET (whsec_...).');
  }

  return {
    valid: errors.length === 0,
    appMode: 'production',
    errors,
    stripeEnabled: Boolean(key && key.startsWith('sk_live_') && whSecret),
  };
}

export interface ServerUserQuotaRecord {
  uid: string;
  email: string;
  plan: PlanId;
  stripeStatus: StripeStatus;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  monthlyInvoicesUsed: number;
  usageMonth: string;
  goldOverageCapEur?: number;
  vipCode?: string;
  vipExpiresAt?: string;
  vipQuotaLimit?: number;
  updateTime?: string;
}

export interface QuotaStoreAdapter {
  getUserProfile(uid: string, idToken: string): Promise<ServerUserQuotaRecord | null>;
  reserveMonthlySlot(params: {
    uid: string;
    idToken: string;
    usageMonth: string;
    nextCount: number;
    expectedUpdateTime?: string;
  }): Promise<boolean>; // false on optimistic concurrency conflict
}

export class QuotaHttpError extends Error {
  status: number;
  constructor(status: number, message: string) {
    super(message);
    this.status = status;
  }
}

export interface ReservedAiSlot {
  mode: 'system' | 'byok' | 'vip';
  slotNumber: number;
  usageMonth: string;
  isOverage: boolean;
  meteredIdempotencyKey?: string;
  apiKeyOrigin: 'byok' | 'server';
}

export async function reserveAiQuota(params: {
  store: QuotaStoreAdapter;
  uid: string;
  idToken: string;
  appMode: AppMode;
  hasByokKey: boolean;
  isAdmin?: boolean;
  now?: Date;
  maxRetries?: number;
}): Promise<ReservedAiSlot> {
  const now = params.now || new Date();
  const nowIso = now.toISOString();
  const currentMonth = getCurrentYearMonth(now);
  const maxRetries = params.maxRetries ?? 4;
  const enforceActiveBilling = params.appMode === 'production';

  for (let attempt = 0; attempt < maxRetries; attempt++) {
    const profile = await params.store.getUserProfile(params.uid, params.idToken);
    if (!profile) {
      throw new QuotaHttpError(403, 'Perfil de utilizador não encontrado no Firestore.');
    }

    const isOwnerOrAdmin =
      Boolean(params.isAdmin) ||
      isVerifiedOwner({ uid: profile.uid, email: profile.email, emailVerified: true });
    const eligibility = checkQuotaEligibility(
      profile,
      currentMonth,
      nowIso,
      params.hasByokKey,
      enforceActiveBilling,
      isOwnerOrAdmin,
    );

    if (!eligibility.allowed || eligibility.mode === 'blocked') {
      const isBillingOrByok =
        profile.plan === 'free' ||
        (enforceActiveBilling &&
          profile.stripeStatus !== 'active' &&
          profile.stripeStatus !== 'trialing' &&
          eligibility.mode === 'blocked');
      const status =
        isBillingOrByok &&
        !eligibility.reason?.includes('Limite mensal') &&
        !eligibility.reason?.includes('Trava') &&
        !eligibility.reason?.includes('Cota')
          ? 402
          : 429;
      throw new QuotaHttpError(status, eligibility.reason || 'Cota mensal esgotada.');
    }

    if (eligibility.mode === 'byok') {
      return {
        mode: 'byok',
        slotNumber: eligibility.used,
        usageMonth: currentMonth,
        isOverage: false,
        apiKeyOrigin: 'byok',
      };
    }

    const nextCount = eligibility.used + 1;
    const reserved = await params.store.reserveMonthlySlot({
      uid: params.uid,
      idToken: params.idToken,
      usageMonth: currentMonth,
      nextCount,
      expectedUpdateTime: profile.updateTime,
    });

    if (reserved) {
      return {
        mode: eligibility.mode,
        slotNumber: nextCount,
        usageMonth: currentMonth,
        isOverage: eligibility.isOverage,
        meteredIdempotencyKey: eligibility.isOverage
          ? `euroledger-overage-${params.uid}-${currentMonth}-${nextCount}`
          : undefined,
        apiKeyOrigin: 'server',
      };
    }
  }

  throw new QuotaHttpError(409, 'Concorrência elevada na reserva de cota. Tente novamente.');
}

export interface StripeWebhookLikeEvent {
  id: string;
  type: string;
  data: {
    object: Record<string, unknown>;
  };
}

export interface BillingStoreAdapter {
  hasProcessedStripeEvent(eventId: string): Promise<boolean>;
  markStripeEventProcessed(eventId: string, eventType: string): Promise<void>;
  findUidByStripeCustomerId(customerId: string): Promise<string | null>;
  updateUserEntitlement(params: {
    uid: string;
    plan?: PlanId;
    stripeStatus: StripeStatus;
    stripeCustomerId?: string;
    stripeSubscriptionId?: string;
  }): Promise<void>;
}

export interface WebhookProcessResult {
  received: true;
  eventId: string;
  eventType: string;
  alreadyProcessed: boolean;
  updatedUid?: string;
  newPlan?: PlanId;
  newStatus?: StripeStatus;
}

function mapStripeSubStatus(raw: unknown): StripeStatus {
  const s = String(raw || '').toLowerCase();
  if (s === 'active') return 'active';
  if (s === 'trialing') return 'trialing';
  if (s === 'past_due' || s === 'unpaid' || s === 'incomplete') return 'past_due';
  if (s === 'canceled' || s === 'incomplete_expired') return 'canceled';
  return 'none';
}

function parsePlanId(raw: unknown): PlanId | undefined {
  const s = String(raw || '').toLowerCase();
  if (s === 'pro' || s === 'business' || s === 'gold' || s === 'free') return s;
  return undefined;
}

export async function processStripeWebhookEvent(
  event: StripeWebhookLikeEvent,
  store: BillingStoreAdapter,
): Promise<WebhookProcessResult> {
  if (!event.id || !event.type) {
    throw new Error('Stripe webhook event inválido.');
  }

  const already = await store.hasProcessedStripeEvent(event.id);
  if (already) {
    return {
      received: true,
      eventId: event.id,
      eventType: event.type,
      alreadyProcessed: true,
    };
  }

  const obj = event.data?.object || {};
  const metadata = (obj.metadata as Record<string, unknown> | undefined) || {};
  let updatedUid: string | undefined;
  let newPlan: PlanId | undefined;
  let newStatus: StripeStatus | undefined;

  if (event.type === 'checkout.session.completed') {
    const uid =
      (typeof obj.client_reference_id === 'string' && obj.client_reference_id) ||
      (typeof metadata.uid === 'string' && metadata.uid) ||
      undefined;
    const planId = parsePlanId(metadata.planId);
    const paymentStatus = String(obj.payment_status || '').toLowerCase();
    const customerId = typeof obj.customer === 'string' ? obj.customer : undefined;
    const subscriptionId = typeof obj.subscription === 'string' ? obj.subscription : undefined;

    if (uid && (paymentStatus === 'paid' || paymentStatus === 'no_payment_required')) {
      newPlan = planId || 'pro';
      newStatus = 'active';
      updatedUid = uid;
      await store.updateUserEntitlement({
        uid,
        plan: newPlan,
        stripeStatus: newStatus,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
      });
    }
  } else if (
    event.type === 'customer.subscription.created' ||
    event.type === 'customer.subscription.updated'
  ) {
    const customerId = typeof obj.customer === 'string' ? obj.customer : undefined;
    const subscriptionId = typeof obj.id === 'string' ? obj.id : undefined;
    const uid =
      (typeof metadata.uid === 'string' && metadata.uid) ||
      (customerId ? await store.findUidByStripeCustomerId(customerId) : null) ||
      undefined;
    if (uid) {
      newPlan = parsePlanId(metadata.planId);
      newStatus = mapStripeSubStatus(obj.status);
      updatedUid = uid;
      await store.updateUserEntitlement({
        uid,
        plan: newPlan,
        stripeStatus: newStatus,
        stripeCustomerId: customerId,
        stripeSubscriptionId: subscriptionId,
      });
    }
  } else if (event.type === 'customer.subscription.deleted') {
    const customerId = typeof obj.customer === 'string' ? obj.customer : undefined;
    const uid =
      (typeof metadata.uid === 'string' && metadata.uid) ||
      (customerId ? await store.findUidByStripeCustomerId(customerId) : null) ||
      undefined;
    if (uid) {
      newPlan = 'free';
      newStatus = 'canceled';
      updatedUid = uid;
      await store.updateUserEntitlement({
        uid,
        plan: newPlan,
        stripeStatus: newStatus,
        stripeCustomerId: customerId,
      });
    }
  } else if (event.type === 'invoice.payment_failed') {
    const customerId = typeof obj.customer === 'string' ? obj.customer : undefined;
    const uid = customerId ? await store.findUidByStripeCustomerId(customerId) : null;
    if (uid) {
      newStatus = 'past_due';
      updatedUid = uid;
      await store.updateUserEntitlement({
        uid,
        stripeStatus: newStatus,
        stripeCustomerId: customerId,
      });
    }
  } else if (event.type === 'invoice.paid') {
    const customerId = typeof obj.customer === 'string' ? obj.customer : undefined;
    const uid = customerId ? await store.findUidByStripeCustomerId(customerId) : null;
    if (uid) {
      newStatus = 'active';
      updatedUid = uid;
      await store.updateUserEntitlement({
        uid,
        stripeStatus: newStatus,
        stripeCustomerId: customerId,
      });
    }
  }

  await store.markStripeEventProcessed(event.id, event.type);

  return {
    received: true,
    eventId: event.id,
    eventType: event.type,
    alreadyProcessed: false,
    updatedUid,
    newPlan,
    newStatus,
  };
}
