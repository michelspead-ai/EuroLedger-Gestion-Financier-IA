import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDownRight,
  ArrowUpRight,
  Building2,
  Calendar,
  Camera,
  Info,
  Mail,
  Plus,
  Receipt,
  RotateCcw,
  Sparkles,
  TrendingUp,
  Upload,
  Wallet,
  X,
} from 'lucide-react';
import type {
  BankTransaction,
  CurrencyCode,
  InventoryItem,
  Invoice,
  LanguageCode,
  PeriodFilter,
} from '../types';
import { DEMO_FISCAL_MONTHS, DEMO_REFERENCE_MONTH } from '../lib/demoData';
import {
  getLocalizedCostCenter,
  getLocalizedInvoiceCategory,
  getLocalizedInvoiceVendor,
  getLocalizedItemName,
  getTranslations,
} from '../lib/i18n';
import {
  computeCostCenterSummaries,
  computeDashboardMetrics,
  computeExpenseVsCollectedHistory,
  computeMonthlySalesChannelBreakdown,
  computeMonthlyTrendWithDelta,
  computeVendorBreakdown,
  convertCurrency,
  ECB_RATES_METADATA,
  ECB_RATES_TO_EUR,
  type ExpenseRevenueDetailItem,
  filterInvoicesByPeriod,
  formatMoney,
} from '../utils/finance';

interface DashboardViewProps {
  invoices: Invoice[];
  inventory: InventoryItem[];
  bankTransactions?: BankTransaction[];
  displayCurrency: CurrencyCode;
  language: LanguageCode;
  isDemoSession?: boolean;
  demoModified?: boolean;
  onResetDemoScenario?: () => void;
  ecbRates?: Record<CurrencyCode, number>;
  ecbRatesSource?: string;
  ecbRatesDate?: string;
  onNavigateTab: (tab: 'invoices' | 'inventory' | 'reconcile') => void;
  onOpenCashFlowForecast?: () => void;
  onQuickInvoiceAction?: (action: 'camera' | 'upload') => void;
  onOpenEmailSync?: () => void;
}

type DetailSelection =
  | { kind: 'all_expenses'; title: string; items: ExpenseRevenueDetailItem[] }
  | { kind: 'all_collected'; title: string; items: ExpenseRevenueDetailItem[] }
  | { kind: 'all_open'; title: string; items: ExpenseRevenueDetailItem[] }
  | { kind: 'legacy_unconfirmed'; title: string; items: ExpenseRevenueDetailItem[] }
  | { kind: 'month'; month: string; title: string; items: ExpenseRevenueDetailItem[] }
  | null;

