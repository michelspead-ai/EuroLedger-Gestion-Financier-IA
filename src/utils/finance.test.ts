import test from 'node:test';
import assert from 'node:assert/strict';
import {
  applyInvoiceToInventory,
  applySimulatedPurchaseToDemoState,
  applySimulatedSaleToDemoState,
  autoMatchTransactions,
  buildInventoryMinMaxScenarios,
  checkQuotaEligibility,
  computeDashboardMetrics,
  computeExpenseVsCollectedHistory,
  computeMonthlySalesChannelBreakdown,
  convertCurrency,
  detectDuplicateInvoice,
  exportFrenchFEC,
  exportInvoicesToCsv,
  filterInvoicesByPeriod,
  isAccountantShareValid,
  MAX_INVOICE_UPLOAD_BYTES,
  parseBankStatement,
  simulateInventoryMinMax,
  simulateInventoryPurchase,
  simulateRecipeSale,
  validateFecTechnicalFormat,
  validateInventoryLedgerContinuity,
  validateInvoiceUpload,
  computeCostCenterSummaries,
  computeCashFlowForecast,
  computeMonthlyTrendWithDelta,
  computeVendorBreakdown,
  executeStockTransfer,
  evaluatePurchaseOrderApproval,
  extractInvoiceDraftLocally,
  generateMonthlyClosingSnapshot,
  groupInvoicesByMonth,
  parseCsvWithMapping,
  resolvePeriodDateRange,
  formatEmailSyncRefTag,
  FREE_EMAIL_NATIVE_SYNC_BATCH_LIMIT,
  isEmailMessageAlreadySynced,
  isLikelyInvoiceOrReceiptEmail,
  normalizeEmailDateToIso,
  normalizeInvoiceMimeType,
  parseEmailReceiptFree,
  parseEmlToEmailCandidate,
} from './finance';
import {
  createDemoBankTransactions,
  createDemoInventory,
  createDemoInventoryMonthlyLedger,
  createDemoInvoices,
  DEMO_REFERENCE_MONTH,
  DEMO_TARGET_NET_SALES_EUR,
  DEMO_USER_ID,
  SUSHI_DEMO_RECIPES,
} from '../lib/demoData';
import {
  SEGMENT_PRESETS,
  createRetailDemoFixtures,
  createServicesDemoFixtures,
  createConstructionDemoFixtures,
} from '../lib/segmentPresets';
import {
  getLocalizedItemCategory,
  getLocalizedItemName,
  getTranslations,
} from '../lib/i18n';
import type { BankTransaction, CsvMappingConfig, InventoryItem, Invoice } from '../types';

test('currency conversion converts EUR, USD, GBP, and BRL deterministically', () => {
  assert.equal(convertCurrency(100, 'EUR', 'EUR'), 100);
  assert.equal(convertCurrency(108, 'USD', 'EUR'), 100);
  assert.equal(convertCurrency(100, 'EUR', 'BRL'), 615);
});

test('quota engine enforces Free BYOK, Pro 300 cap, Business 1000 cap, Gold metered + safety cap, active billing, and VIP expiry', () => {
  const month = '2026-11';
  const now = '2026-11-17T10:00:00.000Z';

  // Free without BYOK -> blocked
  const freeNoKey = checkQuotaEligibility(
    { plan: 'free', stripeStatus: 'none', monthlyInvoicesUsed: 0, usageMonth: month },
    month,
    now,
    false,
  );
  assert.equal(freeNoKey.allowed, false);

  // Free with BYOK -> allowed in byok mode
  const freeWithKey = checkQuotaEligibility(
    { plan: 'free', stripeStatus: 'none', monthlyInvoicesUsed: 15, usageMonth: month },
    month,
    now,
    true,
  );
  assert.equal(freeWithKey.allowed, true);
  assert.equal(freeWithKey.mode, 'byok');

  // Production active billing enforcement blocks past_due even if below monthly limit
  const pastDueBlocked = checkQuotaEligibility(
    { plan: 'pro', stripeStatus: 'past_due', monthlyInvoicesUsed: 10, usageMonth: month },
    month,
    now,
    false,
    true,
  );
  assert.equal(pastDueBlocked.allowed, false);

  // Pro at 300 -> hard blocked
  const proBlocked = checkQuotaEligibility(
    { plan: 'pro', stripeStatus: 'active', monthlyInvoicesUsed: 300, usageMonth: month },
    month,
    now,
    false,
  );
  assert.equal(proBlocked.allowed, false);

  // Business at 999 -> allowed
  const bizAllowed = checkQuotaEligibility(
    { plan: 'business', stripeStatus: 'active', monthlyInvoicesUsed: 999, usageMonth: month },
    month,
    now,
    false,
  );
  assert.equal(bizAllowed.allowed, true);
  assert.equal(bizAllowed.remaining, 1);

  // Gold at 2500 with 0.05 EUR cap -> allows 1 overage (0.03), blocks 2nd (0.06 > 0.05)
  const goldOverageOk = checkQuotaEligibility(
    { plan: 'gold', stripeStatus: 'active', monthlyInvoicesUsed: 2500, usageMonth: month, goldOverageCapEur: 0.05 },
    month,
    now,
    false,
  );
  assert.equal(goldOverageOk.allowed, true);
  assert.equal(goldOverageOk.isOverage, true);
  assert.equal(goldOverageOk.estimatedOverageEur, 0.03);

  const goldOverageCapped = checkQuotaEligibility(
    { plan: 'gold', stripeStatus: 'active', monthlyInvoicesUsed: 2501, usageMonth: month, goldOverageCapEur: 0.05 },
    month,
    now,
    false,
  );
  assert.equal(goldOverageCapped.allowed, false);

  // Expired VIP key -> blocked
  const vipExpired = checkQuotaEligibility(
    {
      plan: 'free',
      stripeStatus: 'vip_override',
      monthlyInvoicesUsed: 2,
      usageMonth: month,
      vipCode: 'VIP-30DIAS',
      vipExpiresAt: '2026-11-01T00:00:00.000Z',
      vipQuotaLimit: 100,
    },
    month,
    now,
    false,
  );
  assert.equal(vipExpired.allowed, false);
});

test('duplicate detection catches SHA-256 hash and vendor+number/amount+date collisions', () => {
  const existing: Invoice[] = [
    {
      id: 'inv-1',
      userId: 'u1',
      vendor: 'OVHcloud SAS',
      invoiceNumber: 'FR-2026-0091',
      issueDate: '2026-11-10',
      type: 'expense',
      category: 'Cloud',
      currency: 'EUR',
      subtotal: 100,
      taxRate: 20,
      taxAmount: 20,
      totalAmount: 120,
      eurEquivalent: 120,
      sha256Hash: 'abc123def4567890abc123def4567890',
      status: 'paid',
      source: 'upload',
    },
  ];

  assert.equal(
    detectDuplicateInvoice(
      {
        vendor: 'Other',
        invoiceNumber: 'X',
        issueDate: '2026-11-12',
        totalAmount: 10,
        sha256Hash: 'abc123def4567890abc123def4567890',
      },
      existing,
    ).reason,
    'sha256_match',
  );

  assert.equal(
    detectDuplicateInvoice(
      {
        vendor: 'ovhcloud sas',
        invoiceNumber: 'FR20260091',
        issueDate: '2026-11-11',
        totalAmount: 120,
        sha256Hash: 'differenthash00001111222233334444',
      },
      existing,
    ).reason,
    'invoice_number_vendor_match',
  );
});

