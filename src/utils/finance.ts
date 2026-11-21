import type {
  BankTransaction,
  Branch,
  CashFlowForecastItem,
  CashFlowForecastSummary,
  CostCenterSummary,
  CsvMappingConfig,
  CurrencyCode,
  InventoryItem,
  InventoryMonthlyLedgerEntry,
  InventoryTransfer,
  Invoice,
  InvoiceLineItem,
  MonthlyClosing,
  PeriodFilter,
  PlanConfig,
  PlanId,
  PurchaseOrder,
  SushiChannel,
  UserProfile,
} from '../types';
import type { SushiRecipe } from '../lib/demoData';

export const ECB_RATES_TO_EUR: Record<CurrencyCode, number> = {
  EUR: 1,
  USD: 1.08,
  GBP: 0.84,
  BRL: 6.15,
};

export const ECB_RATES_METADATA = {
  source: 'ECB / BCE Euro Reference Rates',
  date: '2026-11-17',
} as const;

export const MAX_INVOICE_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MiB
export const ALLOWED_INVOICE_MIME_TYPES = [
  'application/pdf',
  'image/png',
  'image/jpeg',
  'image/jpg',
  'image/webp',
] as const;

export function validateInvoiceUpload(params: {
  sizeBytes: number;
  mimeType: string;
  filename: string;
}): { ok: true } | { ok: false; reason: string } {
  if (params.sizeBytes <= 0) {
    return { ok: false, reason: 'Arquivo vazio.' };
  }
  if (params.sizeBytes > MAX_INVOICE_UPLOAD_BYTES) {
    return {
      ok: false,
      reason: `Arquivo excede o limite máximo de ${Math.round(MAX_INVOICE_UPLOAD_BYTES / (1024 * 1024))} MB.`,
    };
  }
  const lowerName = params.filename.toLowerCase();
  const mime = (params.mimeType || '').toLowerCase();
  const mimeOk = ALLOWED_INVOICE_MIME_TYPES.includes(
    mime as (typeof ALLOWED_INVOICE_MIME_TYPES)[number],
  );
  const extOk = /\.(pdf|png|jpe?g|webp)$/i.test(lowerName);
  if (!mimeOk && !extOk) {
    return {
      ok: false,
      reason: 'Formato não suportado. Envie apenas PDF, PNG, JPG ou WEBP.',
    };
  }
  return { ok: true };
}

export const PLAN_CONFIGS: Record<PlanId, PlanConfig> = {
  free: {
    id: 'free',
    name: 'Gratuito',
    audience: 'Para freelancers e uso nativo',
    priceEur: 0,
    monthlyLimit: 0,
    overageUnitEur: 0,
    hardBlocked: true,
    requiresByok: true,
  },
  pro: {
    id: 'pro',
    name: 'Pro',
    audience: 'Para PMEs e equipas em crescimento',
    priceEur: 9.9,
    monthlyLimit: 300,
    overageUnitEur: 0,
    hardBlocked: true,
    requiresByok: false,
  },
  business: {
    id: 'business',
    name: 'Business',
    audience: 'Para operações multi-moeda escaláveis',
    priceEur: 24.9,
    monthlyLimit: 1000,
    overageUnitEur: 0,
    hardBlocked: true,
    requiresByok: false,
  },
  gold: {
    id: 'gold',
    name: 'Gold',
    audience: 'Para alto volume e gabinetes contábeis',
    priceEur: 49.9,
    monthlyLimit: 2500,
    overageUnitEur: 0.03,
    hardBlocked: false,
    requiresByok: false,
  },
};

export function convertCurrency(
  amount: number,
  from: CurrencyCode,
  to: CurrencyCode,
  rates: Record<CurrencyCode, number> = ECB_RATES_TO_EUR,
): number {
  if (!Number.isFinite(amount)) return 0;
  if (from === to) return Number(amount.toFixed(2));
  const eurAmount = amount / (rates[from] || 1);
  return Number((eurAmount * (rates[to] || 1)).toFixed(2));
}

export function formatMoney(
  amount: number,
  currency: CurrencyCode = 'EUR',
  locale = 'pt-PT',
): string {
  return new Intl.NumberFormat(locale, {
    style: 'currency',
    currency,
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(Number.isFinite(amount) ? amount : 0);
}

export function getCurrentYearMonth(date: Date = new Date()): string {
  const y = date.getUTCFullYear();
  const m = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
}

export interface QuotaCheckResult {
  allowed: boolean;
  mode: 'system' | 'byok' | 'vip' | 'blocked';
  reason?: string;
  used: number;
  limit: number;
  remaining: number;
  isOverage: boolean;
  estimatedOverageEur: number;
}

export function checkQuotaEligibility(
  profile: Pick<
    UserProfile,
    'plan' | 'stripeStatus' | 'monthlyInvoicesUsed' | 'usageMonth' | 'goldOverageCapEur' | 'vipCode' | 'vipExpiresAt' | 'vipQuotaLimit'
  >,
  currentMonth: string,
  nowIso: string,
  hasByokKey: boolean,
  enforceActiveBilling = false,
  isOwner = false,
): QuotaCheckResult {
  const used = profile.usageMonth === currentMonth ? Math.max(0, profile.monthlyInvoicesUsed) : 0;

  // 0. Explicit Owner AI Access (Bypasses BYOK warning on Free plan with dedicated server quota)
  if (isOwner) {
    const ownerLimit = 10000;
    return {
      allowed: true,
      mode: 'system',
      used,
      limit: ownerLimit,
      remaining: Math.max(0, ownerLimit - used),
      isOverage: false,
      estimatedOverageEur: 0,
    };
  }

  // 1. Check active VIP/Demo override
  if (
    profile.stripeStatus === 'vip_override' &&
    profile.vipCode &&
    profile.vipExpiresAt &&
    profile.vipQuotaLimit &&
    profile.vipQuotaLimit > 0
  ) {
    if (profile.vipExpiresAt <= nowIso) {
      return {
        allowed: false,
        mode: 'blocked',
        reason: 'Chave Demo/VIP expirada. Renove ou assine um plano para continuar usando a IA do sistema.',
        used,
        limit: profile.vipQuotaLimit,
        remaining: 0,
        isOverage: false,
        estimatedOverageEur: 0,
      };
    }
    if (used >= profile.vipQuotaLimit) {
      return {
        allowed: false,
        mode: 'blocked',
        reason: `Cota da Chave Demo/VIP (${profile.vipQuotaLimit} faturas) atingida.`,
        used,
        limit: profile.vipQuotaLimit,
        remaining: 0,
        isOverage: false,
        estimatedOverageEur: 0,
      };
    }
    return {
      allowed: true,
      mode: 'vip',
      used,
      limit: profile.vipQuotaLimit,
      remaining: profile.vipQuotaLimit - used,
      isOverage: false,
      estimatedOverageEur: 0,
    };
  }

  const planCfg = PLAN_CONFIGS[profile.plan] ?? PLAN_CONFIGS.free;

  // 2. Free Plan -> BYOK required for AI
  if (planCfg.id === 'free') {
    if (!hasByokKey) {
      return {
        allowed: false,
        mode: 'blocked',
        reason: 'Plano Gratuito requer sua chave Gemini API (BYOK) configurada na sessão ou assinatura Pro/Business/Gold.',
        used,
        limit: 0,
        remaining: 0,
        isOverage: false,
        estimatedOverageEur: 0,
      };
    }
    return {
      allowed: true,
      mode: 'byok',
      used,
      limit: 0,
      remaining: Infinity,
      isOverage: false,
      estimatedOverageEur: 0,
    };
  }

  // Confirmed Stripe status check when billing enforcement is active (production)
  if (
    enforceActiveBilling &&
    profile.stripeStatus !== 'active' &&
    profile.stripeStatus !== 'trialing'
  ) {
    return {
      allowed: false,
      mode: 'blocked',
      reason: `Assinatura Stripe (${profile.stripeStatus}) não está ativa/confirmada para o plano ${planCfg.name}.`,
      used,
      limit: planCfg.monthlyLimit,
      remaining: 0,
      isOverage: false,
      estimatedOverageEur: 0,
    };
  }

  // 3. Pro & Business -> Hard ceiling
  if (planCfg.hardBlocked) {
    if (used >= planCfg.monthlyLimit) {
      return {
        allowed: false,
        mode: 'blocked',
        reason: `Limite mensal de ${planCfg.monthlyLimit} faturas do plano ${planCfg.name} atingido. Faça upgrade para continuar.`,
        used,
        limit: planCfg.monthlyLimit,
        remaining: 0,
        isOverage: false,
        estimatedOverageEur: 0,
      };
    }
    return {
      allowed: true,
      mode: 'system',
      used,
      limit: planCfg.monthlyLimit,
      remaining: planCfg.monthlyLimit - used,
      isOverage: false,
      estimatedOverageEur: 0,
    };
  }

  // 4. Gold -> 2,500 included + 0,03 €/extra with optional customer cap
  const overageCount = Math.max(0, used - planCfg.monthlyLimit);
  const currentOverageEur = Number((overageCount * planCfg.overageUnitEur).toFixed(2));
  if (used >= planCfg.monthlyLimit) {
    const nextOverageEur = Number(((overageCount + 1) * planCfg.overageUnitEur).toFixed(2));
    if (
      typeof profile.goldOverageCapEur === 'number' &&
      profile.goldOverageCapEur >= 0 &&
      nextOverageEur > profile.goldOverageCapEur
    ) {
      return {
        allowed: false,
        mode: 'blocked',
        reason: `Trava de segurança Gold atingida (${formatMoney(profile.goldOverageCapEur, 'EUR')}). Ajuste seu teto opcional nas configurações.`,
        used,
        limit: planCfg.monthlyLimit,
        remaining: 0,
        isOverage: true,
        estimatedOverageEur: currentOverageEur,
      };
    }
    return {
      allowed: true,
      mode: 'system',
      used,
      limit: planCfg.monthlyLimit,
      remaining: 0,
      isOverage: true,
      estimatedOverageEur: nextOverageEur,
    };
  }

  return {
    allowed: true,
    mode: 'system',
    used,
    limit: planCfg.monthlyLimit,
    remaining: planCfg.monthlyLimit - used,
    isOverage: false,
    estimatedOverageEur: 0,
  };
}

export function normalizeTextKey(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]/g, '');
}

export interface DuplicateCheckResult {
  isDuplicate: boolean;
  reason?:
    | 'sha256_match'
    | 'email_message_match'
    | 'invoice_number_vendor_match'
    | 'amount_date_vendor_match';
  matchedInvoice?: Invoice;
}

export function formatEmailSyncRefTag(provider: string, messageId: string): string {
  const cleanProvider = (provider || 'email').toLowerCase().replace(/[^a-z0-9_-]/g, '');
  const cleanId = (messageId || '').trim().replace(/\s+/g, '_').slice(0, 96);
  return `[ref:${cleanProvider}:${cleanId}]`;
}

export function isEmailMessageAlreadySynced(
  provider: string,
  messageId: string,
  invoices: Invoice[],
): boolean {
  if (!messageId) return false;
  const tag = formatEmailSyncRefTag(provider, messageId);
  return invoices.some(
    (inv) =>
      (inv.itemsSummary && inv.itemsSummary.includes(tag)) ||
      (inv.invoiceNumber && inv.invoiceNumber === messageId.slice(0, 80)),
  );
}

export function detectDuplicateInvoice(
  candidate: {
    vendor: string;
    invoiceNumber: string;
    issueDate: string;
    totalAmount: number;
    sha256Hash: string;
    emailRefTag?: string;
  },
  existingInvoices: Invoice[],
): DuplicateCheckResult {
  const normVendor = normalizeTextKey(candidate.vendor);
  const normNumber = normalizeTextKey(candidate.invoiceNumber);

  for (const inv of existingInvoices) {
    if (candidate.sha256Hash && inv.sha256Hash && candidate.sha256Hash === inv.sha256Hash) {
      return { isDuplicate: true, reason: 'sha256_match', matchedInvoice: inv };
    }
    if (candidate.emailRefTag && inv.itemsSummary && inv.itemsSummary.includes(candidate.emailRefTag)) {
      return { isDuplicate: true, reason: 'email_message_match', matchedInvoice: inv };
    }
    if (
      normNumber &&
      normVendor &&
      normalizeTextKey(inv.invoiceNumber) === normNumber &&
      normalizeTextKey(inv.vendor) === normVendor
    ) {
      return { isDuplicate: true, reason: 'invoice_number_vendor_match', matchedInvoice: inv };
    }
    if (
      normVendor &&
      normalizeTextKey(inv.vendor) === normVendor &&
      inv.issueDate === candidate.issueDate &&
      Math.abs(inv.totalAmount - candidate.totalAmount) < 0.01
    ) {
      return { isDuplicate: true, reason: 'amount_date_vendor_match', matchedInvoice: inv };
    }
  }
  return { isDuplicate: false };
}

function lastDayOfMonthIso(ym: string): string {
  const match = ym.match(/^(\d{4})-(\d{2})/);
  if (!match) return `${ym.slice(0, 7)}-28`;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  return `${match[1]}-${match[2]}-${String(lastDay).padStart(2, '0')}`;
}

