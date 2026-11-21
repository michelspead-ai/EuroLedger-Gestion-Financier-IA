import type {
  AuditLog,
  BankTransaction,
  InventoryItem,
  InventoryMonthlyLedgerEntry,
  Invoice,
  SushiChannel,
  UserProfile,
  VipKey,
} from '../types';
import { getCurrentYearMonth } from '../utils/finance';

export const DEMO_USER_ID = 'demo-eu-sushi-lyon-01';
export const DEMO_REFERENCE_MONTH = '2026-11';
export const DEMO_TARGET_NET_SALES_EUR = 40000;
export const DEMO_PRNG_SEED = 20261117;

export const DEMO_FISCAL_MONTHS = [
  '2025-12',
  '2026-01',
  '2026-02',
  '2026-03',
  '2026-04',
  '2026-05',
  '2026-06',
  '2026-07',
  '2026-08',
  '2026-09',
  '2026-10',
  '2026-11',
] as const;

export interface SushiRecipeIngredient {
  sku: string;
  qtyPerUnit: number;
  unit: string;
}

export interface SushiRecipe {
  id: string;
  namePt: string;
  nameFr: string;
  nameEn: string;
  nameEs: string;
  unitPriceTtc: number;
  illustrativeVatRate: number;
  defaultChannel: SushiChannel;
  ingredients: SushiRecipeIngredient[];
}

export const SUSHI_DEMO_RECIPES: SushiRecipe[] = [
  {
    id: 'recipe-salmon-box',
    namePt: 'Plateau Saumon Signature (18 pcs)',
    nameFr: 'Plateau Saumon Signature (18 pcs)',
    nameEn: 'Signature Salmon Box (18 pcs)',
    nameEs: 'Bandeja Salmón Signature (18 pzs)',
    unitPriceTtc: 22.0,
    illustrativeVatRate: 10,
    defaultChannel: 'takeaway',
    ingredients: [
      { sku: 'SKU-SALMON-01', qtyPerUnit: 0.25, unit: 'kg' },
      { sku: 'SKU-RICE-02', qtyPerUnit: 0.2, unit: 'kg' },
      { sku: 'SKU-NORI-03', qtyPerUnit: 0.06, unit: 'pct' },
      { sku: 'SKU-PACK-04', qtyPerUnit: 1, unit: 'un' },
    ],
  },
  {
    id: 'recipe-maki-duo',
    namePt: 'Menu Maki & Nigiri Duo (14 pcs)',
    nameFr: 'Menu Maki & Nigiri Duo (14 pcs)',
    nameEn: 'Maki & Nigiri Duo Menu (14 pcs)',
    nameEs: 'Menú Maki & Nigiri Dúo (14 pzs)',
    unitPriceTtc: 16.0,
    illustrativeVatRate: 10,
    defaultChannel: 'dine_in',
    ingredients: [
      { sku: 'SKU-SALMON-01', qtyPerUnit: 0.15, unit: 'kg' },
      { sku: 'SKU-RICE-02', qtyPerUnit: 0.18, unit: 'kg' },
      { sku: 'SKU-NORI-03', qtyPerUnit: 0.08, unit: 'pct' },
      { sku: 'SKU-PACK-04', qtyPerUnit: 1, unit: 'un' },
    ],
  },
  {
    id: 'recipe-traiteur-party',
    namePt: 'Grand Plateau Traiteur (60 pcs)',
    nameFr: 'Grand Plateau Traiteur (60 pcs)',
    nameEn: 'Large Catering Platter (60 pcs)',
    nameEs: 'Gran Bandeja Catering (60 pzs)',
    unitPriceTtc: 78.0,
    illustrativeVatRate: 10,
    defaultChannel: 'delivery',
    ingredients: [
      { sku: 'SKU-SALMON-01', qtyPerUnit: 0.9, unit: 'kg' },
      { sku: 'SKU-RICE-02', qtyPerUnit: 0.75, unit: 'kg' },
      { sku: 'SKU-NORI-03', qtyPerUnit: 0.24, unit: 'pct' },
      { sku: 'SKU-PACK-04', qtyPerUnit: 2, unit: 'un' },
    ],
  },
];

export function createSeededPrng(seed: number = DEMO_PRNG_SEED): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function roundQty(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function getNextMonth(month: string): string {
  const [yStr, mStr] = month.split('-');
  let y = Number(yStr);
  let m = Number(mStr) + 1;
  if (m > 12) {
    m = 1;
    y += 1;
  }
  return `${y}-${String(m).padStart(2, '0')}`;
}

function getMonthEndDay(month: string): number {
  const [yStr, mStr] = month.split('-');
  return new Date(Date.UTC(Number(yStr), Number(mStr), 0)).getUTCDate();
}

function makeHash(tag: string): string {
  let h1 = 0x811c9dc5;
  let h2 = 0x9e3779b9;
  for (let i = 0; i < tag.length; i++) {
    const ch = tag.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 0x01000193) >>> 0;
    h2 = Math.imul(h2 ^ (ch + i), 0x85ebca6b) >>> 0;
  }
  return `${h1.toString(16).padStart(8, '0')}${h2.toString(16).padStart(8, '0')}${tag
    .replace(/[^a-z0-9]/gi, '')
    .toLowerCase()
    .slice(0, 12)
    .padEnd(12, '0')}`;
}

function netHtFromTtc(ttc: number, vatRate: number): { subtotal: number; taxAmount: number } {
  const subtotal = round2(ttc / (1 + vatRate / 100));
  const taxAmount = round2(ttc - subtotal);
  return { subtotal, taxAmount };
}

interface SakuraDataset {
  invoices: Invoice[];
  bankTransactions: BankTransaction[];
  inventory: InventoryItem[];
  inventoryLedger: InventoryMonthlyLedgerEntry[];
}

const SEASONAL_MONTH_PROFILES: ReadonlyArray<{
  month: string;
  baseNetSales: number;
  jitterRange: number;
  creditRate: number;
  overtimePayroll: number;
  warmSeasonEnergyBoost: number;
  warmSeasonMaintBoost: number;
}> = [
  // 2025-12: Festive Réveillon peak (~€50k)
  { month: '2025-12', baseNetSales: 50020, jitterRange: 180, creditRate: 0.022, overtimePayroll: 1600, warmSeasonEnergyBoost: 90, warmSeasonMaintBoost: 110 },
  // 2026-01: Post-holiday dip (~€36k)
  { month: '2026-01', baseNetSales: 36120, jitterRange: 180, creditRate: 0.015, overtimePayroll: 0, warmSeasonEnergyBoost: 40, warmSeasonMaintBoost: 0 },
  // 2026-02: Winter steady (~€38k)
  { month: '2026-02', baseNetSales: 38140, jitterRange: 180, creditRate: 0.016, overtimePayroll: 0, warmSeasonEnergyBoost: 30, warmSeasonMaintBoost: 20 },
  // 2026-03: Spring recovery (~€42k)
  { month: '2026-03', baseNetSales: 42160, jitterRange: 180, creditRate: 0.018, overtimePayroll: 300, warmSeasonEnergyBoost: 0, warmSeasonMaintBoost: 40 },
  // 2026-04: Spring terrace
  { month: '2026-04', baseNetSales: 43450, jitterRange: 220, creditRate: 0.017, overtimePayroll: 450, warmSeasonEnergyBoost: 0, warmSeasonMaintBoost: 0 },
  // 2026-05: Bank holidays & bridges
  { month: '2026-05', baseNetSales: 45620, jitterRange: 240, creditRate: 0.019, overtimePayroll: 700, warmSeasonEnergyBoost: 50, warmSeasonMaintBoost: 60 },
  // 2026-06: Early summer & Fête de la Musique
  { month: '2026-06', baseNetSales: 46840, jitterRange: 250, creditRate: 0.02, overtimePayroll: 900, warmSeasonEnergyBoost: 120, warmSeasonMaintBoost: 80 },
  // 2026-07: Summer Lyon
  { month: '2026-07', baseNetSales: 44180, jitterRange: 220, creditRate: 0.018, overtimePayroll: 600, warmSeasonEnergyBoost: 160, warmSeasonMaintBoost: 120 },
  // 2026-08: August closure lull (~€36k)
  { month: '2026-08', baseNetSales: 35960, jitterRange: 180, creditRate: 0.015, overtimePayroll: 0, warmSeasonEnergyBoost: 150, warmSeasonMaintBoost: 90 },
  // 2026-09: Rentrée Lyon (~€42k)
  { month: '2026-09', baseNetSales: 42320, jitterRange: 180, creditRate: 0.018, overtimePayroll: 400, warmSeasonEnergyBoost: 40, warmSeasonMaintBoost: 30 },
  // 2026-10: Pre-holiday autumn (~€38k)
  { month: '2026-10', baseNetSales: 38420, jitterRange: 180, creditRate: 0.017, overtimePayroll: 150, warmSeasonEnergyBoost: 10, warmSeasonMaintBoost: 50 },
];