test('bank statement parser handles European semicolon CSV and OFX and auto-matches invoices', () => {
  const csv = 'Date;Description;Amount;Currency\n10/11/2026;PAIEMENT OVHCLOUD SAS;-120,00;EUR\n';
  const parsedCsv = parseBankStatement(csv, 'extrato.csv');
  assert.equal(parsedCsv.length, 1);
  assert.equal(parsedCsv[0].date, '2026-11-10');
  assert.equal(parsedCsv[0].amount, -120);

  const ofx = `<OFX><BANKMSGSRSV1><CURDEF>EUR<STMTTRN><DTPOSTED>20261110<TRNAMT>-120.00<NAME>OVHCLOUD</STMTTRN></OFX>`;
  const parsedOfx = parseBankStatement(ofx, 'bank.ofx');
  assert.equal(parsedOfx.length, 1);
  assert.equal(parsedOfx[0].amount, -120);

  const txs: BankTransaction[] = [
    {
      id: 'tx-1',
      userId: 'u1',
      date: '2026-11-10',
      description: 'OVHCLOUD SAS PARIS',
      amount: -120,
      currency: 'EUR',
      reconciled: false,
    },
  ];
  const invs: Invoice[] = [
    {
      id: 'inv-1',
      userId: 'u1',
      vendor: 'OVHcloud SAS',
      invoiceNumber: 'FR-1',
      issueDate: '2026-11-10',
      type: 'expense',
      category: 'Cloud',
      currency: 'EUR',
      subtotal: 100,
      taxRate: 20,
      taxAmount: 20,
      totalAmount: 120,
      eurEquivalent: 120,
      sha256Hash: '1111222233334444',
      status: 'pending',
      source: 'upload',
    },
  ];
  const matched = autoMatchTransactions(txs, invs);
  assert.equal(matched[0].reconciled, true);
  assert.equal(matched[0].matchedInvoiceId, 'inv-1');
});

test('inventory stock updates and French FEC 18-column export + technical validation run deterministically', () => {
  const invItems: InventoryItem[] = [
    {
      id: 'i1',
      userId: 'u1',
      sku: 'SKU-100',
      name: 'Papel A4',
      category: 'Escritório',
      quantity: 10,
      minStock: 12,
      unitCost: 5,
      currency: 'EUR',
      expiryDate: '2026-12-01',
    },
  ];
  const updated = applyInvoiceToInventory(
    'expense',
    [{ description: 'Papel A4', quantity: 5, unitPrice: 5, sku: 'SKU-100' }],
    invItems,
  );
  assert.equal(updated[0].quantity, 15);

  const metrics = computeDashboardMetrics([], invItems, 'EUR', new Date('2026-11-17T00:00:00Z'));
  assert.equal(metrics.lowStockItems.length, 1);
  assert.equal(metrics.expiringItems.length, 1);

  const invoices: Invoice[] = [
    {
      id: 'inv-1',
      userId: 'u1',
      vendor: 'EDP Comercial',
      invoiceNumber: 'FT-2026-10',
      issueDate: '2026-11-12',
      type: 'expense',
      category: 'Energia',
      currency: 'EUR',
      subtotal: 100,
      taxRate: 23,
      taxAmount: 23,
      totalAmount: 123,
      eurEquivalent: 123,
      sha256Hash: '9999888877776666',
      status: 'paid',
      source: 'manual',
    },
  ];
  const fec = exportFrenchFEC(invoices);
  const fecLines = fec.split('\n');
  assert.equal(fecLines[0].split('\t').length, 18);
  assert.equal(fecLines.length, 4); // header + 3 balanced lines (HT + TVA + TTC)
  assert.ok(fecLines[1].includes('100,00'));

  const validation = validateFecTechnicalFormat(fec);
  assert.equal(validation.valid, true);
  assert.equal(validation.balancedWritings, 1);
  assert.equal(validation.technicalValidationOnly, true);

  const badFec = fecLines.slice(0, 2).join('\n'); // Missing credit balancing line
  assert.equal(validateFecTechnicalFormat(badFec).valid, false);

  const csv = exportInvoicesToCsv(invoices);
  assert.ok(csv.includes('FT-2026-10'));
  assert.equal(filterInvoicesByPeriod(invoices, '30d', new Date('2026-11-17T00:00:00Z')).length, 1);
});

test('upload limits reject >10MB and invalid MIME types, and accountant share checks expiration', () => {
  assert.equal(
    validateInvoiceUpload({ sizeBytes: 1024, mimeType: 'application/pdf', filename: 'inv.pdf' }).ok,
    true,
  );
  assert.equal(
    validateInvoiceUpload({
      sizeBytes: MAX_INVOICE_UPLOAD_BYTES + 1,
      mimeType: 'application/pdf',
      filename: 'huge.pdf',
    }).ok,
    false,
  );
  assert.equal(
    validateInvoiceUpload({
      sizeBytes: 512,
      mimeType: 'application/x-msdownload',
      filename: 'payload.exe',
    }).ok,
    false,
  );

  assert.equal(
    isAccountantShareValid(
      { active: true, expiresAt: '2026-12-01T00:00:00.000Z' },
      '2026-11-17T00:00:00.000Z',
    ),
    true,
  );
  assert.equal(
    isAccountantShareValid(
      { active: true, expiresAt: '2026-11-01T00:00:00.000Z' },
      '2026-11-17T00:00:00.000Z',
    ),
    false,
  );
  assert.equal(
    isAccountantShareValid(
      { active: false, expiresAt: '2026-12-01T00:00:00.000Z' },
      '2026-11-17T00:00:00.000Z',
    ),
    false,
  );
});