export function resolvePeriodDateRange(
  period: PeriodFilter,
  referenceDate: Date = new Date(),
  customStart?: string,
  customEnd?: string,
): { startIso: string; endIso: string } {
  if (period === 'all') {
    return { startIso: '0000-01-01', endIso: '9999-12-31' };
  }

  const refIso = referenceDate.toISOString().slice(0, 10);
  if (period === 'custom') {
    return {
      startIso: customStart || '1970-01-01',
      endIso: customEnd || '9999-12-31',
    };
  }
  if (period === 'month') {
    const ym = (customStart || refIso).slice(0, 7);
    return {
      startIso: `${ym}-01`,
      endIso: lastDayOfMonthIso(ym),
    };
  }
  if (period === 'month_range') {
    const startYm = (customStart || refIso.slice(0, 7)).slice(0, 7);
    const endYm = (customEnd || startYm).slice(0, 7);
    const orderedStart = startYm <= endYm ? startYm : endYm;
    const orderedEnd = startYm <= endYm ? endYm : startYm;
    return {
      startIso: `${orderedStart}-01`,
      endIso: lastDayOfMonthIso(orderedEnd),
    };
  }
  if (period === 'year') {
    const yr = (customStart || String(referenceDate.getUTCFullYear())).slice(0, 4);
    return {
      startIso: `${yr}-01-01`,
      endIso: `${yr}-12-31`,
    };
  }
  if (period === 'ytd') {
    return {
      startIso: `${referenceDate.getUTCFullYear()}-01-01`,
      endIso: refIso,
    };
  }
  if (period === '12m') {
    const start = new Date(
      Date.UTC(referenceDate.getUTCFullYear(), referenceDate.getUTCMonth() - 11, 1),
    );
    return {
      startIso: start.toISOString().slice(0, 10),
      endIso: refIso,
    };
  }
  const days = period === '7d' || period === 'week' ? 7 : period === '30d' ? 30 : 90;
  const d = new Date(referenceDate.getTime() - days * 86400000);
  return {
    startIso: d.toISOString().slice(0, 10),
    endIso: refIso,
  };
}

export function filterInvoicesByPeriod(
  invoices: Invoice[],
  period: PeriodFilter,
  referenceDate: Date = new Date(),
  customStart?: string,
  customEnd?: string,
): Invoice[] {
  if (period === 'all') return invoices;
  const { startIso, endIso } = resolvePeriodDateRange(period, referenceDate, customStart, customEnd);
  return invoices.filter((inv) => inv.issueDate >= startIso && inv.issueDate <= endIso);
}

export interface DashboardMetrics {
  totalIncome: number;
  totalExpenses: number;
  netCashflow: number;
  totalTaxPaid: number;
  totalTaxCollected: number;
  pendingCount: number;
  reconciledCount: number;
  monthlySeries: Array<{ month: string; income: number; expense: number }>;
  categoryTotals: Array<{ category: string; amount: number }>;
  lowStockItems: InventoryItem[];
  expiringItems: InventoryItem[];
}

export function computeDashboardMetrics(
  invoices: Invoice[],
  inventory: InventoryItem[],
  displayCurrency: CurrencyCode,
  referenceDate: Date = new Date(),
): DashboardMetrics {
  let totalIncome = 0;
  let totalExpenses = 0;
  let totalTaxPaid = 0;
  let totalTaxCollected = 0;
  let pendingCount = 0;
  let reconciledCount = 0;

  const monthMap = new Map<string, { income: number; expense: number }>();
  const categoryMap = new Map<string, number>();

  for (const inv of invoices) {
    const convertedTotal = convertCurrency(inv.totalAmount, inv.currency, displayCurrency);
    const convertedTax = convertCurrency(inv.taxAmount, inv.currency, displayCurrency);
    const monthKey = inv.issueDate.slice(0, 7);

    const bucket = monthMap.get(monthKey) ?? { income: 0, expense: 0 };
    if (inv.type === 'income') {
      totalIncome += convertedTotal;
      totalTaxCollected += convertedTax;
      bucket.income = Number((bucket.income + convertedTotal).toFixed(2));
    } else {
      totalExpenses += convertedTotal;
      totalTaxPaid += convertedTax;
      bucket.expense = Number((bucket.expense + convertedTotal).toFixed(2));
      categoryMap.set(
        inv.category,
        Number(((categoryMap.get(inv.category) ?? 0) + convertedTotal).toFixed(2)),
      );
    }
    monthMap.set(monthKey, bucket);

    if (inv.status === 'pending') pendingCount += 1;
    if (inv.status === 'reconciled') reconciledCount += 1;
  }

  const monthlySeries = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12)
    .map(([month, v]) => ({ month, income: v.income, expense: v.expense }));

  const categoryTotals = Array.from(categoryMap.entries())
    .map(([category, amount]) => ({ category, amount }))
    .sort((a, b) => b.amount - a.amount)
    .slice(0, 6);

  const lowStockItems = inventory.filter((item) => item.quantity <= item.minStock);

  const thirtyDaysAhead = new Date(referenceDate.getTime() + 30 * 86400000)
    .toISOString()
    .slice(0, 10);
  const expiringItems = inventory.filter(
    (item) => Boolean(item.expiryDate) && item.expiryDate! <= thirtyDaysAhead,
  );

  return {
    totalIncome: Number(totalIncome.toFixed(2)),
    totalExpenses: Number(totalExpenses.toFixed(2)),
    netCashflow: Number((totalIncome - totalExpenses).toFixed(2)),
    totalTaxPaid: Number(totalTaxPaid.toFixed(2)),
    totalTaxCollected: Number(totalTaxCollected.toFixed(2)),
    pendingCount,
    reconciledCount,
    monthlySeries,
    categoryTotals,
    lowStockItems,
    expiringItems,
  };
}

export function applyInvoiceToInventory(
  invoiceType: 'expense' | 'income',
  lineItems: InvoiceLineItem[],
  inventory: InventoryItem[],
): InventoryItem[] {
  if (!lineItems.length) return inventory;
  return inventory.map((item) => {
    const normSku = normalizeTextKey(item.sku);
    const normName = normalizeTextKey(item.name);
    let delta = 0;
    for (const line of lineItems) {
      const lineSku = line.sku ? normalizeTextKey(line.sku) : '';
      const lineDesc = normalizeTextKey(line.description);
      if ((lineSku && lineSku === normSku) || (lineDesc && lineDesc.includes(normName))) {
        delta += invoiceType === 'expense' ? line.quantity : -line.quantity;
      }
    }
    if (delta === 0) return item;
    return {
      ...item,
      quantity: Math.max(0, Number((item.quantity + delta).toFixed(2))),
    };
  });
}

export interface ParsedBankRow {
  date: string;
  description: string;
  amount: number;
  currency: CurrencyCode;
}

function normalizeEuropeanNumber(raw: string): number {
  const cleaned = raw.trim().replace(/\s/g, '');
  if (!cleaned) return NaN;
  if (cleaned.includes(',') && cleaned.includes('.')) {
    if (cleaned.lastIndexOf(',') > cleaned.lastIndexOf('.')) {
      return Number(cleaned.replace(/\./g, '').replace(',', '.'));
    }
    return Number(cleaned.replace(/,/g, ''));
  }
  if (cleaned.includes(',')) {
    return Number(cleaned.replace(',', '.'));
  }
  return Number(cleaned);
}

export function parseBankStatement(content: string, filename: string): ParsedBankRow[] {
  const trimmed = content.trim();
  if (!trimmed) return [];
  const lower = filename.toLowerCase();

  // OFX Parser
  if (lower.endsWith('.ofx') || trimmed.includes('<OFX>') || trimmed.includes('<STMTTRN>')) {
    const rows: ParsedBankRow[] = [];
    const curMatch = trimmed.match(/<CURDEF>([A-Z]{3})/i);
    const rawCur = (curMatch?.[1]?.toUpperCase() || 'EUR') as CurrencyCode;
    const currency: CurrencyCode = ['EUR', 'BRL', 'USD', 'GBP'].includes(rawCur) ? rawCur : 'EUR';
    const blocks = trimmed.split(/<STMTTRN>/i).slice(1);
    for (const block of blocks) {
      const dt = block.match(/<DTPOSTED>(\d{8})/i)?.[1];
      const amtStr = block.match(/<TRNAMT>([^\r\n<]+)/i)?.[1];
      const name =
        block.match(/<NAME>([^\r\n<]+)/i)?.[1] ||
        block.match(/<MEMO>([^\r\n<]+)/i)?.[1] ||
        'Movimento Bancário';
      if (!dt || !amtStr) continue;
      const date = `${dt.slice(0, 4)}-${dt.slice(4, 6)}-${dt.slice(6, 8)}`;
      const amount = normalizeEuropeanNumber(amtStr);
      if (!Number.isFinite(amount)) continue;
      rows.push({ date, description: name.trim().slice(0, 240), amount, currency });
    }
    return rows;
  }

  // CSV Parser (supports , or ; delimiter)
  const lines = trimmed.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length < 2) return [];
  const delimiter = lines[0].includes(';') ? ';' : ',';
  const headers = lines[0].split(delimiter).map((h) => h.trim().toLowerCase().replace(/"/g, ''));

  const dateIdx = headers.findIndex((h) => h.includes('data') || h.includes('date'));
  const descIdx = headers.findIndex((h) => h.includes('desc') || h.includes('label') || h.includes('libelle') || h.includes('memo'));
  const amtIdx = headers.findIndex((h) => h.includes('amount') || h.includes('valor') || h.includes('montant'));
  const curIdx = headers.findIndex((h) => h.includes('cur') || h.includes('moeda') || h.includes('devise'));

  if (dateIdx === -1 || amtIdx === -1) return [];

  const rows: ParsedBankRow[] = [];
  for (const line of lines.slice(1)) {
    const cols = line.split(delimiter).map((c) => c.trim().replace(/^"|"$/g, ''));
    const rawDate = cols[dateIdx] || '';
    let isoDate = '';
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      isoDate = rawDate;
    } else if (/^\d{2}\/\d{2}\/\d{4}$/.test(rawDate)) {
      const [d, m, y] = rawDate.split('/');
      isoDate = `${y}-${m}-${d}`;
    }
    if (!isoDate) continue;

    const amount = normalizeEuropeanNumber(cols[amtIdx] || '');
    if (!Number.isFinite(amount)) continue;

    const rawCur = (curIdx >= 0 ? cols[curIdx]?.toUpperCase() : 'EUR') as CurrencyCode;
    const currency: CurrencyCode = ['EUR', 'BRL', 'USD', 'GBP'].includes(rawCur) ? rawCur : 'EUR';

    rows.push({
      date: isoDate,
      description: (descIdx >= 0 ? cols[descIdx] : 'Transação').slice(0, 240) || 'Transação',
      amount,
      currency,
    });
  }
  return rows;
}

export function autoMatchTransactions(
  transactions: BankTransaction[],
  invoices: Invoice[],
): BankTransaction[] {
  const usedInvoiceIds = new Set(
    transactions.filter((t) => t.reconciled && t.matchedInvoiceId).map((t) => t.matchedInvoiceId!),
  );

  return transactions.map((tx) => {
    if (tx.reconciled) return tx;
    const txAbs = Math.abs(tx.amount);
    const txTime = new Date(tx.date).getTime();
    const txDescNorm = normalizeTextKey(tx.description);

    let bestMatch: Invoice | undefined;
    for (const inv of invoices) {
      if (usedInvoiceIds.has(inv.id)) continue;
      const expectsBankOutflow =
        (inv.type === 'expense' && inv.totalAmount >= 0) ||
        (inv.type === 'income' && inv.totalAmount < 0);
      const expectedSignOk = expectsBankOutflow ? tx.amount < 0 : tx.amount > 0;
      if (!expectedSignOk) continue;

      const invInTxCurrency = Math.abs(convertCurrency(inv.totalAmount, inv.currency, tx.currency));
      const amountDiff = Math.abs(txAbs - invInTxCurrency);
      const dayDiff = Math.abs(txTime - new Date(inv.issueDate).getTime()) / 86400000;
      const vendorNorm = normalizeTextKey(inv.vendor);
      const vendorMatch = vendorNorm.length >= 3 && txDescNorm.includes(vendorNorm.slice(0, 5));

      if (amountDiff <= Math.max(0.05, invInTxCurrency * 0.015) && (dayDiff <= 14 || vendorMatch)) {
        bestMatch = inv;
        break;
      }
    }

    if (!bestMatch) return tx;
    usedInvoiceIds.add(bestMatch.id);
    return {
      ...tx,
      reconciled: true,
      matchedInvoiceId: bestMatch.id,
    };
  });
}

export function exportInvoicesToCsv(invoices: Invoice[]): string {
  const headers = [
    'ID',
    'Data Emissao',
    'Fornecedor/Cliente',
    'Numero Fatura',
    'Tipo',
    'Categoria',
    'Moeda',
    'Subtotal',
    'Taxa IVA/TVA (%)',
    'Imposto',
    'Total',
    'Equivalente EUR',
    'Estado',
    'Origem',
    'SHA256',
  ];
  const escape = (v: unknown) => `"${String(v ?? '').replace(/"/g, '""')}"`;
  const lines = invoices.map((inv) =>
    [
      inv.id,
      inv.issueDate,
      inv.vendor,
      inv.invoiceNumber,
      inv.type,
      inv.category,
      inv.currency,
      inv.subtotal.toFixed(2),
      inv.taxRate.toFixed(2),
      inv.taxAmount.toFixed(2),
      inv.totalAmount.toFixed(2),
      inv.eurEquivalent.toFixed(2),
      inv.status,
      inv.source,
      inv.sha256Hash,
    ]
      .map(escape)
      .join(','),
  );
  return [headers.join(','), ...lines].join('\n');
}

