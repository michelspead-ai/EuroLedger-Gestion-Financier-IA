import React from 'react';
import { Download, FileSpreadsheet, Lock, Printer } from 'lucide-react';
import type { CurrencyCode, Invoice, LanguageCode } from '../types';
import { getTranslations } from '../lib/i18n';
import {
  computeDashboardMetrics,
  exportFrenchFEC,
  exportInvoicesToCsv,
  formatMoney,
} from '../utils/finance';

interface AccountantPortalViewProps {
  ownerLabel: string;
  invoices: Invoice[];
  language: LanguageCode;
  displayCurrency?: CurrencyCode;
  onExitPortal: () => void;
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const AccountantPortalView: React.FC<AccountantPortalViewProps> = ({
  ownerLabel,
  invoices,
  language,
  displayCurrency = 'EUR',
  onExitPortal,
}) => {
  const t = getTranslations(language);
  const metrics = computeDashboardMetrics(invoices, [], displayCurrency);

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <header className="no-print bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Lock className="w-4 h-4 text-indigo-600" aria-hidden="true" />
          <div>
            <h1 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {t.accountantPortalTitle}
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              {t.accountantPortalEntityPrefix} {ownerLabel}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                `contabilidade-${new Date().toISOString().slice(0, 10)}.csv`,
                exportInvoicesToCsv(invoices),
                'text/csv;charset=utf-8;',
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.exportCsvExcelBtn}</span>
          </button>
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                `FEC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.txt`,
                exportFrenchFEC(invoices),
                'text/plain;charset=utf-8;',
              )
            }
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.exportFecBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.printPdfBtn}</span>
          </button>
          <button
            type="button"
            onClick={onExitPortal}
            className="px-3 py-1.5 text-xs font-medium text-slate-600 dark:text-slate-300 hover:underline"
          >
            {t.backBtn}
          </button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto p-6 space-y-6">
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs text-slate-500">{t.totalIncomeEurLabel}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              {formatMoney(metrics.totalIncome, 'EUR')}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs text-slate-500">{t.totalExpensesEurLabel}</p>
            <p className="mt-1 font-mono text-2xl font-semibold tabular-nums">
              {formatMoney(metrics.totalExpenses, 'EUR')}
            </p>
          </div>
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5">
            <p className="text-xs text-slate-500">{t.vatDeductibleVsCollectedLabel}</p>
            <p className="mt-1 font-mono text-sm font-semibold tabular-nums">
              {formatMoney(metrics.totalTaxPaid, 'EUR')} / {formatMoney(metrics.totalTaxCollected, 'EUR')}
            </p>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500">
                  <th className="py-3 px-4 font-medium">{t.colDate}</th>
                  <th className="py-3 px-4 font-medium">{t.vendorLabel}</th>
                  <th className="py-3 px-4 font-medium">{t.pieceNumberCol}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colOriginal}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colVat}</th>
                  <th className="py-3 px-4 font-medium text-right">{t.colTotal}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {invoices.map((inv) => (
                  <tr key={inv.id}>
                    <td className="py-3 px-4 font-mono tabular-nums">{inv.issueDate}</td>
                    <td className="py-3 px-4 font-medium">{inv.vendor}</td>
                    <td className="py-3 px-4 font-mono">{inv.invoiceNumber}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatMoney(inv.subtotal, inv.currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums">
                      {formatMoney(inv.taxAmount, inv.currency)}
                    </td>
                    <td className="py-3 px-4 text-right font-mono font-semibold tabular-nums">
                      {formatMoney(inv.totalAmount, inv.currency)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};