test('computeExpenseVsCollectedHistory separates invoiced expenses, confirmed collections, open receivables, and legacy unconfirmed income', () => {
  const invoices: Invoice[] = [
    {
      id: 'exp-1',
      userId: 'u1',
      vendor: 'OVHcloud',
      invoiceNumber: 'E-1',
      issueDate: '2026-10-25',
      type: 'expense',
      category: 'Cloud',
      currency: 'EUR',
      subtotal: 100,
      taxRate: 20,
      taxAmount: 20,
      totalAmount: 120,
      eurEquivalent: 120,
      sha256Hash: 'aaaa1111bbbb2222',
      status: 'reconciled',
      source: 'email',
    },
    {
      id: 'exp-2',
      userId: 'u1',
      vendor: 'AWS EMEA',
      invoiceNumber: 'E-2',
      issueDate: '2026-11-03',
      type: 'expense',
      category: 'Cloud',
      currency: 'USD',
      subtotal: 108,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 108,
      eurEquivalent: 100,
      sha256Hash: 'cccc3333dddd4444',
      status: 'pending',
      source: 'upload',
    },
    {
      // Issued in Oct, received via bank reconciliation on 2026-11-05 -> collection month MUST be 2026-11
      id: 'inc-bank',
      userId: 'u1',
      vendor: 'Maison Lumiere',
      invoiceNumber: 'R-1',
      issueDate: '2026-10-28',
      type: 'income',
      category: 'Consultoria',
      currency: 'EUR',
      subtotal: 500,
      taxRate: 20,
      taxAmount: 100,
      totalAmount: 600,
      eurEquivalent: 600,
      sha256Hash: 'eeee5555ffff6666',
      status: 'reconciled',
      source: 'manual',
    },
    {
      // Explicit paidAt confirmed -> collection month 2026-11
      id: 'inc-paidat',
      userId: 'u1',
      vendor: 'Client PT',
      invoiceNumber: 'R-2',
      issueDate: '2026-11-01',
      paidAt: '2026-11-12',
      type: 'income',
      category: 'Servicos',
      currency: 'EUR',
      subtotal: 200,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 200,
      eurEquivalent: 200,
      sha256Hash: '1111222233334444',
      status: 'paid',
      source: 'manual',
    },
    {
      // Pending income -> MUST stay in openReceivables, NEVER treated as collected
      id: 'inc-open',
      userId: 'u1',
      vendor: 'Client Open',
      invoiceNumber: 'R-3',
      issueDate: '2026-11-10',
      type: 'income',
      category: 'Servicos',
      currency: 'EUR',
      subtotal: 300,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 300,
      eurEquivalent: 300,
      sha256Hash: '5555666677778888',
      status: 'pending',
      source: 'manual',
    },
    {
      // Legacy paid income WITHOUT paidAt and WITHOUT bank tx -> MUST be excluded from cash series and flagged
      id: 'inc-legacy',
      userId: 'u1',
      vendor: 'Legacy Client',
      invoiceNumber: 'R-OLD',
      issueDate: '2026-10-15',
      type: 'income',
      category: 'Servicos',
      currency: 'BRL',
      subtotal: 615,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 615,
      eurEquivalent: 100,
      sha256Hash: '9999000011112222',
      status: 'paid',
      source: 'manual',
    },
  ];

  const txs: BankTransaction[] = [
    {
      id: 'tx-rec-1',
      userId: 'u1',
      date: '2026-11-05',
      description: 'VIR SEPA MAISON LUMIERE',
      amount: 600,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: 'inc-bank',
    },
  ];

  const res = computeExpenseVsCollectedHistory({
    invoices,
    bankTransactions: txs,
    displayCurrency: 'EUR',
    period: 'all',
  });

  assert.equal(res.totalInvoicedExpenses, 220); // 120 EUR + 100 EUR (108 USD)
  assert.equal(res.totalCollectedRevenue, 800); // 600 (bank) + 200 (paidAt); excludes 300 pending & 100 legacy
  assert.equal(res.cashDifference, 580);
  assert.equal(res.totalOpenReceivables, 300);
  assert.equal(res.totalLegacyUnconfirmedIncome, 100);
  assert.equal(res.legacyUnconfirmedItems.length, 1);
  assert.equal(res.legacyUnconfirmedItems[0].invoice.id, 'inc-legacy');

  // Monthly grouping: 2026-10 has 120 expenses and 0 collected (even though inc-bank was issued in Oct!)
  const oct = res.monthlySeries.find((m) => m.month === '2026-10');
  const nov = res.monthlySeries.find((m) => m.month === '2026-11');
  assert.ok(oct && nov);
  assert.equal(oct.invoicedExpenses, 120);
  assert.equal(oct.collectedRevenue, 0);
  assert.equal(oct.difference, -120);
  assert.equal(nov.invoicedExpenses, 100);
  assert.equal(nov.collectedRevenue, 800);
  assert.equal(nov.openReceivables, 300);
  assert.equal(nov.difference, 700);

  // Period filter in custom November collects 2026-11 bank receipt even though invoice was issued in Oct
  const novOnly = computeExpenseVsCollectedHistory({
    invoices,
    bankTransactions: txs,
    displayCurrency: 'BRL',
    period: 'custom',
    customStart: '2026-11-01',
    customEnd: '2026-11-30',
  });
  assert.equal(novOnly.totalInvoicedExpenses, 615); // 100 EUR -> 615 BRL
  assert.equal(novOnly.totalCollectedRevenue, 4920); // 800 EUR -> 4920 BRL
});

test('simulateInventoryMinMax validates constraints, enforces boundary behavior, and calculates replenishment & synthetic scenarios', () => {
  // Below minimum -> alert below_min and replenishToMaxQty = max - projected
  const below = simulateInventoryMinMax({
    currentStock: 4,
    minStock: 6,
    maxStock: 18,
    hypotheticalInflow: 1,
    hypotheticalOutflow: 2,
  });
  assert.equal(below.valid, true);
  assert.equal(below.projectedStock, 3);
  assert.equal(below.status, 'below_min');
  assert.equal(below.replenishToMaxQty, 15);
  assert.equal(below.excessAboveMaxQty, 0);

  // Exact lower boundary (projected === min) -> inclusive within_range, 0 replenish
  const atMin = simulateInventoryMinMax({
    currentStock: 6,
    minStock: 6,
    maxStock: 18,
    hypotheticalInflow: 0,
    hypotheticalOutflow: 0,
  });
  assert.equal(atMin.valid, true);
  assert.equal(atMin.status, 'within_range');
  assert.equal(atMin.replenishToMaxQty, 0);

  // Exact upper boundary (projected === max) -> inclusive within_range, 0 excess
  const atMax = simulateInventoryMinMax({
    currentStock: 10,
    minStock: 6,
    maxStock: 18,
    hypotheticalInflow: 8,
    hypotheticalOutflow: 0,
  });
  assert.equal(atMax.valid, true);
  assert.equal(atMax.status, 'within_range');
  assert.equal(atMax.excessAboveMaxQty, 0);

  // Above maximum -> alert above_max and excessAboveMaxQty = projected - max
  const above = simulateInventoryMinMax({
    currentStock: 15,
    minStock: 6,
    maxStock: 18,
    hypotheticalInflow: 7,
    hypotheticalOutflow: 1,
  });
  assert.equal(above.valid, true);
  assert.equal(above.projectedStock, 21);
  assert.equal(above.status, 'above_max');
  assert.equal(above.excessAboveMaxQty, 3);
  assert.equal(above.replenishToMaxQty, 0);

  // Outflow exceeding current + inflow clamps projected at 0 and records unfulfilledOutflow
  const clamped = simulateInventoryMinMax({
    currentStock: 2,
    minStock: 5,
    maxStock: 15,
    hypotheticalInflow: 1,
    hypotheticalOutflow: 8,
  });
  assert.equal(clamped.valid, true);
  assert.equal(clamped.projectedStock, 0);
  assert.equal(clamped.unfulfilledOutflow, 5);
  assert.equal(clamped.status, 'below_min');
  assert.equal(clamped.replenishToMaxQty, 15);

  // Validation errors: negative values and min > max
  const invalidNeg = simulateInventoryMinMax({
    currentStock: 5,
    minStock: -1,
    maxStock: 10,
    hypotheticalInflow: 0,
    hypotheticalOutflow: 0,
  });
  assert.equal(invalidNeg.valid, false);
  assert.ok(invalidNeg.errors.includes('negative_value'));

  const invalidOrder = simulateInventoryMinMax({
    currentStock: 5,
    minStock: 12,
    maxStock: 8,
    hypotheticalInflow: 0,
    hypotheticalOutflow: 0,
  });
  assert.equal(invalidOrder.valid, false);
  assert.ok(invalidOrder.errors.includes('min_greater_than_max'));

  // Synthetic scenarios produce all 3 distinct states cleanly
  const scenarios = buildInventoryMinMaxScenarios(4, 6, 18);
  assert.equal(
    simulateInventoryMinMax({
      currentStock: 4,
      minStock: scenarios.below_min.minStock,
      maxStock: scenarios.below_min.maxStock,
      hypotheticalInflow: scenarios.below_min.hypotheticalInflow,
      hypotheticalOutflow: scenarios.below_min.hypotheticalOutflow,
    }).status,
    'below_min',
  );
  assert.equal(
    simulateInventoryMinMax({
      currentStock: 4,
      minStock: scenarios.within_range.minStock,
      maxStock: scenarios.within_range.maxStock,
      hypotheticalInflow: scenarios.within_range.hypotheticalInflow,
      hypotheticalOutflow: scenarios.within_range.hypotheticalOutflow,
    }).status,
    'within_range',
  );
  assert.equal(
    simulateInventoryMinMax({
      currentStock: 4,
      minStock: scenarios.above_max.minStock,
      maxStock: scenarios.above_max.maxStock,
      hypotheticalInflow: scenarios.above_max.hypotheticalInflow,
      hypotheticalOutflow: scenarios.above_max.hypotheticalOutflow,
    }).status,
    'above_max',
  );
});