/**
 * Generates an 18-column tab-delimited French FEC (Fichier des Écritures Comptables)
 * compliant with Article A.47 A-1 du Livre des Procédures Fiscales.
 */
export function exportFrenchFEC(invoices: Invoice[]): string {
  const headers = [
    'JournalCode',
    'JournalLib',
    'EcritureNum',
    'EcritureDate',
    'CompteNum',
    'CompteLib',
    'CompAuxNum',
    'CompAuxLib',
    'PieceRef',
    'PieceDate',
    'EcritureLib',
    'Debit',
    'Credit',
    'EcritureLet',
    'DateLet',
    'ValidDate',
    'Montantdevise',
    'Idevise',
  ];

  const toFecNum = (n: number) => n.toFixed(2).replace('.', ',');
  const toFecDate = (iso: string) => iso.replace(/-/g, '');
  const rows: string[] = [headers.join('\t')];

  let ecritureCounter = 1;
  for (const inv of invoices) {
    const ecritureNum = String(ecritureCounter++).padStart(6, '0');
    const fecDate = toFecDate(inv.issueDate);
    const isExpense = inv.type === 'expense';
    const isPayroll = isExpense && inv.documentKind === 'payroll_entry';
    const isCreditNote = inv.documentKind === 'credit_note' || inv.totalAmount < 0;
    const journalCode = isPayroll ? 'OD' : isExpense ? 'ACH' : 'VEN';
    const journalLib = isPayroll ? 'Operations Diverses (Paie)' : isExpense ? 'Achats' : 'Ventes';
    const eurSub = Math.abs(convertCurrency(inv.subtotal, inv.currency, 'EUR'));
    const eurTax = Math.abs(convertCurrency(inv.taxAmount, inv.currency, 'EUR'));
    const eurTot = Math.abs(convertCurrency(inv.totalAmount, inv.currency, 'EUR'));
    // Credit notes reverse normal Debit/Credit sides while preserving positive amounts
    const subDebitSide = isExpense ? !isCreditNote : isCreditNote;

    // Line 1: Charge / Produit (HT)
    rows.push(
      [
        journalCode,
        journalLib,
        ecritureNum,
        fecDate,
        isPayroll ? '641000' : isExpense ? '606000' : '706000',
        isPayroll
          ? 'Remunerations du personnel'
          : isExpense
            ? 'Achats non stockes'
            : 'Prestations de services',
        '',
        '',
        inv.invoiceNumber,
        fecDate,
        `${inv.vendor} - ${inv.category}`,
        subDebitSide ? toFecNum(eurSub) : '0,00',
        subDebitSide ? '0,00' : toFecNum(eurSub),
        '',
        '',
        fecDate,
        toFecNum(Math.abs(inv.subtotal)),
        inv.currency,
      ].join('\t'),
    );

    // Line 2: TVA Deductible / Collectee
    if (eurTax > 0) {
      rows.push(
        [
          journalCode,
          journalLib,
          ecritureNum,
          fecDate,
          isExpense ? '445660' : '445710',
          isExpense ? 'TVA deductible sur ABS' : 'TVA collectee',
          '',
          '',
          inv.invoiceNumber,
          fecDate,
          `TVA ${inv.taxRate}% - ${inv.vendor}`,
          subDebitSide ? toFecNum(eurTax) : '0,00',
          subDebitSide ? '0,00' : toFecNum(eurTax),
          '',
          '',
          fecDate,
          toFecNum(Math.abs(inv.taxAmount)),
          inv.currency,
        ].join('\t'),
      );
    }

    // Line 3: Tiers Fournisseur / Personnel / Client (TTC)
    rows.push(
      [
        journalCode,
        journalLib,
        ecritureNum,
        fecDate,
        isPayroll ? '421000' : isExpense ? '401000' : '411000',
        isPayroll ? 'Personnel - Remunerations dues' : isExpense ? 'Fournisseurs' : 'Clients',
        normalizeTextKey(inv.vendor).slice(0, 10).toUpperCase(),
        inv.vendor,
        inv.invoiceNumber,
        fecDate,
        `${inv.vendor} (${inv.invoiceNumber})`,
        subDebitSide ? '0,00' : toFecNum(eurTot),
        subDebitSide ? toFecNum(eurTot) : '0,00',
        '',
        '',
        fecDate,
        toFecNum(Math.abs(inv.totalAmount)),
        inv.currency,
      ].join('\t'),
    );
  }

  return rows.join('\n');
}

export function isAccountantShareValid(
  share: { active: boolean; expiresAt?: string } | null | undefined,
  nowIso: string = new Date().toISOString(),
): boolean {
  if (!share || !share.active) return false;
  if (share.expiresAt && share.expiresAt <= nowIso) return false;
  return true;
}

export interface FecTechnicalValidationResult {
  valid: boolean;
  lineCount: number;
  balancedWritings: number;
  errors: string[];
  technicalValidationOnly: true;
  disclaimer: string;
}

/**
 * Validates the technical format of an exported FEC file (18 columns, YYYYMMDD dates,
 * balanced Debit/Credit per EcritureNum). Does NOT constitute legal or fiscal certification.
 */
export function validateFecTechnicalFormat(fecContent: string): FecTechnicalValidationResult {
  const lines = fecContent.split(/\r?\n/).filter((l) => l.trim().length > 0);
  const errors: string[] = [];
  if (lines.length < 1) {
    return {
      valid: false,
      lineCount: 0,
      balancedWritings: 0,
      errors: ['Arquivo FEC vazio.'],
      technicalValidationOnly: true,
      disclaimer: 'Validação técnica de esquema apenas; não substitui revisão contabilística/fiscal.',
    };
  }

  const headerCols = lines[0].split('\t');
  if (headerCols.length !== 18) {
    errors.push(`Cabeçalho FEC deve ter 18 colunas (encontradas: ${headerCols.length}).`);
  }

  const parseFecNum = (s: string) => Number(s.replace(',', '.'));
  const totalsByWriting = new Map<string, { debit: number; credit: number }>();

  for (let i = 1; i < lines.length; i++) {
    const cols = lines[i].split('\t');
    if (cols.length !== 18) {
      errors.push(`Linha ${i + 1}: esperado 18 colunas, encontradas ${cols.length}.`);
      continue;
    }
    const ecritureNum = cols[2];
    const ecritureDate = cols[3];
    if (!/^\d{8}$/.test(ecritureDate)) {
      errors.push(`Linha ${i + 1}: EcritureDate inválida (${ecritureDate}).`);
    }
    const debit = parseFecNum(cols[11]);
    const credit = parseFecNum(cols[12]);
    if (!Number.isFinite(debit) || !Number.isFinite(credit)) {
      errors.push(`Linha ${i + 1}: Débito/Crédito inválido.`);
      continue;
    }
    const entry = totalsByWriting.get(ecritureNum) || { debit: 0, credit: 0 };
    entry.debit = Number((entry.debit + debit).toFixed(2));
    entry.credit = Number((entry.credit + credit).toFixed(2));
    totalsByWriting.set(ecritureNum, entry);
  }

  let balancedWritings = 0;
  for (const [num, sum] of totalsByWriting.entries()) {
    if (Math.abs(sum.debit - sum.credit) > 0.01) {
      errors.push(`Lançamento ${num} desbalanceado: Débito ${sum.debit} != Crédito ${sum.credit}.`);
    } else {
      balancedWritings += 1;
    }
  }

  return {
    valid: errors.length === 0,
    lineCount: Math.max(0, lines.length - 1),
    balancedWritings,
    errors,
    technicalValidationOnly: true,
    disclaimer:
      'Validação técnica estrutural (18 colunas e partidas dobradas). Conformidade fiscal oficial depende de revisão por contabilista certificado e exigências locais.',
  };
}

function roundMoney(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function isValidIsoDate(value?: string): value is string {
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value);
}

export type ExpenseRevenueEntryKind =
  | 'expense'
  | 'collected_income'
  | 'open_receivable'
  | 'legacy_unconfirmed_income';

export type CashDateSource =
  | 'issue_date'
  | 'bank_reconciliation'
  | 'invoice_paid_at'
  | 'open_pending'
  | 'unconfirmed_legacy';

export interface ExpenseRevenueDetailItem {
  invoice: Invoice;
  kind: ExpenseRevenueEntryKind;
  effectiveDate?: string;
  dateSource: CashDateSource;
  matchedTransactionId?: string;
  matchedTransactionDescription?: string;
  convertedAmount: number;
}

export interface MonthlyExpenseRevenuePoint {
  month: string;
  invoicedRevenue: number;
  invoicedExpenses: number;
  collectedRevenue: number;
  difference: number;
  openReceivables: number;
  expenseItems: ExpenseRevenueDetailItem[];
  collectedItems: ExpenseRevenueDetailItem[];
  openItems: ExpenseRevenueDetailItem[];
}

export interface ExpenseCostStructureBreakdown {
  fixedExpenses: number;
  variableExpenses: number;
  payrollExpenses: number;
  supplierExpenses: number;
}

export interface ExpenseVsCollectedMetrics {
  totalInvoicedRevenue: number;
  totalInvoicedExpenses: number;
  totalCollectedRevenue: number;
  cashDifference: number;
  totalOpenReceivables: number;
  totalLegacyUnconfirmedIncome: number;
  expenseBreakdown: ExpenseCostStructureBreakdown;
  monthlySeries: MonthlyExpenseRevenuePoint[];
  expenseItems: ExpenseRevenueDetailItem[];
  collectedItems: ExpenseRevenueDetailItem[];
  openReceivableItems: ExpenseRevenueDetailItem[];
  legacyUnconfirmedItems: ExpenseRevenueDetailItem[];
}

/**
 * Relates invoiced expenses (grouped by issueDate) to effectively collected/received
 * revenue (grouped strictly by confirmed bank reconciliation date or explicit paidAt).
 * Never treats issued invoices as collected and never invents payment dates:
 * legacy paid/reconciled income invoices without a confirmed receipt date are
 * identified separately and excluded from the cash-date collection series.
 */
