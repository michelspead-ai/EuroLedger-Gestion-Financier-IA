import React, { useState } from 'react';
import { MessageSquarePlus, Send, X, CheckCircle2 } from 'lucide-react';
import type { LanguageCode } from '../types';
import { getTranslations } from '../lib/i18n';

interface FeedbackModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
  userId: string;
  userEmail: string;
  idToken?: string;
}

export const FeedbackModal: React.FC<FeedbackModalProps> = ({
  isOpen,
  onClose,
  language,
  userId,
  userEmail,
  idToken,
}) => {
  const t = getTranslations(language);
  const [type, setType] = useState<'problem' | 'suggestion'>('suggestion');
  const [module, setModule] = useState('invoices');
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [sentSuccess, setSentSuccess] = useState(false);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!description.trim()) return;
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) headers.Authorization = `Bearer ${idToken}`;
      await fetch('/api/feedback', {
        method: 'POST',
        headers,
        body: JSON.stringify({ type, module, description: description.trim() }),
      });
      setSentSuccess(true);
      setTimeout(() => {
        setSentSuccess(false);
        setDescription('');
        onClose();
      }, 1500);
    } catch {
      // In-memory or demo fallback
      setSentSuccess(true);
      setTimeout(() => {
        setSentSuccess(false);
        setDescription('');
        onClose();
      }, 1500);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <MessageSquarePlus className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.feedbackModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.feedbackModalSubtitle}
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

        {/* Form Body */}
        {sentSuccess ? (
          <div className="p-8 text-center space-y-2">
            <CheckCircle2 className="w-10 h-10 text-emerald-500 mx-auto" />
            <h3 className="text-sm font-semibold text-slate-900 dark:text-white">
              {t.feedbackSentSuccessTitle}
            </h3>
            <p className="text-xs text-slate-500">{t.feedbackSentSuccessDesc}</p>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="p-6 space-y-4">
            <div>
              <label htmlFor="fb-type" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.feedbackTypeLabel}
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => setType('suggestion')}
                  className={`py-2 text-xs font-medium rounded-lg border transition-colors ${
                    type === 'suggestion'
                      ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.feedbackTypeSuggestion}
                </button>
                <button
                  type="button"
                  onClick={() => setType('problem')}
                  className={`py-2 text-xs font-medium rounded-lg border transition-colors ${
                    type === 'problem'
                      ? 'border-indigo-600 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold'
                      : 'border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {t.feedbackTypeProblem}
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="fb-module" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.feedbackModuleLabel}
              </label>
              <select
                id="fb-module"
                value={module}
                onChange={(e) => setModule(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="invoices">{t.navInvoices}</option>
                <option value="inventory">{t.navInventory}</option>
                <option value="reconciliation">{t.navReconcile}</option>
                <option value="emails">{t.navEmails}</option>
                <option value="cashflow">Previsão de Caixa</option>
                <option value="settings">{t.navSettings}</option>
                <option value="general">Geral</option>
              </select>
            </div>

            <div>
              <label htmlFor="fb-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                {t.feedbackDescLabel}
              </label>
              <textarea
                id="fb-desc"
                required
                rows={4}
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder={t.feedbackDescPlaceholder}
                className="w-full p-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
              />
            </div>

            <div className="flex items-center justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 text-xs font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
              >
                {t.cancelBtn}
              </button>
              <button
                type="submit"
                disabled={submitting || !description.trim()}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg disabled:opacity-50"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{submitting ? t.processingBtn : t.feedbackSubmitBtn}</span>
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
