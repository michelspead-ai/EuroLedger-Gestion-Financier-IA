import React, { useState } from 'react';
import { Lock, Unlock, CheckCircle2, AlertTriangle, FileCheck, X } from 'lucide-react';
import type { CurrencyCode, InventoryItem, Invoice, LanguageCode, MonthlyClosing } from '../types';
import { getTranslations } from '../lib/i18n';
import { generateMonthlyClosingSnapshot, formatMoney } from '../utils/finance';

interface MonthlyClosingModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
  currency: CurrencyCode;
  invoices: Invoice[];
  inventory: InventoryItem[];
  closings: MonthlyClosing[];
  onSaveClosing: (closing: MonthlyClosing) => void;
  userEmail: string;
}

export const MonthlyClosingModal: React.FC<MonthlyClosingModalProps> = ({
  isOpen,
  onClose,
  language,
  currency,
  invoices,
  inventory,
  closings,
  onSaveClosing,
  userEmail,
}) => {
  const t = getTranslations(language);
  const [selectedMonth, setSelectedMonth] = useState('2026-11');
  const [reopenReason, setReopenReason] = useState('');
  const [actionFeedback, setActionFeedback] = useState('');

  if (!isOpen) return null;

  const currentClosing = closings.find((c) => c.month === selectedMonth);
  const isClosed = currentClosing && currentClosing.status === 'closed';

  const previewSnapshot = generateMonthlyClosingSnapshot({
    month: selectedMonth,
    invoices,
    inventory,
    closedBy: userEmail || 'Administrador',
    version: currentClosing ? currentClosing.version + 1 : 1,
  });

  const handleCloseMonth = () => {
    onSaveClosing(previewSnapshot);
    setActionFeedback(`Mês ${selectedMonth} encerrado com sucesso. Hash do relatório: ${previewSnapshot.snapshot.reportHash}`);
    setTimeout(() => setActionFeedback(''), 4000);
  };

  const handleReopenMonth = () => {
    if (!currentClosing || !reopenReason.trim()) return;
    const reopened: MonthlyClosing = {
      ...currentClosing,
      status: 'reopened',
      version: currentClosing.version + 1,
      reopenings: [
        ...currentClosing.reopenings,
        {
          reopenedAt: new Date().toISOString(),
          reopenedBy: userEmail || 'Administrador',
          reason: reopenReason.trim(),
          approvedBy: userEmail || 'Administrador',
        },
      ],
    };
    onSaveClosing(reopened);
    setReopenReason('');
    setActionFeedback(`Mês ${selectedMonth} reaberto para retificação. Versão incrementada para v${reopened.version}.`);
    setTimeout(() => setActionFeedback(''), 4000);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className={`p-2 rounded-lg ${
              isClosed ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-600' : 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600'
            }`}>
              {isClosed ? <Lock className="w-5 h-5" /> : <Unlock className="w-5 h-5" />}
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.closingModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.closingModalSubtitle}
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
        <div className="p-6 space-y-5 overflow-y-auto">
          {actionFeedback && (
            <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
              <span>{actionFeedback}</span>
            </div>
          )}

          {/* Month selector & current status */}
          <div className="flex items-center justify-between bg-slate-50 dark:bg-slate-800/60 p-4 rounded-xl border border-slate-200 dark:border-slate-800">
            <div>
              <label htmlFor="select-closing-month" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.closingMonthLabel}
              </label>
              <select
                id="select-closing-month"
                value={selectedMonth}
                onChange={(e) => setSelectedMonth(e.target.value)}
                className="px-3 py-1.5 text-xs font-mono font-semibold bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="2026-11">2026-11 (Novembro)</option>
                <option value="2026-10">2026-10 (Outubro)</option>
                <option value="2026-09">2026-09 (Setembro)</option>
                <option value="2026-08">2026-08 (Agosto)</option>
              </select>
            </div>

            <div className="text-right">
              <span className="text-[11px] text-slate-500 block">{t.closingStatusLabel}</span>
              <span className={`inline-flex items-center gap-1.5 text-xs font-bold ${
                isClosed ? 'text-amber-600 dark:text-amber-400' : 'text-emerald-600 dark:text-emerald-400'
              }`}>
                {isClosed ? <Lock className="w-3.5 h-3.5" /> : <Unlock className="w-3.5 h-3.5" />}
                {isClosed ? `Encerrado (v${currentClosing.version})` : 'Aberto para edições'}
              </span>
            </div>
          </div>

          {/* Financial Snapshot Summary */}
          <div className="space-y-3">
            <h3 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <FileCheck className="w-4 h-4 text-indigo-600" />
              <span>{t.closingFinancialSnapshotTitle}</span>
            </h3>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3 text-xs">
              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-slate-500 text-[11px]">Receitas Faturadas</span>
                <p className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(previewSnapshot.snapshot.totalIncome, currency)}
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-slate-500 text-[11px]">Despesas Faturadas</span>
                <p className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(previewSnapshot.snapshot.totalExpense, currency)}
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-slate-500 text-[11px]">Resultado Líquido</span>
                <p className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(previewSnapshot.snapshot.netResult, currency)}
                </p>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1">
                <span className="text-slate-500 text-[11px]">IVA / TVA a Pagar</span>
                <p className="font-mono font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(previewSnapshot.snapshot.vatPayable, currency)}
                </p>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 px-1 pt-1">
              <span>Faturas auditadas: <strong>{previewSnapshot.snapshot.invoiceCount}</strong></span>
              <span>Valorização do estoque: <strong>{formatMoney(previewSnapshot.snapshot.stockValuationEur, currency)}</strong></span>
              <span className="font-mono text-[11px] break-all">Hash: {previewSnapshot.snapshot.reportHash}</span>
            </div>
          </div>

          {/* Action: Close Month or Reopen */}
          {!isClosed ? (
            <div className="pt-2">
              <button
                type="button"
                onClick={handleCloseMonth}
                className="w-full py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-xl flex items-center justify-center gap-2"
              >
                <Lock className="w-4 h-4" />
                <span>{t.closingCloseMonthBtn} ({selectedMonth})</span>
              </button>
            </div>
          ) : (
            <div className="p-4 bg-amber-50/70 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900/60 rounded-xl space-y-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h4 className="font-semibold text-xs text-amber-900 dark:text-amber-200">
                    {t.closingMonthLockedNoticeTitle}
                  </h4>
                  <p className="text-xs text-amber-700 dark:text-amber-300 mt-0.5">
                    {t.closingMonthLockedNoticeDesc}
                  </p>
                </div>
              </div>

              <div className="space-y-2 pt-1 border-t border-amber-200 dark:border-amber-900/60">
                <label htmlFor="reopen-reason" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                  {t.closingReopenReasonLabel}
                </label>
                <div className="flex flex-col sm:flex-row gap-2">
                  <input
                    id="reopen-reason"
                    type="text"
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder={t.closingReopenReasonPlaceholder}
                    className="flex-1 px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                  />
                  <button
                    type="button"
                    onClick={handleReopenMonth}
                    disabled={!reopenReason.trim()}
                    className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg disabled:opacity-40 whitespace-nowrap"
                  >
                    {t.closingReopenSubmitBtn}
                  </button>
                </div>
              </div>

              {/* Reopening Audit Log History */}
              {currentClosing.reopenings.length > 0 && (
                <div className="pt-2 border-t border-amber-200 dark:border-amber-900/60 space-y-1">
                  <span className="text-[11px] font-semibold text-slate-700 dark:text-slate-300">
                    {t.closingReopenHistoryTitle}:
                  </span>
                  <div className="space-y-1 text-xs">
                    {currentClosing.reopenings.map((r, i) => (
                      <div key={i} className="py-1 px-2 rounded bg-white/70 dark:bg-slate-900/50 flex justify-between text-[11px]">
                        <span>{new Date(r.reopenedAt).toLocaleString()} · {r.reason}</span>
                        <span className="text-slate-500 font-mono">{r.reopenedBy}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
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