export function computeExpenseVsCollectedHistory(params: {
  invoices: Invoice[];
  bankTransactions: BankTransaction[];
  displayCurrency: CurrencyCode;
  period: PeriodFilter;
  referenceDate?: Date;
  customStart?: string;
  customEnd?: string;
  rates?: Record<CurrencyCode, number>;
}): ExpenseVsCollectedMetrics {
  const {
    invoices,
    bankTransactions,
    displayCurrency,
    period,
    referenceDate = new Date(),
    customStart,
    customEnd,
    rates = ECB_RATES_TO_EUR,
  } = params;

  const { startIso, endIso } = resolvePeriodDateRange(
    period,
    referenceDate,
    customStart,
    customEnd,
  );
  const inRange = (isoDate: string) => isoDate >= startIso && isoDate <= endIso;

  const matchedTxByInvoiceId = new Map<string, BankTransaction>();
  for (const tx of bankTransactions) {
    if (tx.reconciled && tx.matchedInvoiceId && isValidIsoDate(tx.date)) {
      if (!matchedTxByInvoiceId.has(tx.matchedInvoiceId)) {
        matchedTxByInvoiceId.set(tx.matchedInvoiceId, tx);
      }
    }
  }

  const monthMap = new Map<
    string,
    {
      invoicedRevenue: number;
      invoicedExpenses: number;
      collectedRevenue: number;
      openReceivables: number;
      expenseItems: ExpenseRevenueDetailItem[];
      collectedItems: ExpenseRevenueDetailItem[];
      openItems: ExpenseRevenueDetailItem[];
    }
  >();

  const getBucket = (month: string) => {
    let existing = monthMap.get(month);
    if (!existing) {
      existing = {
        invoicedRevenue: 0,
        invoicedExpenses: 0,
        collectedRevenue: 0,
        openReceivables: 0,
        expenseItems: [],
        collectedItems: [],
        openItems: [],
      };
      monthMap.set(month, existing);
    }
    return existing;
  };

  let totalInvoicedRevenue = 0;
  let totalInvoicedExpenses = 0;
  let totalCollectedRevenue = 0;
  let totalOpenReceivables = 0;
  let totalLegacyUnconfirmedIncome = 0;
  let fixedExpenses = 0;
  let variableExpenses = 0;
  let payrollExpenses = 0;
  let supplierExpenses = 0;

  const expenseItems: ExpenseRevenueDetailItem[] = [];
  const collectedItems: ExpenseRevenueDetailItem[] = [];
  const openReceivableItems: ExpenseRevenueDetailItem[] = [];
  const legacyUnconfirmedItems: ExpenseRevenueDetailItem[] = [];

  for (const inv of invoices) {
    const convertedAmount = convertCurrency(inv.totalAmount, inv.currency, displayCurrency, rates);

    if (inv.type === 'expense') {
      if (!isValidIsoDate(inv.issueDate) || !inRange(inv.issueDate)) continue;
      const month = inv.issueDate.slice(0, 7);
      const detail: ExpenseRevenueDetailItem = {
        invoice: inv,
        kind: 'expense',
        effectiveDate: inv.issueDate,
        dateSource: 'issue_date',
        convertedAmount,
      };
      totalInvoicedExpenses = roundMoney(totalInvoicedExpenses + convertedAmount);
      if (
        inv.expenseCategoryGroup === 'fixed_rent' ||
        inv.expenseCategoryGroup === 'fixed_payroll' ||
        inv.documentKind === 'payroll_entry'
      ) {
        fixedExpenses = roundMoney(fixedExpenses + convertedAmount);
      } else {
        variableExpenses = roundMoney(variableExpenses + convertedAmount);
      }
      if (inv.documentKind === 'payroll_entry' || inv.expenseCategoryGroup === 'fixed_payroll') {
        payrollExpenses = roundMoney(payrollExpenses + convertedAmount);
      } else {
        supplierExpenses = roundMoney(supplierExpenses + convertedAmount);
      }

      expenseItems.push(detail);
      const bucket = getBucket(month);
      bucket.invoicedExpenses = roundMoney(bucket.invoicedExpenses + convertedAmount);
      bucket.expenseItems.push(detail);
      continue;
    }

    // Track billed income by issueDate inside the active period
    if (isValidIsoDate(inv.issueDate) && inRange(inv.issueDate)) {
      totalInvoicedRevenue = roundMoney(totalInvoicedRevenue + convertedAmount);
      const issueBucket = getBucket(inv.issueDate.slice(0, 7));
      issueBucket.invoicedRevenue = roundMoney(issueBucket.invoicedRevenue + convertedAmount);
    }

    // Cash receipts strictly by confirmed bank reconciliation date or explicit paidAt
    const matchedTx = matchedTxByInvoiceId.get(inv.id);
    if (matchedTx) {
      if (!inRange(matchedTx.date)) continue;
      const month = matchedTx.date.slice(0, 7);
      const detail: ExpenseRevenueDetailItem = {
        invoice: inv,
        kind: 'collected_income',
        effectiveDate: matchedTx.date,
        dateSource: 'bank_reconciliation',
        matchedTransactionId: matchedTx.id,
        matchedTransactionDescription: matchedTx.description,
        convertedAmount,
      };
      totalCollectedRevenue = roundMoney(totalCollectedRevenue + convertedAmount);
      collectedItems.push(detail);
      const bucket = getBucket(month);
      bucket.collectedRevenue = roundMoney(bucket.collectedRevenue + convertedAmount);
      bucket.collectedItems.push(detail);
      continue;
    }

    if ((inv.status === 'paid' || inv.status === 'reconciled') && isValidIsoDate(inv.paidAt)) {
      if (!inRange(inv.paidAt)) continue;
      const month = inv.paidAt.slice(0, 7);
      const detail: ExpenseRevenueDetailItem = {
        invoice: inv,
        kind: 'collected_income',
        effectiveDate: inv.paidAt,
        dateSource: 'invoice_paid_at',
        convertedAmount,
      };
      totalCollectedRevenue = roundMoney(totalCollectedRevenue + convertedAmount);
      collectedItems.push(detail);
      const bucket = getBucket(month);
      bucket.collectedRevenue = roundMoney(bucket.collectedRevenue + convertedAmount);
      bucket.collectedItems.push(detail);
      continue;
    }

    if (inv.status === 'paid' || inv.status === 'reconciled') {
      // Legacy paid/reconciled invoice without confirmed receipt/reconciliation date:
      // NEVER infer payment date from issueDate; identify separately and exclude from cash-date series.
      if (isValidIsoDate(inv.issueDate) && !inRange(inv.issueDate)) continue;
      const detail: ExpenseRevenueDetailItem = {
        invoice: inv,
        kind: 'legacy_unconfirmed_income',
        effectiveDate: undefined,
        dateSource: 'unconfirmed_legacy',
        convertedAmount,
      };
      totalLegacyUnconfirmedIncome = roundMoney(totalLegacyUnconfirmedIncome + convertedAmount);
      legacyUnconfirmedItems.push(detail);
      continue;
    }

    // Open receivable (issued income invoice with status === 'pending')
    if (isValidIsoDate(inv.issueDate) && !inRange(inv.issueDate)) continue;
    const detail: ExpenseRevenueDetailItem = {
      invoice: inv,
      kind: 'open_receivable',
      effectiveDate: undefined,
      dateSource: 'open_pending',
      convertedAmount,
    };
    totalOpenReceivables = roundMoney(totalOpenReceivables + convertedAmount);
    openReceivableItems.push(detail);
    if (isValidIsoDate(inv.issueDate)) {
      const month = inv.issueDate.slice(0, 7);
      const bucket = getBucket(month);
      bucket.openReceivables = roundMoney(bucket.openReceivables + convertedAmount);
      bucket.openItems.push(detail);
    }
  }

  const monthlySeries: MonthlyExpenseRevenuePoint[] = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([month, bucket]) => ({
      month,
      invoicedRevenue: bucket.invoicedRevenue,
      invoicedExpenses: bucket.invoicedExpenses,
      collectedRevenue: bucket.collectedRevenue,
      difference: roundMoney(bucket.collectedRevenue - bucket.invoicedExpenses),
      openReceivables: bucket.openReceivables,
      expenseItems: bucket.expenseItems,
      collectedItems: bucket.collectedItems,
      openItems: bucket.openItems,
    }));

  return {
    totalInvoicedRevenue,
    totalInvoicedExpenses,
    totalCollectedRevenue,
    cashDifference: roundMoney(totalCollectedRevenue - totalInvoicedExpenses),
    totalOpenReceivables,
    totalLegacyUnconfirmedIncome,
    expenseBreakdown: {
      fixedExpenses,
      variableExpenses,
      payrollExpenses,
      supplierExpenses,
    },
    monthlySeries,
    expenseItems,
    collectedItems,
    openReceivableItems,
    legacyUnconfirmedItems,
  };
}

export type InventoryMinMaxStatus = 'below_min' | 'within_range' | 'above_max';
export type InventoryMinMaxValidationError =
  | 'invalid_number'
  | 'negative_value'
  | 'min_greater_than_max';

export interface InventoryMinMaxSimulationInput {
  currentStock: number;
  minStock: number;
  maxStock: number;
  hypotheticalInflow: number;
  hypotheticalOutflow: number;
}

export interface InventoryMinMaxSimulationResult {
  valid: boolean;
  errors: InventoryMinMaxValidationError[];
  currentStock: number;
  minStock: number;
  maxStock: number;
  hypotheticalInflow: number;
  hypotheticalOutflow: number;
  rawProjectedStock: number;
  projectedStock: number;
  unfulfilledOutflow: number;
  status: InventoryMinMaxStatus;
  replenishToMaxQty: number;
  excessAboveMaxQty: number;
}

export function getDefaultMaxStockForItem(item: Pick<InventoryItem, 'minStock' | 'maxStock'>): number {
  if (typeof item.maxStock === 'number' && Number.isFinite(item.maxStock) && item.maxStock >= item.minStock) {
    return item.maxStock;
  }
  return Math.max(item.minStock * 3, item.minStock + 10);
}

/**
 * Pure preview simulator for min/max stock limits per item.
 * Inclusive boundary rule:
 * - projectedStock < minStock  -> 'below_min' (replenishToMaxQty = maxStock - projectedStock)
 * - minStock <= projectedStock <= maxStock -> 'within_range' (no alert, replenishToMaxQty = 0)
 * - projectedStock > maxStock  -> 'above_max' (excessAboveMaxQty = projectedStock - maxStock)
 */
export function simulateInventoryMinMax(
  input: InventoryMinMaxSimulationInput,
): InventoryMinMaxSimulationResult {
  const { currentStock, minStock, maxStock, hypotheticalInflow, hypotheticalOutflow } = input;
  const nums = [currentStock, minStock, maxStock, hypotheticalInflow, hypotheticalOutflow];
  const errors: InventoryMinMaxValidationError[] = [];

  if (nums.some((n) => !Number.isFinite(n))) {
    errors.push('invalid_number');
  } else {
    if (nums.some((n) => n < 0)) {
      errors.push('negative_value');
    }
    if (minStock > maxStock) {
      errors.push('min_greater_than_max');
    }
  }

  if (errors.length > 0) {
    return {
      valid: false,
      errors,
      currentStock: Number.isFinite(currentStock) ? currentStock : 0,
      minStock: Number.isFinite(minStock) ? minStock : 0,
      maxStock: Number.isFinite(maxStock) ? maxStock : 0,
      hypotheticalInflow: Number.isFinite(hypotheticalInflow) ? hypotheticalInflow : 0,
      hypotheticalOutflow: Number.isFinite(hypotheticalOutflow) ? hypotheticalOutflow : 0,
      rawProjectedStock: 0,
      projectedStock: 0,
      unfulfilledOutflow: 0,
      status: 'within_range',
      replenishToMaxQty: 0,
      excessAboveMaxQty: 0,
    };
  }

  const rawProjectedStock = roundMoney(currentStock + hypotheticalInflow - hypotheticalOutflow);
  const unfulfilledOutflow = rawProjectedStock < 0 ? roundMoney(Math.abs(rawProjectedStock)) : 0;
  const projectedStock = Math.max(0, rawProjectedStock);

  let status: InventoryMinMaxStatus = 'within_range';
  let replenishToMaxQty = 0;
  let excessAboveMaxQty = 0;

  if (projectedStock < minStock) {
    status = 'below_min';
    replenishToMaxQty = roundMoney(maxStock - projectedStock);
  } else if (projectedStock > maxStock) {
    status = 'above_max';
    excessAboveMaxQty = roundMoney(projectedStock - maxStock);
  }

  return {
    valid: true,
    errors: [],
    currentStock: roundMoney(currentStock),
    minStock: roundMoney(minStock),
    maxStock: roundMoney(maxStock),
    hypotheticalInflow: roundMoney(hypotheticalInflow),
    hypotheticalOutflow: roundMoney(hypotheticalOutflow),
    rawProjectedStock,
    projectedStock,
    unfulfilledOutflow,
    status,
    replenishToMaxQty,
    excessAboveMaxQty,
  };
}

export interface InventoryMinMaxScenarioPreset {
  kind: InventoryMinMaxStatus;
  minStock: number;
  maxStock: number;
  hypotheticalInflow: number;
  hypotheticalOutflow: number;
}

export function buildInventoryMinMaxScenarios(
  currentStock: number,
  currentMinStock: number,
  currentMaxStock: number,
): Record<InventoryMinMaxStatus, InventoryMinMaxScenarioPreset> {
  const safeCurrent = Math.max(0, roundMoney(currentStock));
  const safeMin = Math.max(0, roundMoney(currentMinStock));
  const safeMax = Math.max(safeMin, roundMoney(currentMaxStock));

  // Below-minimum scenario: ensure min >= 2 so there is always a strict (< min) target >= 0
  const belowMin = safeMin > 0 ? safeMin : 5;
  const belowMax = Math.max(belowMin + 6, safeMax);
  const belowTarget = Math.max(0, roundMoney(belowMin - 2));
  const belowOutflow = safeCurrent > belowTarget ? roundMoney(safeCurrent - belowTarget) : 0;
  const belowInflow = safeCurrent < belowTarget ? roundMoney(belowTarget - safeCurrent) : 0;

  // Within-range scenario: target midpoint inside [safeMin, safeMax] (inclusive)
  const withinTarget = roundMoney(Math.round((safeMin + safeMax) / 2));
  const withinInflow = safeCurrent < withinTarget ? roundMoney(withinTarget - safeCurrent) : 0;
  const withinOutflow = safeCurrent > withinTarget ? roundMoney(safeCurrent - withinTarget) : 0;

  // Above-maximum scenario: exceed safeMax cleanly
  const aboveTarget = roundMoney(safeMax + 4);
  const aboveInflow = safeCurrent < aboveTarget ? roundMoney(aboveTarget - safeCurrent) : 0;
  const aboveOutflow = safeCurrent > aboveTarget ? roundMoney(safeCurrent - aboveTarget) : 0;

  return {
    below_min: {
      kind: 'below_min',
      minStock: belowMin,
      maxStock: belowMax,
      hypotheticalInflow: belowInflow,
      hypotheticalOutflow: belowOutflow,
    },
    within_range: {
      kind: 'within_range',
      minStock: safeMin,
      maxStock: safeMax,
      hypotheticalInflow: withinInflow,
      hypotheticalOutflow: withinOutflow,
    },
    above_max: {
      kind: 'above_max',
      minStock: safeMin,
      maxStock: safeMax,
      hypotheticalInflow: aboveInflow,
      hypotheticalOutflow: aboveOutflow,
    },
  };
}

export interface MonthlySalesChannelBreakdown {
  targetMonth: string;
  dineInGross: number;
  takeawayGross: number;
  deliveryGross: number;
  otherGross: number;
  grossPositiveSales: number;
  creditNotesTotal: number;
  netSalesTtc: number;
  salesInvoiceCount: number;
  creditNoteCount: number;
}