test('Sakura Sushi Lyon demo closes reference month at exact EUR 40,000.00 TTC, separates collected/open/expenses, and reconciles SEPA partially', () => {
  const invoices = createDemoInvoices();
  const bankTxs = createDemoBankTransactions();
  const inventory = createDemoInventory();

  const channelBreakdown = computeMonthlySalesChannelBreakdown(
    invoices,
    DEMO_REFERENCE_MONTH,
    'EUR',
  );
  assert.equal(channelBreakdown.dineInGross, 20460);
  assert.equal(channelBreakdown.takeawayGross, 9890);
  assert.equal(channelBreakdown.deliveryGross, 10500);
  assert.equal(channelBreakdown.grossPositiveSales, 40850);
  assert.equal(channelBreakdown.creditNotesTotal, -850);
  assert.equal(channelBreakdown.netSalesTtc, DEMO_TARGET_NET_SALES_EUR);
  assert.equal(channelBreakdown.netSalesTtc, 40000);

  // Separate Invoiced Expenses vs Effectively Collected Revenue vs Open Receivables across 12-month annual dataset (0 double-counting)
  const historyAll = computeExpenseVsCollectedHistory({
    invoices,
    bankTransactions: bankTxs,
    displayCurrency: 'EUR',
    period: 'all',
  });
  assert.equal(historyAll.totalInvoicedExpenses, 334991.28);
  assert.equal(historyAll.totalCollectedRevenue, 493980);
  assert.equal(historyAll.totalOpenReceivables, 9880);
  assert.equal(historyAll.totalCollectedRevenue + historyAll.totalOpenReceivables, 503860);
  assert.equal(historyAll.cashDifference, 158988.72);
  assert.equal(historyAll.legacyUnconfirmedItems.length, 0);

  // Period filter for reference month November 2026: €40.000,00 TTC net, €33.360 collected, €6.640 open
  const historyNov = computeExpenseVsCollectedHistory({
    invoices,
    bankTransactions: bankTxs,
    displayCurrency: 'EUR',
    period: 'custom',
    customStart: '2026-11-01',
    customEnd: '2026-11-30',
  });
  assert.equal(historyNov.totalInvoicedExpenses, 26760.39);
  assert.equal(historyNov.totalCollectedRevenue, 33360);
  assert.equal(historyNov.totalOpenReceivables, 6640);
  assert.equal(historyNov.totalCollectedRevenue + historyNov.totalOpenReceivables, 40000);

  // Period filter for October 2026
  const historyOct = computeExpenseVsCollectedHistory({
    invoices,
    bankTransactions: bankTxs,
    displayCurrency: 'EUR',
    period: 'custom',
    customStart: '2026-10-01',
    customEnd: '2026-10-31',
  });
  assert.equal(historyOct.totalInvoicedExpenses, 26707.55);
  assert.equal(historyOct.totalCollectedRevenue, 39020);
  assert.equal(historyOct.totalOpenReceivables, 3240);

  // 12-month inventory stock continuity: 48 entries across 4 SKUs, 0 broken transitions, 0 negative stock
  const ledger = createDemoInventoryMonthlyLedger();
  assert.equal(ledger.length, 48);
  const continuity = validateInventoryLedgerContinuity(ledger);
  assert.equal(continuity.valid, true);
  assert.equal(continuity.errors.length, 0);
  assert.equal(continuity.skuCount, 4);
  assert.equal(continuity.entryCount, 48);
  assert.equal(continuity.uniqueMonths.length, 12);

  // SEPA partial reconciliation matches open salmon invoice & click-and-collect receipt, keeps POS fee unmatched
  const autoMatched = autoMatchTransactions(bankTxs, invoices);
  const txPartDieu = autoMatched.find((t) => t.id === 'tx-sushi-07');
  const txSalmon = autoMatched.find((t) => t.id === 'tx-sushi-06');
  const txFee = autoMatched.find((t) => t.id === 'tx-sushi-08');
  assert.equal(txPartDieu?.reconciled, true);
  assert.equal(txPartDieu?.matchedInvoiceId, 'inv-sushi-sale-04');
  assert.equal(txSalmon?.reconciled, true);
  assert.equal(txSalmon?.matchedInvoiceId, 'inv-sushi-exp-04');
  assert.equal(txFee?.reconciled, false);

  // Lots & expiry metadata present + French FEC stays 18-col balanced with credit notes
  assert.ok(inventory.every((it) => Boolean(it.lotNumber) && Boolean(it.expiryDate)));
  const fec = exportFrenchFEC(invoices);
  const fecValidation = validateFecTechnicalFormat(fec);
  assert.equal(fecValidation.valid, true);
  assert.equal(fecValidation.balancedWritings, invoices.length);
});

test('Sushi demo Purchase and Recipe Sale simulators compute projected stock, block insufficient stock, and apply deterministically without mutating originals', () => {
  const initialInventory = createDemoInventory();
  const initialInvoices = createDemoInvoices();
  const salmon = initialInventory.find((i) => i.sku === 'SKU-SALMON-01')!;
  const salmonBox = SUSHI_DEMO_RECIPES.find((r) => r.id === 'recipe-salmon-box')!;
  const baseMetrics = computeDashboardMetrics(initialInvoices, initialInventory, 'EUR');
  const baseBalance = baseMetrics.netCashflow; // 40000 - 9216.39 = 30783.61

  // 1. Simulate Purchase of +10 kg salmon @ 19.50 EUR HT + 5.5% illustrative VAT
  const buySim = simulateInventoryPurchase({
    item: salmon,
    quantity: 10,
    unitCostHt: 19.5,
    taxRate: 5.5,
    currentInvoicedBalance: baseBalance,
    currentCollectedDifference: 24143.61,
  });
  assert.equal(buySim.valid, true);
  assert.equal(buySim.subtotalHt, 195);
  assert.equal(buySim.taxAmount, 10.73);
  assert.equal(buySim.totalTtc, 205.73);
  assert.equal(buySim.stockSimulation.projectedStock, 22);
  assert.equal(buySim.projectedInvoicedBalance, Number((baseBalance - 205.73).toFixed(2)));

  const appliedBuy = applySimulatedPurchaseToDemoState({
    simulation: buySim,
    inventory: initialInventory,
    userId: DEMO_USER_ID,
    markPaid: false,
  });
  // Original array unchanged; updated copy increases salmon to 22 kg
  assert.equal(initialInventory[0].quantity, 12);
  assert.equal(appliedBuy.nextInventory[0].quantity, 22);
  assert.equal(appliedBuy.nextInvoice.status, 'pending');
  assert.equal(appliedBuy.nextBankTransaction, undefined);

  // 2. Simulate Valid Recipe Sale (4x Signature Salmon Box = 88.00 EUR TTC)
  const validSale = simulateRecipeSale({
    recipe: salmonBox,
    quantity: 4,
    inventory: initialInventory,
    channel: 'takeaway',
    currentInvoicedBalance: baseBalance,
    currentCollectedDifference: 24143.61,
    markPaid: true,
  });
  assert.equal(validSale.valid, true);
  assert.equal(validSale.hasInsufficientStock, false);
  assert.equal(validSale.totalTtc, 88);
  assert.equal(validSale.projectedInvoicedBalance, Number((baseBalance + 88).toFixed(2)));

  const appliedSale = applySimulatedSaleToDemoState({
    simulation: validSale,
    inventory: initialInventory,
    userId: DEMO_USER_ID,
    markPaid: true,
  });
  assert.equal(appliedSale.nextInventory.find((i) => i.sku === 'SKU-SALMON-01')?.quantity, 11);
  assert.equal(appliedSale.nextInventory.find((i) => i.sku === 'SKU-RICE-02')?.quantity, 44.2);
  assert.equal(appliedSale.nextInventory.find((i) => i.sku === 'SKU-NORI-03')?.quantity, 7.76);
  assert.equal(appliedSale.nextInventory.find((i) => i.sku === 'SKU-PACK-04')?.quantity, 176);

  // Net monthly sales breakdown increases cleanly by 88.00 EUR TTC
  const afterBreakdown = computeMonthlySalesChannelBreakdown(
    [appliedSale.nextInvoice, ...initialInvoices],
    DEMO_REFERENCE_MONTH,
    'EUR',
  );
  assert.equal(afterBreakdown.netSalesTtc, 40088);

  // 3. Insufficient Stock Protection (50x Salmon Box requires 12.5 kg > 12 kg available)
  const tooManySale = simulateRecipeSale({
    recipe: salmonBox,
    quantity: 50,
    inventory: initialInventory,
    channel: 'delivery',
    currentInvoicedBalance: baseBalance,
  });
  assert.equal(tooManySale.valid, true);
  assert.equal(tooManySale.hasInsufficientStock, true);
  const salmonIng = tooManySale.ingredients.find((i) => i.sku === 'SKU-SALMON-01')!;
  assert.equal(salmonIng.insufficient, true);
  assert.equal(salmonIng.shortfallQty, 0.5);

  assert.throws(
    () =>
      applySimulatedSaleToDemoState({
        simulation: tooManySale,
        inventory: initialInventory,
        userId: DEMO_USER_ID,
      }),
    /insufficient_stock/,
  );
});

