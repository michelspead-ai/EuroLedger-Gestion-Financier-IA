import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  ChefHat,
  Info,
  PackageOpen,
  PackagePlus,
  RotateCcw,
  ShoppingCart,
  Sliders,
  Trash2,
} from 'lucide-react';
import type {
  BankTransaction,
  CurrencyCode,
  InventoryItem,
  InventoryMonthlyLedgerEntry,
  Invoice,
  LanguageCode,
  SushiChannel,
} from '../types';
import {
  DEMO_FISCAL_MONTHS,
  DEMO_INVENTORY_MONTHLY_LEDGER,
  SUSHI_DEMO_RECIPES,
  type SushiRecipe,
} from '../lib/demoData';
import {
  getLocalizedItemCategory,
  getLocalizedItemName,
  getTranslations,
} from '../lib/i18n';
import {
  buildInventoryMinMaxScenarios,
  computeDashboardMetrics,
  computeExpenseVsCollectedHistory,
  convertCurrency,
  ECB_RATES_METADATA,
  ECB_RATES_TO_EUR,
  formatMoney,
  getDefaultMaxStockForItem,
  type PurchaseSimulationResult,
  type SaleSimulationResult,
  simulateInventoryMinMax,
  simulateInventoryPurchase,
  simulateRecipeSale,
  validateInventoryLedgerContinuity,
} from '../utils/finance';

interface InventoryViewProps {
  items: InventoryItem[];
  invoices?: Invoice[];
  bankTransactions?: BankTransaction[];
  displayCurrency: CurrencyCode;
  language: LanguageCode;
  isDemoSession?: boolean;
  demoModified?: boolean;
  ecbRates?: Record<CurrencyCode, number>;
  ecbRatesSource?: string;
  ecbRatesDate?: string;
  onSaveItem: (item: InventoryItem) => Promise<void>;
  onUpdateQuantity: (id: string, qty: number) => Promise<void>;
  onDeleteItem: (id: string) => Promise<void>;
  onApplyDemoPurchase?: (sim: PurchaseSimulationResult, markPaid: boolean) => void;
  onApplyDemoSale?: (sim: SaleSimulationResult, markPaid: boolean) => void;
  onResetDemoScenario?: () => void;
}

const parseNumInput = (raw: string): number => {
  const trimmed = raw.trim().replace(',', '.');
  if (!trimmed) return NaN;
  return Number(trimmed);
};

function getRecipeTitle(recipe: SushiRecipe, lang: LanguageCode): string {
  switch (lang) {
    case 'fr':
      return recipe.nameFr;
    case 'en':
      return recipe.nameEn;
    case 'es':
      return recipe.nameEs;
    default:
      return recipe.namePt;
  }
}