export function computeMonthlySalesChannelBreakdown(
  invoices: Invoice[],
  targetMonth: string,
  displayCurrency: CurrencyCode = 'EUR',
  rates: Record<CurrencyCode, number> = ECB_RATES_TO_EUR,
): MonthlySalesChannelBreakdown {
  let dineInGross = 0;
  let takeawayGross = 0;
  let deliveryGross = 0;
  let otherGross = 0;
  let creditNotesTotal = 0;
  let salesInvoiceCount = 0;
  let creditNoteCount = 0;

  for (const inv of invoices) {
    if (inv.type !== 'income' || !inv.issueDate.startsWith(targetMonth)) continue;
    const amt = convertCurrency(inv.totalAmount, inv.currency, displayCurrency, rates);
    if (inv.documentKind === 'credit_note' || amt < 0) {
      creditNotesTotal = roundMoney(creditNotesTotal + amt);
      creditNoteCount += 1;
      continue;
    }
    salesInvoiceCount += 1;
    if (inv.salesChannel === 'dine_in') {
      dineInGross = roundMoney(dineInGross + amt);
    } else if (inv.salesChannel === 'takeaway') {
      takeawayGross = roundMoney(takeawayGross + amt);
    } else if (inv.salesChannel === 'delivery') {
      deliveryGross = roundMoney(deliveryGross + amt);
    } else {
      otherGross = roundMoney(otherGross + amt);
    }
  }

  const grossPositiveSales = roundMoney(
    dineInGross + takeawayGross + deliveryGross + otherGross,
  );
  const netSalesTtc = roundMoney(grossPositiveSales + creditNotesTotal);

  return {
    targetMonth,
    dineInGross,
    takeawayGross,
    deliveryGross,
    otherGross,
    grossPositiveSales,
    creditNotesTotal,
    netSalesTtc,
    salesInvoiceCount,
    creditNoteCount,
  };
}

export interface PurchaseSimulationInput {
  item: InventoryItem;
  quantity: number;
  unitCostHt: number;
  taxRate: number;
  currentCollectedDifference?: number;
  currentInvoicedBalance?: number;
  markPaid?: boolean;
}

export interface PurchaseSimulationResult {
  valid: boolean;
  error?: 'invalid_quantity' | 'negative_cost_or_tax';
  item: InventoryItem;
  quantity: number;
  subtotalHt: number;
  taxAmount: number;
  totalTtc: number;
  stockSimulation: InventoryMinMaxSimulationResult;
  projectedCollectedDifference: number;
  projectedInvoicedBalance: number;
}

export function simulateInventoryPurchase(
  input: PurchaseSimulationInput,
): PurchaseSimulationResult {
  const {
    item,
    quantity,
    unitCostHt,
    taxRate,
    currentCollectedDifference = 0,
    currentInvoicedBalance = 0,
    markPaid = false,
  } = input;

  const stockSimulation = simulateInventoryMinMax({
    currentStock: item.quantity,
    minStock: item.minStock,
    maxStock: getDefaultMaxStockForItem(item),
    hypotheticalInflow: Number.isFinite(quantity) && quantity > 0 ? quantity : 0,
    hypotheticalOutflow: 0,
  });

  if (!Number.isFinite(quantity) || quantity <= 0) {
    return {
      valid: false,
      error: 'invalid_quantity',
      item,
      quantity: 0,
      subtotalHt: 0,
      taxAmount: 0,
      totalTtc: 0,
      stockSimulation,
      projectedCollectedDifference: currentCollectedDifference,
      projectedInvoicedBalance: currentInvoicedBalance,
    };
  }

  if (!Number.isFinite(unitCostHt) || unitCostHt < 0 || !Number.isFinite(taxRate) || taxRate < 0) {
    return {
      valid: false,
      error: 'negative_cost_or_tax',
      item,
      quantity,
      subtotalHt: 0,
      taxAmount: 0,
      totalTtc: 0,
      stockSimulation,
      projectedCollectedDifference: currentCollectedDifference,
      projectedInvoicedBalance: currentInvoicedBalance,
    };
  }

  const subtotalHt = roundMoney(quantity * unitCostHt);
  const taxAmount = roundMoney((subtotalHt * taxRate) / 100);
  const totalTtc = roundMoney(subtotalHt + taxAmount);

  // Expenses enter invoiced expenses immediately regardless of paid/pending;
  // collected cash difference (collectedRevenue - invoicedExpenses) decreases by totalTtc.
  const projectedCollectedDifference = roundMoney(currentCollectedDifference - totalTtc);
  const projectedInvoicedBalance = roundMoney(currentInvoicedBalance - totalTtc);

  void markPaid;
  return {
    valid: true,
    item,
    quantity: roundMoney(quantity),
    subtotalHt,
    taxAmount,
    totalTtc,
    stockSimulation,
    projectedCollectedDifference,
    projectedInvoicedBalance,
  };
}

export interface RecipeIngredientProjection {
  sku: string;
  item?: InventoryItem;
  unit: string;
  qtyPerUnit: number;
  requiredQty: number;
  availableQty: number;
  projectedQty: number;
  insufficient: boolean;
  shortfallQty: number;
  status: InventoryMinMaxStatus;
}

export interface SaleSimulationInput {
  recipe: SushiRecipe;
  quantity: number;
  inventory: InventoryItem[];
  channel: SushiChannel;
  currentCollectedDifference?: number;
  currentInvoicedBalance?: number;
  markPaid?: boolean;
}

export interface SaleSimulationResult {
  valid: boolean;
  error?: 'invalid_quantity';
  recipe: SushiRecipe;
  channel: SushiChannel;
  quantity: number;
  subtotalHt: number;
  taxAmount: number;
  totalTtc: number;
  hasInsufficientStock: boolean;
  ingredients: RecipeIngredientProjection[];
  projectedCollectedDifference: number;
  projectedInvoicedBalance: number;
}

export function simulateRecipeSale(input: SaleSimulationInput): SaleSimulationResult {
  const {
    recipe,
    quantity,
    inventory,
    channel,
    currentCollectedDifference = 0,
    currentInvoicedBalance = 0,
    markPaid = true,
  } = input;

  if (!Number.isFinite(quantity) || quantity <= 0) {
    return {
      valid: false,
      error: 'invalid_quantity',
      recipe,
      channel,
      quantity: 0,
      subtotalHt: 0,
      taxAmount: 0,
      totalTtc: 0,
      hasInsufficientStock: false,
      ingredients: [],
      projectedCollectedDifference: currentCollectedDifference,
      projectedInvoicedBalance: currentInvoicedBalance,
    };
  }

  const ingredients: RecipeIngredientProjection[] = recipe.ingredients.map((spec) => {
    const found = inventory.find(
      (it) => normalizeTextKey(it.sku) === normalizeTextKey(spec.sku),
    );
    const availableQty = found ? roundMoney(found.quantity) : 0;
    const requiredQty = roundMoney(spec.qtyPerUnit * quantity);
    const sim = simulateInventoryMinMax({
      currentStock: availableQty,
      minStock: found?.minStock ?? 0,
      maxStock: found ? getDefaultMaxStockForItem(found) : Math.max(10, availableQty),
      hypotheticalInflow: 0,
      hypotheticalOutflow: requiredQty,
    });
    const insufficient = !found || requiredQty > availableQty;
    const shortfallQty = insufficient ? roundMoney(Math.max(0, requiredQty - availableQty)) : 0;

    return {
      sku: spec.sku,
      item: found,
      unit: found?.unit || spec.unit,
      qtyPerUnit: spec.qtyPerUnit,
      requiredQty,
      availableQty,
      projectedQty: sim.projectedStock,
      insufficient,
      shortfallQty,
      status: sim.status,
    };
  });

  const hasInsufficientStock = ingredients.some((p) => p.insufficient);
  const totalTtc = roundMoney(recipe.unitPriceTtc * quantity);
  const subtotalHt = roundMoney(totalTtc / (1 + recipe.illustrativeVatRate / 100));
  const taxAmount = roundMoney(totalTtc - subtotalHt);

  const projectedCollectedDifference = markPaid
    ? roundMoney(currentCollectedDifference + totalTtc)
    : roundMoney(currentCollectedDifference);
  const projectedInvoicedBalance = roundMoney(currentInvoicedBalance + totalTtc);

  return {
    valid: true,
    recipe,
    channel,
    quantity: roundMoney(quantity),
    subtotalHt,
    taxAmount,
    totalTtc,
    hasInsufficientStock,
    ingredients,
    projectedCollectedDifference,
    projectedInvoicedBalance,
  };
}

export function applySimulatedPurchaseToDemoState(params: {
  simulation: PurchaseSimulationResult;
  inventory: InventoryItem[];
  userId: string;
  dateIso?: string;
  markPaid?: boolean;
}): {
  nextInventory: InventoryItem[];
  nextInvoice: Invoice;
  nextBankTransaction?: BankTransaction;
} {
  const { simulation, inventory, userId, dateIso = '2026-11-17', markPaid = false } = params;
  if (!simulation.valid) {
    throw new Error(simulation.error || 'invalid_purchase');
  }

  const nextInventory = inventory.map((it) =>
    it.id === simulation.item.id
      ? { ...it, quantity: simulation.stockSimulation.projectedStock }
      : it,
  );

  const stamp = `${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 5)}`;
  const invoiceId = `inv-sim-buy-${stamp}`;
  const nextInvoice: Invoice = {
    id: invoiceId,
    userId,
    vendor: simulation.item.supplierName || 'Fournisseur Demo Lyon',
    invoiceNumber: `ACH-SIM-${stamp.toUpperCase()}`,
    issueDate: dateIso,
    ...(markPaid ? { paidAt: dateIso } : {}),
    type: 'expense',
    documentKind: 'invoice',
    category: simulation.item.category,
    currency: simulation.item.currency,
    subtotal: simulation.subtotalHt,
    taxRate: 5.5,
    taxAmount: simulation.taxAmount,
    totalAmount: simulation.totalTtc,
    eurEquivalent: convertCurrency(simulation.totalTtc, simulation.item.currency, 'EUR'),
    sha256Hash: `sim-buy-${invoiceId}`,
    status: markPaid ? 'reconciled' : 'pending',
    source: 'manual',
    itemsSummary: `${simulation.item.name} (+${simulation.quantity} ${simulation.item.unit || 'un'}) · Simulação Demo`,
    lineItems: [
      {
        description: simulation.item.name,
        quantity: simulation.quantity,
        unitPrice: roundMoney(simulation.subtotalHt / simulation.quantity),
        sku: simulation.item.sku,
      },
    ],
  };

  const nextBankTransaction: BankTransaction | undefined = markPaid
    ? {
        id: `tx-sim-buy-${stamp}`,
        userId,
        date: dateIso,
        description: `PRLV SEPA SIM ${nextInvoice.vendor.toUpperCase()}`,
        amount: -simulation.totalTtc,
        currency: simulation.item.currency,
        reconciled: true,
        matchedInvoiceId: invoiceId,
      }
    : undefined;

  return { nextInventory, nextInvoice, nextBankTransaction };
}

export function applySimulatedSaleToDemoState(params: {
  simulation: SaleSimulationResult;
  inventory: InventoryItem[];
  userId: string;
  dateIso?: string;
  markPaid?: boolean;
}): {
  nextInventory: InventoryItem[];
  nextInvoice: Invoice;
  nextBankTransaction?: BankTransaction;
} {
  const { simulation, inventory, userId, dateIso = '2026-11-17', markPaid = true } = params;
  if (!simulation.valid) {
    throw new Error(simulation.error || 'invalid_sale');
  }
  if (simulation.hasInsufficientStock) {
    throw new Error('insufficient_stock');
  }

  const lineItems: InvoiceLineItem[] = simulation.ingredients.map((ing) => ({
    description: ing.item?.name || ing.sku,
    quantity: ing.requiredQty,
    unitPrice: ing.item?.unitCost ?? 0,
    sku: ing.sku,
  }));

  const nextInventory = applyInvoiceToInventory('income', lineItems, inventory);
  const stamp = `${Date.now().toString().slice(-4)}-${Math.random().toString(36).slice(2, 5)}`;
  const invoiceId = `inv-sim-sale-${stamp}`;
  const channelVendorMap: Record<SushiChannel, string> = {
    dine_in: 'TPE Salão Sakura Lyon (Simulação)',
    takeaway: 'Click & Collect Retirada Lyon (Simulação)',
    delivery: 'Livraison Traiteur Lyon (Simulação)',
  };
  const channelCategoryMap: Record<SushiChannel, string> = {
    dine_in: 'Salão / Sur place',
    takeaway: 'Retirada / À emporter',
    delivery: 'Entrega / Livraison',
  };

  const nextInvoice: Invoice = {
    id: invoiceId,
    userId,
    vendor: channelVendorMap[simulation.channel],
    invoiceNumber: `VTE-SIM-${stamp.toUpperCase()}`,
    issueDate: dateIso,
    ...(markPaid ? { paidAt: dateIso } : {}),
    type: 'income',
    documentKind: 'invoice',
    salesChannel: simulation.channel,
    category: channelCategoryMap[simulation.channel],
    currency: 'EUR',
    subtotal: simulation.subtotalHt,
    taxRate: simulation.recipe.illustrativeVatRate,
    taxAmount: simulation.taxAmount,
    totalAmount: simulation.totalTtc,
    eurEquivalent: simulation.totalTtc,
    sha256Hash: `sim-sale-${invoiceId}`,
    status: markPaid ? 'reconciled' : 'pending',
    source: 'manual',
    itemsSummary: `${simulation.quantity}x ${simulation.recipe.nameFr} · TVA ${simulation.recipe.illustrativeVatRate}% ilustrativa`,
    lineItems,
  };

  const nextBankTransaction: BankTransaction | undefined = markPaid
    ? {
        id: `tx-sim-sale-${stamp}`,
        userId,
        date: dateIso,
        description: `VIR SEPA ${channelVendorMap[simulation.channel].toUpperCase()}`,
        amount: simulation.totalTtc,
        currency: 'EUR',
        reconciled: true,
        matchedInvoiceId: invoiceId,
      }
    : undefined;

  return { nextInventory, nextInvoice, nextBankTransaction };
}

