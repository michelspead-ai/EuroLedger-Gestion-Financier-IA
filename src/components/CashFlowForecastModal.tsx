import React, { useState } from 'react';
import { TrendingUp, AlertTriangle, CheckCircle2, Calendar, ArrowUpRight, ArrowDownRight, X, DollarSign } from 'lucide-react';
import type { BankTransaction, CurrencyCode, Invoice, LanguageCode } from '../types';
import { getTranslations } from '../lib/i18n';
import { computeCashFlowForecast, formatMoney } from '../utils/finance';

interface CashFlowForecastModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
  currency: CurrencyCode;
  bankTransactions: BankTransaction[];
  invoices: Invoice[];
}

export const CashFlowForecastModal: React.FC<CashFlowForecastModalProps> = ({
  isOpen,
  onClose,
  language,
  currency,
  bankTransactions,
  invoices,
}) => {
  const t = getTranslations(language);
  const [selectedHorizon, setSelectedHorizon] = useState<'30' | '60' | '90' | 'all'>('90');
  const [reserveThreshold, setReserveThreshold] = useState<number>(0);

  if (!isOpen) return null;

  const forecast = computeCashFlowForecast({
    bankTransactions,
    invoices,
    currency,
    minimumReserveEur: reserveThreshold,
    asOfDate: '2026-11-30',
  });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-4xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <TrendingUp className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.cashFlowModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.cashFlowModalSubtitle}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeBtn}
            className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-6 overflow-y-auto">
          {/* Top KPI Cards Strip */}
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
              <span className="text-[11px] font-medium text-slate-500">{t.cashFlowConfirmedBalance}</span>
              <p className="font-mono text-base font-bold text-slate-900 dark:text-white tabular-nums">
                {formatMoney(forecast.currentConfirmedBalanceEur, currency)}
              </p>
              <span className="text-[10px] text-emerald-600 dark:text-emerald-400 flex items-center gap-1">
                <CheckCircle2 className="w-3 h-3" /> Saldo bancário real
              </span>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
              <span className="text-[11px] font-medium text-slate-500">{t.cashFlowProjected30d}</span>
              <p className={`font-mono text-base font-bold tabular-nums ${
                forecast.projectedBalance30dEur >= 0 ? 'text-slate-900 dark:text-white' : 'text-red-600'
              }`}>
                {formatMoney(forecast.projectedBalance30dEur, currency)}
              </p>
              <span className="text-[10px] text-slate-400">Até 30 dias por vencimento</span>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
              <span className="text-[11px] font-medium text-slate-500">{t.cashFlowProjected60d}</span>
              <p className={`font-mono text-base font-bold tabular-nums ${
                forecast.projectedBalance60dEur >= 0 ? 'text-slate-900 dark:text-white' : 'text-red-600'
              }`}>
                {formatMoney(forecast.projectedBalance60dEur, currency)}
              </p>
              <span className="text-[10px] text-slate-400">Até 60 dias por vencimento</span>
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
              <span className="text-[11px] font-medium text-slate-500">{t.cashFlowProjected90d}</span>
              <p className={`font-mono text-base font-bold tabular-nums ${
                forecast.projectedBalance90dEur >= 0 ? 'text-slate-900 dark:text-white' : 'text-red-600'
              }`}>
                {formatMoney(forecast.projectedBalance90dEur, currency)}
              </p>
              <span className="text-[10px] text-slate-400">Até 90 dias por vencimento</span>
            </div>
          </div>

          {/* First Shortfall Explanatory Card */}
          {forecast.firstShortfallDate ? (
            <div className="p-4 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-900/60 rounded-xl space-y-3">
              <div className="flex items-start gap-3">
                <AlertTriangle className="w-5 h-5 text-red-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h3 className="font-semibold text-xs text-red-900 dark:text-red-200">
                    {t.cashFlowShortfallWarningTitle}: {forecast.firstShortfallDate}
                  </h3>
                  <p className="text-xs text-red-700 dark:text-red-300">
                    {t.cashFlowShortfallWarningDescPrefix} <strong>{formatMoney(forecast.firstShortfallDeficitEur || 0, currency)}</strong> {t.cashFlowShortfallWarningDescSuffix}
                  </p>
                </div>
              </div>

              {/* Items explaining the shortfall */}
              {forecast.shortfallExplanatoryItems.length > 0 && (
                <div className="pt-2 border-t border-red-200 dark:border-red-900/60 space-y-1.5">
                  <span className="text-[11px] font-semibold text-red-900 dark:text-red-300">
                    {t.cashFlowShortfallCausesTitle}:
                  </span>
                  <div className="space-y-1 text-xs">
                    {forecast.shortfallExplanatoryItems.map((it, idx) => (
                      <div key={idx} className="flex items-center justify-between py-1 px-2 rounded bg-white/70 dark:bg-slate-900/50">
                        <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                          {it.date} · {it.description}
                        </span>
                        <span className="font-mono text-red-600 font-semibold tabular-nums">
                          {formatMoney(it.amountEur, currency)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          ) : (
            <div className="p-3.5 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center gap-2 text-xs text-emerald-800 dark:text-emerald-300">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{t.cashFlowNoShortfallDetected}</span>
            </div>
          )}

          {/* Timeline of upcoming cash flow items */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                {t.cashFlowTimelineTitle}
              </h3>
              <div className="flex items-center gap-1 bg-slate-100 dark:bg-slate-800 p-1 rounded-lg">
                {(['30', '60', '90', 'all'] as const).map((h) => (
                  <button
                    key={h}
                    type="button"
                    onClick={() => setSelectedHorizon(h)}
                    className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors ${
                      selectedHorizon === h
                        ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-xs font-semibold'
                        : 'text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
                    }`}
                  >
                    {h === 'all' ? 'Tudo' : `${h}d`}
                  </button>
                ))}
              </div>
            </div>

            <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden max-h-60 overflow-y-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                  <tr>
                    <th className="py-2 px-3">{t.colDate}</th>
                    <th className="py-2 px-3">{t.colDescription}</th>
                    <th className="py-2 px-3 text-right">Movimento</th>
                    <th className="py-2 px-3 text-right">Saldo Projetado</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {forecast.forecastItems.map((fi, i) => (
                    <tr key={i} className={fi.isShortfallTrigger ? 'bg-red-50/50 dark:bg-red-950/20' : ''}>
                      <td className="py-2 px-3 font-mono text-slate-600 dark:text-slate-400">{fi.date}</td>
                      <td className="py-2 px-3 text-slate-900 dark:text-white font-medium truncate max-w-[200px]">
                        {fi.description}
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums font-semibold">
                        <span className={fi.type === 'income' ? 'text-emerald-600' : 'text-red-600'}>
                          {fi.type === 'income' ? '+' : ''}{formatMoney(fi.amountEur, currency)}
                        </span>
                      </td>
                      <td className="py-2 px-3 text-right font-mono tabular-nums text-slate-800 dark:text-slate-200">
                        {formatMoney(fi.runningBalanceEur, currency)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800"
          >
            {t.closeBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