export const InventoryView: React.FC<InventoryViewProps> = ({
  items,
  invoices = [],
  bankTransactions = [],
  displayCurrency,
  language,
  isDemoSession = false,
  demoModified = false,
  ecbRates = ECB_RATES_TO_EUR,
  ecbRatesSource = ECB_RATES_METADATA.source,
  ecbRatesDate = ECB_RATES_METADATA.date,
  onSaveItem,
  onUpdateQuantity,
  onDeleteItem,
  onApplyDemoPurchase,
  onApplyDemoSale,
  onResetDemoScenario,
}) => {
  const t = getTranslations(language);
  const [showForm, setShowForm] = useState(false);
  const [sku, setSku] = useState('');
  const [name, setName] = useState('');
  const [category, setCategory] = useState(t.defaultInventoryCategory);
  const [quantity, setQuantity] = useState('10');
  const [minStock, setMinStock] = useState('5');
  const [unitCost, setUnitCost] = useState('25.00');
  const [currency, setCurrency] = useState<CurrencyCode>('EUR');
  const [expiryDate, setExpiryDate] = useState('');

  // Operations Simulator (Purchases & Recipe Sales) state
  const [opsMode, setOpsMode] = useState<'sale' | 'purchase'>('sale');
  const [opsPurchaseItemId, setOpsPurchaseItemId] = useState<string>(() => items[0]?.id ?? '');
  const [opsPurchaseQtyStr, setOpsPurchaseQtyStr] = useState<string>('10');
  const [opsPurchaseCostStr, setOpsPurchaseCostStr] = useState<string>(() =>
    items[0] ? String(items[0].unitCost) : '19.5',
  );
  const [opsPurchaseVatStr, setOpsPurchaseVatStr] = useState<string>('5.5');
  const [opsPurchasePaid, setOpsPurchasePaid] = useState<boolean>(false);

  const [opsRecipeId, setOpsRecipeId] = useState<string>(() => SUSHI_DEMO_RECIPES[0].id);
  const [opsSaleChannel, setOpsSaleChannel] = useState<SushiChannel>(
    () => SUSHI_DEMO_RECIPES[0].defaultChannel,
  );
  const [opsSaleQtyStr, setOpsSaleQtyStr] = useState<string>('4');
  const [opsSalePaid, setOpsSalePaid] = useState<boolean>(true);
  const [opsFeedback, setOpsFeedback] = useState<string>('');

  // Min/Max Preview Simulator state (never mutates real inventory items)
  const [selectedSimItemId, setSelectedSimItemId] = useState<string>(() => items[0]?.id ?? '');
  const [simMinStr, setSimMinStr] = useState<string>(() =>
    items[0] ? String(items[0].minStock) : '5',
  );
  const [simMaxStr, setSimMaxStr] = useState<string>(() =>
    items[0] ? String(getDefaultMaxStockForItem(items[0])) : '15',
  );
  const [simInflowStr, setSimInflowStr] = useState<string>('0');
  const [simOutflowStr, setSimOutflowStr] = useState<string>('0');
  const [activeScenario, setActiveScenario] = useState<
    'below_min' | 'within_range' | 'above_max' | null
  >(null);
  const [ledgerMonthFilter, setLedgerMonthFilter] = useState<string>('2026-11');
  const [ledgerSkuFilter, setLedgerSkuFilter] = useState<string>('all');

  useEffect(() => {
    if (items.length === 0) {
      if (selectedSimItemId !== '') setSelectedSimItemId('');
      return;
    }
    const stillExists = items.some((it) => it.id === selectedSimItemId);
    if (!stillExists) {
      const first = items[0];
      setSelectedSimItemId(first.id);
      setSimMinStr(String(first.minStock));
      setSimMaxStr(String(getDefaultMaxStockForItem(first)));
      setSimInflowStr('0');
      setSimOutflowStr('0');
      setActiveScenario(null);
    }
  }, [items, selectedSimItemId]);

  const selectedSimItem = useMemo(
    () => items.find((it) => it.id === selectedSimItemId) ?? items[0],
    [items, selectedSimItemId],
  );

  const handleSelectSimItem = (itemId: string) => {
    setSelectedSimItemId(itemId);
    const target = items.find((it) => it.id === itemId);
    if (target) {
      setSimMinStr(String(target.minStock));
      setSimMaxStr(String(getDefaultMaxStockForItem(target)));
      setSimInflowStr('0');
      setSimOutflowStr('0');
      setActiveScenario(null);
    }
  };

  const handleResetSimulator = () => {
    if (!selectedSimItem) return;
    setSimMinStr(String(selectedSimItem.minStock));
    setSimMaxStr(String(getDefaultMaxStockForItem(selectedSimItem)));
    setSimInflowStr('0');
    setSimOutflowStr('0');
    setActiveScenario(null);
  };

  const handleApplyScenario = (kind: 'below_min' | 'within_range' | 'above_max') => {
    if (!selectedSimItem) return;
    const baseMin = Number.isFinite(parseNumInput(simMinStr)) && parseNumInput(simMinStr) >= 0
      ? parseNumInput(simMinStr)
      : selectedSimItem.minStock;
    const baseMaxRaw = parseNumInput(simMaxStr);
    const baseMax =
      Number.isFinite(baseMaxRaw) && baseMaxRaw >= baseMin
        ? baseMaxRaw
        : Math.max(baseMin + 10, getDefaultMaxStockForItem(selectedSimItem));

    const scenarios = buildInventoryMinMaxScenarios(
      selectedSimItem.quantity,
      baseMin,
      baseMax,
    );
    const preset = scenarios[kind];
    setSimMinStr(String(preset.minStock));
    setSimMaxStr(String(preset.maxStock));
    setSimInflowStr(String(preset.hypotheticalInflow));
    setSimOutflowStr(String(preset.hypotheticalOutflow));
    setActiveScenario(kind);
  };

  const simulation = useMemo(() => {
    if (!selectedSimItem) return null;
    return simulateInventoryMinMax({
      currentStock: selectedSimItem.quantity,
      minStock: parseNumInput(simMinStr),
      maxStock: parseNumInput(simMaxStr),
      hypotheticalInflow: parseNumInput(simInflowStr),
      hypotheticalOutflow: parseNumInput(simOutflowStr),
    });
  }, [selectedSimItem, simMinStr, simMaxStr, simInflowStr, simOutflowStr]);

  useEffect(() => {
    if (items.length === 0) return;
    if (!items.some((it) => it.id === opsPurchaseItemId)) {
      const first = items[0];
      setOpsPurchaseItemId(first.id);
      setOpsPurchaseCostStr(String(first.unitCost));
    }
  }, [items, opsPurchaseItemId]);

  const baseBalancesEur = useMemo(() => {
    const dash = computeDashboardMetrics(invoices, items, 'EUR');
    const cash = computeExpenseVsCollectedHistory({
      invoices,
      bankTransactions,
      displayCurrency: 'EUR',
      period: 'all',
      rates: ecbRates,
    });
    return {
      invoicedBalanceEur: dash.netCashflow,
      collectedDiffEur: cash.cashDifference,
    };
  }, [invoices, items, bankTransactions, ecbRates]);

  const opsPurchaseItem = useMemo(
    () => items.find((it) => it.id === opsPurchaseItemId) ?? items[0],
    [items, opsPurchaseItemId],
  );

  const purchaseSimulation = useMemo(() => {
    if (!opsPurchaseItem) return null;
    return simulateInventoryPurchase({
      item: opsPurchaseItem,
      quantity: parseNumInput(opsPurchaseQtyStr),
      unitCostHt: parseNumInput(opsPurchaseCostStr),
      taxRate: parseNumInput(opsPurchaseVatStr),
      currentCollectedDifference: baseBalancesEur.collectedDiffEur,
      currentInvoicedBalance: baseBalancesEur.invoicedBalanceEur,
      markPaid: opsPurchasePaid,
    });
  }, [
    opsPurchaseItem,
    opsPurchaseQtyStr,
    opsPurchaseCostStr,
    opsPurchaseVatStr,
    opsPurchasePaid,
    baseBalancesEur,
  ]);

  const selectedRecipe = useMemo(
    () => SUSHI_DEMO_RECIPES.find((r) => r.id === opsRecipeId) ?? SUSHI_DEMO_RECIPES[0],
    [opsRecipeId],
  );

  const saleSimulation = useMemo(
    () =>
      simulateRecipeSale({
        recipe: selectedRecipe,
        quantity: parseNumInput(opsSaleQtyStr),
        inventory: items,
        channel: opsSaleChannel,
        currentCollectedDifference: baseBalancesEur.collectedDiffEur,
        currentInvoicedBalance: baseBalancesEur.invoicedBalanceEur,
        markPaid: opsSalePaid,
      }),
    [selectedRecipe, opsSaleQtyStr, items, opsSaleChannel, opsSalePaid, baseBalancesEur],
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!sku.trim() || !name.trim()) return;
    await onSaveItem({
      id: `sku-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: '',
      sku: sku.trim().toUpperCase(),
      name: name.trim(),
      category: category.trim() || t.defaultInventoryCategory,
      quantity: Math.max(0, Number(quantity)),
      minStock: Math.max(0, Number(minStock)),
      unitCost: Math.max(0, Number(unitCost)),
      currency,
      expiryDate: expiryDate || undefined,
    });
    setSku('');
    setName('');
    setExpiryDate('');
    setShowForm(false);
  };

  const today = new Date().toISOString().slice(0, 10);
  const in30Days = new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div className="min-w-0">
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            {t.inventoryTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.inventorySubtitle}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800 whitespace-nowrap"
        >
          <PackagePlus className="w-4 h-4" aria-hidden="true" />
          <span>{showForm ? t.closeBtn : t.newSkuBtn}</span>
        </button>
      </div>

      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          <div>
            <label htmlFor="sku-code" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.skuCodeLabel}
            </label>
            <input
              id="sku-code"
              required
              value={sku}
              onChange={(e) => setSku(e.target.value)}
              placeholder="SKU-402"
              className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="sku-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.productNameLabel}
            </label>
            <input
              id="sku-name"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="NFC Card Reader"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="sku-cat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.categoryLabel}
            </label>
            <input
              id="sku-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label htmlFor="sku-qty" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.qtyAndMinLabel}
            </label>
            <div className="flex gap-2">
              <input
                id="sku-qty"
                type="number"
                min="0"
                required
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-1/2 px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <input
                aria-label={t.minStockAria}
                type="number"
                min="0"
                required
                value={minStock}
                onChange={(e) => setMinStock(e.target.value)}
                className="w-1/2 px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
          </div>
          <div>
            <label htmlFor="sku-cost" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.unitCostLabel}
            </label>
            <div className="flex gap-2">
              <input
                id="sku-cost"
                type="number"
                step="0.01"
                min="0"
                required
                value={unitCost}
                onChange={(e) => setUnitCost(e.target.value)}
                className="flex-1 px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
              <select
                aria-label={t.itemCurrencyAria}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-24 px-2 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="EUR">EUR</option>
                <option value="BRL">BRL</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>
          <div>
            <label htmlFor="sku-exp" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              {t.expiryDateOptionalLabel}
            </label>
            <input
              id="sku-exp"
              type="date"
              value={expiryDate}
              onChange={(e) => setExpiryDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2 flex items-end justify-end gap-2">
            <button
              type="submit"
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg"
            >
              {t.addToInventoryBtn}
            </button>
          </div>
        </form>
      )}

      {/* SKU Inventory Table & Empty State */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        {items.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-3">
            <PackageOpen className="w-8 h-8 text-slate-400 mx-auto" aria-hidden="true" />
            <p className="text-sm font-semibold text-slate-800 dark:text-slate-100">
              {t.inventoryEmptyTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {t.inventoryEmptyDesc}
            </p>
            {!showForm && (
              <button
                type="button"
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800"
              >
                <PackagePlus className="w-4 h-4" aria-hidden="true" />
                <span>{t.newSkuBtn}</span>
              </button>
            )}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                  <th className="py-3 px-4 font-medium">{t.colSku}</th>
                  <th className="py-3 px-4 font-medium">{t.colItem}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colStock}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colMin}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colValue} ({displayCurrency})</th>
                  <th className="py-3 px-4 font-medium">{t.colAlerts}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colActions}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {items.map((item) => {
                  const isLow = item.quantity <= item.minStock;
                  const isExpiring = Boolean(item.expiryDate && item.expiryDate <= in30Days);
                  const isExpired = Boolean(item.expiryDate && item.expiryDate < today);
                  const totalVal = convertCurrency(
                    item.unitCost * item.quantity,
                    item.currency,
                    displayCurrency,
                    ecbRates,
                  );
                  return (
                    <tr key={item.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-3 px-4 font-mono text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        {item.sku}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-medium text-slate-900 dark:text-white">{getLocalizedItemName(item, t)}</p>
                        <p className="text-slate-500 dark:text-slate-400">
                          {getLocalizedItemCategory(item, t)}
                          {item.lotNumber ? ` · ${t.lotShortLabel}: ${item.lotNumber}` : ''}
                          {item.supplierName ? ` · ${t.supplierShortLabel}: ${item.supplierName}` : ''}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            aria-label={`${t.decreaseStockAria} ${getLocalizedItemName(item, t)}`}
                            onClick={() => onUpdateQuantity(item.id, Math.max(0, item.quantity - 1))}
                            className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            -
                          </button>
                          <span className="min-w-[3.25rem] text-center font-semibold text-slate-900 dark:text-white">
                            {item.quantity}
                            {item.unit ? ` ${item.unit}` : ''}
                          </span>
                          <button
                            type="button"
                            aria-label={`${t.increaseStockAria} ${getLocalizedItemName(item, t)}`}
                            onClick={() => onUpdateQuantity(item.id, item.quantity + 1)}
                            className="w-6 h-6 rounded border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                          >
                            +
                          </button>
                        </div>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                        {item.minStock}
                        {item.unit ? ` ${item.unit}` : ''}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-900 dark:text-white whitespace-nowrap">
                        {formatMoney(totalVal, displayCurrency)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {isLow && (
                          <span className="text-amber-700 dark:text-amber-400 font-medium">
                            {t.lowStockBadge}
                          </span>
                        )}
                        {isLow && isExpiring && <span className="text-slate-400"> · </span>}
                        {isExpiring && (
                          <span className="text-red-700 dark:text-red-400 font-medium">
                            {isExpired ? t.expiredBadge : `${t.expiresBadgePrefix} ${item.expiryDate}`}
                          </span>
                        )}
                        {!isLow && !isExpiring && (
                          <span className="text-emerald-700 dark:text-emerald-400">{t.normalBadge}</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <button
                          type="button"
                          aria-label={`${t.removeItemAria} ${getLocalizedItemName(item, t)}`}
                          onClick={() => onDeleteItem(item.id)}
                          className="p-1.5 text-slate-400 hover:text-red-600"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        <div className="px-4 py-2.5 border-t border-slate-100 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 flex items-start gap-2 text-[11px] text-slate-500 dark:text-slate-400">
          <Info className="w-3.5 h-3.5 mt-0.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
          <span>
            {t.inventoryOriginNote} {ecbRatesSource} ({ecbRatesDate}) · {displayCurrency}.
          </span>
        </div>
      </div>

      {/* Min / Max Stock Preview Simulator & Operations Simulator (Demo Mode Only) */}
      {isDemoSession && (
        <>
          <section
            aria-labelledby="inventory-sim-title"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-5"
          >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <div className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
              <h3
                id="inventory-sim-title"
                className="font-display text-base font-semibold text-slate-900 dark:text-white"
              >
                {t.simSectionTitle}
              </h3>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.simSectionSubtitle}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200">
            {t.simPreviewBadge}
          </span>
        </div>

        {!selectedSimItem || !simulation ? (
          <div className="py-8 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-1.5">
            <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
              {t.inventoryEmptyTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.inventoryEmptyDesc}
            </p>
          </div>
        ) : (
          <>
            {/* Synthetic Scenario Buttons */}
            <div className="space-y-2">
              <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                {t.simScenariosLabel}
              </p>
              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleApplyScenario('below_min')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    activeScenario === 'below_min'
                      ? 'bg-amber-600 text-white border-amber-600'
                      : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800 text-amber-900 dark:text-amber-200 hover:bg-amber-100 dark:hover:bg-amber-900/40'
                  }`}
                >
                  {t.simScenarioBelowBtn}
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyScenario('within_range')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    activeScenario === 'within_range'
                      ? 'bg-emerald-600 text-white border-emerald-600'
                      : 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800 text-emerald-900 dark:text-emerald-200 hover:bg-emerald-100 dark:hover:bg-emerald-900/40'
                  }`}
                >
                  {t.simScenarioWithinBtn}
                </button>
                <button
                  type="button"
                  onClick={() => handleApplyScenario('above_max')}
                  className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors ${
                    activeScenario === 'above_max'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-indigo-50 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800 text-indigo-900 dark:text-indigo-200 hover:bg-indigo-100 dark:hover:bg-indigo-900/40'
                  }`}
                >
                  {t.simScenarioAboveBtn}
                </button>
                <button
                  type="button"
                  onClick={handleResetSimulator}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
                >
                  <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.simScenarioResetBtn}</span>
                </button>
              </div>
            </div>

            {/* Simulator Inputs */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="min-w-0 sm:col-span-2 lg:col-span-1">
                <label
                  htmlFor="sim-item-select"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.simSelectItemLabel}
                </label>
                <select
                  id="sim-item-select"
                  value={selectedSimItem.id}
                  onChange={(e) => handleSelectSimItem(e.target.value)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {items.map((it) => (
                    <option key={it.id} value={it.id}>
                      {it.sku} · {getLocalizedItemName(it, t)} ({it.quantity})
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="sim-min-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.simMinLimitLabel}
                </label>
                <input
                  id="sim-min-input"
                  type="number"
                  step="any"
                  value={simMinStr}
                  onChange={(e) => {
                    setSimMinStr(e.target.value);
                    setActiveScenario(null);
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="sim-max-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.simMaxLimitLabel}
                </label>
                <input
                  id="sim-max-input"
                  type="number"
                  step="any"
                  value={simMaxStr}
                  onChange={(e) => {
                    setSimMaxStr(e.target.value);
                    setActiveScenario(null);
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="sim-inflow-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.simInflowLabel}
                </label>
                <input
                  id="sim-inflow-input"
                  type="number"
                  step="any"
                  value={simInflowStr}
                  onChange={(e) => {
                    setSimInflowStr(e.target.value);
                    setActiveScenario(null);
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>

              <div className="min-w-0">
                <label
                  htmlFor="sim-outflow-input"
                  className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.simOutflowLabel}
                </label>
                <input
                  id="sim-outflow-input"
                  type="number"
                  step="any"
                  value={simOutflowStr}
                  onChange={(e) => {
                    setSimOutflowStr(e.target.value);
                    setActiveScenario(null);
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            {/* Validation Alerts OR Projected Results */}
            {!simulation.valid ? (
              <div
                role="alert"
                className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200 space-y-1"
              >
                {simulation.errors.includes('invalid_number') && <p>{t.simErrInvalidNumber}</p>}
                {simulation.errors.includes('negative_value') && <p>{t.simErrNegative}</p>}
                {simulation.errors.includes('min_greater_than_max') && <p>{t.simErrMinGtMax}</p>}
              </div>
            ) : (
              <>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.simCurrentStockLabel}
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
                      {simulation.currentStock}
                    </p>
                    <p className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      {selectedSimItem.sku} · {getLocalizedItemName(selectedSimItem, t)} · {t.minQtyLabel}: {selectedSimItem.minStock}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {t.simProjectedStockLabel}
                    </p>
                    <p className="mt-1 font-mono text-xl font-semibold text-slate-900 dark:text-white tabular-nums">
                      {simulation.projectedStock}
                    </p>
                    <p className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {simulation.currentStock} + {simulation.hypotheticalInflow} − {simulation.hypotheticalOutflow}
                    </p>
                  </div>

                  <div
                    className={`p-3.5 rounded-xl border ${
                      simulation.status === 'below_min'
                        ? 'border-amber-200 dark:border-amber-900 bg-amber-50/60 dark:bg-amber-950/30'
                        : simulation.status === 'above_max'
                          ? 'border-indigo-200 dark:border-indigo-900 bg-indigo-50/60 dark:bg-indigo-950/30'
                          : 'border-emerald-200 dark:border-emerald-900 bg-emerald-50/60 dark:bg-emerald-950/30'
                    }`}
                  >
                    <p className="text-xs text-slate-600 dark:text-slate-300">
                      {t.simStatusLabel}
                    </p>
                    <div className="mt-1.5 flex items-center gap-1.5">
                      {simulation.status === 'within_range' ? (
                        <CheckCircle2
                          className="w-4 h-4 text-emerald-700 dark:text-emerald-400 shrink-0"
                          aria-hidden="true"
                        />
                      ) : (
                        <AlertTriangle
                          className={`w-4 h-4 shrink-0 ${
                            simulation.status === 'below_min'
                              ? 'text-amber-700 dark:text-amber-400'
                              : 'text-indigo-700 dark:text-indigo-400'
                          }`}
                          aria-hidden="true"
                        />
                      )}
                      <span
                        className={`text-sm font-semibold ${
                          simulation.status === 'below_min'
                            ? 'text-amber-900 dark:text-amber-200'
                            : simulation.status === 'above_max'
                              ? 'text-indigo-900 dark:text-indigo-200'
                              : 'text-emerald-800 dark:text-emerald-300'
                        }`}
                      >
                        {simulation.status === 'below_min'
                          ? t.simStatusBelowMin
                          : simulation.status === 'above_max'
                            ? t.simStatusAboveMax
                            : t.simStatusWithinRange}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] font-mono text-slate-600 dark:text-slate-400 tabular-nums">
                      [{simulation.minStock} .. {simulation.maxStock}]
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      {simulation.status === 'above_max'
                        ? t.simExcessLabel
                        : t.simReplenishLabel}
                    </p>
                    <p
                      className={`mt-1 font-mono text-xl font-semibold tabular-nums ${
                        simulation.status === 'below_min'
                          ? 'text-amber-800 dark:text-amber-300'
                          : simulation.status === 'above_max'
                            ? 'text-indigo-700 dark:text-indigo-300'
                            : 'text-emerald-700 dark:text-emerald-400'
                      }`}
                    >
                      {simulation.status === 'above_max'
                        ? `+${simulation.excessAboveMaxQty}`
                        : simulation.replenishToMaxQty}
                    </p>
                    <p className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums">
                      {simulation.status === 'below_min'
                        ? `${simulation.maxStock} − ${simulation.projectedStock} = ${simulation.replenishToMaxQty}`
                        : simulation.status === 'above_max'
                          ? `${simulation.projectedStock} − ${simulation.maxStock} = ${simulation.excessAboveMaxQty}`
                          : '0'}
                    </p>
                  </div>
                </div>

                {simulation.unfulfilledOutflow > 0 && (
                  <p className="text-xs text-amber-800 dark:text-amber-300 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 rounded-lg px-3 py-2">
                    {t.simUnfulfilledOutflowNote} <span className="font-mono font-semibold">{simulation.unfulfilledOutflow}</span>.
                  </p>
                )}
              </>
            )}

            {/* Formula & Boundary Behavior Explanation */}
            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 text-xs space-y-1">
              <p className="font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Info className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
                <span>{t.simFormulaTitle}</span>
              </p>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {t.simFormulaDesc}
              </p>
            </div>
          </>
        )}
      </section>

      {/* Operations Simulator: Purchases & Recipe Sales (Zero AI, Zero Firebase Write in Demo) */}
      <section
        aria-labelledby="ops-sim-title"
        className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-5"
      >
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0 flex-1">
            <div className="flex flex-wrap items-center gap-2">
              <ChefHat className="w-4 h-4 text-indigo-600 dark:text-indigo-400 shrink-0" aria-hidden="true" />
              <h3
                id="ops-sim-title"
                className="font-display text-base font-semibold text-slate-900 dark:text-white"
              >
                {t.opsSimTitle}
              </h3>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 text-indigo-800 dark:text-indigo-200">
                {isDemoSession ? t.opsSimDemoBadge : t.opsSimProdBadge}
              </span>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.opsSimSubtitle}
            </p>
          </div>

          {isDemoSession && onResetDemoScenario && (
            <button
              type="button"
              onClick={() => {
                onResetDemoScenario();
                setOpsFeedback(t.demoResetDoneMsg);
              }}
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors shrink-0 ${
                demoModified
                  ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200'
                  : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
              }`}
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>{t.demoResetBtn}</span>
            </button>
          )}
        </div>

        {/* Purchase vs Sale Mode Tabs */}
        <div className="inline-flex flex-wrap items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
          <button
            type="button"
            onClick={() => {
              setOpsMode('sale');
              setOpsFeedback('');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              opsMode === 'sale'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ChefHat className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.opsTabSale}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setOpsMode('purchase');
              setOpsFeedback('');
            }}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors ${
              opsMode === 'purchase'
                ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                : 'text-slate-600 dark:text-slate-300'
            }`}
          >
            <ShoppingCart className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            <span>{t.opsTabPurchase}</span>
          </button>
        </div>

        {opsFeedback && (
          <div
            role="status"
            className="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-800 dark:text-emerald-200"
          >
            {opsFeedback}
          </div>
        )}

        {opsMode === 'purchase' ? (
          items.length === 0 || !opsPurchaseItem || !purchaseSimulation ? (
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.inventoryEmptyTitle}</p>
          ) : (
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                <div className="min-w-0">
                  <label htmlFor="ops-buy-item" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.opsPurchaseItemLabel}
                  </label>
                  <select
                    id="ops-buy-item"
                    value={opsPurchaseItem.id}
                    onChange={(e) => {
                      const next = items.find((it) => it.id === e.target.value);
                      setOpsPurchaseItemId(e.target.value);
                      if (next) {
                        setOpsPurchaseCostStr(String(next.unitCost));
                        setOpsPurchaseVatStr(next.sku === 'SKU-PACK-04' ? '20' : '5.5');
                      }
                      setOpsFeedback('');
                    }}
                    className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  >
                    {items.map((it) => (
                      <option key={it.id} value={it.id}>
                        {it.sku} · {getLocalizedItemName(it, t)} ({it.quantity} {it.unit || 'un'})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="min-w-0">
                  <label htmlFor="ops-buy-qty" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.opsPurchaseQtyLabel}
                  </label>
                  <input
                    id="ops-buy-qty"
                    type="number"
                    step="any"
                    min="0.01"
                    value={opsPurchaseQtyStr}
                    onChange={(e) => {
                      setOpsPurchaseQtyStr(e.target.value);
                      setOpsFeedback('');
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="min-w-0">
                  <label htmlFor="ops-buy-cost" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.opsPurchaseCostLabel} ({opsPurchaseItem.currency})
                  </label>
                  <input
                    id="ops-buy-cost"
                    type="number"
                    step="0.01"
                    min="0"
                    value={opsPurchaseCostStr}
                    onChange={(e) => {
                      setOpsPurchaseCostStr(e.target.value);
                      setOpsFeedback('');
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>

                <div className="min-w-0">
                  <label htmlFor="ops-buy-vat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                    {t.opsPurchaseVatLabel}
                  </label>
                  <input
                    id="ops-buy-vat"
                    type="number"
                    step="0.1"
                    min="0"
                    value={opsPurchaseVatStr}
                    onChange={(e) => {
                      setOpsPurchaseVatStr(e.target.value);
                      setOpsFeedback('');
                    }}
                    className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                  />
                </div>
              </div>

              <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
                <input
                  type="checkbox"
                  checked={opsPurchasePaid}
                  onChange={(e) => setOpsPurchasePaid(e.target.checked)}
                  className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
                />
                <span>{t.opsMarkPaidLabel}</span>
              </label>

              {!purchaseSimulation.valid ? (
                <p role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                  {t.opsInvalidInputErr}
                </p>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <p className="text-slate-500 dark:text-slate-400">{t.simProjectedStockLabel}</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                      {opsPurchaseItem.quantity} → {purchaseSimulation.stockSimulation.projectedStock}{' '}
                      {opsPurchaseItem.unit || 'un'}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <p className="text-slate-500 dark:text-slate-400">{t.opsProjectedDocTotal}</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                      -
                      {formatMoney(
                        convertCurrency(
                          purchaseSimulation.totalTtc,
                          opsPurchaseItem.currency,
                          displayCurrency,
                          ecbRates,
                        ),
                        displayCurrency,
                      )}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <p className="text-slate-500 dark:text-slate-400">{t.opsProjectedCashBalance}</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatMoney(
                        convertCurrency(
                          purchaseSimulation.projectedInvoicedBalance,
                          'EUR',
                          displayCurrency,
                          ecbRates,
                        ),
                        displayCurrency,
                      )}
                    </p>
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">
                  {isDemoSession ? t.demoPremiseVatNote : t.opsProdPreviewNote}
                </p>
                {isDemoSession && onApplyDemoPurchase && (
                  <button
                    type="button"
                    disabled={!purchaseSimulation.valid}
                    onClick={() => {
                      if (!purchaseSimulation.valid) return;
                      onApplyDemoPurchase(purchaseSimulation, opsPurchasePaid);
                      setOpsFeedback(t.opsAppliedPurchaseMsg);
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800 disabled:opacity-50"
                  >
                    <ShoppingCart className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.opsApplyPurchaseBtn}</span>
                  </button>
                )}
              </div>
            </div>
          )
        ) : (
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="min-w-0">
                <label htmlFor="ops-sale-recipe" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.opsSaleRecipeLabel}
                </label>
                <select
                  id="ops-sale-recipe"
                  value={selectedRecipe.id}
                  onChange={(e) => {
                    const found = SUSHI_DEMO_RECIPES.find((r) => r.id === e.target.value);
                    setOpsRecipeId(e.target.value);
                    if (found) setOpsSaleChannel(found.defaultChannel);
                    setOpsFeedback('');
                  }}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  {SUSHI_DEMO_RECIPES.map((r) => (
                    <option key={r.id} value={r.id}>
                      {getRecipeTitle(r, language)} ·{' '}
                      {formatMoney(
                        convertCurrency(r.unitPriceTtc, 'EUR', displayCurrency, ecbRates),
                        displayCurrency,
                      )}
                    </option>
                  ))}
                </select>
              </div>

              <div className="min-w-0">
                <label htmlFor="ops-sale-channel" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.opsSaleChannelLabel}
                </label>
                <select
                  id="ops-sale-channel"
                  value={opsSaleChannel}
                  onChange={(e) => setOpsSaleChannel(e.target.value as SushiChannel)}
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="dine_in">{t.channelDineInLabel}</option>
                  <option value="takeaway">{t.channelTakeawayLabel}</option>
                  <option value="delivery">{t.channelDeliveryLabel}</option>
                </select>
              </div>

              <div className="min-w-0">
                <label htmlFor="ops-sale-qty" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                  {t.opsSaleQtyLabel}
                </label>
                <input
                  id="ops-sale-qty"
                  type="number"
                  step="1"
                  min="1"
                  value={opsSaleQtyStr}
                  onChange={(e) => {
                    setOpsSaleQtyStr(e.target.value);
                    setOpsFeedback('');
                  }}
                  className="w-full px-3 py-2 text-sm font-mono tabular-nums bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                />
              </div>
            </div>

            <label className="inline-flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 cursor-pointer">
              <input
                type="checkbox"
                checked={opsSalePaid}
                onChange={(e) => setOpsSalePaid(e.target.checked)}
                className="rounded border-slate-300 text-indigo-600 focus:ring-indigo-600"
              />
              <span>{t.opsMarkPaidLabel}</span>
            </label>

            {!saleSimulation.valid ? (
              <p role="alert" className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
                {t.opsInvalidInputErr}
              </p>
            ) : (
              <>
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                    {t.opsIngredientsNeededTitle}
                  </p>
                  <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-slate-500 dark:text-slate-400">
                          <th className="py-2 px-3 font-medium">{t.opsColIngredient}</th>
                          <th className="py-2 px-3 font-medium text-right">{t.opsColRequired}</th>
                          <th className="py-2 px-3 font-medium text-right">{t.opsColAvailable}</th>
                          <th className="py-2 px-3 font-medium text-right">{t.opsColProjected}</th>
                          <th className="py-2 px-3 font-medium">{t.opsColState}</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                        {saleSimulation.ingredients.map((ing) => (
                          <tr key={ing.sku}>
                            <td className="py-2 px-3">
                              <span className="font-medium text-slate-900 dark:text-white">
                                {getLocalizedItemName(ing.item || { sku: ing.sku }, t)}
                              </span>{' '}
                              <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                ({ing.sku})
                              </span>
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              {ing.requiredQty} {ing.unit}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                              {ing.availableQty} {ing.unit}
                            </td>
                            <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap text-slate-900 dark:text-white">
                              {ing.projectedQty} {ing.unit}
                            </td>
                            <td className="py-2 px-3 whitespace-nowrap">
                              {ing.insufficient ? (
                                <span className="text-red-700 dark:text-red-400 font-semibold">
                                  {t.opsInsufficientBadge} (-{ing.shortfallQty} {ing.unit})
                                </span>
                              ) : ing.status === 'below_min' ? (
                                <span className="text-amber-700 dark:text-amber-300 font-medium">
                                  {t.opsBelowMinWarnBadge}
                                </span>
                              ) : (
                                <span className="text-emerald-700 dark:text-emerald-400 font-medium">
                                  {t.opsOkBadge}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {saleSimulation.hasInsufficientStock && (
                  <div
                    role="alert"
                    className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900 text-xs text-red-800 dark:text-red-200 flex items-start gap-2"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" aria-hidden="true" />
                    <span>{t.opsInsufficientError}</span>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <p className="text-slate-500 dark:text-slate-400">{t.opsProjectedDocTotal}</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
                      +
                      {formatMoney(
                        convertCurrency(saleSimulation.totalTtc, 'EUR', displayCurrency, ecbRates),
                        displayCurrency,
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] font-mono text-slate-500 dark:text-slate-400">
                      HT:{' '}
                      {formatMoney(
                        convertCurrency(saleSimulation.subtotalHt, 'EUR', displayCurrency, ecbRates),
                        displayCurrency,
                      )}{' '}
                      · TVA ({selectedRecipe.illustrativeVatRate}%):{' '}
                      {formatMoney(
                        convertCurrency(saleSimulation.taxAmount, 'EUR', displayCurrency, ecbRates),
                        displayCurrency,
                      )}
                    </p>
                  </div>
                  <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40">
                    <p className="text-slate-500 dark:text-slate-400">{t.opsProjectedCashBalance}</p>
                    <p className="mt-1 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
                      {formatMoney(
                        convertCurrency(
                          saleSimulation.projectedInvoicedBalance,
                          'EUR',
                          displayCurrency,
                          ecbRates,
                        ),
                        displayCurrency,
                      )}
                    </p>
                    <p className="mt-0.5 text-[11px] text-slate-500 dark:text-slate-400">
                      {t.opsProjectedImpactTitle}
                    </p>
                  </div>
                </div>
              </>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                {isDemoSession ? t.demoPremiseVatNote : t.opsProdPreviewNote}
              </p>
              {isDemoSession && onApplyDemoSale && (
                <button
                  type="button"
                  disabled={!saleSimulation.valid || saleSimulation.hasInsufficientStock}
                  onClick={() => {
                    if (!saleSimulation.valid || saleSimulation.hasInsufficientStock) return;
                    onApplyDemoSale(saleSimulation, opsSalePaid);
                    setOpsFeedback(t.opsAppliedSaleMsg);
                  }}
                  className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-indigo-600 rounded-lg hover:bg-indigo-500 disabled:opacity-50"
                >
                  <ChefHat className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{t.opsApplySaleBtn}</span>
                </button>
              )}
            </div>
          </div>
        )}
      </section>
        </>
      )}

      {/* 12-Month SKU Stock & Lot Continuity Ledger (Demo Mode) */}
      {isDemoSession && (() => {
        const ledgerEntries: InventoryMonthlyLedgerEntry[] = DEMO_INVENTORY_MONTHLY_LEDGER;
        const continuity = validateInventoryLedgerContinuity(ledgerEntries);
        const visibleEntries = ledgerEntries.filter(
          (entry) =>
            (ledgerMonthFilter === 'all' || entry.month === ledgerMonthFilter) &&
            (ledgerSkuFilter === 'all' || entry.sku === ledgerSkuFilter),
        );
        return (
          <section
            aria-labelledby="inv-ledger-title"
            className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4"
          >
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="space-y-1 min-w-0 flex-1">
                <h3
                  id="inv-ledger-title"
                  className="font-display text-base font-semibold text-slate-900 dark:text-white"
                >
                  {t.invLedgerTitle}
                </h3>
                <p className="text-xs text-slate-500 dark:text-slate-400">
                  {t.invLedgerSubtitle}
                </p>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 text-[11px] font-medium px-2.5 py-1 rounded-md border ${
                  continuity.valid
                    ? 'bg-emerald-50 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-900 text-emerald-800 dark:text-emerald-200'
                    : 'bg-red-50 dark:bg-red-950/30 border-red-200 dark:border-red-900 text-red-800 dark:text-red-200'
                }`}
              >
                {continuity.valid ? (
                  <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                ) : (
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{continuity.valid ? t.invLedgerContinuityOk : t.invLedgerContinuityErr}</span>
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs max-w-xl">
              <div>
                <label
                  htmlFor="inv-ledger-month-filter"
                  className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.invLedgerMonthFilterLabel}
                </label>
                <select
                  id="inv-ledger-month-filter"
                  value={ledgerMonthFilter}
                  onChange={(e) => setLedgerMonthFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="all">{t.allMonthsOpt}</option>
                  {DEMO_FISCAL_MONTHS.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label
                  htmlFor="inv-ledger-sku-filter"
                  className="block font-medium text-slate-700 dark:text-slate-300 mb-1"
                >
                  {t.invLedgerSkuFilterLabel}
                </label>
                <select
                  id="inv-ledger-sku-filter"
                  value={ledgerSkuFilter}
                  onChange={(e) => setLedgerSkuFilter(e.target.value)}
                  className="w-full px-3 py-2 bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-900 dark:text-slate-100"
                >
                  <option value="all">{t.allSkusOpt}</option>
                  {items.map((it) => (
                    <option key={it.sku} value={it.sku}>
                      {it.sku} · {getLocalizedItemName(it, t)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-slate-500 dark:text-slate-400">
                    <th className="py-2 px-3 font-medium">{t.colMonth}</th>
                    <th className="py-2 px-3 font-medium">{t.colSku}</th>
                    <th className="py-2 px-3 font-medium text-right">{t.colOpeningStock}</th>
                    <th className="py-2 px-3 font-medium text-right">{t.colPurchasesIn}</th>
                    <th className="py-2 px-3 font-medium text-right">{t.colRecipeOut}</th>
                    <th className="py-2 px-3 font-medium text-right">{t.colWasteReturn}</th>
                    <th className="py-2 px-3 font-medium text-right">{t.colClosingStock}</th>
                    <th className="py-2 px-3 font-medium">{t.lotShortLabel}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {visibleEntries.map((row) => (
                    <tr key={`${row.month}-${row.sku}`} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                      <td className="py-2 px-3 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {row.month}
                      </td>
                      <td className="py-2 px-3 whitespace-nowrap">
                        <span className="font-mono text-slate-700 dark:text-slate-200">{row.sku}</span>{' '}
                        <span className="text-slate-500 dark:text-slate-400">· {getLocalizedItemName(row, t)}</span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                        {row.openingQty} {row.unit}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                        +{row.purchasesQty} {row.unit}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-700 dark:text-slate-300 whitespace-nowrap">
                        -{row.recipeConsumptionQty} {row.unit}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-300 whitespace-nowrap">
                        -{row.wasteOrReturnQty} {row.unit}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                        {row.closingQty} {row.unit}
                      </td>
                      <td className="py-2 px-3 font-mono text-[11px] text-slate-500 dark:text-slate-400 whitespace-nowrap">
                        {row.lotNumber} ({row.expiryDate})
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        );
      })()}
    </div>
  );
};