export interface InventoryLedgerContinuityResult {
  valid: boolean;
  entryCount: number;
  uniqueMonths: string[];
  skuCount: number;
  errors: string[];
}

/**
 * Verifies 12-month SKU stock continuity:
 * - Zero negative quantities across opening, purchases, recipe consumption, waste/returns, closing
 * - Exact monthly identity: opening + purchases - consumption - waste === closing
 * - Exact carry-forward between consecutive months per SKU: prev.closing === next.opening
 */
export function validateInventoryLedgerContinuity(
  entries: InventoryMonthlyLedgerEntry[],
): InventoryLedgerContinuityResult {
  const errors: string[] = [];
  const monthSet = new Set<string>();
  const bySku = new Map<string, InventoryMonthlyLedgerEntry[]>();

  for (const entry of entries) {
    monthSet.add(entry.month);
    const list = bySku.get(entry.sku) ?? [];
    list.push(entry);
    bySku.set(entry.sku, list);

    const nums = [
      entry.openingQty,
      entry.purchasesQty,
      entry.recipeConsumptionQty,
      entry.wasteOrReturnQty,
      entry.closingQty,
    ];
    if (nums.some((n) => !Number.isFinite(n) || n < 0)) {
      errors.push(`${entry.month} ${entry.sku}: quantidade negativa ou inválida.`);
      continue;
    }

    const expectedClosing = roundMoney(
      entry.openingQty + entry.purchasesQty - entry.recipeConsumptionQty - entry.wasteOrReturnQty,
    );
    if (Math.abs(expectedClosing - entry.closingQty) > 0.02) {
      errors.push(
        `${entry.month} ${entry.sku}: saldo final esperado ${expectedClosing}, obtido ${entry.closingQty}.`,
      );
    }
  }

  for (const [sku, list] of bySku.entries()) {
    const sorted = [...list].sort((a, b) => a.month.localeCompare(b.month));
    for (let i = 1; i < sorted.length; i++) {
      const prev = sorted[i - 1];
      const curr = sorted[i];
      if (Math.abs(prev.closingQty - curr.openingQty) > 0.02) {
        errors.push(
          `${sku} ${prev.month}->${curr.month}: fecho ${prev.closingQty} diverge da abertura ${curr.openingQty}.`,
        );
      }
    }
  }

  const uniqueMonths = Array.from(monthSet).sort((a, b) => a.localeCompare(b));
  return {
    valid: errors.length === 0,
    entryCount: entries.length,
    uniqueMonths,
    skuCount: bySku.size,
    errors,
  };
}

export function computeCostCenterSummaries(invoices: Invoice[]): CostCenterSummary[] {
  const map = new Map<string, { income: number; expense: number; count: number }>();
  for (const inv of invoices) {
    const cc = inv.costCenter?.trim() || 'Geral / Não ventilado';
    const entry = map.get(cc) || { income: 0, expense: 0, count: 0 };
    entry.count += 1;
    if (inv.type === 'income') {
      entry.income += inv.eurEquivalent || inv.totalAmount;
    } else {
      entry.expense += inv.eurEquivalent || inv.totalAmount;
    }
    map.set(cc, entry);
  }

  const result: CostCenterSummary[] = [];
  for (const [costCenter, val] of map.entries()) {
    const totalIncome = roundMoney(val.income);
    const totalExpense = roundMoney(val.expense);
    const netMargin = roundMoney(totalIncome - totalExpense);
    const marginPercent = totalIncome > 0 ? roundMoney((netMargin / totalIncome) * 100) : 0;
    result.push({
      costCenter,
      totalIncome,
      totalExpense,
      netMargin,
      marginPercent,
      invoiceCount: val.count,
    });
  }

  return result.sort((a, b) => b.totalIncome - a.totalIncome);
}

export function computeCashFlowForecast(params: {
  bankTransactions: BankTransaction[];
  invoices: Invoice[];
  currency?: CurrencyCode;
  rates?: Record<CurrencyCode, number>;
  minimumReserveEur?: number;
  asOfDate?: string;
}): CashFlowForecastSummary {
  const rates = params.rates || ECB_RATES_TO_EUR;
  const reserve = params.minimumReserveEur ?? 0;
  const asOf = params.asOfDate || '2026-11-30';

  // Current confirmed balance = sum of all bank transactions converted to EUR
  let currentConfirmedBalanceEur = 0;
  for (const tx of params.bankTransactions) {
    const txEur = convertCurrency(tx.amount, tx.currency, 'EUR', rates);
    currentConfirmedBalanceEur += txEur;
  }
  currentConfirmedBalanceEur = roundMoney(currentConfirmedBalanceEur);

  // Future cash flow items based on due dates
  const upcomingInvoices = params.invoices.filter((inv) => {
    if (inv.status === 'reconciled' || (inv.paidAt && inv.paidAt <= asOf)) {
      return false;
    }
    const due = inv.dueDate || inv.issueDate;
    return due >= asOf;
  });

  upcomingInvoices.sort((a, b) => {
    const da = a.dueDate || a.issueDate;
    const db = b.dueDate || b.issueDate;
    return da.localeCompare(db);
  });

  const asOfTime = new Date(asOf).getTime();
  const dayMs = 24 * 60 * 60 * 1000;

  const forecastItems: CashFlowForecastItem[] = [];
  let running = currentConfirmedBalanceEur;

  forecastItems.push({
    date: asOf,
    type: 'income',
    description: 'Saldo bancário confirmado na data-base',
    amountEur: currentConfirmedBalanceEur,
    runningBalanceEur: running,
    source: 'confirmed_bank',
  });

  let firstShortfallDate: string | undefined;
  let firstShortfallDeficitEur: number | undefined;
  const explanatoryItems: CashFlowForecastItem[] = [];

  for (const inv of upcomingInvoices) {
    const invEur = convertCurrency(inv.totalAmount, inv.currency, 'EUR', rates);
    const delta = inv.type === 'income' ? invEur : -invEur;
    running = roundMoney(running + delta);

    const isDeficit = running < reserve;
    if (isDeficit && !firstShortfallDate) {
      firstShortfallDate = inv.dueDate || inv.issueDate;
      firstShortfallDeficitEur = roundMoney(reserve - running);
    }

    const item: CashFlowForecastItem = {
      date: inv.dueDate || inv.issueDate,
      type: inv.type,
      description: `${inv.vendor} (${inv.invoiceNumber})`,
      amountEur: delta,
      runningBalanceEur: running,
      source: 'invoice_due',
      isShortfallTrigger: isDeficit,
    };
    forecastItems.push(item);

    if (isDeficit || (firstShortfallDate && explanatoryItems.length < 5)) {
      if (inv.type === 'expense') {
        explanatoryItems.push(item);
      }
    }
  }

  const getBalanceAtHorizon = (days: number): number => {
    const horizonIso = new Date(asOfTime + days * dayMs).toISOString().slice(0, 10);
    let bal = currentConfirmedBalanceEur;
    for (const inv of upcomingInvoices) {
      const d = inv.dueDate || inv.issueDate;
      if (d <= horizonIso) {
        const invEur = convertCurrency(inv.totalAmount, inv.currency, 'EUR', rates);
        bal += inv.type === 'income' ? invEur : -invEur;
      }
    }
    return roundMoney(bal);
  };

  const projectedBalance30dEur = getBalanceAtHorizon(30);
  const projectedBalance60dEur = getBalanceAtHorizon(60);
  const projectedBalance90dEur = getBalanceAtHorizon(90);

  const minimumProjectedBalanceEur = Math.min(
    currentConfirmedBalanceEur,
    ...forecastItems.map((fi) => fi.runningBalanceEur),
  );

  return {
    currentConfirmedBalanceEur,
    projectedBalance30dEur,
    projectedBalance60dEur,
    projectedBalance90dEur,
    minimumProjectedBalanceEur,
    firstShortfallDate,
    firstShortfallDeficitEur,
    shortfallExplanatoryItems: explanatoryItems,
    forecastItems,
  };
}