function buildSakuraSushi12MonthDataset(): SakuraDataset {
  const rng = createSeededPrng(DEMO_PRNG_SEED);
  const invoices: Invoice[] = [];
  const bankTransactions: BankTransaction[] = [];
  const inventoryLedger: InventoryMonthlyLedgerEntry[] = [];

  // Running stock continuity across 2025-12 .. 2026-11
  let openSalmon = 18; // kg
  let openRice = 60; // kg
  let openNori = 14; // pct
  let openPack = 240; // un

  const targetNovOpen = {
    salmon: 22,
    rice: 65,
    nori: 12,
    pack: 210,
  };

  for (let idx = 0; idx < SEASONAL_MONTH_PROFILES.length; idx++) {
    const prof = SEASONAL_MONTH_PROFILES[idx];
    const m = prof.month;
    const compactM = m.replace('-', '');
    const nextM = getNextMonth(m);
    const endDay = String(getMonthEndDay(m)).padStart(2, '0');

    // Deterministic PRNG seasonal net sales (rounded to nearest 10 EUR for clean auditability)
    const jitter = Math.round(((rng() - 0.5) * 2 * prof.jitterRange) / 10) * 10;
    const netSales = prof.baseNetSales + jitter;

    // Customer credit note / cancellation in month m
    const creditNoteAmt = -Math.round((netSales * prof.creditRate) / 10) * 10;
    const grossPositive = netSales + Math.abs(creditNoteAmt);

    // Channel split (~50% dine-in, ~24% takeaway, ~26% delivery)
    const dineInTotal = Math.round((grossPositive * (0.49 + (rng() - 0.5) * 0.02)) / 10) * 10;
    const takeawayTotal = Math.round((grossPositive * (0.24 + (rng() - 0.5) * 0.015)) / 10) * 10;
    const deliveryTotal = round2(grossPositive - dineInTotal - takeawayTotal);

    const dine1 = Math.round((dineInTotal * 0.52) / 10) * 10;
    const dine2 = round2(dineInTotal - dine1);
    const take1 = Math.round((takeawayTotal * 0.65) / 10) * 10;
    const take2 = round2(takeawayTotal - take1);
    const deliv1 = Math.round((deliveryTotal * 0.67) / 10) * 10;
    const deliv2 = round2(deliveryTotal - deliv1);

    const salesSpecs: Array<{
      suffix: string;
      vendor: string;
      issueDay: string;
      dueDay: string;
      channel: SushiChannel;
      category: string;
      amount: number;
      settlementMonth: string | null; // null => pending/open
      settlementDay?: string;
      summary: string;
    }> = [
      {
        suffix: '01',
        vendor: 'TPE Salão Sakura Lyon (Quinzaine 1)',
        issueDay: '06',
        dueDay: '07',
        channel: 'dine_in',
        category: 'Salão / Sur place',
        amount: dine1,
        settlementMonth: m,
        settlementDay: '08',
        summary: `Service en salle S1–S2 ${m} (TVA 10% ilustrativa)`,
      },
      {
        suffix: '02',
        vendor: 'TPE Salão Sakura Lyon (Quinzaine 2)',
        issueDay: '20',
        dueDay: '21',
        channel: 'dine_in',
        category: 'Salão / Sur place',
        amount: dine2,
        settlementMonth: m,
        settlementDay: '22',
        summary: `Service en salle S3–S4 ${m} (TVA 10% ilustrativa)`,
      },
      {
        suffix: '03',
        vendor: 'Comptoir Click & Collect Sakura (Q1)',
        issueDay: '11',
        dueDay: '12',
        channel: 'takeaway',
        category: 'Retirada / À emporter',
        amount: take1,
        settlementMonth: m,
        settlementDay: '13',
        summary: `Ventes à emporter comptoir ${m}`,
      },
      {
        suffix: '04',
        vendor: 'Comptoir Click & Collect Part-Dieu',
        issueDay: '26',
        dueDay: m === '2026-10' ? '2026-11-05' : '27',
        channel: 'takeaway',
        category: 'Retirada / À emporter',
        amount: take2,
        // Keep 2026-10 #04 overdue & open (so ZERO Oct cash settles in Nov and Oct retains an overdue open receivable!)
        settlementMonth: m === '2026-10' ? null : m,
        settlementDay: '28',
        summary:
          m === '2026-10'
            ? 'Commande entreprise Part-Dieu · Fatura vencida em atraso (não liquidada)'
            : `Ventes à emporter Part-Dieu ${m}`,
      },
      {
        suffix: '05',
        vendor: 'Livraison Plateformes Lyon (Quinzaine 1)',
        issueDay: '14',
        dueDay: '16',
        channel: 'delivery',
        category: 'Entrega / Livraison',
        amount: deliv1,
        settlementMonth: m,
        settlementDay: '16',
        summary: `Ventes livraison plateformes Q1 ${m}`,
      },
      {
        suffix: '06',
        vendor: 'Traiteur Confluence Lyon SAS',
        issueDay: '27',
        dueDay: `${nextM}-05`,
        channel: 'delivery',
        category: 'Entrega / Livraison',
        amount: deliv2,
        // Months 2025-12..2026-09 settle on the 4th of M+1 (cross-month cash lag!);
        // 2026-10 settles on 2026-10-30 so November 2026 retains exact €33,360.00 cash receipts.
        settlementMonth: m === '2026-10' ? '2026-10' : nextM,
        settlementDay: m === '2026-10' ? '30' : '04',
        summary:
          m === '2026-10'
            ? `Traiteur Confluence ${m} · SEPA antecipado antes do fecho mensal`
            : `Traiteur Confluence ${m} · Liquidação SEPA em ${nextM}-04 (atraso D+7)`,
      },
    ];

    for (const spec of salesSpecs) {
      const invId = `inv-sushi-${m}-${spec.suffix}`;
      const invNum = `VTE-${compactM}-${spec.suffix}`;
      const { subtotal, taxAmount } = netHtFromTtc(spec.amount, 10);
      const isPending = spec.settlementMonth === null;
      const paidDate = !isPending ? `${spec.settlementMonth}-${spec.settlementDay}` : undefined;
      const dueIso = spec.dueDay.includes('-') ? spec.dueDay : `${m}-${spec.dueDay}`;

      invoices.push({
        id: invId,
        userId: DEMO_USER_ID,
        vendor: spec.vendor,
        invoiceNumber: invNum,
        issueDate: `${m}-${spec.issueDay}`,
        dueDate: dueIso,
        ...(paidDate ? { paidAt: paidDate } : {}),
        type: 'income',
        documentKind: 'invoice',
        salesChannel: spec.channel,
        category: spec.category,
        currency: 'EUR',
        subtotal,
        taxRate: 10,
        taxAmount,
        totalAmount: spec.amount,
        eurEquivalent: spec.amount,
        sha256Hash: makeHash(invId),
        status: isPending ? 'pending' : 'reconciled',
        source: spec.channel === 'delivery' && spec.suffix === '05' ? 'email' : 'manual',
        itemsSummary: spec.summary,
      });

      if (paidDate) {
        bankTransactions.push({
          id: `tx-sushi-${m}-${spec.suffix}`,
          userId: DEMO_USER_ID,
          date: paidDate,
          description: `VIR SEPA ${spec.vendor.toUpperCase().slice(0, 28)} ${invNum}`,
          amount: spec.amount,
          currency: 'EUR',
          reconciled: true,
          matchedInvoiceId: invId,
        });
      }
    }

    // Monthly customer credit note (paid on issue date)
    const cnId = `inv-sushi-${m}-cn`;
    const cnHt = netHtFromTtc(creditNoteAmt, 10);
    invoices.push({
      id: cnId,
      userId: DEMO_USER_ID,
      vendor: `Avoir Client · Livraison Événement ${m}`,
      invoiceNumber: `AV-${compactM}`,
      issueDate: `${m}-18`,
      paidAt: `${m}-18`,
      type: 'income',
      documentKind: 'credit_note',
      salesChannel: 'delivery',
      category: 'Nota de Crédito / Devolução',
      currency: 'EUR',
      subtotal: cnHt.subtotal,
      taxRate: 10,
      taxAmount: cnHt.taxAmount,
      totalAmount: creditNoteAmt,
      eurEquivalent: creditNoteAmt,
      sha256Hash: makeHash(cnId),
      status: 'paid',
      source: 'manual',
      itemsSummary: `Avoir / Cancelamento parcial entrega corporate ${m} (${creditNoteAmt.toFixed(2)} € TTC)`,
    });

    // --- Fixed & Variable Expenses coherent with monthly volume & channels ---
    const volumeRatio = netSales / DEMO_TARGET_NET_SALES_EUR;
    const takeawayDeliveryRatio = (takeawayTotal + deliveryTotal) / 20390;

    // 1. Fixed Rent (€3,600.00 TTC)
    const rentId = `inv-exp-rent-${m}`;
    invoices.push({
      id: rentId,
      userId: DEMO_USER_ID,
      vendor: "SCI Presqu'île Immobilier Lyon",
      invoiceNumber: `LOY-${compactM}`,
      issueDate: `${m}-01`,
      dueDate: `${m}-05`,
      paidAt: `${m}-03`,
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'fixed_rent',
      category: 'Aluguel Comercial (Fixo)',
      currency: 'EUR',
      subtotal: 3000.0,
      taxRate: 20,
      taxAmount: 600.0,
      totalAmount: 3600.0,
      eurEquivalent: 3600.0,
      sha256Hash: makeHash(rentId),
      status: 'reconciled',
      source: 'upload',
      itemsSummary: `Loyer commercial Rue Mercière Lyon 2e · ${m} (TVA 20% ilustrativa)`,
    });
    bankTransactions.push({
      id: `tx-exp-rent-${m}`,
      userId: DEMO_USER_ID,
      date: `${m}-03`,
      description: `VIR SEPA SCI PRESQU ILE LOYER ${compactM}`,
      amount: -3600.0,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: rentId,
    });

    // 2. Fixed Payroll (distinct documentKind: 'payroll_entry' — NOT a supplier invoice, 0% TVA)
    const payrollTotal = round2(11200 + prof.overtimePayroll);
    const payrollId = `inv-exp-pay-${m}`;
    invoices.push({
      id: payrollId,
      userId: DEMO_USER_ID,
      vendor: 'Folha de Pessoal · Sakura Sushi Lyon SAS',
      invoiceNumber: `PAIE-${compactM}`,
      issueDate: `${m}-${endDay}`,
      paidAt: `${m}-${endDay}`,
      type: 'expense',
      documentKind: 'payroll_entry',
      expenseCategoryGroup: 'fixed_payroll',
      category: 'Folha de Pessoal & Encargos (Fixo)',
      currency: 'EUR',
      subtotal: payrollTotal,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: payrollTotal,
      eurEquivalent: payrollTotal,
      sha256Hash: makeHash(payrollId),
      status: 'reconciled',
      source: 'manual',
      itemsSummary: `Bulletin de paie & charges sociales équipe cuisine/salle (${m}) · Documento interno de folha (fora de IVA)`,
    });
    bankTransactions.push({
      id: `tx-exp-pay-${m}`,
      userId: DEMO_USER_ID,
      date: `${m}-${endDay}`,
      description: `VIR PAIE SALAIRES CHARGES ${compactM}`,
      amount: -payrollTotal,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: payrollId,
    });

    // 3. Variable Ingredients — Salmon + Rice/Nori
    const buySalmonKg = Math.round(295 * volumeRatio);
    const salmonHt = round2(buySalmonKg * 19.5);
    const salmonTax = round2(salmonHt * 0.055);
    const salmonTtc = round2(salmonHt + salmonTax);
    const salmonExpId = `inv-exp-sal-${m}`;
    const salmonLot = `LOT-SAL-${compactM.slice(2)}A`;
    invoices.push({
      id: salmonExpId,
      userId: DEMO_USER_ID,
      vendor: 'Marée Atlantique Boulogne SAS',
      invoiceNumber: `MA-${compactM}-01`,
      issueDate: `${m}-04`,
      dueDate: `${m}-19`,
      paidAt: `${m}-08`,
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_ingredients',
      category: 'Salmão & Pescado Fresco',
      currency: 'EUR',
      subtotal: salmonHt,
      taxRate: 5.5,
      taxAmount: salmonTax,
      totalAmount: salmonTtc,
      eurEquivalent: salmonTtc,
      sha256Hash: makeHash(salmonExpId),
      status: 'reconciled',
      source: 'email',
      itemsSummary: `Salmão Fresco Atlântico (SKU-SALMON-01) · ${buySalmonKg} kg · Lote ${salmonLot}`,
      lineItems: [
        { description: 'Salmão Fresco Atlântico', quantity: buySalmonKg, unitPrice: 19.5, sku: 'SKU-SALMON-01' },
      ],
    });
    bankTransactions.push({
      id: `tx-exp-sal-${m}`,
      userId: DEMO_USER_ID,
      date: `${m}-08`,
      description: `PRLV SEPA MAREE ATLANTIQUE ${compactM}`,
      amount: -salmonTtc,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: salmonExpId,
    });

    const buyRiceKg = Math.round(235 * volumeRatio);
    const buyNoriPct = Math.round(78 * volumeRatio);
    const dryHt = round2(buyRiceKg * 3.2 + buyNoriPct * 8.5);
    const dryTax = round2(dryHt * 0.055);
    const dryTtc = round2(dryHt + dryTax);
    const dryExpId = `inv-exp-dry-${m}`;
    invoices.push({
      id: dryExpId,
      userId: DEMO_USER_ID,
      vendor: 'Koshihikari Imports Marseille',
      invoiceNumber: `KI-${compactM}-02`,
      issueDate: `${m}-07`,
      dueDate: `${m}-21`,
      paidAt: `${m}-09`,
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_ingredients',
      category: 'Arroz Shari & Algas Nori',
      currency: 'EUR',
      subtotal: dryHt,
      taxRate: 5.5,
      taxAmount: dryTax,
      totalAmount: dryTtc,
      eurEquivalent: dryTtc,
      sha256Hash: makeHash(dryExpId),
      status: 'reconciled',
      source: 'upload',
      itemsSummary: `Arroz Shari ${buyRiceKg} kg (SKU-RICE-02) + Algas Nori ${buyNoriPct} pct (SKU-NORI-03)`,
      lineItems: [
        { description: 'Arroz Shari Japonês Koshihikari', quantity: buyRiceKg, unitPrice: 3.2, sku: 'SKU-RICE-02' },
        { description: 'Algas Nori Yaki', quantity: buyNoriPct, unitPrice: 8.5, sku: 'SKU-NORI-03' },
      ],
    });
    bankTransactions.push({
      id: `tx-exp-dry-${m}`,
      userId: DEMO_USER_ID,
      date: `${m}-09`,
      description: `VIR SEPA KOSHIHIKARI IMPORTS ${compactM}`,
      amount: -dryTtc,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: dryExpId,
    });

    // 4. Variable Packaging proportional to takeaway + delivery volume
    const buyPackUn = Math.round(1180 * takeawayDeliveryRatio);
    const packHt = round2(buyPackUn * 0.45);
    const packTax = round2(packHt * 0.2);
    const packTtc = round2(packHt + packTax);
    const packExpId = `inv-exp-pack-${m}`;
    invoices.push({
      id: packExpId,
      userId: DEMO_USER_ID,
      vendor: 'EcoPack Lyon SARL',
      invoiceNumber: `EP-${compactM}-03`,
      issueDate: `${m}-11`,
      dueDate: `${m}-25`,
      paidAt: `${m}-15`,
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_packaging',
      category: 'Embalagens & Hashi',
      currency: 'EUR',
      subtotal: packHt,
      taxRate: 20,
      taxAmount: packTax,
      totalAmount: packTtc,
      eurEquivalent: packTtc,
      sha256Hash: makeHash(packExpId),
      status: 'paid',
      source: 'camera',
      itemsSummary: `Embalagens Kraft Bento + Hashi (SKU-PACK-04) x${buyPackUn} un`,
      lineItems: [
        { description: 'Embalagens Bento & Hashi Kraft', quantity: buyPackUn, unitPrice: 0.45, sku: 'SKU-PACK-04' },
      ],
    });

    // 5. Variable Energy (keep 2026-10 exact €1,080.00 LEF-2026-1028)
    const energyHt =
      m === '2026-10'
        ? 900.0
        : round2(740 + 130 * volumeRatio + prof.warmSeasonEnergyBoost);
    const energyTax = round2(energyHt * 0.2);
    const energyTtc = round2(energyHt + energyTax);
    const energyId = m === '2026-10' ? 'inv-sushi-exp-00' : `inv-exp-en-${m}`;
    const energyInvNum = m === '2026-10' ? 'LEF-2026-1028' : `LEF-${compactM}-04`;
    const energyDate = m === '2026-10' ? '2026-10-28' : `${m}-23`;
    invoices.push({
      id: energyId,
      userId: DEMO_USER_ID,
      vendor: 'Lyon Énergie & Froid',
      invoiceNumber: energyInvNum,
      issueDate: energyDate,
      paidAt: energyDate,
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_energy',
      category: 'Energia & Câmara Fria',
      currency: 'EUR',
      subtotal: energyHt,
      taxRate: 20,
      taxAmount: energyTax,
      totalAmount: energyTtc,
      eurEquivalent: energyTtc,
      sha256Hash: makeHash(energyId),
      status: 'reconciled',
      source: 'upload',
      itemsSummary:
        m === '2026-10'
          ? 'Manutenção câmaras frias & eletricidade Outubro · Lyon'
          : `Électricité laboratoire sushi & chambres froides (${m})`,
    });
    bankTransactions.push({
      id: m === '2026-10' ? 'tx-sushi-oct-01' : `tx-exp-en-${m}`,
      userId: DEMO_USER_ID,
      date: energyDate,
      description:
        m === '2026-10'
          ? 'PRLV SEPA LYON ENERGIE FROID LEF-1028'
          : `PRLV SEPA LYON ENERGIE FROID ${energyInvNum}`,
      amount: -energyTtc,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: energyId,
    });

    // 6. Variable Delivery Platform Commissions (~18% HT of delivery sales + 20% TVA illustrative)
    const commHt = round2(deliveryTotal * 0.18);
    const commTax = round2(commHt * 0.2);
    const commTtc = round2(commHt + commTax);
    const commId = `inv-exp-com-${m}`;
    invoices.push({
      id: commId,
      userId: DEMO_USER_ID,
      vendor: 'Plateformes Livraison Lyon SAS',
      invoiceNumber: `COM-${compactM}-05`,
      issueDate: `${m}-26`,
      dueDate: `${nextM}-05`,
      paidAt: `${m}-28`,
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_commissions',
      category: 'Comissões de Entrega',
      currency: 'EUR',
      subtotal: commHt,
      taxRate: 20,
      taxAmount: commTax,
      totalAmount: commTtc,
      eurEquivalent: commTtc,
      sha256Hash: makeHash(commId),
      status: 'reconciled',
      source: 'email',
      itemsSummary: `Commissions plateformes livraison 18% sur canal Livraison (${deliveryTotal.toFixed(2)} €)`,
    });
    bankTransactions.push({
      id: `tx-exp-com-${m}`,
      userId: DEMO_USER_ID,
      date: `${m}-28`,
      description: `PRLV SEPA COMMISSIONS LIVRAISON ${compactM}`,
      amount: -commTtc,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: commId,
    });

    // 7. Variable Cold-Chain & Kitchen Maintenance
    const maintHt = round2(280 + Math.round(rng() * 60) + prof.warmSeasonMaintBoost);
    const maintTax = round2(maintHt * 0.2);
    const maintTtc = round2(maintHt + maintTax);
    const maintId = `inv-exp-mnt-${m}`;
    invoices.push({
      id: maintId,
      userId: DEMO_USER_ID,
      vendor: 'Froid & Inox Maintenance Rhône',
      invoiceNumber: `MNT-${compactM}-06`,
      issueDate: `${m}-19`,
      paidAt: `${m}-21`,
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_maintenance',
      category: 'Manutenção & Cadeia Fria',
      currency: 'EUR',
      subtotal: maintHt,
      taxRate: 20,
      taxAmount: maintTax,
      totalAmount: maintTtc,
      eurEquivalent: maintTtc,
      sha256Hash: makeHash(maintId),
      status: 'paid',
      source: 'manual',
      itemsSummary: `Contrôle sanitaire froid positif & affûtage couteaux (${m})`,
    });

    // Unreconciled quarterly POS card fee to reflect realistic partial bank reconciliation
    if (m === '2026-03' || m === '2026-06' || m === '2026-09' || m === '2026-10') {
      bankTransactions.push({
        id: `tx-pos-fee-${m}`,
        userId: DEMO_USER_ID,
        date: `${m}-27`,
        description: `COMMISSION CARTE BANCAIRE LYON POS ${compactM}`,
        amount: round2(-(34 + rng() * 10)),
        currency: 'EUR',
        reconciled: false,
      });
    }

    // --- Inventory Continuity Ledger for month m (2025-12 .. 2026-10) ---
    // Note: on the final pre-Nov month (idx === 10 => 2026-10), converge closing stock smoothly
    // to targetNovOpen so November's purchases & consumption land at exact (12, 45, 8, 180).
    const isOct = idx === SEASONAL_MONTH_PROFILES.length - 1;

    const wasteSal = idx === 7 ? 8 : Math.round((3 + rng() * 3) * 10) / 10; // slightly higher summer trim
    const closeSal = isOct ? targetNovOpen.salmon : Math.round(14 + rng() * 14);
    const consSal = roundQty(openSalmon + buySalmonKg - wasteSal - closeSal);

    const wasteRice = roundQty(2 + Math.round(rng() * 2));
    const closeRice = isOct ? targetNovOpen.rice : Math.round(40 + rng() * 35);
    const consRice = roundQty(openRice + buyRiceKg - wasteRice - closeRice);

    const wasteNori = 1;
    const closeNori = isOct ? targetNovOpen.nori : Math.round(10 + rng() * 10);
    const consNori = roundQty(openNori + buyNoriPct - wasteNori - closeNori);

    const wastePack = Math.round(10 + rng() * 10);
    const closePack = isOct ? targetNovOpen.pack : Math.round(160 + rng() * 140);
    const consPack = roundQty(openPack + buyPackUn - wastePack - closePack);

    const nextExpM = getNextMonth(nextM);

    inventoryLedger.push(
      {
        month: m,
        sku: 'SKU-SALMON-01',
        name: 'Salmão Fresco Atlântico (Filé)',
        unit: 'kg',
        lotNumber: salmonLot,
        supplierName: 'Marée Atlantique Boulogne SAS',
        expiryDate: `${nextM}-06`,
        openingQty: openSalmon,
        purchasesQty: buySalmonKg,
        recipeConsumptionQty: consSal,
        wasteOrReturnQty: wasteSal,
        closingQty: closeSal,
      },
      {
        month: m,
        sku: 'SKU-RICE-02',
        name: 'Arroz Shari Japonês Koshihikari',
        unit: 'kg',
        lotNumber: `LOT-RIZ-${compactM.slice(2)}B`,
        supplierName: 'Koshihikari Imports Marseille',
        expiryDate: '2027-06-30',
        openingQty: openRice,
        purchasesQty: buyRiceKg,
        recipeConsumptionQty: consRice,
        wasteOrReturnQty: wasteRice,
        closingQty: closeRice,
      },
      {
        month: m,
        sku: 'SKU-NORI-03',
        name: 'Algas Nori Yaki (Pct 50 folhas)',
        unit: 'pct',
        lotNumber: `LOT-NOR-${compactM.slice(2)}C`,
        supplierName: 'Koshihikari Imports Marseille',
        expiryDate: '2027-03-15',
        openingQty: openNori,
        purchasesQty: buyNoriPct,
        recipeConsumptionQty: consNori,
        wasteOrReturnQty: wasteNori,
        closingQty: closeNori,
      },
      {
        month: m,
        sku: 'SKU-PACK-04',
        name: 'Embalagens Bento & Hashi Kraft',
        unit: 'un',
        lotNumber: `LOT-EMB-${compactM.slice(2)}D`,
        supplierName: 'EcoPack Lyon SARL',
        expiryDate: `${nextExpM.slice(0, 4)}-12-31`,
        openingQty: openPack,
        purchasesQty: buyPackUn,
        recipeConsumptionQty: consPack,
        wasteOrReturnQty: wastePack,
        closingQty: closePack,
      },
    );

    openSalmon = closeSal;
    openRice = closeRice;
    openNori = closeNori;
    openPack = closePack;
  }

  // ============================================================================
  // REFERENCE MONTH 2026-11 (PRESERVED EXACTLY):
  // Sales: 20,460 + 9,890 + 10,500 = 40,850 gross - 850 AV-2026-110 = 40,000.00 TTC
  // Collected in 2026-11: 33,360.00 EUR | Open in 2026-11: 6,640.00 EUR
  // ============================================================================
  invoices.push(
    {
      id: 'inv-sushi-sale-06',
      userId: DEMO_USER_ID,
      vendor: 'Traiteur Confluence Lyon SAS',
      invoiceNumber: 'VTE-2026-1106',
      issueDate: '2026-11-17',
      dueDate: '2026-11-27',
      type: 'income',
      documentKind: 'invoice',
      salesChannel: 'delivery',
      category: 'Entrega / Livraison',
      currency: 'EUR',
      subtotal: 3045.45,
      taxRate: 10,
      taxAmount: 304.55,
      totalAmount: 3350.0,
      eurEquivalent: 3350.0,
      sha256Hash: 'a101b202c303d404e505f60607080910',
      status: 'pending',
      source: 'manual',
      itemsSummary: 'Livraison plateaux traiteur Confluence · Em aberto (TVA 10% ilustrativa)',
    },
    {
      id: 'inv-sushi-sale-04',
      userId: DEMO_USER_ID,
      vendor: 'Comptoir Click & Collect Part-Dieu',
      invoiceNumber: 'VTE-2026-1104',
      issueDate: '2026-11-16',
      dueDate: '2026-11-24',
      type: 'income',
      documentKind: 'invoice',
      salesChannel: 'takeaway',
      category: 'Retirada / À emporter',
      currency: 'EUR',
      subtotal: 2990.91,
      taxRate: 10,
      taxAmount: 299.09,
      totalAmount: 3290.0,
      eurEquivalent: 3290.0,
      sha256Hash: 'b101b202c303d404e505f60607080911',
      status: 'pending',
      source: 'manual',
      itemsSummary: 'Commande entreprise Part-Dieu (retirada) · Pendente SEPA',
    },
    {
      id: 'inv-sushi-exp-04',
      userId: DEMO_USER_ID,
      vendor: 'Marée Atlantique Boulogne SAS',
      invoiceNumber: 'MA-2026-1189',
      issueDate: '2026-11-15',
      dueDate: '2026-11-30',
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_ingredients',
      category: 'Salmão & Pescado Fresco',
      currency: 'EUR',
      subtotal: 2340.0,
      taxRate: 5.5,
      taxAmount: 128.7,
      totalAmount: 2468.7,
      eurEquivalent: 2468.7,
      sha256Hash: 'c101b202c303d404e505f60607080912',
      status: 'pending',
      source: 'email',
      itemsSummary: 'Salmão Fresco Atlântico (SKU-SALMON-01) · 120 kg · Lote LOT-SAL-2611A',
      lineItems: [{ description: 'Salmão Fresco Atlântico', quantity: 120, unitPrice: 19.5, sku: 'SKU-SALMON-01' }],
    },
    {
      id: 'inv-sushi-sale-02',
      userId: DEMO_USER_ID,
      vendor: 'TPE Salão Sakura Lyon (Quinzaine 2)',
      invoiceNumber: 'VTE-2026-1102',
      issueDate: '2026-11-14',
      dueDate: '2026-11-15',
      type: 'income',
      documentKind: 'invoice',
      salesChannel: 'dine_in',
      category: 'Salão / Sur place',
      currency: 'EUR',
      subtotal: 9000.0,
      taxRate: 10,
      taxAmount: 900.0,
      totalAmount: 9900.0,
      eurEquivalent: 9900.0,
      sha256Hash: 'd101b202c303d404e505f60607080913',
      status: 'reconciled',
      source: 'manual',
      itemsSummary: 'Service en salle · Weekend & Soirées Lyon 2e (TVA 10% ilustrativa)',
    },
    {
      id: 'inv-sushi-cn-01',
      userId: DEMO_USER_ID,
      vendor: 'Avoir Client · Livraison Événement Lyon',
      invoiceNumber: 'AV-2026-110',
      issueDate: '2026-11-13',
      paidAt: '2026-11-13',
      type: 'income',
      documentKind: 'credit_note',
      salesChannel: 'delivery',
      category: 'Nota de Crédito / Devolução',
      currency: 'EUR',
      subtotal: -772.73,
      taxRate: 10,
      taxAmount: -77.27,
      totalAmount: -850.0,
      eurEquivalent: -850.0,
      sha256Hash: 'e101b202c303d404e505f60607080914',
      status: 'paid',
      source: 'manual',
      itemsSummary: 'Avoir / Cancelamento parcial entrega corporate (-€850,00 TTC)',
    },
    {
      id: 'inv-sushi-exp-cn-01',
      userId: DEMO_USER_ID,
      vendor: 'Marée Atlantique Boulogne SAS',
      invoiceNumber: 'AV-MA-2026-09',
      issueDate: '2026-11-12',
      paidAt: '2026-11-12',
      type: 'expense',
      documentKind: 'credit_note',
      expenseCategoryGroup: 'variable_ingredients',
      category: 'Devolução Fornecedor (Salmão)',
      currency: 'EUR',
      subtotal: -200.0,
      taxRate: 5.5,
      taxAmount: -11.0,
      totalAmount: -211.0,
      eurEquivalent: -211.0,
      sha256Hash: 'f101b202c303d404e505f60607080915',
      status: 'paid',
      source: 'upload',
      itemsSummary: 'Nota de crédito fornecedor · Devolução 10 kg salmão fora da cadeia fria',
    },
    {
      id: 'inv-sushi-exp-03',
      userId: DEMO_USER_ID,
      vendor: 'EcoPack Lyon SARL',
      invoiceNumber: 'EP-2026-771',
      issueDate: '2026-11-11',
      dueDate: '2026-11-25',
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_packaging',
      category: 'Embalagens & Hashi',
      currency: 'EUR',
      subtotal: 540.0,
      taxRate: 20,
      taxAmount: 108.0,
      totalAmount: 648.0,
      eurEquivalent: 648.0,
      sha256Hash: '0201b202c303d404e505f60607080916',
      status: 'pending',
      source: 'camera',
      itemsSummary: 'Embalagens Kraft Bento + Hashi (SKU-PACK-04) x1200 un',
      lineItems: [{ description: 'Embalagens Bento & Hashi Kraft', quantity: 1200, unitPrice: 0.45, sku: 'SKU-PACK-04' }],
    },
    {
      id: 'inv-sushi-sale-05',
      userId: DEMO_USER_ID,
      vendor: 'Livraison Plateformes Lyon (Quinzaine 1)',
      invoiceNumber: 'VTE-2026-1105',
      issueDate: '2026-11-10',
      dueDate: '2026-11-12',
      type: 'income',
      documentKind: 'invoice',
      salesChannel: 'delivery',
      category: 'Entrega / Livraison',
      currency: 'EUR',
      subtotal: 6500.0,
      taxRate: 10,
      taxAmount: 650.0,
      totalAmount: 7150.0,
      eurEquivalent: 7150.0,
      sha256Hash: '1201b202c303d404e505f60607080917',
      status: 'reconciled',
      source: 'email',
      itemsSummary: 'Ventes livraison plateformes · Lyon Presqu’île & Croix-Rousse',
    },
    {
      id: 'inv-sushi-sale-03',
      userId: DEMO_USER_ID,
      vendor: 'Comptoir Click & Collect Sakura (Q1)',
      invoiceNumber: 'VTE-2026-1103',
      issueDate: '2026-11-06',
      dueDate: '2026-11-07',
      type: 'income',
      documentKind: 'invoice',
      salesChannel: 'takeaway',
      category: 'Retirada / À emporter',
      currency: 'EUR',
      subtotal: 6000.0,
      taxRate: 10,
      taxAmount: 600.0,
      totalAmount: 6600.0,
      eurEquivalent: 6600.0,
      sha256Hash: '2201b202c303d404e505f60607080918',
      status: 'reconciled',
      source: 'manual',
      itemsSummary: 'Ventes à emporter / Retirada balcão Quinzaine 1',
    },
    {
      id: 'inv-sushi-exp-02',
      userId: DEMO_USER_ID,
      vendor: 'Koshihikari Imports Marseille',
      invoiceNumber: 'KI-2026-408',
      issueDate: '2026-11-05',
      paidAt: '2026-11-06',
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_ingredients',
      category: 'Arroz Shari & Algas Nori',
      currency: 'EUR',
      subtotal: 1448.0,
      taxRate: 5.5,
      taxAmount: 79.64,
      totalAmount: 1527.64,
      eurEquivalent: 1527.64,
      sha256Hash: '3201b202c303d404e505f60607080919',
      status: 'paid',
      source: 'upload',
      itemsSummary: 'Arroz Shari 240 kg (SKU-RICE-02) + Algas Nori 80 pct (SKU-NORI-03)',
      lineItems: [
        { description: 'Arroz Shari Japonês Koshihikari', quantity: 240, unitPrice: 3.2, sku: 'SKU-RICE-02' },
        { description: 'Algas Nori Yaki', quantity: 80, unitPrice: 8.5, sku: 'SKU-NORI-03' },
      ],
    },
    {
      id: 'inv-sushi-sale-01',
      userId: DEMO_USER_ID,
      vendor: 'TPE Salão Sakura Lyon (Quinzaine 1)',
      invoiceNumber: 'VTE-2026-1101',
      issueDate: '2026-11-03',
      paidAt: '2026-11-04',
      type: 'income',
      documentKind: 'invoice',
      salesChannel: 'dine_in',
      category: 'Salão / Sur place',
      currency: 'EUR',
      subtotal: 9600.0,
      taxRate: 10,
      taxAmount: 960.0,
      totalAmount: 10560.0,
      eurEquivalent: 10560.0,
      sha256Hash: '4201b202c303d404e505f60607080920',
      status: 'reconciled',
      source: 'manual',
      itemsSummary: 'Service en salle · Semaines 1–2 Lyon (TVA 10% ilustrativa)',
    },
    {
      id: 'inv-sushi-exp-01',
      userId: DEMO_USER_ID,
      vendor: 'Marée Atlantique Boulogne SAS',
      invoiceNumber: 'MA-2026-1102',
      issueDate: '2026-11-02',
      paidAt: '2026-11-02',
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_ingredients',
      category: 'Salmão & Pescado Fresco',
      currency: 'EUR',
      subtotal: 3510.0,
      taxRate: 5.5,
      taxAmount: 193.05,
      totalAmount: 3703.05,
      eurEquivalent: 3703.05,
      sha256Hash: '5201b202c303d404e505f60607080921',
      status: 'reconciled',
      source: 'email',
      itemsSummary: 'Salmão Fresco Atlântico (SKU-SALMON-01) · 180 kg · Boulogne-sur-Mer',
      lineItems: [{ description: 'Salmão Fresco Atlântico', quantity: 180, unitPrice: 19.5, sku: 'SKU-SALMON-01' }],
    },
    // Fixed Rent, Fixed Payroll (payroll_entry), Energy, Commissions & Maintenance for 2026-11
    {
      id: 'inv-exp-rent-2026-11',
      userId: DEMO_USER_ID,
      vendor: "SCI Presqu'île Immobilier Lyon",
      invoiceNumber: 'LOY-202611',
      issueDate: '2026-11-01',
      dueDate: '2026-11-05',
      paidAt: '2026-11-03',
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'fixed_rent',
      category: 'Aluguel Comercial (Fixo)',
      currency: 'EUR',
      subtotal: 3000.0,
      taxRate: 20,
      taxAmount: 600.0,
      totalAmount: 3600.0,
      eurEquivalent: 3600.0,
      sha256Hash: makeHash('inv-exp-rent-2026-11'),
      status: 'reconciled',
      source: 'upload',
      itemsSummary: 'Loyer commercial Rue Mercière Lyon 2e · 2026-11 (TVA 20% ilustrativa)',
    },
    {
      id: 'inv-exp-pay-2026-11',
      userId: DEMO_USER_ID,
      vendor: 'Folha de Pessoal · Sakura Sushi Lyon SAS',
      invoiceNumber: 'PAIE-202611',
      issueDate: '2026-11-17',
      paidAt: '2026-11-17',
      type: 'expense',
      documentKind: 'payroll_entry',
      expenseCategoryGroup: 'fixed_payroll',
      category: 'Folha de Pessoal & Encargos (Fixo)',
      currency: 'EUR',
      subtotal: 11400.0,
      taxRate: 0,
      taxAmount: 0,
      totalAmount: 11400.0,
      eurEquivalent: 11400.0,
      sha256Hash: makeHash('inv-exp-pay-2026-11'),
      status: 'reconciled',
      source: 'manual',
      itemsSummary: 'Bulletin de paie & charges sociales équipe cuisine/salle (2026-11) · Folha de pessoal (fora de IVA)',
    },
    {
      id: 'inv-exp-en-2026-11',
      userId: DEMO_USER_ID,
      vendor: 'Lyon Énergie & Froid',
      invoiceNumber: 'LEF-202611-04',
      issueDate: '2026-11-14',
      paidAt: '2026-11-15',
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_energy',
      category: 'Energia & Câmara Fria',
      currency: 'EUR',
      subtotal: 790.0,
      taxRate: 20,
      taxAmount: 158.0,
      totalAmount: 948.0,
      eurEquivalent: 948.0,
      sha256Hash: makeHash('inv-exp-en-2026-11'),
      status: 'reconciled',
      source: 'upload',
      itemsSummary: 'Électricité laboratoire sushi & chambres froides (2026-11)',
    },
    {
      id: 'inv-exp-com-2026-11',
      userId: DEMO_USER_ID,
      vendor: 'Plateformes Livraison Lyon SAS',
      invoiceNumber: 'COM-202611-05',
      issueDate: '2026-11-16',
      dueDate: '2026-11-26',
      paidAt: '2026-11-16',
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_commissions',
      category: 'Comissões de Entrega',
      currency: 'EUR',
      subtotal: 1890.0,
      taxRate: 20,
      taxAmount: 378.0,
      totalAmount: 2268.0,
      eurEquivalent: 2268.0,
      sha256Hash: makeHash('inv-exp-com-2026-11'),
      status: 'paid',
      source: 'email',
      itemsSummary: 'Commissions plateformes livraison 18% sur canal Livraison (10.500,00 €)',
    },
    {
      id: 'inv-exp-mnt-2026-11',
      userId: DEMO_USER_ID,
      vendor: 'Froid & Inox Maintenance Rhône',
      invoiceNumber: 'MNT-202611-06',
      issueDate: '2026-11-09',
      paidAt: '2026-11-10',
      type: 'expense',
      documentKind: 'invoice',
      expenseCategoryGroup: 'variable_maintenance',
      category: 'Manutenção & Cadeia Fria',
      currency: 'EUR',
      subtotal: 340.0,
      taxRate: 20,
      taxAmount: 68.0,
      totalAmount: 408.0,
      eurEquivalent: 408.0,
      sha256Hash: makeHash('inv-exp-mnt-2026-11'),
      status: 'paid',
      source: 'manual',
      itemsSummary: 'Contrôle sanitaire froid positif & affûtage couteaux (2026-11)',
    },
  );

  // Preserved November 2026 bank transactions (partial reconciliation intact)
  bankTransactions.push(
    {
      id: 'tx-sushi-07',
      userId: DEMO_USER_ID,
      date: '2026-11-17',
      description: 'VIR SEPA PART DIEU CLICK COLLECT VTE-1104',
      amount: 3290.0,
      currency: 'EUR',
      reconciled: false,
    },
    {
      id: 'tx-sushi-08',
      userId: DEMO_USER_ID,
      date: '2026-11-16',
      description: 'COMMISSION CARTE BANCAIRE LYON POS',
      amount: -42.5,
      currency: 'EUR',
      reconciled: false,
    },
    {
      id: 'tx-sushi-06',
      userId: DEMO_USER_ID,
      date: '2026-11-16',
      description: 'PRLV SEPA MAREE ATLANTIQUE BOULOGNE MA-1189',
      amount: -2468.7,
      currency: 'EUR',
      reconciled: false,
    },
    {
      id: 'tx-sushi-05',
      userId: DEMO_USER_ID,
      date: '2026-11-15',
      description: 'VIR SEPA TPE SALON SAKURA LYON S2',
      amount: 9900.0,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: 'inv-sushi-sale-02',
    },
    {
      id: 'tx-sushi-04',
      userId: DEMO_USER_ID,
      date: '2026-11-12',
      description: 'VIR SEPA LIVRAISON PLATEFORMES LYON Q1',
      amount: 7150.0,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: 'inv-sushi-sale-05',
    },
    {
      id: 'tx-sushi-03',
      userId: DEMO_USER_ID,
      date: '2026-11-07',
      description: 'VIR SEPA CLICK COLLECT RETRAIT Q1',
      amount: 6600.0,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: 'inv-sushi-sale-03',
    },
    {
      id: 'tx-sushi-02',
      userId: DEMO_USER_ID,
      date: '2026-11-04',
      description: 'VIR SEPA TPE SALON SAKURA LYON S1',
      amount: 10560.0,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: 'inv-sushi-sale-01',
    },
    {
      id: 'tx-sushi-01',
      userId: DEMO_USER_ID,
      date: '2026-11-02',
      description: 'PRLV SEPA MAREE ATLANTIQUE MA-2026-1102',
      amount: -3703.05,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: 'inv-sushi-exp-01',
    },
    {
      id: 'tx-exp-rent-2026-11',
      userId: DEMO_USER_ID,
      date: '2026-11-03',
      description: 'VIR SEPA SCI PRESQU ILE LOYER 202611',
      amount: -3600.0,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: 'inv-exp-rent-2026-11',
    },
    {
      id: 'tx-exp-pay-2026-11',
      userId: DEMO_USER_ID,
      date: '2026-11-17',
      description: 'VIR PAIE SALAIRES CHARGES 202611',
      amount: -11400.0,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: 'inv-exp-pay-2026-11',
    },
    {
      id: 'tx-exp-en-2026-11',
      userId: DEMO_USER_ID,
      date: '2026-11-15',
      description: 'PRLV SEPA LYON ENERGIE FROID LEF-202611-04',
      amount: -948.0,
      currency: 'EUR',
      reconciled: true,
      matchedInvoiceId: 'inv-exp-en-2026-11',
    },
  );

  // November 2026 inventory ledger closing EXACTLY on preserved quantities (12, 45, 8, 180)
  // Salmon: open 22 + buy (180+120=300) - waste/return (10 from AV-MA-2026-09) - close 12 = 300 kg recipe consumption
  // Rice:   open 65 + buy 240 - waste 3 - close 45 = 257 kg recipe consumption
  // Nori:   open 12 + buy 80 - waste 1 - close 8 = 83 pct recipe consumption
  // Pack:   open 210 + buy 1200 - waste 15 - close 180 = 1215 un recipe consumption
  inventoryLedger.push(
    {
      month: '2026-11',
      sku: 'SKU-SALMON-01',
      name: 'Salmão Fresco Atlântico (Filé)',
      unit: 'kg',
      lotNumber: 'LOT-SAL-2611A',
      supplierName: 'Marée Atlantique Boulogne SAS',
      expiryDate: '2026-11-21',
      openingQty: openSalmon,
      purchasesQty: 300,
      recipeConsumptionQty: roundQty(openSalmon + 300 - 10 - 12),
      wasteOrReturnQty: 10,
      closingQty: 12,
    },
    {
      month: '2026-11',
      sku: 'SKU-RICE-02',
      name: 'Arroz Shari Japonês Koshihikari',
      unit: 'kg',
      lotNumber: 'LOT-RIZ-2609B',
      supplierName: 'Koshihikari Imports Marseille',
      expiryDate: '2027-06-30',
      openingQty: openRice,
      purchasesQty: 240,
      recipeConsumptionQty: roundQty(openRice + 240 - 3 - 45),
      wasteOrReturnQty: 3,
      closingQty: 45,
    },
    {
      month: '2026-11',
      sku: 'SKU-NORI-03',
      name: 'Algas Nori Yaki (Pct 50 folhas)',
      unit: 'pct',
      lotNumber: 'LOT-NOR-2610C',
      supplierName: 'Koshihikari Imports Marseille',
      expiryDate: '2027-03-15',
      openingQty: openNori,
      purchasesQty: 80,
      recipeConsumptionQty: roundQty(openNori + 80 - 1 - 8),
      wasteOrReturnQty: 1,
      closingQty: 8,
    },
    {
      month: '2026-11',
      sku: 'SKU-PACK-04',
      name: 'Embalagens Bento & Hashi Kraft',
      unit: 'un',
      lotNumber: 'LOT-EMB-2611D',
      supplierName: 'EcoPack Lyon SARL',
      expiryDate: '2028-01-31',
      openingQty: openPack,
      purchasesQty: 1200,
      recipeConsumptionQty: roundQty(openPack + 1200 - 15 - 180),
      wasteOrReturnQty: 15,
      closingQty: 180,
    },
  );

  const inventory: InventoryItem[] = [
    {
      id: 'sku-sushi-01',
      userId: DEMO_USER_ID,
      sku: 'SKU-SALMON-01',
      name: 'Salmão Fresco Atlântico (Filé)',
      category: 'Pescado Fresco',
      quantity: 12,
      minStock: 10,
      maxStock: 40,
      unitCost: 19.5,
      currency: 'EUR',
      unit: 'kg',
      lotNumber: 'LOT-SAL-2611A',
      supplierName: 'Marée Atlantique Boulogne SAS',
      expiryDate: '2026-11-21',
    },
    {
      id: 'sku-sushi-02',
      userId: DEMO_USER_ID,
      sku: 'SKU-RICE-02',
      name: 'Arroz Shari Japonês Koshihikari',
      category: 'Mercearia Japonesa',
      quantity: 45,
      minStock: 20,
      maxStock: 120,
      unitCost: 3.2,
      currency: 'EUR',
      unit: 'kg',
      lotNumber: 'LOT-RIZ-2609B',
      supplierName: 'Koshihikari Imports Marseille',
      expiryDate: '2027-06-30',
    },
    {
      id: 'sku-sushi-03',
      userId: DEMO_USER_ID,
      sku: 'SKU-NORI-03',
      name: 'Algas Nori Yaki (Pct 50 folhas)',
      category: 'Mercearia Japonesa',
      quantity: 8,
      minStock: 12,
      maxStock: 40,
      unitCost: 8.5,
      currency: 'EUR',
      unit: 'pct',
      lotNumber: 'LOT-NOR-2610C',
      supplierName: 'Koshihikari Imports Marseille',
      expiryDate: '2027-03-15',
    },
    {
      id: 'sku-sushi-04',
      userId: DEMO_USER_ID,
      sku: 'SKU-PACK-04',
      name: 'Embalagens Bento & Hashi Kraft',
      category: 'Embalagens',
      quantity: 180,
      minStock: 100,
      maxStock: 600,
      unitCost: 0.45,
      currency: 'EUR',
      unit: 'un',
      lotNumber: 'LOT-EMB-2611D',
      supplierName: 'EcoPack Lyon SARL',
      expiryDate: '2028-01-31',
    },
  ];

  invoices.sort((a, b) => b.issueDate.localeCompare(a.issueDate) || a.id.localeCompare(b.id));
  bankTransactions.sort((a, b) => b.date.localeCompare(a.date) || a.id.localeCompare(b.id));

  return { invoices, bankTransactions, inventory, inventoryLedger };
}