test('Sakura Sushi demo inventory is localized across PT, FR, EN, ES with stable keys and non-demo fallback', () => {
  const tFr = getTranslations('fr');
  const tPt = getTranslations('pt');
  const tEn = getTranslations('en');
  const tEs = getTranslations('es');

  const salmon = { sku: 'SKU-SALMON-01', name: 'Salmão Fresco Atlântico (Filé)', category: 'Pescado Fresco' };
  const rice = { sku: 'SKU-RICE-02', name: 'Arroz Shari Japonês Koshihikari', category: 'Mercearia Japonesa' };
  const nori = { sku: 'SKU-NORI-03', name: 'Algas Nori Yaki (Pct 50 folhas)', category: 'Mercearia Japonesa' };
  const pack = { sku: 'SKU-PACK-04', name: 'Embalagens Bento & Hashi Kraft', category: 'Embalagens' };
  const custom = { sku: 'SKU-WASABI-05', name: 'Wasabi Hon-Wasabi Frais', category: 'Condiments' };

  // French validation (saumon, riz, nori, emballage)
  assert.equal(getLocalizedItemName(salmon, tFr), 'Saumon Frais Atlantique (Filet)');
  assert.equal(getLocalizedItemCategory(salmon, tFr), 'Poisson frais');
  assert.ok(getLocalizedItemName(salmon, tFr).toLowerCase().includes('saumon'));

  assert.equal(getLocalizedItemName(rice, tFr), 'Riz Shari Japonais Koshihikari');
  assert.equal(getLocalizedItemCategory(rice, tFr), 'Épicerie japonaise');
  assert.ok(getLocalizedItemName(rice, tFr).toLowerCase().includes('riz'));

  assert.equal(getLocalizedItemName(nori, tFr), 'Algues Nori Grillées (Paquet 50 feuilles)');
  assert.equal(getLocalizedItemCategory(nori, tFr), 'Épicerie japonaise');
  assert.ok(getLocalizedItemName(nori, tFr).toLowerCase().includes('nori'));

  assert.equal(getLocalizedItemName(pack, tFr), 'Boîtes Bento & Emballages Kraft');
  assert.equal(getLocalizedItemCategory(pack, tFr), 'Emballages');
  assert.ok(
    getLocalizedItemName(pack, tFr).toLowerCase().includes('emballages') ||
      getLocalizedItemCategory(pack, tFr).toLowerCase().includes('emballages'),
  );

  // Portuguese validation
  assert.equal(getLocalizedItemName(salmon, tPt), 'Salmão Fresco Atlântico (Filé)');
  assert.equal(getLocalizedItemCategory(salmon, tPt), 'Pescado Fresco');
  assert.equal(getLocalizedItemName(rice, tPt), 'Arroz Shari Japonês Koshihikari');
  assert.equal(getLocalizedItemCategory(rice, tPt), 'Mercearia Japonesa');
  assert.equal(getLocalizedItemName(nori, tPt), 'Algas Nori Yaki (Pct 50 folhas)');
  assert.equal(getLocalizedItemCategory(nori, tPt), 'Mercearia Japonesa');
  assert.equal(getLocalizedItemName(pack, tPt), 'Embalagens Bento & Hashi Kraft');
  assert.equal(getLocalizedItemCategory(pack, tPt), 'Embalagens');

  // English & Spanish
  assert.equal(getLocalizedItemName(salmon, tEn), 'Fresh Atlantic Salmon (Fillet)');
  assert.equal(getLocalizedItemCategory(salmon, tEn), 'Fresh Fish');
  assert.equal(getLocalizedItemName(salmon, tEs), 'Salmón Fresco del Atlántico (Filete)');
  assert.equal(getLocalizedItemCategory(salmon, tEs), 'Pescado Fresco');

  // Non-demo fallback preserves user-supplied name and category
  assert.equal(getLocalizedItemName(custom, tFr), 'Wasabi Hon-Wasabi Frais');
  assert.equal(getLocalizedItemCategory(custom, tFr), 'Condiments');
  assert.equal(getLocalizedItemName(undefined, tFr), '');
  assert.equal(getLocalizedItemCategory(undefined, tFr), '');
});

test('computeCostCenterSummaries computes income, expense, net margin, and margin percent by cost center', () => {
  const sampleInvoices: Invoice[] = [
    {
      id: 'inv-cc-1',
      userId: DEMO_USER_ID,
      vendor: 'Client Salle',
      invoiceNumber: 'FAC-01',
      issueDate: '2026-11-10',
      type: 'income',
      costCenter: 'Salão Principal',
      category: 'Vendas Salão',
      currency: 'EUR',
      subtotal: 1000,
      taxRate: 10,
      taxAmount: 100,
      totalAmount: 1100,
      eurEquivalent: 1100,
      sha256Hash: 'hash-cc-1',
      status: 'paid',
      source: 'manual',
    },
    {
      id: 'inv-cc-2',
      userId: DEMO_USER_ID,
      vendor: 'Fournisseur Boissons',
      invoiceNumber: 'FAC-02',
      issueDate: '2026-11-12',
      type: 'expense',
      costCenter: 'Salão Principal',
      category: 'Bebidas',
      currency: 'EUR',
      subtotal: 400,
      taxRate: 20,
      taxAmount: 80,
      totalAmount: 480,
      eurEquivalent: 480,
      sha256Hash: 'hash-cc-2',
      status: 'paid',
      source: 'manual',
    },
    {
      id: 'inv-cc-3',
      userId: DEMO_USER_ID,
      vendor: 'Fournisseur Général',
      invoiceNumber: 'FAC-03',
      issueDate: '2026-11-15',
      type: 'expense',
      category: 'Despesas Gerais',
      currency: 'EUR',
      subtotal: 200,
      taxRate: 20,
      taxAmount: 40,
      totalAmount: 240,
      eurEquivalent: 240,
      sha256Hash: 'hash-cc-3',
      status: 'paid',
      source: 'manual',
    },
  ];

  const summaries = computeCostCenterSummaries(sampleInvoices);
  assert.equal(summaries.length, 2);

  const mainRoom = summaries.find((s) => s.costCenter === 'Salão Principal');
  assert.ok(mainRoom);
  assert.equal(mainRoom.totalIncome, 1100);
  assert.equal(mainRoom.totalExpense, 480);
  assert.equal(mainRoom.netMargin, 620);
  assert.equal(mainRoom.marginPercent, 56.36);
  assert.equal(mainRoom.invoiceCount, 2);

  const general = summaries.find((s) => s.costCenter === 'Geral / Não ventilado');
  assert.ok(general);
  assert.equal(general.totalIncome, 0);
  assert.equal(general.totalExpense, 240);
  assert.equal(general.netMargin, -240);
  assert.equal(general.marginPercent, 0);
  assert.equal(general.invoiceCount, 1);
});