export const DashboardView: React.FC<DashboardViewProps> = ({
  invoices,
  inventory,
  bankTransactions = [],
  displayCurrency,
  language,
  isDemoSession = false,
  demoModified = false,
  onResetDemoScenario,
  ecbRates = ECB_RATES_TO_EUR,
  ecbRatesSource = ECB_RATES_METADATA.source,
  ecbRatesDate = ECB_RATES_METADATA.date,
  onNavigateTab,
  onOpenCashFlowForecast,
  onQuickInvoiceAction,
  onOpenEmailSync,
}) => {
  const t = getTranslations(language);
  const [period, setPeriod] = useState<PeriodFilter>('all');
  const [customStart, setCustomStart] = useState('2026-10-01');
  const [customEnd, setCustomEnd] = useState('2026-12-31');
  const [selectedMonth, setSelectedMonth] = useState(
    isDemoSession ? DEMO_REFERENCE_MONTH : new Date().toISOString().slice(0, 7),
  );
  const [rangeStartMonth, setRangeStartMonth] = useState(
    isDemoSession ? '2026-09' : new Date().toISOString().slice(0, 7),
  );
  const [rangeEndMonth, setRangeEndMonth] = useState(
    isDemoSession ? DEMO_REFERENCE_MONTH : new Date().toISOString().slice(0, 7),
  );
  const [selectedYear, setSelectedYear] = useState(
    isDemoSession ? DEMO_REFERENCE_MONTH.slice(0, 4) : String(new Date().getUTCFullYear()),
  );
  const [selectedVendor, setSelectedVendor] = useState<string>('all');
  const [chartViewMode, setChartViewMode] = useState<'general' | 'vendor' | 'category'>('general');
  const [detailSelection, setDetailSelection] = useState<DetailSelection>(null);
  const [resetNotice, setResetNotice] = useState('');

  const effectiveReferenceDate = useMemo(
    () => (isDemoSession ? new Date(`${DEMO_REFERENCE_MONTH}-17T12:00:00Z`) : new Date()),
    [isDemoSession],
  );

  const uniqueVendors = useMemo(() => {
    const set = new Set<string>();
    for (const inv of invoices) {
      if (inv.vendor?.trim()) set.add(inv.vendor.trim());
    }
    return Array.from(set).sort((a, b) => a.localeCompare(b));
  }, [invoices]);

  const availableYears = useMemo(() => {
    const set = new Set<string>([String(effectiveReferenceDate.getUTCFullYear())]);
    for (const inv of invoices) {
      if (/^\d{4}/.test(inv.issueDate || '')) set.add(inv.issueDate.slice(0, 4));
    }
    return Array.from(set).sort((a, b) => b.localeCompare(a));
  }, [invoices, effectiveReferenceDate]);

  const { periodStartParam, periodEndParam } = useMemo(() => {
    if (period === 'month') return { periodStartParam: selectedMonth, periodEndParam: selectedMonth };
    if (period === 'month_range') {
      return { periodStartParam: rangeStartMonth, periodEndParam: rangeEndMonth };
    }
    if (period === 'year') return { periodStartParam: selectedYear, periodEndParam: selectedYear };
    if (period === 'custom') return { periodStartParam: customStart, periodEndParam: customEnd };
    return { periodStartParam: undefined, periodEndParam: undefined };
  }, [period, selectedMonth, rangeStartMonth, rangeEndMonth, selectedYear, customStart, customEnd]);

  const periodScopedInvoices = useMemo(
    () =>
      filterInvoicesByPeriod(
        invoices,
        period,
        effectiveReferenceDate,
        periodStartParam,
        periodEndParam,
      ),
    [invoices, period, effectiveReferenceDate, periodStartParam, periodEndParam],
  );

  const filteredInvoices = useMemo(() => {
    if (selectedVendor === 'all') return periodScopedInvoices;
    return periodScopedInvoices.filter((inv) => inv.vendor.trim() === selectedVendor);
  }, [periodScopedInvoices, selectedVendor]);

  const vendorFilteredAllTime = useMemo(() => {
    if (selectedVendor === 'all') return invoices;
    return invoices.filter((inv) => inv.vendor.trim() === selectedVendor);
  }, [invoices, selectedVendor]);

  const metrics = useMemo(
    () =>
      computeDashboardMetrics(
        filteredInvoices,
        inventory,
        displayCurrency,
        effectiveReferenceDate,
      ),
    [filteredInvoices, inventory, displayCurrency, effectiveReferenceDate],
  );

  const monthlyTrend = useMemo(
    () => computeMonthlyTrendWithDelta(filteredInvoices, displayCurrency),
    [filteredInvoices, displayCurrency],
  );

  const vendorBreakdown = useMemo(
    () => computeVendorBreakdown(periodScopedInvoices, displayCurrency),
    [periodScopedInvoices, displayCurrency],
  );

  const costCenterSummaries = useMemo(
    () => computeCostCenterSummaries(filteredInvoices),
    [filteredInvoices],
  );

  const cashHistory = useMemo(
    () =>
      computeExpenseVsCollectedHistory({
        invoices: vendorFilteredAllTime,
        bankTransactions,
        displayCurrency,
        period,
        referenceDate: effectiveReferenceDate,
        customStart: periodStartParam,
        customEnd: periodEndParam,
        rates: ecbRates,
      }),
    [
      vendorFilteredAllTime,
      bankTransactions,
      displayCurrency,
      period,
      effectiveReferenceDate,
      periodStartParam,
      periodEndParam,
      ecbRates,
    ],
  );

  const channelSummary = useMemo(
    () =>
      computeMonthlySalesChannelBreakdown(
        invoices,
        DEMO_REFERENCE_MONTH,
        displayCurrency,
        ecbRates,
      ),
    [invoices, displayCurrency, ecbRates],
  );

  const referenceMonthCash = useMemo(
    () =>
      computeExpenseVsCollectedHistory({
        invoices,
        bankTransactions,
        displayCurrency,
        period: 'custom',
        referenceDate: effectiveReferenceDate,
        customStart: `${DEMO_REFERENCE_MONTH}-01`,
        customEnd: `${DEMO_REFERENCE_MONTH}-30`,
        rates: ecbRates,
      }),
    [invoices, bankTransactions, displayCurrency, effectiveReferenceDate, ecbRates],
  );

  const annualCash = useMemo(
    () =>
      computeExpenseVsCollectedHistory({
        invoices,
        bankTransactions,
        displayCurrency,
        period: 'custom',
        referenceDate: effectiveReferenceDate,
        customStart: `${DEMO_FISCAL_MONTHS[0]}-01`,
        customEnd: `${DEMO_REFERENCE_MONTH}-30`,
        rates: ecbRates,
      }),
    [invoices, bankTransactions, displayCurrency, effectiveReferenceDate, ecbRates],
  );

  const maxChartValue = Math.max(
    1,
    ...metrics.monthlySeries.flatMap((m) => [m.income, m.expense]),
  );

  const dateSourceLabel = (item: ExpenseRevenueDetailItem): string => {
    switch (item.dateSource) {
      case 'issue_date':
        return t.dateSourceIssue;
      case 'bank_reconciliation':
        return `${t.dateSourceBank}${item.matchedTransactionDescription ? ` (${item.matchedTransactionDescription})` : ''}`;
      case 'invoice_paid_at':
        return t.dateSourcePaidAt;
      case 'open_pending':
        return t.dateSourceOpen;
      case 'unconfirmed_legacy':
        return t.dateSourceLegacy;
    }
  };

  return (
    <div className="space-y-6">
      {/* Quick Actions Banner */}
      <div className="bg-slate-900 text-white p-4 sm:p-5 rounded-2xl shadow-sm border border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-4">
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <Sparkles className="w-4 h-4 text-indigo-400 shrink-0" aria-hidden="true" />
            <h2 className="font-display text-sm sm:text-base font-bold text-white">
              {t.navDashboard} · {t.newInvoiceBtn}
            </h2>
          </div>
          <p className="text-xs text-slate-300">{t.appTagline}</p>
        </div>
        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              onQuickInvoiceAction ? onQuickInvoiceAction('camera') : onNavigateTab('invoices')
            }
            className="inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] text-xs font-semibold text-slate-900 bg-white hover:bg-slate-100 rounded-lg shadow-sm transition-colors"
          >
            <Camera className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
            <span>{t.quickTakePhotoBtn}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              onQuickInvoiceAction ? onQuickInvoiceAction('upload') : onNavigateTab('invoices')
            }
            className="inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] text-xs font-medium text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg transition-colors"
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.quickImportInvoiceBtn}</span>
          </button>
          {onOpenEmailSync && (
            <button
              type="button"
              onClick={onOpenEmailSync}
              className="inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
            >
              <Mail className="w-4 h-4 text-indigo-300 shrink-0" aria-hidden="true" />
              <span>{t.quickSyncEmailBtn}</span>
            </button>
          )}
          {onOpenCashFlowForecast && (
            <button
              type="button"
              onClick={onOpenCashFlowForecast}
              className="inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] text-xs font-medium text-slate-100 bg-slate-800 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
            >
              <Wallet className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
              <span>{t.kpiNetCashflowTitle} (30/60/90d)</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => onNavigateTab('invoices')}
            className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] text-xs font-medium text-slate-200 bg-slate-800/80 hover:bg-slate-700 border border-slate-700 rounded-lg transition-colors"
          >
            <Plus className="w-4 h-4 text-slate-300 shrink-0" aria-hidden="true" />
            <span>{t.newInvoiceBtn}</span>
          </button>
        </div>
      </div>

      {/* Period & Vendor Filters Toolbar */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1 p-1 max-w-full bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
            {(
              [
                { id: 'week', label: t.periodWeek },
                { id: '30d', label: t.period30d },
                { id: '90d', label: t.period90d },
                { id: 'month', label: t.periodMonth },
                { id: 'month_range', label: t.periodMonthRange },
                { id: 'year', label: t.periodYear },
                { id: 'ytd', label: t.periodYtd },
                { id: 'all', label: t.periodAll },
                { id: 'custom', label: t.periodCustom },
              ] as Array<{ id: PeriodFilter; label: string }>
            ).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setPeriod(item.id);
                  setDetailSelection(null);
                }}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                  period === item.id
                    ? 'bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-sm'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                {item.label}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2 w-full sm:w-auto">
            <select
              aria-label={t.vendorFilterAll}
              value={selectedVendor}
              onChange={(e) => {
                setSelectedVendor(e.target.value);
                setDetailSelection(null);
              }}
              className="w-full sm:w-56 px-3 min-h-[38px] text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
            >
              <option value="all">{t.vendorFilterAll}</option>
              {uniqueVendors.map((v) => (
                <option key={v} value={v}>
                  {v}
                </option>
              ))}
            </select>
          </div>
        </div>

        {period === 'month' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <input
              type="month"
              aria-label={t.periodMonth}
              value={selectedMonth}
              onChange={(e) => {
                setSelectedMonth(e.target.value);
                setDetailSelection(null);
              }}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
            />
          </div>
        )}

        {period === 'month_range' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <input
              type="month"
              aria-label={t.startDateAria}
              value={rangeStartMonth}
              onChange={(e) => {
                setRangeStartMonth(e.target.value);
                setDetailSelection(null);
              }}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
            />
            <span className="text-slate-400">{t.dateRangeTo}</span>
            <input
              type="month"
              aria-label={t.endDateAria}
              value={rangeEndMonth}
              onChange={(e) => {
                setRangeEndMonth(e.target.value);
                setDetailSelection(null);
              }}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
            />
          </div>
        )}

        {period === 'year' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <select
              aria-label={t.periodYear}
              value={selectedYear}
              onChange={(e) => {
                setSelectedYear(e.target.value);
                setDetailSelection(null);
              }}
              className="px-3 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg font-mono text-slate-800 dark:text-slate-100"
            >
              {availableYears.map((yr) => (
                <option key={yr} value={yr}>
                  {yr}
                </option>
              ))}
            </select>
          </div>
        )}

        {period === 'custom' && (
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <Calendar className="w-4 h-4 text-slate-400" aria-hidden="true" />
            <input
              type="date"
              aria-label={t.startDateAria}
              value={customStart}
              onChange={(e) => {
                setCustomStart(e.target.value);
                setDetailSelection(null);
              }}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
            />
            <span className="text-slate-400">{t.dateRangeTo}</span>
            <input
              type="date"
              aria-label={t.endDateAria}
              value={customEnd}
              onChange={(e) => {
                setCustomEnd(e.target.value);
                setDetailSelection(null);
              }}
              className="px-2.5 py-1.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
            />
          </div>
        )}
      </div>

      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.kpiIncomeTitle}</span>
            <ArrowUpRight className="w-4 h-4 text-emerald-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {formatMoney(metrics.totalIncome, displayCurrency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {t.kpiVatCollected}: {formatMoney(metrics.totalTaxCollected, displayCurrency)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.kpiExpenseTitle}</span>
            <ArrowDownRight className="w-4 h-4 text-red-600" aria-hidden="true" />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {formatMoney(metrics.totalExpenses, displayCurrency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {t.kpiVatDeductible}: {formatMoney(metrics.totalTaxPaid, displayCurrency)}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.kpiNetCashflowTitle}</span>
            <TrendingUp className="w-4 h-4 text-indigo-600" aria-hidden="true" />
          </div>
          <p
            className={`mt-2 font-mono text-2xl font-semibold tabular-nums ${
              metrics.netCashflow >= 0
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-red-700 dark:text-red-400'
            }`}
          >
            {formatMoney(metrics.netCashflow, displayCurrency)}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
            {filteredInvoices.length} {t.invoicesCountLabel} · {metrics.reconciledCount} {t.reconciledCountLabel}
          </p>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
          <div className="flex items-center justify-between text-xs text-slate-500 dark:text-slate-400">
            <span>{t.kpiStockAlertsTitle}</span>
            <AlertTriangle
              className={`w-4 h-4 ${
                metrics.lowStockItems.length + metrics.expiringItems.length > 0
                  ? 'text-amber-600'
                  : 'text-emerald-600'
              }`}
              aria-hidden="true"
            />
          </div>
          <p className="mt-2 font-mono text-2xl font-semibold text-slate-900 dark:text-white tabular-nums">
            {metrics.lowStockItems.length + metrics.expiringItems.length}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {metrics.lowStockItems.length} {t.lowStockCountLabel} · {metrics.expiringItems.length} {t.expiringCountLabel}
          </p>
        </div>
      </div>

      {/* French Sushi Restaurant Demo Premise & Channel Breakdown (€40,000.00 TTC) */}
      {isDemoSession && (
        <section className="min-w-0 max-w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-4">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="space-y-1 min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white break-words">
                  {t.demoPremiseTitle}
                </h2>
                <span className="text-[11px] font-mono text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200 dark:border-indigo-900 px-2 py-0.5 rounded break-words">
                  {t.demoPremiseBadge}
                </span>
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.demoPremiseBody}
              </p>
            </div>
            {onResetDemoScenario && (
              <button
                type="button"
                onClick={() => {
                  onResetDemoScenario();
                  setDetailSelection(null);
                  setResetNotice(t.demoResetDoneMsg);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors shrink-0 ${
                  demoModified
                    ? 'border-indigo-300 dark:border-indigo-700 bg-indigo-50 dark:bg-indigo-950/40 text-indigo-800 dark:text-indigo-200 hover:bg-indigo-100'
                    : 'border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{t.demoResetBtn}</span>
              </button>
            )}
          </div>

          {resetNotice && (
            <p role="status" className="text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 rounded-lg px-3 py-2">
              {resetNotice}
            </p>
          )}

          <div className="space-y-2 pt-1 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              {t.demoAnnualSectionTitle}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.annualInvoiced12mLabel}</p>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(annualCash.totalInvoicedRevenue, displayCurrency)}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 bg-emerald-50/40 dark:bg-emerald-950/20 min-w-0">
                <p className="text-[11px] text-emerald-800 dark:text-emerald-300">{t.annualCollected12mLabel}</p>
                <p className="mt-1 font-mono text-base font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {formatMoney(annualCash.totalCollectedRevenue, displayCurrency)}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-amber-200/80 dark:border-amber-900/60 bg-amber-50/40 dark:bg-amber-950/20 min-w-0">
                <p className="text-[11px] text-amber-800 dark:text-amber-300">{t.annualOpen12mLabel}</p>
                <p className="mt-1 font-mono text-base font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                  {formatMoney(annualCash.totalOpenReceivables, displayCurrency)}
                </p>
              </div>
              <div className="p-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.annualExpenses12mLabel}</p>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(annualCash.totalInvoicedExpenses, displayCurrency)}
                </p>
              </div>
            </div>
          </div>

          <div className="space-y-3 pt-2 border-t border-slate-100 dark:border-slate-800">
            <p className="text-xs font-semibold text-indigo-800 dark:text-indigo-300">
              {t.demoMonthlyRefSectionTitle}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.channelDineInLabel}</p>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(channelSummary.dineInGross, displayCurrency)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.channelTakeawayLabel}</p>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(channelSummary.takeawayGross, displayCurrency)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.channelDeliveryLabel}</p>
                <p className="mt-1 font-mono text-base font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(channelSummary.deliveryGross, displayCurrency)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 min-w-0">
                <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.channelCreditNotesLabel}</p>
                <p className="mt-1 font-mono text-base font-semibold text-red-700 dark:text-red-400 tabular-nums">
                  {formatMoney(channelSummary.creditNotesTotal, displayCurrency)}
                </p>
              </div>
              <div className="p-3.5 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/50 dark:bg-indigo-950/30 min-w-0">
                <p className="text-[11px] text-indigo-800 dark:text-indigo-200 font-medium">
                  {t.channelNetMonthlyTotalLabel}
                </p>
                <p className="mt-1 font-mono text-lg font-bold text-indigo-900 dark:text-white tabular-nums">
                  {formatMoney(channelSummary.netSalesTtc, displayCurrency)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-slate-50 dark:bg-slate-950/40 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">{t.channelInvoicedTotalLabel}</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(channelSummary.netSalesTtc, displayCurrency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-emerald-50/60 dark:bg-emerald-950/20 border border-emerald-200/80 dark:border-emerald-900/60">
                <span className="text-emerald-900 dark:text-emerald-200">{t.channelCollectedTotalLabel}</span>
                <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-300 tabular-nums">
                  {formatMoney(referenceMonthCash.totalCollectedRevenue, displayCurrency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/80 dark:border-amber-900/60">
                <span className="text-amber-900 dark:text-amber-200">{t.channelOpenTotalLabel}</span>
                <span className="font-mono font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
                  {formatMoney(referenceMonthCash.totalOpenReceivables, displayCurrency)}
                </span>
              </div>
            </div>
          </div>

          <div className="space-y-1 text-[11px] text-slate-500 dark:text-slate-400">
            <p>{t.demoPremiseNoDupNote}</p>
            <p className="font-medium text-slate-600 dark:text-slate-300">{t.demoPremiseVatNote}</p>
          </div>
        </section>
      )}

      {/* Invoiced Expenses vs. Collected Revenue History (Cash Dates) */}
      <section className="min-w-0 max-w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div className="space-y-1 min-w-0">
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t.cashHistoryTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.cashHistorySubtitle}
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-[11px] font-mono text-slate-600 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-md max-w-full break-words">
            <Info className="w-3.5 h-3.5 shrink-0 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
            <span className="min-w-0 break-words">
              {t.numberOriginNoticePrefix} {displayCurrency} {t.withRatesFrom} {ecbRatesSource} ({ecbRatesDate})
            </span>
          </span>
        </div>

        {/* 4 Separated Clickable Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-3">
          <button
            type="button"
            onClick={() =>
              setDetailSelection({
                kind: 'all_expenses',
                title: `${t.invoicedExpensesCard} (${cashHistory.expenseItems.length})`,
                items: cashHistory.expenseItems,
              })
            }
            className="text-left p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-500 transition-colors bg-slate-50/60 dark:bg-slate-950/40 min-w-0"
          >
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.invoicedExpensesCard}</p>
            <p className="mt-1.5 font-mono text-lg font-semibold text-slate-900 dark:text-white tabular-nums">
              {formatMoney(cashHistory.totalInvoicedExpenses, displayCurrency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
              {cashHistory.expenseItems.length} {t.invoicesCountLabel} · {t.dateSourceIssue}
            </p>
          </button>

          <button
            type="button"
            onClick={() =>
              setDetailSelection({
                kind: 'all_collected',
                title: `${t.collectedRevenueCard} (${cashHistory.collectedItems.length})`,
                items: cashHistory.collectedItems,
              })
            }
            className="text-left p-4 rounded-xl border border-emerald-200/80 dark:border-emerald-900/60 hover:border-emerald-500 transition-colors bg-emerald-50/40 dark:bg-emerald-950/20 min-w-0"
          >
            <p className="text-xs text-emerald-800 dark:text-emerald-300">{t.collectedRevenueCard}</p>
            <p className="mt-1.5 font-mono text-lg font-semibold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {formatMoney(cashHistory.totalCollectedRevenue, displayCurrency)}
            </p>
            <p className="mt-1 text-[11px] text-emerald-700/80 dark:text-emerald-300/80 tabular-nums">
              {cashHistory.collectedItems.length} {t.invoicesCountLabel} · {t.dateSourceBank}
            </p>
          </button>

          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 min-w-0">
            <p className="text-xs text-slate-500 dark:text-slate-400">{t.cashDifferenceCard}</p>
            <p
              className={`mt-1.5 font-mono text-lg font-semibold tabular-nums ${
                cashHistory.cashDifference >= 0
                  ? 'text-emerald-700 dark:text-emerald-400'
                  : 'text-red-700 dark:text-red-400'
              }`}
            >
              {cashHistory.cashDifference >= 0 ? '+' : ''}
              {formatMoney(cashHistory.cashDifference, displayCurrency)}
            </p>
            <p className="mt-1 text-[11px] text-slate-500 dark:text-slate-400">
              {t.collectedRevenueCard} − {t.invoicedExpensesCard}
            </p>
          </div>

          <button
            type="button"
            onClick={() =>
              setDetailSelection({
                kind: 'all_open',
                title: `${t.openReceivablesCard} (${cashHistory.openReceivableItems.length})`,
                items: cashHistory.openReceivableItems,
              })
            }
            className="text-left p-4 rounded-xl border border-amber-200/80 dark:border-amber-900/60 hover:border-amber-500 transition-colors bg-amber-50/40 dark:bg-amber-950/20 min-w-0"
          >
            <p className="text-xs text-amber-900 dark:text-amber-300">{t.openReceivablesCard}</p>
            <p className="mt-1.5 font-mono text-lg font-semibold text-amber-800 dark:text-amber-300 tabular-nums">
              {formatMoney(cashHistory.totalOpenReceivables, displayCurrency)}
            </p>
            <p className="mt-1 text-[11px] text-amber-700 dark:text-amber-400">
              {cashHistory.openReceivableItems.length} {t.invoicesCountLabel} · {t.openReceivablesHint}
            </p>
          </button>
        </div>

        {/* Fixed vs Variable and Payroll vs Supplier Breakdown */}
        {cashHistory.totalInvoicedExpenses > 0 && (
          <div className="p-3.5 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/60 dark:bg-slate-950/40 space-y-2 text-xs">
            <p className="font-semibold text-slate-800 dark:text-slate-200">{t.costStructureTitle}</p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5">
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">{t.fixedCostsLabel}</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(cashHistory.expenseBreakdown.fixedExpenses, displayCurrency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">{t.variableCostsLabel}</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(cashHistory.expenseBreakdown.variableExpenses, displayCurrency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">{t.payrollCostsLabel}</span>
                <span className="font-mono font-semibold text-indigo-700 dark:text-indigo-300 tabular-nums">
                  {formatMoney(cashHistory.expenseBreakdown.payrollExpenses, displayCurrency)}
                </span>
              </div>
              <div className="flex items-center justify-between gap-2 px-3 py-2 rounded-lg bg-white dark:bg-slate-900 border border-slate-200/80 dark:border-slate-800">
                <span className="text-slate-600 dark:text-slate-300">{t.supplierInvoicesLabel}</span>
                <span className="font-mono font-semibold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(cashHistory.expenseBreakdown.supplierExpenses, displayCurrency)}
                </span>
              </div>
            </div>
          </div>
        )}

        {/* Legacy Paid Income Without Confirmed Receipt Date Notice */}
        {cashHistory.legacyUnconfirmedItems.length > 0 && (
          <div className="p-3.5 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 flex flex-wrap items-center justify-between gap-3 text-xs min-w-0">
            <div className="space-y-0.5 min-w-0 flex-1 basis-56">
              <p className="font-semibold text-amber-900 dark:text-amber-200">
                {t.legacyUnconfirmedTitle}:{' '}
                <span className="font-mono tabular-nums">
                  {formatMoney(cashHistory.totalLegacyUnconfirmedIncome, displayCurrency)}
                </span>{' '}
                ({cashHistory.legacyUnconfirmedItems.length} {t.invoicesCountLabel})
              </p>
              <p className="text-amber-800 dark:text-amber-300">{t.legacyUnconfirmedDesc}</p>
            </div>
            <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full">
              <button
                type="button"
                onClick={() =>
                  setDetailSelection({
                    kind: 'legacy_unconfirmed',
                    title: `${t.legacyUnconfirmedTitle} (${cashHistory.legacyUnconfirmedItems.length})`,
                    items: cashHistory.legacyUnconfirmedItems,
                  })
                }
                className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-800 text-amber-900 dark:text-amber-200 rounded-lg hover:bg-amber-100/60"
              >
                {t.detailsDrawerTitle}
              </button>
              <button
                type="button"
                onClick={() => onNavigateTab('reconcile')}
                className="px-3 py-1.5 text-xs font-semibold bg-amber-900 text-white rounded-lg hover:bg-amber-800"
              >
                {t.reconcileBankBtn}
              </button>
            </div>
          </div>
        )}

        {/* Monthly Breakdown Table */}
        {cashHistory.monthlySeries.length === 0 ? (
          <div className="py-10 px-4 rounded-xl border border-dashed border-slate-200 dark:border-slate-800 text-center space-y-2">
            <Receipt className="w-7 h-7 text-slate-400 mx-auto" aria-hidden="true" />
            <p className="text-sm font-medium text-slate-800 dark:text-slate-200">
              {t.emptyCashHistoryTitle}
            </p>
            <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
              {t.emptyCashHistoryDesc}
            </p>
          </div>
        ) : (
          <div className="space-y-2 min-w-0">
            <p className="text-[11px] text-slate-500 dark:text-slate-400">{t.clickRowDetailsHint}</p>
            <div className="overflow-x-auto max-w-full border border-slate-200 dark:border-slate-800 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-slate-500 dark:text-slate-400">
                    <th className="py-2.5 px-3 font-medium">{t.colMonth}</th>
                    <th className="py-2.5 px-3 font-medium text-right">{t.colInvoicedRevenue}</th>
                    <th className="py-2.5 px-3 font-medium text-right">{t.colInvoicedExpenses}</th>
                    <th className="py-2.5 px-3 font-medium text-right">{t.colCollectedRevenue}</th>
                    <th className="py-2.5 px-3 font-medium text-right">{t.colDifference}</th>
                    <th className="py-2.5 px-3 font-medium text-right">{t.colOpenReceivables}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {cashHistory.monthlySeries.map((pt) => {
                    const rowItems = [...pt.collectedItems, ...pt.expenseItems, ...pt.openItems];
                    const isSelected =
                      detailSelection?.kind === 'month' && detailSelection.month === pt.month;
                    return (
                      <tr
                        key={pt.month}
                        onClick={() =>
                          setDetailSelection({
                            kind: 'month',
                            month: pt.month,
                            title: `${pt.month} · ${t.detailsDrawerTitle} (${rowItems.length})`,
                            items: rowItems,
                          })
                        }
                        className={`cursor-pointer transition-colors ${
                          isSelected
                            ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                            : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                        }`}
                      >
                        <td className="py-2.5 px-3 font-mono font-semibold text-slate-900 dark:text-white whitespace-nowrap">
                          <button
                            type="button"
                            className="underline decoration-dotted underline-offset-4 text-left"
                          >
                            {pt.month}
                          </button>
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-indigo-700 dark:text-indigo-300 whitespace-nowrap">
                          {formatMoney(pt.invoicedRevenue, displayCurrency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                          {formatMoney(pt.invoicedExpenses, displayCurrency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 font-medium whitespace-nowrap">
                          {formatMoney(pt.collectedRevenue, displayCurrency)}
                        </td>
                        <td
                          className={`py-2.5 px-3 text-right font-mono tabular-nums font-semibold whitespace-nowrap ${
                            pt.difference >= 0
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-red-700 dark:text-red-400'
                          }`}
                        >
                          {pt.difference >= 0 ? '+' : ''}
                          {formatMoney(pt.difference, displayCurrency)}
                        </td>
                        <td className="py-2.5 px-3 text-right font-mono tabular-nums text-amber-700 dark:text-amber-300 whitespace-nowrap">
                          {formatMoney(pt.openReceivables, displayCurrency)}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {/* Clickable Detail Drawer */}
        {detailSelection && (
          <div className="p-4 rounded-xl border border-indigo-200 dark:border-indigo-900 bg-indigo-50/40 dark:bg-indigo-950/20 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="font-display text-xs font-semibold text-slate-900 dark:text-white">
                {detailSelection.title}
              </h3>
              <button
                type="button"
                onClick={() => setDetailSelection(null)}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md hover:bg-slate-100"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.closeDetailsBtn}</span>
              </button>
            </div>

            {detailSelection.items.length === 0 ? (
              <p className="text-xs text-slate-500 dark:text-slate-400">{t.noInvoicesInPeriod}</p>
            ) : (
              <div className="overflow-x-auto bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg">
                <table className="w-full text-left border-collapse text-xs">
                  <thead>
                    <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                      <th className="py-2 px-3 font-medium">{t.colEntityInvoice}</th>
                      <th className="py-2 px-3 font-medium">{t.issueDateLabel}</th>
                      <th className="py-2 px-3 font-medium">{t.colEffectiveDate}</th>
                      <th className="py-2 px-3 font-medium">{t.colDateOrigin}</th>
                      <th className="py-2 px-3 font-medium text-right">
                        {t.colAmount} ({displayCurrency})
                      </th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {detailSelection.items.map((item) => (
                      <tr key={`${item.kind}-${item.invoice.id}`}>
                        <td className="py-2 px-3">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {item.invoice.vendor}
                          </p>
                          <p className="text-[11px] text-slate-500 dark:text-slate-400">
                            {item.invoice.invoiceNumber} ·{' '}
                            {item.invoice.currency !== displayCurrency
                              ? `${formatMoney(item.invoice.totalAmount, item.invoice.currency)} → `
                              : ''}
                            {item.invoice.category}
                          </p>
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {item.invoice.issueDate}
                        </td>
                        <td className="py-2 px-3 font-mono tabular-nums text-slate-700 dark:text-slate-200 whitespace-nowrap">
                          {item.effectiveDate || '—'}
                        </td>
                        <td className="py-2 px-3 text-slate-600 dark:text-slate-300">
                          {dateSourceLabel(item)}
                        </td>
                        <td
                          className={`py-2 px-3 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                            item.kind === 'collected_income'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : item.kind === 'open_receivable' ||
                                  item.kind === 'legacy_unconfirmed_income'
                                ? 'text-amber-700 dark:text-amber-300'
                                : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {(() => {
                            const signed = item.kind === 'expense' ? -item.convertedAmount : item.convertedAmount;
                            return `${signed >= 0 ? '+' : '-'}${formatMoney(Math.abs(signed), displayCurrency)}`;
                          })()}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Main Interactive Chart + Category Breakdown */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6">
          <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t.chartMonthlyTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.chartNativeCalcPrefix} {displayCurrency} · {t.chartZeroAiRatePrefix}:{' '}
                {ecbRatesSource} ({ecbRatesDate})
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <div className="inline-flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg text-xs">
                {(
                  [
                    { id: 'general', label: t.chartViewGeneral },
                    { id: 'vendor', label: t.chartViewVendor },
                    { id: 'category', label: t.chartViewCategory },
                  ] as const
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => setChartViewMode(mode.id)}
                    className={`px-2.5 py-1 rounded-md font-medium transition-colors whitespace-nowrap ${
                      chartViewMode === mode.id
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
              {chartViewMode === 'general' && (
                <div className="flex items-center gap-3 text-xs text-slate-600 dark:text-slate-300">
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-indigo-600 inline-block" />
                    {t.legendIncome}
                  </span>
                  <span className="flex items-center gap-1.5">
                    <span className="w-2.5 h-2.5 rounded-sm bg-slate-400 dark:bg-slate-600 inline-block" />
                    {t.legendExpense}
                  </span>
                </div>
              )}
            </div>
          </div>

          {chartViewMode === 'general' ? (
            monthlyTrend.length === 0 ? (
              <div className="h-56 flex flex-col items-center justify-center text-center px-4 text-sm text-slate-500">
                <p className="font-medium text-slate-700 dark:text-slate-200">
                  {t.noInvoicesInPeriod}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                  {t.emptyRecentMovementsDesc}
                </p>
                <button
                  type="button"
                  onClick={() => onNavigateTab('invoices')}
                  className="mt-3 px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-indigo-600 text-white rounded-lg"
                >
                  {t.addInvoiceBtn}
                </button>
              </div>
            ) : (
              <div className="overflow-x-auto max-w-full">
                <div className="min-w-[560px] h-64 flex items-end justify-between gap-2 pt-4 border-b border-slate-200 dark:border-slate-800 pb-2">
                  {monthlyTrend.map((pt) => {
                    const incH = Math.max(4, Math.round((pt.income / maxChartValue) * 160));
                    const expH = Math.max(4, Math.round((pt.expense / maxChartValue) * 160));
                    return (
                      <div
                        key={pt.month}
                        className="flex-1 flex flex-col items-center gap-1.5 min-w-0"
                      >
                        {pt.expenseDeltaPct !== null && (
                          <span
                            title={`${t.legendExpense} (${t.momDeltaLabel}): ${pt.expenseDeltaPct > 0 ? '+' : ''}${pt.expenseDeltaPct.toFixed(0)}%`}
                            className={`text-[10px] font-mono tabular-nums ${
                              pt.expenseDeltaPct > 0
                                ? 'text-amber-600 dark:text-amber-400'
                                : 'text-emerald-600 dark:text-emerald-400'
                            }`}
                          >
                            {pt.expenseDeltaPct > 0 ? '+' : ''}
                            {pt.expenseDeltaPct.toFixed(0)}%
                          </span>
                        )}
                        <div className="w-full flex items-end justify-center gap-1 h-44">
                          <div
                            title={`${t.legendIncome} ${pt.month}: ${formatMoney(pt.income, displayCurrency)}`}
                            style={{ height: `${incH}px` }}
                            className="w-3.5 sm:w-4 bg-indigo-600 rounded-t-md motion-safe:transition-all motion-safe:duration-500"
                          />
                          <div
                            title={`${t.legendExpense} ${pt.month}: ${formatMoney(pt.expense, displayCurrency)}`}
                            style={{ height: `${expH}px` }}
                            className="w-3.5 sm:w-4 bg-slate-300 dark:bg-slate-700 rounded-t-md motion-safe:transition-all motion-safe:duration-500"
                          />
                        </div>
                        <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400 tabular-nums whitespace-nowrap">
                          {pt.month}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            )
          ) : chartViewMode === 'vendor' ? (
            vendorBreakdown.length === 0 ? (
              <p className="py-12 text-center text-xs text-slate-500">{t.noInvoicesInPeriod}</p>
            ) : (
              <div className="space-y-3 py-2">
                {(() => {
                  const topVendors = vendorBreakdown.slice(0, 8);
                  const maxVendorAmt = Math.max(
                    1,
                    ...topVendors.map((v) => v.totalExpense + v.totalIncome),
                  );
                  return topVendors.map((v) => {
                    const totalVol = v.totalExpense + v.totalIncome;
                    const widthPct = Math.max(4, Math.round((totalVol / maxVendorAmt) * 100));
                    return (
                      <button
                        key={v.vendorKey}
                        type="button"
                        onClick={() =>
                          setSelectedVendor((cur) => (cur === v.vendor ? 'all' : v.vendor))
                        }
                        className="w-full text-left space-y-1 group"
                      >
                        <div className="flex items-center justify-between text-xs gap-2">
                          <span className="font-medium text-slate-800 dark:text-slate-200 truncate group-hover:text-indigo-600">
                            {v.vendor} ({v.invoiceCount})
                          </span>
                          <span className="font-mono tabular-nums text-slate-700 dark:text-slate-300 shrink-0">
                            {formatMoney(totalVol, displayCurrency)}
                          </span>
                        </div>
                        <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                          <div
                            style={{ width: `${widthPct}%` }}
                            className="h-full bg-indigo-600 rounded-full motion-safe:transition-all motion-safe:duration-500"
                          />
                        </div>
                      </button>
                    );
                  });
                })()}
              </div>
            )
          ) : metrics.categoryTotals.length === 0 ? (
            <p className="py-12 text-center text-xs text-slate-500">{t.noExpensesInPeriod}</p>
          ) : (
            <div className="space-y-3 py-2">
              {metrics.categoryTotals.map((cat) => {
                const pct =
                  metrics.totalExpenses > 0
                    ? Math.max(4, Math.round((cat.amount / metrics.totalExpenses) * 100))
                    : 0;
                return (
                  <div key={cat.category} className="space-y-1">
                    <div className="flex items-center justify-between text-xs">
                      <span className="text-slate-700 dark:text-slate-200 truncate pr-2">
                        {cat.category}
                      </span>
                      <span className="font-mono text-slate-900 dark:text-white tabular-nums shrink-0">
                        {formatMoney(cat.amount, displayCurrency)} ({pct}%)
                      </span>
                    </div>
                    <div className="h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-indigo-600 rounded-full motion-safe:transition-all motion-safe:duration-500"
                        style={{ width: `${Math.min(100, pct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 flex flex-col justify-between">
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t.expensesByCategoryTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              {t.autoDistributionIn} {displayCurrency}
            </p>

            <div className="mt-5 space-y-3.5">
              {metrics.categoryTotals.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-slate-400">{t.noExpensesInPeriod}</p>
              ) : (
                metrics.categoryTotals.map((cat) => {
                  const pct = metrics.totalExpenses > 0 ? Math.round((cat.amount / metrics.totalExpenses) * 100) : 0;
                  return (
                    <div key={cat.category} className="space-y-1">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-slate-700 dark:text-slate-200 truncate pr-2">
                          {cat.category}
                        </span>
                        <span className="font-mono text-slate-900 dark:text-white tabular-nums shrink-0">
                          {formatMoney(cat.amount, displayCurrency)}
                        </span>
                      </div>
                      <div className="h-1.5 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                        <div
                          className="h-full bg-indigo-600 rounded-full"
                          style={{ width: `${Math.min(100, pct)}%` }}
                        />
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="pt-4 mt-6 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between text-xs">
            <span className="text-slate-500 dark:text-slate-400">
              {t.pendingInvoicesPrefix}: {metrics.pendingCount} {t.invoicesCountLabel}
            </span>
            <button
              type="button"
              onClick={() => onNavigateTab('reconcile')}
              className="font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              {t.reconcileBankBtn}
            </button>
          </div>
        </div>
      </div>

      {/* Cost Center Breakdown & Margins */}
      {costCenterSummaries.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Building2 className="w-4 h-4 text-indigo-600" aria-hidden="true" />
              <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
                {t.costCenterBreakdownTitle}
              </h3>
            </div>
            <span className="text-xs text-slate-500 dark:text-slate-400">
              {costCenterSummaries.length} {t.allCostCentersOpt}
            </span>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {costCenterSummaries.map((cc) => (
              <div
                key={cc.costCenter}
                className="p-3.5 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-950/40"
              >
                <p className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                  {getLocalizedCostCenter(cc.costCenter, t)}
                </p>
                <div className="mt-2 space-y-1 text-xs">
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>{t.kpiIncomeTitle}:</span>
                    <span className="font-mono text-emerald-600 dark:text-emerald-400 font-medium">
                      +{formatMoney(cc.totalIncome, displayCurrency)}
                    </span>
                  </div>
                  <div className="flex justify-between text-slate-500 dark:text-slate-400">
                    <span>{t.kpiExpenseTitle}:</span>
                    <span className="font-mono text-slate-700 dark:text-slate-300">
                      -{formatMoney(cc.totalExpense, displayCurrency)}
                    </span>
                  </div>
                  <div className="pt-1.5 border-t border-slate-200 dark:border-slate-800 flex justify-between font-semibold">
                    <span className="text-slate-700 dark:text-slate-300">{t.costCenterMarginLabel}:</span>
                    <span
                      className={`font-mono ${
                        cc.netMargin >= 0
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-red-600 dark:text-red-400'
                      }`}
                    >
                      {cc.netMargin >= 0 ? '+' : ''}
                      {formatMoney(cc.netMargin, displayCurrency)} ({cc.marginPercent.toFixed(1)}%)
                    </span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Vendor Spend & Revenue Breakdown (Grouped by Fornecedor) */}
      {vendorBreakdown.length > 0 && (
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {t.vendorBreakdownTitle}
            </h3>
            {selectedVendor !== 'all' && (
              <button
                type="button"
                onClick={() => setSelectedVendor('all')}
                className="text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline"
              >
                {t.vendorFilterAll}
              </button>
            )}
          </div>
          <div className="overflow-x-auto border border-slate-200 dark:border-slate-800 rounded-xl">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-950/40 text-slate-500 dark:text-slate-400">
                  <th className="py-2.5 px-3 font-medium">{t.vendorLabel}</th>
                  <th className="py-2.5 px-3 font-medium text-right">{t.invoicesCountLabel}</th>
                  <th className="py-2.5 px-3 font-medium text-right">{t.legendIncome}</th>
                  <th className="py-2.5 px-3 font-medium text-right">{t.legendExpense}</th>
                  <th className="py-2.5 px-3 font-medium text-right">{t.colDate}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {vendorBreakdown.slice(0, 10).map((row) => (
                  <tr
                    key={row.vendorKey}
                    onClick={() =>
                      setSelectedVendor((cur) => (cur === row.vendor ? 'all' : row.vendor))
                    }
                    className={`cursor-pointer transition-colors ${
                      selectedVendor === row.vendor
                        ? 'bg-indigo-50/70 dark:bg-indigo-950/40'
                        : 'hover:bg-slate-50 dark:hover:bg-slate-800/50'
                    }`}
                  >
                    <td className="py-2.5 px-3 font-medium text-slate-900 dark:text-white">
                      {row.vendor}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300">
                      {row.invoiceCount}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-emerald-700 dark:text-emerald-400 whitespace-nowrap">
                      +{formatMoney(row.totalIncome, displayCurrency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200 whitespace-nowrap">
                      -{formatMoney(row.totalExpense, displayCurrency)}
                    </td>
                    <td className="py-2.5 px-3 text-right font-mono tabular-nums text-slate-500 dark:text-slate-400 whitespace-nowrap">
                      {row.lastDate}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Recent Invoices + Inventory Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {t.recentMovementsTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('invoices')}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              {t.viewAllLink}
            </button>
          </div>

          {filteredInvoices.length === 0 ? (
            <div className="p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-700 dark:text-slate-200">
                {t.emptyRecentMovementsTitle}
              </p>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.emptyRecentMovementsDesc}
              </p>
              <button
                type="button"
                onClick={() => onNavigateTab('invoices')}
                className="mt-2 px-4 py-2 text-xs font-medium bg-slate-900 dark:bg-indigo-600 text-white rounded-lg"
              >
                {t.addInvoiceBtn}
              </button>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                    <th className="py-3 px-4 font-medium">{t.colDate}</th>
                    <th className="py-3 px-4 font-medium">{t.colEntityInvoice}</th>
                    <th className="py-3 px-4 font-medium">{t.colStatus}</th>
                    <th className="py-3 px-4 font-medium text-right">{t.colAmount} ({displayCurrency})</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {filteredInvoices.slice(0, 5).map((inv) => {
                    const val = convertCurrency(inv.totalAmount, inv.currency, displayCurrency, ecbRates);
                    return (
                      <tr key={inv.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                        <td className="py-3 px-4 font-mono text-slate-600 dark:text-slate-300 tabular-nums whitespace-nowrap">
                          {inv.issueDate}
                        </td>
                        <td className="py-3 px-4">
                          <p className="font-medium text-slate-900 dark:text-white">
                            {getLocalizedInvoiceVendor(inv, t)}
                          </p>
                          <p className="text-slate-500 dark:text-slate-400">
                            {inv.invoiceNumber} · {getLocalizedInvoiceCategory(inv, t)}
                          </p>
                        </td>
                        <td className="py-3 px-4 text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {inv.status === 'reconciled'
                            ? t.statusReconciled
                            : inv.status === 'paid'
                              ? t.statusPaid
                              : t.statusPending}
                        </td>
                        <td
                          className={`py-3 px-4 text-right font-mono font-medium tabular-nums whitespace-nowrap ${
                            inv.type === 'income'
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-900 dark:text-slate-100'
                          }`}
                        >
                          {(() => {
                            const signed = inv.type === 'income' ? val : -val;
                            return `${signed >= 0 ? '+' : '-'}${formatMoney(Math.abs(signed), displayCurrency)}`;
                          })()}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
              {t.inventoryAlertsTitle}
            </h2>
            <button
              type="button"
              onClick={() => onNavigateTab('inventory')}
              className="text-xs font-medium text-indigo-700 dark:text-indigo-400 hover:underline"
            >
              {t.manageStockLink}
            </button>
          </div>

          <div className="space-y-3 text-xs">
            {metrics.lowStockItems.map((item) => (
              <div
                key={`low-${item.id}`}
                className="p-3 rounded-lg bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900"
              >
                <p className="font-medium text-amber-900 dark:text-amber-200">
                  {t.lowStockPrefix} · {getLocalizedItemName(item, t)}
                </p>
                <p className="text-amber-700 dark:text-amber-400 mt-0.5 font-mono tabular-nums">
                  {item.sku} · {t.currentQtyLabel}: {item.quantity} ({t.minQtyLabel}: {item.minStock})
                </p>
              </div>
            ))}
            {metrics.expiringItems.map((item) => (
              <div
                key={`exp-${item.id}`}
                className="p-3 rounded-lg bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900"
              >
                <p className="font-medium text-red-900 dark:text-red-200">
                  {t.expiringSoonPrefix} · {getLocalizedItemName(item, t)}
                </p>
                <p className="text-red-700 dark:text-red-400 mt-0.5 font-mono tabular-nums">
                  {item.sku} · {t.expiresOnLabel} {item.expiryDate}
                </p>
              </div>
            ))}
            {metrics.lowStockItems.length === 0 && metrics.expiringItems.length === 0 && (
              <p className="text-slate-500 dark:text-slate-400">
                {t.allInventoryHealthy}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