export function createDemoProfile(): UserProfile {
  return {
    uid: DEMO_USER_ID,
    email: 'kenji.takahashi@sakura-sushi-lyon.example',
    displayName: 'Kenji Takahashi · Sakura Sushi Lyon SAS',
    plan: 'business',
    stripeStatus: 'active',
    stripeCustomerId: 'cus_demo_sakura_sushi_fr',
    monthlyInvoicesUsed: 42,
    usageMonth: getCurrentYearMonth(),
    goldOverageCapEur: 15,
    gdprConsent: true,
    gdprConsentAt: '2026-10-01T09:00:00.000Z',
    preferredCurrency: 'EUR',
    preferredLanguage: 'pt',
  };
}

export function createDemoInvoices(): Invoice[] {
  return buildSakuraSushi12MonthDataset().invoices;
}

export function createDemoInventory(): InventoryItem[] {
  return buildSakuraSushi12MonthDataset().inventory;
}

export function createDemoInventoryMonthlyLedger(): InventoryMonthlyLedgerEntry[] {
  return buildSakuraSushi12MonthDataset().inventoryLedger;
}

export function createDemoBankTransactions(): BankTransaction[] {
  return buildSakuraSushi12MonthDataset().bankTransactions;
}

export const DEMO_INVOICES: Invoice[] = createDemoInvoices();
export const DEMO_INVENTORY: InventoryItem[] = createDemoInventory();
export const DEMO_INVENTORY_MONTHLY_LEDGER: InventoryMonthlyLedgerEntry[] = createDemoInventoryMonthlyLedger();
export const DEMO_BANK_TRANSACTIONS: BankTransaction[] = createDemoBankTransactions();

export const DEMO_VIP_KEYS: VipKey[] = [
  {
    code: 'VIP-30DIAS',
    daysValid: 30,
    maxQuota: 250,
    maxUses: 50,
    usedCount: 7,
    active: true,
    createdBy: 'admin@sakura-sushi-lyon.example',
  },
  {
    code: 'CONTADOR-EU',
    daysValid: 14,
    maxQuota: 100,
    maxUses: 20,
    usedCount: 3,
    active: true,
    createdBy: 'admin@sakura-sushi-lyon.example',
  },
];

export const DEMO_AUDIT_LOGS: AuditLog[] = [
  {
    id: 'log-demo-1',
    userId: DEMO_USER_ID,
    action: 'ai_invoice_extracted',
    plan: 'business',
    metadataSummary: 'OCR Gemini · Marée Atlantique MA-2026-1102 (sem PII)',
    createdAt: '2026-11-14T10:15:00Z',
  },
  {
    id: 'log-demo-2',
    userId: 'user-eu-8812',
    action: 'vip_key_redeemed',
    plan: 'free',
    metadataSummary: 'VIP-30DIAS ativado · cota 250 faturas',
    createdAt: '2026-11-13T16:40:00Z',
  },
];