export function executeStockTransfer(params: {
  inventory: InventoryItem[];
  fromBranchId: string;
  toBranchId: string;
  sku: string;
  quantity: number;
  date: string;
  notes?: string;
}): { updatedInventory: InventoryItem[]; transferRecord: InventoryTransfer } {
  if (params.fromBranchId === params.toBranchId) {
    throw new Error('As filiais de origem e destino devem ser distintas.');
  }
  if (params.quantity <= 0) {
    throw new Error('A quantidade de transferência deve ser positiva.');
  }

  const itemIndex = params.inventory.findIndex(
    (item) => item.sku === params.sku && (!item.branchId || item.branchId === params.fromBranchId),
  );

  if (itemIndex === -1) {
    throw new Error(`Item com SKU ${params.sku} não encontrado na filial de origem.`);
  }

  const sourceItem = params.inventory[itemIndex];
  if (sourceItem.quantity < params.quantity) {
    throw new Error(
      `Estoque insuficiente na filial de origem: disponível ${sourceItem.quantity}, solicitado ${params.quantity}.`,
    );
  }

  const updated = [...params.inventory];
  const newSourceQty = roundMoney(sourceItem.quantity - params.quantity);
  updated[itemIndex] = {
    ...sourceItem,
    quantity: newSourceQty,
    branchId: params.fromBranchId,
  };

  const destIndex = updated.findIndex(
    (item) => item.sku === params.sku && item.branchId === params.toBranchId,
  );

  if (destIndex >= 0) {
    updated[destIndex] = {
      ...updated[destIndex],
      quantity: roundMoney(updated[destIndex].quantity + params.quantity),
    };
  } else {
    updated.push({
      ...sourceItem,
      id: `inv-${params.sku}-${params.toBranchId}-${Date.now()}`,
      branchId: params.toBranchId,
      quantity: params.quantity,
    });
  }

  const transferRecord: InventoryTransfer = {
    id: `xfer-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    fromBranchId: params.fromBranchId,
    toBranchId: params.toBranchId,
    sku: params.sku,
    quantity: params.quantity,
    date: params.date,
    notes: params.notes,
    transferCostEur: roundMoney(params.quantity * sourceItem.unitCost),
  };

  return { updatedInventory: updated, transferRecord };
}

export function evaluatePurchaseOrderApproval(
  orderTotalEur: number,
  approvalLimitEur?: number,
): { requiresApproval: boolean; limitEur: number } {
  const limit = typeof approvalLimitEur === 'number' && approvalLimitEur > 0 ? approvalLimitEur : 1000;
  return {
    requiresApproval: orderTotalEur > limit,
    limitEur: limit,
  };
}

export function generateMonthlyClosingSnapshot(params: {
  month: string;
  invoices: Invoice[];
  inventory: InventoryItem[];
  closedBy: string;
  version?: number;
}): MonthlyClosing {
  const monthInvoices = params.invoices.filter((inv) => inv.issueDate.startsWith(params.month));
  let totalIncome = 0;
  let totalExpense = 0;
  let vatCollected = 0;
  let vatDeductible = 0;

  for (const inv of monthInvoices) {
    const eur = inv.eurEquivalent || inv.totalAmount;
    const vat = inv.taxAmount || 0;
    if (inv.type === 'income') {
      totalIncome += eur;
      vatCollected += vat;
    } else {
      totalExpense += eur;
      vatDeductible += vat;
    }
  }

  let stockValuationEur = 0;
  for (const item of params.inventory) {
    stockValuationEur += (item.quantity || 0) * (item.unitCost || 0);
  }

  totalIncome = roundMoney(totalIncome);
  totalExpense = roundMoney(totalExpense);
  const netResult = roundMoney(totalIncome - totalExpense);
  const vatPayable = roundMoney(vatCollected - vatDeductible);
  stockValuationEur = roundMoney(stockValuationEur);

  const rawHashInput = `${params.month}|${totalIncome}|${totalExpense}|${netResult}|${monthInvoices.length}`;
  let hashVal = 0;
  for (let i = 0; i < rawHashInput.length; i++) {
    hashVal = (hashVal << 5) - hashVal + rawHashInput.charCodeAt(i);
    hashVal |= 0;
  }
  const reportHash = `fech-${Math.abs(hashVal).toString(16).padStart(8, '0')}`;

  return {
    id: `close-${params.month}-${Date.now()}`,
    month: params.month,
    closedAt: new Date().toISOString(),
    closedBy: params.closedBy,
    version: params.version ?? 1,
    status: 'closed',
    snapshot: {
      totalIncome,
      totalExpense,
      netResult,
      vatPayable,
      stockValuationEur,
      invoiceCount: monthInvoices.length,
      reportHash,
    },
    reopenings: [],
  };
}

export function parseCsvWithMapping(params: {
  csvText: string;
  config: CsvMappingConfig;
  existingInvoices: Invoice[];
  defaultUserId: string;
}): { validRows: Invoice[]; duplicates: Invoice[]; errors: string[] } {
  const errors: string[] = [];
  const validRows: Invoice[] = [];
  const duplicates: Invoice[] = [];

  const lines = params.csvText.split(/\r?\n/).filter((l) => l.trim().length > 0);
  if (lines.length === 0) {
    return { validRows, duplicates, errors: ['Arquivo CSV vazio.'] };
  }

  const delimiter = params.config.delimiter || ';';
  const startIdx = params.config.hasHeader ? 1 : 0;

  let dateIdx = 0;
  let vendorIdx = 1;
  let amtIdx = 2;
  let numIdx = -1;
  let catIdx = 3;
  let ccIdx = 4;

  if (params.config.hasHeader && lines.length > 0) {
    const headerCols = lines[0].split(delimiter).map((c) => c.replace(/^["']|["']$/g, '').trim().toLowerCase());
    const findCol = (name?: string) => {
      if (!name) return -1;
      return headerCols.indexOf(name.toLowerCase());
    };
    const dIdx = findCol(params.config.dateColumn);
    if (dIdx !== -1) dateIdx = dIdx;
    const vIdx = findCol(params.config.vendorColumn);
    if (vIdx !== -1) vendorIdx = vIdx;
    const aIdx = findCol(params.config.amountColumn);
    if (aIdx !== -1) amtIdx = aIdx;
    const nIdx = findCol(params.config.invoiceNumberColumn);
    if (nIdx !== -1) numIdx = nIdx;
    const cIdx = findCol(params.config.categoryColumn);
    if (cIdx !== -1) catIdx = cIdx;
    const ccCol = findCol(params.config.costCenterColumn);
    if (ccCol !== -1) ccIdx = ccCol;
  }

  for (let i = startIdx; i < lines.length; i++) {
    const rawLine = lines[i];
    const cols = rawLine.split(delimiter).map((c) => c.replace(/^["']|["']$/g, '').trim());
    if (cols.length < 2) continue;

    const dateStr = (dateIdx >= 0 && cols[dateIdx]) || new Date().toISOString().slice(0, 10);
    const vendor = (vendorIdx >= 0 && cols[vendorIdx]) || 'Fornecedor Importado';
    const invoiceNumber = (numIdx >= 0 && cols[numIdx]) || `CSV-${i + 1}`;
    const rawAmt = (amtIdx >= 0 && cols[amtIdx]) || '0';
    const cleanAmt = parseFloat(rawAmt.replace(',', '.').replace(/[^0-9.-]/g, '')) || 0;
    const cat = (catIdx >= 0 && cols[catIdx]) || 'Importado CSV';
    const costCenter = (ccIdx >= 0 && cols[ccIdx]) || '';

    const inv: Invoice = {
      id: `inv-csv-${Date.now()}-${i}`,
      userId: params.defaultUserId,
      vendor,
      invoiceNumber,
      issueDate: dateStr.includes('/') ? dateStr.split('/').reverse().join('-') : dateStr,
      dueDate: dateStr.includes('/') ? dateStr.split('/').reverse().join('-') : dateStr,
      type: cleanAmt < 0 ? 'expense' : 'income',
      category: cat,
      currency: 'EUR',
      subtotal: Math.abs(cleanAmt) / 1.2,
      taxRate: 20,
      taxAmount: Math.abs(cleanAmt) - Math.abs(cleanAmt) / 1.2,
      totalAmount: Math.abs(cleanAmt),
      eurEquivalent: Math.abs(cleanAmt),
      sha256Hash: `hash-csv-${vendor}-${cleanAmt}-${dateStr}-${invoiceNumber}`,
      status: 'pending',
      source: 'upload',
      costCenter: costCenter || undefined,
      itemsSummary: `Importação CSV · ${vendor}`,
    };

    const isDup = params.existingInvoices.some(
      (e) =>
        (e.invoiceNumber && e.invoiceNumber.toLowerCase() === inv.invoiceNumber.toLowerCase()) ||
        (e.vendor.toLowerCase() === inv.vendor.toLowerCase() &&
          Math.abs(e.totalAmount - inv.totalAmount) < 0.01 &&
          e.issueDate === inv.issueDate),
    );

    if (isDup) {
      duplicates.push(inv);
    } else {
      validRows.push(inv);
    }
  }

  return { validRows, duplicates, errors };
}

export const FREE_EMAIL_NATIVE_SYNC_BATCH_LIMIT = 15;

/**
 * Normalizes any email/RFC-2822/ISO/European date string to strict YYYY-MM-DD
 * required by Firestore rules (`^[0-9]{4}-[0-9]{2}-[0-9]{2}$`).
 */
export function normalizeEmailDateToIso(rawDate?: string, fallbackDate = new Date()): string {
  const fallbackIso = fallbackDate.toISOString().slice(0, 10);
  if (!rawDate || !rawDate.trim()) return fallbackIso;
  const s = rawDate.trim();

  // Direct YYYY-MM-DD prefix
  const isoMatch = s.match(/(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    const [, y, m, d] = isoMatch;
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${m}-${d}`;
    }
  }

  // European DD/MM/YYYY or DD-MM-YYYY
  const euMatch = s.match(/\b(\d{2})[\/\-](\d{2})[\/\-](\d{4})\b/);
  if (euMatch) {
    const [, d, m, y] = euMatch;
    if (Number(m) >= 1 && Number(m) <= 12 && Number(d) >= 1 && Number(d) <= 31) {
      return `${y}-${m}-${d}`;
    }
  }

  // RFC 2822 / JS Date string
  const parsed = new Date(s);
  if (Number.isFinite(parsed.getTime())) {
    return parsed.toISOString().slice(0, 10);
  }
  return fallbackIso;
}

/**
 * Resolves generic mail server MIME types (e.g. application/octet-stream)
 * into Gemini/validator-compatible invoice MIME types using filename extensions.
 */
export function normalizeInvoiceMimeType(mimeType: string | undefined, filename: string): string {
  const raw = (mimeType || '').split(';')[0].trim().toLowerCase();
  if (
    raw === 'application/pdf' ||
    raw === 'image/png' ||
    raw === 'image/jpeg' ||
    raw === 'image/webp'
  ) {
    return raw;
  }
  if (raw === 'image/jpg') return 'image/jpeg';

  const lower = (filename || '').toLowerCase();
  if (lower.endsWith('.pdf')) return 'application/pdf';
  if (lower.endsWith('.png')) return 'image/png';
  if (lower.endsWith('.jpg') || lower.endsWith('.jpeg')) return 'image/jpeg';
  if (lower.endsWith('.webp')) return 'image/webp';
  return raw || 'application/pdf';
}

const INVOICE_OR_RECEIPT_KEYWORDS = [
  'fatura',
  'faturas',
  'factura',
  'facturas',
  'facture',
  'factures',
  'invoice',
  'invoices',
  'recibo',
  'recibos',
  'receipt',
  'receipts',
  'recu',
  'nota fiscal',
  'nf-e',
  'nfse',
  'danfe',
  'avoir',
  'credit note',
  'comprovante',
  'paiement',
  'pagamento',
  'payment',
  'billing',
  'facturation',
  'faturacao',
];

export function isLikelyInvoiceOrReceiptEmail(params: {
  subject: string;
  snippet?: string;
  bodyText?: string;
  from?: string;
  attachmentNames?: string[];
  keywordFilter?: string;
}): boolean {
  const haystack = [
    params.subject,
    params.snippet || '',
    params.bodyText || '',
    params.from || '',
    ...(params.attachmentNames || []),
  ]
    .join(' ')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  const userQ = (params.keywordFilter || '')
    .trim()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();

  if (userQ && !haystack.includes(userQ)) {
    return false;
  }

  if (INVOICE_OR_RECEIPT_KEYWORDS.some((kw) => haystack.includes(kw))) {
    return true;
  }

  // Also include if user explicitly searched or if it carries a PDF invoice-like attachment
  if (userQ) return true;
  return (params.attachmentNames || []).some((name) => /\.(pdf)$/i.test(name));
}

function cleanEmailVendor(fromRaw: string, subjectRaw: string): string {
  const displayMatch = fromRaw.match(/^\s*"?([^"<]+?)"?\s*<[^>]+>/);
  if (displayMatch && displayMatch[1].trim().length >= 2) {
    return displayMatch[1].trim().slice(0, 140);
  }
  const emailMatch = fromRaw.match(/([a-zA-Z0-9._%+-]+)@([a-zA-Z0-9.-]+)/);
  if (emailMatch) {
    const domainParts = emailMatch[2].split('.');
    const rootDomain = domainParts.length >= 2 ? domainParts[domainParts.length - 2] : domainParts[0];
    if (rootDomain && rootDomain.length >= 2 && !['gmail', 'outlook', 'hotmail', 'yahoo'].includes(rootDomain.toLowerCase())) {
      return rootDomain.charAt(0).toUpperCase() + rootDomain.slice(1);
    }
    return emailMatch[1].slice(0, 140);
  }
  const cleanSub = subjectRaw.trim();
  return (cleanSub || fromRaw || 'Fornecedor E-mail').slice(0, 140);
}

function extractCurrencyFromEmailText(text: string): CurrencyCode {
  if (/(\bBRL\b|R\$\s*\d)/i.test(text)) return 'BRL';
  if (/(\bGBP\b|£\s*\d|\d\s*£)/i.test(text)) return 'GBP';
  if (/(\bUSD\b|\$\s*\d)/i.test(text) && !/R\$/i.test(text)) return 'USD';
  return 'EUR';
}

function extractTotalAmountFromEmailText(text: string): number {
  const labeledPatterns = [
    /(?:total(?:\s+ttc|\s+geral|\s+a\s+pagar|\s+amount|\s+due)?|montant\s+ttc|amount\s+paid|grand\s+total|valor\s+total|pago)\s*[:\-]?\s*(?:EUR|BRL|USD|GBP|€|R\$|\$|£)?\s*([0-9]{1,3}(?:[.\s][0-9]{3})*(?:,[0-9]{2})|[0-9]+(?:[.,][0-9]{2}))/i,
    /(?:€|R\$|\$|£)\s*([0-9]{1,3}(?:[.\s][0-9]{3})*(?:,[0-9]{2})|[0-9]+(?:[.,][0-9]{2}))/,
    /([0-9]{1,3}(?:[.\s][0-9]{3})*(?:,[0-9]{2})|[0-9]+(?:[.,][0-9]{2}))\s*(?:€|EUR|BRL|USD|GBP)/i,
  ];
  for (const re of labeledPatterns) {
    const m = text.match(re);
    if (m && m[1]) {
      const val = normalizeEuropeanNumber(m[1]);
      if (Number.isFinite(val) && val > 0 && val <= 10000000) {
        return roundMoney(val);
      }
    }
  }
  return 0;
}

function extractTaxRateFromEmailText(text: string): number {
  const m = text.match(/(?:TVA|IVA|VAT|TAX)\s*[:\-]?\s*(\d{1,2}(?:[.,]\d{1,2})?)\s*%/i);
  if (m && m[1]) {
    const rate = normalizeEuropeanNumber(m[1]);
    if (Number.isFinite(rate) && rate >= 0 && rate <= 40) {
      return roundMoney(rate);
    }
  }
  return 20;
}