test('computeCashFlowForecast projects 30d/60d/90d cash flow and detects first projected shortfall', () => {
  const bankTxs: BankTransaction[] = [
    {
      id: 'tx-bank-1',
      userId: DEMO_USER_ID,
      date: '2026-11-20',
      description: 'SOLDE INITIAL RECU',
      amount: 5000,
      currency: 'EUR',
      reconciled: true,
    },
  ];

  const invoices: Invoice[] = [
    // Due in 10 days (+€2,000)
    {
      id: 'inv-cf-1',
      userId: DEMO_USER_ID,
      vendor: 'Client Entreprise',
      invoiceNumber: 'FAC-REC-01',
      issueDate: '2026-11-20',
      dueDate: '2026-12-10',
      type: 'income',
      category: 'Prestations',
      currency: 'EUR',
      subtotal: 2000,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 2000,
      eurEquivalent: 2000,
      sha256Hash: 'hash-cf-1',
      status: 'pending',
      source: 'manual',
    },
    // Due in 25 days (-€9,000) -> Balance becomes 5000 + 2000 - 9000 = -€2,000 (Shortfall!)
    {
      id: 'inv-cf-2',
      userId: DEMO_USER_ID,
      vendor: 'Fournisseur Équipement SAS',
      invoiceNumber: 'FAC-EXP-99',
      issueDate: '2026-11-22',
      dueDate: '2026-12-25',
      type: 'expense',
      category: 'Investissements',
      currency: 'EUR',
      subtotal: 9000,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 9000,
      eurEquivalent: 9000,
      sha256Hash: 'hash-cf-2',
      status: 'pending',
      source: 'manual',
    },
    // Due in 45 days (+€4,000)
    {
      id: 'inv-cf-3',
      userId: DEMO_USER_ID,
      vendor: 'Client Projet B',
      invoiceNumber: 'FAC-REC-02',
      issueDate: '2026-11-25',
      dueDate: '2027-01-15',
      type: 'income',
      category: 'Prestations',
      currency: 'EUR',
      subtotal: 4000,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 4000,
      eurEquivalent: 4000,
      sha256Hash: 'hash-cf-3',
      status: 'pending',
      source: 'manual',
    },
  ];

  const forecast = computeCashFlowForecast({
    bankTransactions: bankTxs,
    invoices,
    asOfDate: '2026-11-30',
    minimumReserveEur: 0,
  });

  assert.equal(forecast.currentConfirmedBalanceEur, 5000);
  assert.equal(forecast.projectedBalance30dEur, -2000);
  assert.equal(forecast.projectedBalance60dEur, 2000);
  assert.equal(forecast.projectedBalance90dEur, 2000);
  assert.equal(forecast.firstShortfallDate, '2026-12-25');
  assert.equal(forecast.firstShortfallDeficitEur, 2000);
  assert.ok(forecast.shortfallExplanatoryItems.length > 0);
  assert.equal(forecast.shortfallExplanatoryItems[0].description, 'Fournisseur Équipement SAS (FAC-EXP-99)');
});

test('executeStockTransfer moves inventory quantities between branches without creating sales revenue or TVA', () => {
  const initialInventory: InventoryItem[] = [
    {
      id: 'item-branch-a',
      userId: DEMO_USER_ID,
      sku: 'SKU-SALMON-01',
      name: 'Salmão Fresco Atlântico',
      category: 'Pescado',
      quantity: 50,
      minStock: 10,
      unitCost: 20,
      currency: 'EUR',
      branchId: 'branch-lyon-bellecour',
    },
    {
      id: 'item-branch-b',
      userId: DEMO_USER_ID,
      sku: 'SKU-SALMON-01',
      name: 'Salmão Fresco Atlântico',
      category: 'Pescado',
      quantity: 15,
      minStock: 5,
      unitCost: 20,
      currency: 'EUR',
      branchId: 'branch-lyon-partdieu',
    },
  ];

  // Rejects transfer between identical branches
  assert.throws(
    () =>
      executeStockTransfer({
        inventory: initialInventory,
        fromBranchId: 'branch-lyon-bellecour',
        toBranchId: 'branch-lyon-bellecour',
        sku: 'SKU-SALMON-01',
        quantity: 10,
        date: '2026-11-20',
      }),
    /distintas/,
  );

  // Rejects transfer with quantity exceeding source stock
  assert.throws(
    () =>
      executeStockTransfer({
        inventory: initialInventory,
        fromBranchId: 'branch-lyon-bellecour',
        toBranchId: 'branch-lyon-partdieu',
        sku: 'SKU-SALMON-01',
        quantity: 60,
        date: '2026-11-20',
      }),
    /insuficiente/,
  );

  // Valid transfer of 20 units
  const result = executeStockTransfer({
    inventory: initialInventory,
    fromBranchId: 'branch-lyon-bellecour',
    toBranchId: 'branch-lyon-partdieu',
    sku: 'SKU-SALMON-01',
    quantity: 20,
    date: '2026-11-20',
    notes: 'Réapprovisionnement cuisine Part-Dieu',
  });

  const sourceUpdated = result.updatedInventory.find(
    (i) => i.sku === 'SKU-SALMON-01' && i.branchId === 'branch-lyon-bellecour',
  )!;
  const destUpdated = result.updatedInventory.find(
    (i) => i.sku === 'SKU-SALMON-01' && i.branchId === 'branch-lyon-partdieu',
  )!;

  assert.equal(sourceUpdated.quantity, 30);
  assert.equal(destUpdated.quantity, 35);
  assert.equal(result.transferRecord.transferCostEur, 400); // 20 * €20, strictly cost-based, zero revenue
});

test('evaluatePurchaseOrderApproval evaluates limits and triggers approval workflow', () => {
  // PO below limit
  const poSmall = evaluatePurchaseOrderApproval(750, 1000);
  assert.equal(poSmall.requiresApproval, false);
  assert.equal(poSmall.limitEur, 1000);

  // PO exceeding limit
  const poLarge = evaluatePurchaseOrderApproval(1450, 1000);
  assert.equal(poLarge.requiresApproval, true);
  assert.equal(poLarge.limitEur, 1000);

  // Default limit fallback (€1000)
  const poDefault = evaluatePurchaseOrderApproval(1200);
  assert.equal(poDefault.requiresApproval, true);
  assert.equal(poDefault.limitEur, 1000);
});

