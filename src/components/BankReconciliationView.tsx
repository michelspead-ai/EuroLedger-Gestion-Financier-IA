import React, { useRef, useState } from 'react';
import { ArrowLeftRight, CheckCircle2, FileUp, Sparkles } from 'lucide-react';
import type { BankTransaction, CurrencyCode, Invoice, LanguageCode } from '../types';
import { getLocalizedBankDescription, getLocalizedInvoiceVendor, getTranslations } from '../lib/i18n';
import { autoMatchTransactions, formatMoney, parseBankStatement } from '../utils/finance';

interface BankReconciliationViewProps {
  transactions: BankTransaction[];
  invoices: Invoice[];
  displayCurrency: CurrencyCode;
  language: LanguageCode;
  isDemoSession?: boolean;
  onImportTransactions: (rows: BankTransaction[]) => Promise<void>;
  onUpdateMatch: (txId: string, reconciled: boolean, invoiceId?: string) => Promise<void>;
}

const SAMPLE_STATEMENT = `Date;Description;Amount;Currency
11/11/2026;PRLV SEPA ECOPACK LYON EP-2026-771;-648,00;EUR
16/11/2026;PRLV SEPA MAREE ATLANTIQUE MA-2026-1189;-2468,70;EUR
17/11/2026;VIR SEPA TRAITEUR CONFLUENCE VTE-1106;3350,00;EUR
17/11/2026;FRAIS BANCAIRES TPE LYON;-18,50;EUR`;

export const BankReconciliationView: React.FC<BankReconciliationViewProps> = ({
  transactions,
  invoices,
  language,
  isDemoSession = false,
  onImportTransactions,
  onUpdateMatch,
}) => {
  const t = getTranslations(language);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const handleStatementContent = async (text: string, filename: string) => {
    setError('');
    setMessage('');
    const parsed = parseBankStatement(text, filename);
    if (parsed.length === 0) {
      setError(t.reconcileParseErr);
      return;
    }
    const newTxs: BankTransaction[] = parsed.map((row, idx) => ({
      id: `tx-${Date.now()}-${idx}`,
      userId: '',
      date: row.date,
      description: row.description,
      amount: row.amount,
      currency: row.currency,
      reconciled: false,
    }));
    const autoMatched = autoMatchTransactions(newTxs, invoices);
    await onImportTransactions(autoMatched);
    const matchedCount = autoMatched.filter((tx) => tx.reconciled).length;
    setMessage(
      `${autoMatched.length} ${t.reconcileImportedSummary} (${filename}) · ${matchedCount} ${t.reconcileAutoUpdatedMsg}`,
    );
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const text = await file.text();
    await handleStatementContent(text, file.name);
  };

  const handleAutoMatchExisting = async () => {
    const matched = autoMatchTransactions(transactions, invoices);
    let updated = 0;
    for (let i = 0; i < matched.length; i++) {
      if (!transactions[i].reconciled && matched[i].reconciled) {
        await onUpdateMatch(matched[i].id, true, matched[i].matchedInvoiceId);
        updated += 1;
      }
    }
    setMessage(
      updated > 0
        ? `${updated} ${t.reconcileAutoUpdatedMsg}`
        : t.reconcileNoNewMatchMsg,
    );
  };

  return (
    <div className="space-y-6">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-display text-sm font-semibold text-slate-900 dark:text-white">
            {t.reconcileTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.reconcileSubtitle}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <input
            ref={fileRef}
            type="file"
            accept=".csv,.ofx,.txt"
            className="hidden"
            onChange={handleFileChange}
          />
          <button
            type="button"
            onClick={() => fileRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800 whitespace-nowrap"
          >
            <FileUp className="w-4 h-4" aria-hidden="true" />
            <span>{t.importCsvOfxBtn}</span>
          </button>
          {isDemoSession && (
            <button
              type="button"
              onClick={() => handleStatementContent(SAMPLE_STATEMENT, 'extrato-sepa-exemplo.csv')}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.testSepaCsvBtn}</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleAutoMatchExisting}
            className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-medium bg-slate-100 dark:bg-slate-800 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap"
          >
            <ArrowLeftRight className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.reconcileNowBtn}</span>
          </button>
        </div>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
          {message}
        </div>
      )}

      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                <th className="py-3 px-4 font-medium">{t.colDate}</th>
                <th className="py-3 px-4 font-medium">{t.colBankDescription}</th>
                <th className="py-3 px-4 font-medium text-right">{t.colAmount}</th>
                <th className="py-3 px-4 font-medium">{t.colMatchedInvoice}</th>
                <th className="py-3 px-4 font-medium">{t.colStatus}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {transactions.map((tx) => (
                <tr key={tx.id} className="hover:bg-slate-50 dark:hover:bg-slate-800/50">
                  <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                    {tx.date}
                  </td>
                  <td className="py-3 px-4 font-medium text-slate-900 dark:text-white">
                    {getLocalizedBankDescription(tx, t)}
                  </td>
                  <td
                    className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                      tx.amount >= 0
                        ? 'text-emerald-700 dark:text-emerald-400'
                        : 'text-slate-900 dark:text-slate-100'
                    }`}
                  >
                    {formatMoney(tx.amount, tx.currency)}
                  </td>
                  <td className="py-3 px-4">
                    <select
                      aria-label={`${t.matchInvoiceAriaPrefix} ${tx.description}`}
                      value={tx.matchedInvoiceId || ''}
                      onChange={(e) => {
                        const invId = e.target.value;
                        onUpdateMatch(tx.id, Boolean(invId), invId || undefined);
                      }}
                      className="max-w-xs px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                    >
                      <option value="">{t.noMatchOpt}</option>
                      {invoices.map((inv) => (
                        <option key={inv.id} value={inv.id}>
                          {getLocalizedInvoiceVendor(inv, t)} · {inv.invoiceNumber} ({formatMoney(inv.totalAmount, inv.currency)})
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="py-3 px-4 whitespace-nowrap">
                    {tx.reconciled ? (
                      <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-medium">
                        <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                        {t.statusReconciled}
                      </span>
                    ) : (
                      <span className="text-amber-700 dark:text-amber-400 font-medium">
                        {t.unreconciledLabel}
                      </span>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