function extractInvoiceNumberFromEmailText(text: string, fallbackId: string): string {
  const patterns = [
    /(?:#|(?:fatura|factura|facture|invoice|recibo|receipt|nf-e|ref)\s*(?:n[º°o]?|no\.?|number|#|:)?\s*)([A-Z]{1,6}[-_/]?\d{2,6}(?:[-_/]\d{2,8}){0,2})/i,
    /\b([A-Z]{2,5}-\d{4}-\d{2,6})\b/,
    /\b(FT-[A-Z0-9-]{4,24}|FA-[A-Z0-9-]{4,24}|INV-[A-Z0-9-]{4,24})\b/i,
  ];
  for (const re of patterns) {
    const m = text.match(re);
    if (m && m[1]) {
      return m[1].trim().slice(0, 80);
    }
  }
  return (fallbackId || 'EMAIL-DOC').slice(0, 80);
}

/**
 * Deterministic 0-token invoice & receipt parser for Free native email sync
 * (and preview/fallback without consuming AI tokens).
 */
export function parseEmailReceiptFree(params: {
  provider: string;
  messageId: string;
  from: string;
  subject: string;
  date?: string;
  snippet?: string;
  bodyText?: string;
  filename?: string;
  sha256Hash: string;
  defaultCategory?: string;
}): Invoice {
  const combinedText = [
    params.subject,
    params.filename || '',
    params.snippet || '',
    params.bodyText || '',
  ].join('\n');

  const vendor = cleanEmailVendor(params.from, params.subject);
  const issueDate = normalizeEmailDateToIso(params.date);
  const baseNumberFallback = params.filename
    ? params.filename.replace(/\.[^.]+$/, '')
    : params.messageId.slice(0, 12);
  const invoiceNumber = extractInvoiceNumberFromEmailText(combinedText, baseNumberFallback);
  const currency = extractCurrencyFromEmailText(combinedText);
  const totalAmount = extractTotalAmountFromEmailText(combinedText);
  const taxRate = totalAmount > 0 ? extractTaxRateFromEmailText(combinedText) : 20;
  const subtotal = totalAmount > 0 ? roundMoney(totalAmount / (1 + taxRate / 100)) : 0;
  const taxAmount = totalAmount > 0 ? roundMoney(totalAmount - subtotal) : 0;

  const isIncomeHint =
    /(cliente|customer\s+payment|payout|virement\s+recu|received\s+from\s+client|recibo\s+de\s+pagamento\s+recebido)/i.test(
      combinedText,
    ) && !/(fatura|facture|invoice|receipt\s+from|votre\s+facture|sua\s+fatura)/i.test(combinedText);

  const lowerAll = combinedText.toLowerCase();
  let category = params.defaultCategory || 'Serviços & Operações';
  if (/ovh|aws|google\s*cloud|azure|hosting|serveur|cloud|saas|stripe/.test(lowerAll)) {
    category = 'Cloud & Software';
  } else if (/edp|engie|edf|eletric|energy|energia|gaz|agua/.test(lowerAll)) {
    category = 'Energia & Utilidades';
  } else if (/uber|bolt|sncf|fret|transport|frete|livraison|flight|hotel/.test(lowerAll)) {
    category = 'Transporte & Logística';
  } else if (/poisson|mar[eé]e|mercado|food|aliment|insumo|metro\s*france/.test(lowerAll)) {
    category = 'Fornecedores & Insumos';
  }

  const refTag = formatEmailSyncRefTag(params.provider, params.messageId);
  const cleanSummaryBody = [params.subject, params.filename || '']
    .filter(Boolean)
    .join(' · ')
    .slice(0, 1800);

  return {
    id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    userId: '',
    vendor: vendor.slice(0, 180),
    invoiceNumber: invoiceNumber.slice(0, 80),
    issueDate,
    type: isIncomeHint ? 'income' : 'expense',
    category: category.slice(0, 80),
    currency,
    subtotal,
    taxRate,
    taxAmount,
    totalAmount,
    eurEquivalent: convertCurrency(totalAmount, currency, 'EUR'),
    sha256Hash: params.sha256Hash,
    status: 'pending',
    source: 'email',
    itemsSummary: `${cleanSummaryBody} ${refTag}`.trim().slice(0, 2000),
  };
}

/**
 * Lightweight browser-safe .eml / plain email file parser so users can attach
 * exported e-mails directly without requiring Gmail/Outlook OAuth.
 */
export function parseEmlToEmailCandidate(rawContent: string, filename: string): {
  messageId: string;
  threadId: string;
  provider: 'gmail' | 'outlook';
  subject: string;
  from: string;
  date: string;
  snippet: string;
  bodyText: string;
  attachments: Array<{
    attachmentId: string;
    filename: string;
    mimeType: string;
    size: number;
    inlineData?: string;
  }>;
} {
  const unfolded = rawContent.replace(/\r?\n[ \t]+/g, ' ');
  const splitIdx = unfolded.search(/\r?\n\r?\n/);
  const headerBlock = splitIdx >= 0 ? unfolded.slice(0, splitIdx) : unfolded;
  const bodyBlock = splitIdx >= 0 ? unfolded.slice(splitIdx).trim() : '';

  const getHeader = (name: string): string => {
    const re = new RegExp(`^${name}:\\s*(.+)$`, 'im');
    return headerBlock.match(re)?.[1]?.trim() || '';
  };

  const subject = getHeader('Subject') || filename.replace(/\.[^.]+$/, '') || 'E-mail anexado';
  const from = getHeader('From') || 'desconhecido@email.local';
  const date = normalizeEmailDateToIso(getHeader('Date'));
  const rawMsgId = getHeader('Message-ID').replace(/[<>]/g, '') || `eml-${filename}-${rawContent.length}`;

  const attachments: Array<{
    attachmentId: string;
    filename: string;
    mimeType: string;
    size: number;
    inlineData?: string;
  }> = [];

  const boundaryMatch = headerBlock.match(/boundary="?([^"\r\n;]+)"?/i);
  let extractedText = '';

  if (boundaryMatch && boundaryMatch[1]) {
    const boundary = boundaryMatch[1];
    const parts = bodyBlock.split(`--${boundary}`);
    for (let i = 0; i < parts.length; i++) {
      const part = parts[i].trim();
      if (!part || part === '--') continue;
      const pSplit = part.search(/\r?\n\r?\n/);
      if (pSplit < 0) continue;
      const pHeaders = part.slice(0, pSplit);
      const pBody = part.slice(pSplit).trim();
      const ct = pHeaders.match(/^Content-Type:\s*([^;\r\n]+)/im)?.[1]?.trim().toLowerCase() || '';
      const disp = pHeaders.match(/^Content-Disposition:\s*([^\r\n]+)/im)?.[1] || '';
      const enc = pHeaders.match(/^Content-Transfer-Encoding:\s*([^\r\n]+)/im)?.[1]?.trim().toLowerCase() || '';
      const nameMatch =
        disp.match(/filename="?([^"\r\n;]+)"?/i)?.[1] ||
        pHeaders.match(/name="?([^"\r\n;]+)"?/i)?.[1];

      if (nameMatch || ct === 'application/pdf' || ct.startsWith('image/')) {
        const cleanFile = (nameMatch || `anexo-${i + 1}.pdf`).trim();
        const normMime = normalizeInvoiceMimeType(ct, cleanFile);
        const cleanB64 = enc === 'base64' ? pBody.replace(/\s+/g, '') : undefined;
        attachments.push({
          attachmentId: `eml-att-${i + 1}`,
          filename: cleanFile,
          mimeType: normMime,
          size: cleanB64 ? Math.ceil((cleanB64.length * 3) / 4) : pBody.length,
          ...(cleanB64 ? { inlineData: cleanB64 } : {}),
        });
      } else if (ct.startsWith('text/plain') && !extractedText) {
        extractedText = pBody;
      } else if (ct.startsWith('text/html') && !extractedText) {
        extractedText = pBody.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
      }
    }
  } else {
    extractedText = bodyBlock.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
  }

  const finalBody = extractedText.slice(0, 4000);
  return {
    messageId: rawMsgId.replace(/[^a-zA-Z0-9._@-]/g, '_').slice(0, 80),
    threadId: rawMsgId.slice(0, 80),
    provider: 'gmail',
    subject,
    from,
    date,
    snippet: finalBody.slice(0, 220),
    bodyText: finalBody,
    attachments,
  };
}

export interface MonthlyTrendDeltaPoint {
  month: string;
  income: number;
  expense: number;
  net: number;
  incomeDeltaPct: number | null;
  expenseDeltaPct: number | null;
}

export function computeMonthlyTrendWithDelta(
  invoices: Invoice[],
  displayCurrency: CurrencyCode,
): MonthlyTrendDeltaPoint[] {
  const monthMap = new Map<string, { income: number; expense: number }>();
  for (const inv of invoices) {
    const m = (inv.issueDate || '').slice(0, 7);
    if (!/^\d{4}-\d{2}$/.test(m)) continue;
    const bucket = monthMap.get(m) ?? { income: 0, expense: 0 };
    const converted = convertCurrency(inv.totalAmount, inv.currency, displayCurrency);
    if (inv.type === 'income') {
      bucket.income = roundMoney(bucket.income + converted);
    } else {
      bucket.expense = roundMoney(bucket.expense + converted);
    }
    monthMap.set(m, bucket);
  }

  const sorted = Array.from(monthMap.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .slice(-12);

  return sorted.map(([month, v], idx) => {
    const prev = idx > 0 ? sorted[idx - 1][1] : null;
    const calcPct = (curr: number, before: number): number | null => {
      if (!prev || before <= 0) return null;
      return roundMoney(((curr - before) / before) * 100);
    };
    return {
      month,
      income: v.income,
      expense: v.expense,
      net: roundMoney(v.income - v.expense),
      incomeDeltaPct: prev ? calcPct(v.income, prev.income) : null,
      expenseDeltaPct: prev ? calcPct(v.expense, prev.expense) : null,
    };
  });
}

export interface VendorBreakdownRow {
  vendorKey: string;
  vendor: string;
  totalIncome: number;
  totalExpense: number;
  net: number;
  invoiceCount: number;
  lastDate: string;
}

export function computeVendorBreakdown(
  invoices: Invoice[],
  displayCurrency: CurrencyCode,
): VendorBreakdownRow[] {
  const map = new Map<string, VendorBreakdownRow>();
  for (const inv of invoices) {
    const displayName = (inv.vendor || 'Fornecedor').trim();
    const key = normalizeTextKey(displayName) || 'fornecedor';
    const existing = map.get(key) ?? {
      vendorKey: key,
      vendor: displayName,
      totalIncome: 0,
      totalExpense: 0,
      net: 0,
      invoiceCount: 0,
      lastDate: inv.issueDate,
    };
    const amt = convertCurrency(inv.totalAmount, inv.currency, displayCurrency);
    if (inv.type === 'income') {
      existing.totalIncome = roundMoney(existing.totalIncome + amt);
    } else {
      existing.totalExpense = roundMoney(existing.totalExpense + amt);
    }
    existing.net = roundMoney(existing.totalIncome - existing.totalExpense);
    existing.invoiceCount += 1;
    if (inv.issueDate > existing.lastDate) existing.lastDate = inv.issueDate;
    map.set(key, existing);
  }
  return Array.from(map.values()).sort(
    (a, b) => (b.totalExpense + b.totalIncome) - (a.totalExpense + a.totalIncome),
  );
}

export interface MonthlyInvoiceGroup {
  month: string; // YYYY-MM
  invoices: Invoice[];
  totalIncomeEur: number;
  totalExpenseEur: number;
  count: number;
}

export function groupInvoicesByMonth(invoices: Invoice[]): MonthlyInvoiceGroup[] {
  const groups = new Map<string, MonthlyInvoiceGroup>();
  for (const inv of invoices) {
    const month = /^\d{4}-\d{2}/.test(inv.issueDate || '') ? inv.issueDate.slice(0, 7) : '0000-00';
    const g = groups.get(month) ?? {
      month,
      invoices: [],
      totalIncomeEur: 0,
      totalExpenseEur: 0,
      count: 0,
    };
    g.invoices.push(inv);
    if (inv.type === 'income') {
      g.totalIncomeEur = roundMoney(g.totalIncomeEur + (inv.eurEquivalent || 0));
    } else {
      g.totalExpenseEur = roundMoney(g.totalExpenseEur + (inv.eurEquivalent || 0));
    }
    g.count += 1;
    groups.set(month, g);
  }
  const result = Array.from(groups.values()).sort((a, b) => b.month.localeCompare(a.month));
  for (const g of result) {
    g.invoices.sort((a, b) => b.issueDate.localeCompare(a.issueDate));
  }
  return result;
}

/**
 * 0-token local heuristic extraction for Free Camera / File Upload drafts.
 * Parses vendor/number/date/amount from filename or text hint so Free users
 * get an immediate structured editable review form even without a BYOK AI key.
 */
export function extractInvoiceDraftLocally(params: {
  filename: string;
  textHint?: string;
  sha256Hash: string;
  source: 'camera' | 'upload';
  defaultTaxRate?: number;
  defaultCurrency?: CurrencyCode;
}): Partial<Invoice> {
  const rawName = (params.filename || 'documento').replace(/\.[^.]+$/, '');
  const combined = `${rawName.replace(/[_]+/g, ' ')}\n${params.textHint || ''}`.trim();

  const issueDate = normalizeEmailDateToIso(
    combined.match(/\b(\d{4}-\d{2}-\d{2}|\d{2}[\/\-]\d{2}[\/\-]\d{4})\b/)?.[1],
  );
  const detectedCurrency = params.textHint
    ? extractCurrencyFromEmailText(combined)
    : params.defaultCurrency || 'EUR';
  const totalAmount = params.textHint ? extractTotalAmountFromEmailText(combined) : 0;
  const taxRate =
    params.textHint && totalAmount > 0
      ? extractTaxRateFromEmailText(combined)
      : params.defaultTaxRate ?? 20;
  const subtotal = totalAmount > 0 ? roundMoney(totalAmount / (1 + taxRate / 100)) : 0;
  const taxAmount = totalAmount > 0 ? roundMoney(totalAmount - subtotal) : 0;
  const invoiceNumber = extractInvoiceNumberFromEmailText(
    combined,
    `DOC-${rawName.slice(0, 12).toUpperCase().replace(/[^A-Z0-9-]/g, '') || '001'}`,
  );

  // Clean probable vendor token from filename words before digits
  const nameTokens = rawName
    .replace(/[-_]+/g, ' ')
    .replace(/\b(fatura|facture|invoice|recibo|receipt|scan|cam|camera|img|photo|doc)\b/gi, '')
    .replace(/\b\d{4,}\b/g, '')
    .trim();
  const vendor =
    nameTokens.length >= 2
      ? nameTokens
          .split(/\s+/)
          .slice(0, 4)
          .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
          .join(' ')
          .slice(0, 140)
      : 'Fornecedor a confirmar';

  return {
    vendor,
    invoiceNumber,
    issueDate,
    type: 'expense',
    category: 'Serviços & Operações',
    currency: detectedCurrency,
    subtotal,
    taxRate,
    taxAmount,
    totalAmount,
    eurEquivalent: convertCurrency(totalAmount, detectedCurrency, 'EUR'),
    sha256Hash: params.sha256Hash,
    status: 'pending',
    source: params.source,
    itemsSummary: params.filename.slice(0, 180),
  };
}