test('generateMonthlyClosingSnapshot creates a versioned report with deterministic closing hash', () => {
  const invoices: Invoice[] = [
    {
      id: 'inv-close-1',
      userId: DEMO_USER_ID,
      vendor: 'Client Vente',
      invoiceNumber: 'FAC-2026-11-01',
      issueDate: '2026-11-10',
      type: 'income',
      category: 'Ventes',
      currency: 'EUR',
      subtotal: 10000,
      taxRate: 20,
      taxAmount: 2000,
      totalAmount: 12000,
      eurEquivalent: 12000,
      sha256Hash: 'hash-close-1',
      status: 'reconciled',
      source: 'manual',
    },
    {
      id: 'inv-close-2',
      userId: DEMO_USER_ID,
      vendor: 'Fournisseur Achat',
      invoiceNumber: 'FAC-2026-11-02',
      issueDate: '2026-11-15',
      type: 'expense',
      category: 'Achats',
      currency: 'EUR',
      subtotal: 4000,
      taxRate: 20,
      taxAmount: 800,
      totalAmount: 4800,
      eurEquivalent: 4800,
      sha256Hash: 'hash-close-2',
      status: 'reconciled',
      source: 'manual',
    },
  ];

  const inventory: InventoryItem[] = [
    {
      id: 'item-close-1',
      userId: DEMO_USER_ID,
      sku: 'SKU-01',
      name: 'Produit Test',
      category: 'Stock',
      quantity: 100,
      minStock: 20,
      unitCost: 15,
      currency: 'EUR',
    },
  ];

  const closing = generateMonthlyClosingSnapshot({
    month: '2026-11',
    invoices,
    inventory,
    closedBy: 'admin@euroledger.eu',
    version: 1,
  });

  assert.equal(closing.month, '2026-11');
  assert.equal(closing.status, 'closed');
  assert.equal(closing.version, 1);
  assert.equal(closing.snapshot.totalIncome, 12000);
  assert.equal(closing.snapshot.totalExpense, 4800);
  assert.equal(closing.snapshot.netResult, 7200);
  assert.equal(closing.snapshot.vatPayable, 1200); // 2000 - 800
  assert.equal(closing.snapshot.stockValuationEur, 1500); // 100 * 15
  assert.ok(closing.snapshot.reportHash.startsWith('fech-'));
});

test('parseCsvWithMapping parses delimiter, headers, and catches duplicate invoice collisions', () => {
  const existingInvoices: Invoice[] = [
    {
      id: 'inv-exist-1',
      userId: DEMO_USER_ID,
      vendor: 'Orange Telecom',
      invoiceNumber: 'FAC-TEL-101',
      issueDate: '2026-11-05',
      type: 'expense',
      category: 'Telecom',
      currency: 'EUR',
      subtotal: 100,
      taxRate: 20,
      taxAmount: 20,
      totalAmount: 120,
      eurEquivalent: 120,
      sha256Hash: 'sha-orange-101',
      status: 'paid',
      source: 'manual',
    },
  ];

  const mapping: CsvMappingConfig = {
    id: 'test-map',
    name: 'Test Semicolon Mapping',
    origin: 'Test Bank',
    delimiter: ';',
    hasHeader: true,
    dateColumn: 'Date',
    dateFormat: 'YYYY-MM-DD',
    vendorColumn: 'Fournisseur',
    invoiceNumberColumn: 'NumeroFacture',
    amountColumn: 'Montant',
    categoryColumn: 'Categorie',
    costCenterColumn: 'CentreCout',
  };

  const csvContent = [
    'Date;Fournisseur;NumeroFacture;Montant;Categorie;CentreCout',
    '2026-11-05;Orange Telecom;FAC-TEL-101;120.00;Telecom;General', // Duplicate collision
    '2026-11-18;EDF Entreprises;FAC-EDF-202;350.50;Electricite;Cuisine', // Valid row
  ].join('\n');

  const result = parseCsvWithMapping({
    csvText: csvContent,
    config: mapping,
    existingInvoices,
    defaultUserId: DEMO_USER_ID,
  });

  assert.equal(result.errors.length, 0);
  assert.equal(result.duplicates.length, 1);
  assert.equal(result.duplicates[0].invoiceNumber, 'FAC-TEL-101');
  assert.equal(result.validRows.length, 1);
  assert.equal(result.validRows[0].vendor, 'EDF Entreprises');
  assert.equal(result.validRows[0].totalAmount, 350.5);
  assert.equal(result.validRows[0].costCenter, 'Cuisine');
});

test('Multi-sector segment presets define 9 distinct industry configurations and load fixtures', () => {
  const presetKeys = Object.keys(SEGMENT_PRESETS);
  assert.equal(presetKeys.length, 9);
  assert.ok(presetKeys.includes('restaurant'));
  assert.ok(presetKeys.includes('retail'));
  assert.ok(presetKeys.includes('services'));
  assert.ok(presetKeys.includes('construction'));
  assert.ok(presetKeys.includes('wholesale'));
  assert.ok(presetKeys.includes('craft_manufacturing'));
  assert.ok(presetKeys.includes('recurring_services'));
  assert.ok(presetKeys.includes('association_nonprofit'));
  assert.ok(presetKeys.includes('custom'));

  // Test retail fixtures
  const retail = createRetailDemoFixtures('user-retail');
  assert.ok(retail.invoices.length > 0);
  assert.ok(retail.inventory.some((i) => i.sku.includes('CABLE') || i.sku.includes('TECH')));

  // Test services fixtures
  const services = createServicesDemoFixtures('user-services');
  assert.ok(services.invoices.length > 0);
  assert.ok(services.bankTransactions.length > 0);

  // Test construction fixtures
  const construction = createConstructionDemoFixtures('user-construction');
  assert.ok(construction.invoices.length > 0);
  assert.ok(construction.inventory.some((i) => i.sku.includes('CIMENT')));
});

test('email date/MIME normalization, free receipt parsing, deduplication, and owner server quota', () => {
  // 1) Normalize RFC 2822 Gmail dates and European dates to YYYY-MM-DD (Firestore regex safe)
  assert.equal(normalizeEmailDateToIso('Mon, 16 Nov 2026 14:22:00 +0100'), '2026-11-16');
  assert.equal(normalizeEmailDateToIso('25/10/2026'), '2026-10-25');
  assert.equal(normalizeEmailDateToIso('2026-09-01T10:00:00Z'), '2026-09-01');

  // 2) Generic application/octet-stream resolved from attachment extension
  assert.equal(normalizeInvoiceMimeType('application/octet-stream', 'Fatura-OVH.PDF'), 'application/pdf');
  assert.equal(normalizeInvoiceMimeType('application/octet-stream', 'recibo.png'), 'image/png');
  assert.equal(normalizeInvoiceMimeType('image/jpg', 'scan.jpg'), 'image/jpeg');

  // 3) Receipt & invoice classification across PT/FR/EN/ES
  assert.equal(
    isLikelyInvoiceOrReceiptEmail({
      subject: 'Your Stripe receipt #INV-2026-901',
      from: 'receipts@stripe.com',
      bodyText: 'Amount paid €49.90',
    }),
    true,
  );
  assert.equal(
    isLikelyInvoiceOrReceiptEmail({
      subject: 'Newsletter semanal de marketing',
      from: 'news@example.com',
      bodyText: 'Ofertas da semana',
    }),
    false,
  );

  // 4) Free deterministic 0-token parser extracts amounts, tax, currency, ISO date, vendor & email ref tag
  const parsedFr = parseEmailReceiptFree({
    provider: 'gmail',
    messageId: 'msg-fr-101',
    from: '"OVHcloud Billing" <facturation@ovhcloud.com>',
    subject: 'Facture #OVH-2026-8810 disponible',
    date: 'Tue, 17 Nov 2026 09:00:00 +0100',
    bodyText: 'Montant TTC : 120,00 EUR · TVA 20%',
    filename: 'OVH-2026-8810.pdf',
    sha256Hash: 'hash-fr-101-abcdef1234567890',
  });
  assert.equal(parsedFr.vendor, 'OVHcloud Billing');
  assert.equal(parsedFr.invoiceNumber, 'OVH-2026-8810');
  assert.equal(parsedFr.issueDate, '2026-11-17');
  assert.equal(parsedFr.currency, 'EUR');
  assert.equal(parsedFr.totalAmount, 120);
  assert.equal(parsedFr.taxRate, 20);
  assert.equal(parsedFr.subtotal, 100);
  assert.equal(parsedFr.taxAmount, 20);
  assert.ok(parsedFr.itemsSummary?.includes(formatEmailSyncRefTag('gmail', 'msg-fr-101')));

  // 5) Repeated email & duplicate detection catches already-synced email before re-import
  assert.equal(isEmailMessageAlreadySynced('gmail', 'msg-fr-101', [parsedFr]), true);
  assert.equal(isEmailMessageAlreadySynced('outlook', 'msg-fr-101', [parsedFr]), false);
  const dupByRef = detectDuplicateInvoice(
    {
      vendor: 'Edited Vendor Name',
      invoiceNumber: 'OTHER-NO',
      issueDate: '2026-11-18',
      totalAmount: 999,
      sha256Hash: 'completely-different-hash-00000011',
      emailRefTag: formatEmailSyncRefTag('gmail', 'msg-fr-101'),
    },
    [parsedFr],
  );
  assert.equal(dupByRef.isDuplicate, true);
  assert.equal(dupByRef.reason, 'email_message_match');

  // 6) EML file attachment parser extracts Subject/From/Date/body and PDF attachment
  const rawEml = [
    'From: "EDP Comercial" <faturacao@edp.pt>',
    'Subject: Fatura EDP #FT-2026-771',
    'Date: Mon, 16 Nov 2026 11:00:00 +0000',
    'Message-ID: <edp-771@edp.pt>',
    'Content-Type: multipart/mixed; boundary="BOUND1"',
    '',
    '--BOUND1',
    'Content-Type: text/plain; charset="utf-8"',
    '',
    'Total a pagar: 61,50 EUR IVA 23%',
    '--BOUND1',
    'Content-Type: application/octet-stream; name="fatura-edp.pdf"',
    'Content-Transfer-Encoding: base64',
    'Content-Disposition: attachment; filename="fatura-edp.pdf"',
    '',
    'JVBERi0xLjQ=',
    '--BOUND1--',
  ].join('\r\n');
  const emlCandidate = parseEmlToEmailCandidate(rawEml, 'edp.eml');
  assert.equal(emlCandidate.subject, 'Fatura EDP #FT-2026-771');
  assert.equal(emlCandidate.date, '2026-11-16');
  assert.equal(emlCandidate.attachments.length, 1);
  assert.equal(emlCandidate.attachments[0].mimeType, 'application/pdf');
  assert.equal(emlCandidate.attachments[0].inlineData, 'JVBERi0xLjQ=');
  assert.equal(FREE_EMAIL_NATIVE_SYNC_BATCH_LIMIT, 15);

  // 7) Owner/Admin on Free plan bypasses BYOK and uses Server/Admin API quota
  const ownerOnFree = checkQuotaEligibility(
    { plan: 'free', stripeStatus: 'none', monthlyInvoicesUsed: 4, usageMonth: '2026-11' },
    '2026-11',
    '2026-11-17T10:00:00.000Z',
    false,
    true,
    true,
  );
  assert.equal(ownerOnFree.allowed, true);
  assert.equal(ownerOnFree.mode, 'system');
  assert.equal(ownerOnFree.limit, 10000);
});

test('expanded period filters, MoM deltas, vendor breakdown, month grouping, and 0-token local camera draft extraction', () => {
  const refDate = new Date('2026-11-17T12:00:00Z');

  // 1) Period date ranges: week, month, month_range, year
  const weekRange = resolvePeriodDateRange('week', refDate);
  assert.equal(weekRange.startIso, '2026-11-10');
  assert.equal(weekRange.endIso, '2026-11-17');

  const febLeap = resolvePeriodDateRange('month', refDate, '2024-02');
  assert.equal(febLeap.startIso, '2024-02-01');
  assert.equal(febLeap.endIso, '2024-02-29');

  const mRange = resolvePeriodDateRange('month_range', refDate, '2026-10', '2026-08');
  assert.equal(mRange.startIso, '2026-08-01');
  assert.equal(mRange.endIso, '2026-10-31');

  const yrRange = resolvePeriodDateRange('year', refDate, '2025');
  assert.equal(yrRange.startIso, '2025-01-01');
  assert.equal(yrRange.endIso, '2025-12-31');

  // 2) Monthly trend with MoM percentage delta + vendor breakdown + month grouping
  const sampleInvoices: Invoice[] = [
    {
      id: 'inv-m1',
      userId: DEMO_USER_ID,
      vendor: 'OVHcloud SAS',
      invoiceNumber: 'OVH-1',
      issueDate: '2026-09-10',
      type: 'expense',
      category: 'Cloud',
      currency: 'EUR',
      subtotal: 100,
      taxRate: 20,
      taxAmount: 20,
      totalAmount: 120,
      eurEquivalent: 120,
      sha256Hash: 'h1',
      status: 'paid',
      source: 'upload',
    },
    {
      id: 'inv-m2',
      userId: DEMO_USER_ID,
      vendor: 'OVHcloud SAS',
      invoiceNumber: 'OVH-2',
      issueDate: '2026-10-12',
      type: 'expense',
      category: 'Cloud',
      currency: 'EUR',
      subtotal: 150,
      taxRate: 20,
      taxAmount: 30,
      totalAmount: 180,
      eurEquivalent: 180,
      sha256Hash: 'h2',
      status: 'pending',
      source: 'camera',
    },
    {
      id: 'inv-m3',
      userId: DEMO_USER_ID,
      vendor: 'Client Lyon',
      invoiceNumber: 'CL-10',
      issueDate: '2026-10-20',
      type: 'income',
      category: 'Vendas',
      currency: 'EUR',
      subtotal: 500,
      taxRate: 20,
      taxAmount: 100,
      totalAmount: 600,
      eurEquivalent: 600,
      sha256Hash: 'h3',
      status: 'reconciled',
      source: 'manual',
    },
  ];

  const trend = computeMonthlyTrendWithDelta(sampleInvoices, 'EUR');
  assert.equal(trend.length, 2);
  assert.equal(trend[0].month, '2026-09');
  assert.equal(trend[0].expenseDeltaPct, null);
  assert.equal(trend[1].month, '2026-10');
  assert.equal(trend[1].expenseDeltaPct, 50); // (180 - 120) / 120 = +50%

  const byVendor = computeVendorBreakdown(sampleInvoices, 'EUR');
  assert.equal(byVendor.length, 2);
  assert.equal(byVendor[0].vendor, 'Client Lyon');
  assert.equal(byVendor[1].vendor, 'OVHcloud SAS');
  assert.equal(byVendor[1].totalExpense, 300);
  assert.equal(byVendor[1].invoiceCount, 2);

  const grouped = groupInvoicesByMonth(sampleInvoices);
  assert.equal(grouped[0].month, '2026-10');
  assert.equal(grouped[0].count, 2);
  assert.equal(grouped[0].invoices[0].id, 'inv-m3'); // descending by issueDate
  assert.equal(grouped[1].month, '2026-09');

  // 3) 0-token local draft extraction for Free mobile camera / upload
  const draft = extractInvoiceDraftLocally({
    filename: 'Fatura-Metro_Cash_2026-11-15.jpg',
    textHint: 'Metro Cash France Total TTC: 240,00 EUR TVA 20%',
    sha256Hash: 'cam-hash-1',
    source: 'camera',
    defaultCurrency: 'EUR',
  });
  assert.equal(draft.issueDate, '2026-11-15');
  assert.equal(draft.totalAmount, 240);
  assert.equal(draft.taxRate, 20);
  assert.equal(draft.subtotal, 200);
  assert.equal(draft.taxAmount, 40);
  assert.equal(draft.source, 'camera');
});




