import React, { useState, useEffect } from 'react';
import {
  HelpCircle,
  MessageSquare,
  PlusCircle,
  Send,
  RotateCcw,
  CheckCircle,
  ThumbsUp,
  ThumbsDown,
  X,
  Search,
} from 'lucide-react';
import type { LanguageCode, SupportTicket, TicketCategory, TicketPriority } from '../types';
import { getTranslations } from '../lib/i18n';

interface SupportModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
  userId: string;
  userEmail: string;
  idToken?: string;
}

const FAQ_ARTICLES = [
  {
    keywords: ['fatura', 'facture', 'invoice', 'iva', 'tva', 'extrair', 'ocr'],
    title: {
      pt: 'Como carregar e extrair faturas por câmera ou PDF?',
      fr: 'Comment téléverser et extraire des factures par caméra ou PDF ?',
      en: 'How to upload and extract invoices via camera or PDF?',
      es: '¿Cómo cargar y extraer facturas por cámara o PDF?',
    },
    answer: {
      pt: 'Na aba Faturas, clique em "Nova Fatura" e selecione "Extrair com IA" ou "Tirar Foto". O sistema analisa o fornecedor, datas, IVA e linhas de item sem reter dados confidenciais.',
      fr: 'Dans l’onglet Factures, cliquez sur « Nouvelle Facture » et choisissez « Extraire avec l’IA ». Le système analyse le fournisseur, les dates et la TVA.',
      en: 'In Invoices tab, click "New Invoice" and select "Extract with AI". The system parses supplier, dates, VAT and items.',
      es: 'En Facturas, pulse "Nueva Factura" y elija "Extraer con IA". El sistema analiza proveedor, fechas, IVA y líneas.',
    },
  },
  {
    keywords: ['estoque', 'stock', 'inventario', 'lote', 'validade', 'dlc'],
    title: {
      pt: 'Como gerir lotes, validade sanitária (DLC) e perdas?',
      fr: 'Comment gérer les lots, dates limites de consommation (DLC) et pertes ?',
      en: 'How to manage batches, expiry dates and waste?',
      es: '¿Cómo gestionar lotes, fechas de caducidad y mermas?',
    },
    answer: {
      pt: 'No Estoque, cada item registra SKU, lote e data de validade. Alertas automáticos indicam vencimento próximo antes do descarte.',
      fr: 'Dans l’onglet Stock, chaque référence enregistre le SKU, le lot et la DLC avec alertes automatiques.',
      en: 'In Inventory, each product tracks SKU, batch and expiry date with proactive threshold alerts.',
      es: 'En Inventario, cada producto registra SKU, lote y fecha de caducidad con avisos automáticos.',
    },
  },
  {
    keywords: ['byok', 'chave', 'gemini', 'quota', 'plano', 'cota'],
    title: {
      pt: 'Como funciona a cota Gemini e a chave BYOK?',
      fr: 'Comment fonctionnent le quota Gemini et la clé BYOK ?',
      en: 'How does the Gemini quota and BYOK key work?',
      es: '¿Cómo funciona la cuota de Gemini y la clave BYOK?',
    },
    answer: {
      pt: 'No plano Gratuito, você pode inserir sua chave pessoal do Google AI Studio (BYOK), que é mantida apenas na memória do seu navegador. Planos pagos ou contas com VIP utilizam a cota do sistema.',
      fr: 'Avec le forfait Gratuit, insérez votre clé Google AI Studio (BYOK) conservée uniquement en mémoire.',
      en: 'On Free plan, supply your personal Google AI Studio key (BYOK), stored strictly in browser memory.',
      es: 'En el plan Gratuito, use su clave de Google AI Studio (BYOK), almacenada únicamente en memoria.',
    },
  },
];

export const SupportModal: React.FC<SupportModalProps> = ({
  isOpen,
  onClose,
  language,
  userId,
  userEmail,
  idToken,
}) => {
  const t = getTranslations(language);
  const [activeTab, setActiveTab] = useState<'new' | 'list' | 'faq'>('new');
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [selectedTicket, setSelectedTicket] = useState<SupportTicket | null>(null);

  // New Ticket Form State (Preserved on failed submission)
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<TicketCategory>('other');
  const [priority, setPriority] = useState<TicketPriority>('medium');
  const [affectedModule, setAffectedModule] = useState('invoices');
  const [messageText, setMessageText] = useState('');
  const [includeDiagnostics, setIncludeDiagnostics] = useState(true);
  const [idempotencyKey, setIdempotencyKey] = useState(() => `idemp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);

  // Reply State
  const [replyText, setReplyText] = useState('');
  const [reopenReason, setReopenReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedbackSuccess, setFeedbackSuccess] = useState('');
  const [faqSearch, setFaqSearch] = useState('');

  // Fetch tickets
  useEffect(() => {
    if (!isOpen) return;
    const fetchTickets = async () => {
      try {
        const headers: Record<string, string> = {};
        if (idToken) headers.Authorization = `Bearer ${idToken}`;
        const resp = await fetch('/api/support/tickets', { headers });
        if (resp.ok) {
          const data = (await resp.json()) as { tickets: SupportTicket[] };
          setTickets(data.tickets || []);
        }
      } catch {
        // Fallback or demo offline
      }
    };
    fetchTickets();
  }, [isOpen, idToken]);

  if (!isOpen) return null;

  // Auto-suggest FAQ while user types title or message
  const matchingFaq = FAQ_ARTICLES.filter((art) => {
    const combined = `${title} ${messageText}`.toLowerCase();
    return art.keywords.some((kw) => combined.includes(kw));
  });

  const handleCreateTicket = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !messageText.trim()) return;
    setSubmitting(true);

    const diagnosticData = includeDiagnostics
      ? {
          appVersion: '2.4.0',
          userAgent: navigator.userAgent.slice(0, 120),
          module: affectedModule,
        }
      : undefined;

    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) headers.Authorization = `Bearer ${idToken}`;

      const resp = await fetch('/api/support/tickets', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          title: title.trim(),
          category,
          priority,
          affectedModule,
          initialMessage: messageText.trim(),
          diagnosticData,
          idempotencyKey,
        }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as { ticket: SupportTicket };
        setTickets((prev) => [data.ticket, ...prev.filter((tk) => tk.id !== data.ticket.id)]);
        setSelectedTicket(data.ticket);
        setActiveTab('list');
        setTitle('');
        setMessageText('');
        // New idempotency key for subsequent separate tickets
        setIdempotencyKey(`idemp-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`);
      }
    } catch {
      // In case of network failure, input text is preserved!
    } finally {
      setSubmitting(false);
    }
  };

  const handleSendReply = async () => {
    if (!selectedTicket || !replyText.trim()) return;
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) headers.Authorization = `Bearer ${idToken}`;

      const resp = await fetch(`/api/support/tickets/${selectedTicket.id}/reply`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ text: replyText.trim(), isInternalNote: false }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as { ticket: SupportTicket };
        setSelectedTicket(data.ticket);
        setTickets((prev) => prev.map((tk) => (tk.id === data.ticket.id ? data.ticket : tk)));
        setReplyText('');
      }
    } catch {
      // Ignore
    } finally {
      setSubmitting(false);
    }
  };

  const handleReopenTicket = async () => {
    if (!selectedTicket || !reopenReason.trim()) return;
    setSubmitting(true);
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) headers.Authorization = `Bearer ${idToken}`;

      const resp = await fetch(`/api/support/tickets/${selectedTicket.id}/reopen`, {
        method: 'PATCH',
        headers,
        body: JSON.stringify({ reason: reopenReason.trim() }),
      });

      if (resp.ok) {
        const data = (await resp.json()) as { ticket: SupportTicket };
        setSelectedTicket(data.ticket);
        setTickets((prev) => prev.map((tk) => (tk.id === data.ticket.id ? data.ticket : tk)));
        setReopenReason('');
      }
    } catch {
      // Ignore
    } finally {
      setSubmitting(false);
    }
  };

  const handleFeedbackScore = async (score: 'helpful' | 'not_helpful') => {
    if (!selectedTicket) return;
    try {
      const headers: Record<string, string> = { 'Content-Type': 'application/json' };
      if (idToken) headers.Authorization = `Bearer ${idToken}`;

      await fetch(`/api/support/tickets/${selectedTicket.id}/feedback`, {
        method: 'POST',
        headers,
        body: JSON.stringify({ score }),
      });
      setFeedbackSuccess(t.supportFeedbackRecordedMsg || 'Obrigado! Sua avaliação foi registrada.');
      setSelectedTicket((prev) => (prev ? { ...prev, userFeedbackScore: score } : null));
    } catch {
      // Ignore
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Modal Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <HelpCircle className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.supportModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {userEmail || userId.slice(0, 10)} · {t.supportModalSubtitle}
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

        {/* Navigation Tabs */}
        <div className="flex items-center gap-1 px-6 pt-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={() => {
              setActiveTab('new');
              setSelectedTicket(null);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'new'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <PlusCircle className="w-4 h-4" />
            <span>{t.tabNewTicket}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('list')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'list'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <MessageSquare className="w-4 h-4" />
            <span>{t.tabMyTickets} ({tickets.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('faq');
              setSelectedTicket(null);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'faq'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Search className="w-4 h-4" />
            <span>{t.tabHelpCenter}</span>
          </button>
        </div>

        {/* Content Viewport */}
        <div className="p-6 overflow-y-auto space-y-6">
          {/* TAB 1: NEW TICKET */}
          {activeTab === 'new' && (
            <form onSubmit={handleCreateTicket} className="space-y-4">
              <div>
                <label htmlFor="ticket-title" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.ticketTitleLabel}
                </label>
                <input
                  id="ticket-title"
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder={t.ticketTitlePlaceholder}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                <div>
                  <label htmlFor="ticket-category" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.ticketCategoryLabel}
                  </label>
                  <select
                    id="ticket-category"
                    value={category}
                    onChange={(e) => setCategory(e.target.value as TicketCategory)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="bug">{t.catBug}</option>
                    <option value="feature">{t.catFeature}</option>
                    <option value="billing">{t.catBilling}</option>
                    <option value="account">{t.catAccount}</option>
                    <option value="other">{t.catOther}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ticket-priority" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.ticketPriorityLabel}
                  </label>
                  <select
                    id="ticket-priority"
                    value={priority}
                    onChange={(e) => setPriority(e.target.value as TicketPriority)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="low">{t.priorityLow}</option>
                    <option value="medium">{t.priorityMedium}</option>
                    <option value="high">{t.priorityHigh}</option>
                    <option value="urgent">{t.priorityUrgent}</option>
                  </select>
                </div>
                <div>
                  <label htmlFor="ticket-module" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.ticketModuleLabel}
                  </label>
                  <select
                    id="ticket-module"
                    value={affectedModule}
                    onChange={(e) => setAffectedModule(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    <option value="invoices">Faturas / Invoices</option>
                    <option value="inventory">Estoque / Inventário</option>
                    <option value="reconciliation">Extrato Bancário</option>
                    <option value="cashflow">Previsão de Caixa</option>
                    <option value="settings">Configurações & Filiais</option>
                  </select>
                </div>
              </div>

              {/* Dynamic Help Center suggestions */}
              {matchingFaq.length > 0 && (
                <div className="p-3.5 bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800/60 rounded-xl space-y-2">
                  <p className="text-xs font-semibold text-indigo-900 dark:text-indigo-300 flex items-center gap-1.5">
                    <HelpCircle className="w-3.5 h-3.5" />
                    <span>{t.faqSuggestedArticlesTitle}</span>
                  </p>
                  <div className="space-y-1.5">
                    {matchingFaq.map((art, idx) => (
                      <details key={idx} className="text-xs group">
                        <summary className="cursor-pointer font-medium text-indigo-700 dark:text-indigo-400 hover:underline">
                          {art.title[language] || art.title.pt}
                        </summary>
                        <p className="mt-1 text-slate-600 dark:text-slate-300 pl-2 border-l border-indigo-200 dark:border-indigo-800 text-[11px] leading-relaxed">
                          {art.answer[language] || art.answer.pt}
                        </p>
                      </details>
                    ))}
                  </div>
                </div>
              )}

              <div>
                <label htmlFor="ticket-message" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  {t.ticketMessageLabel}
                </label>
                <textarea
                  id="ticket-message"
                  required
                  rows={5}
                  value={messageText}
                  onChange={(e) => setMessageText(e.target.value)}
                  placeholder={t.ticketMessagePlaceholder}
                  className="w-full p-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              {/* Diagnostics Checkbox */}
              <div className="flex items-start gap-2 pt-1">
                <input
                  id="diag-consent"
                  type="checkbox"
                  checked={includeDiagnostics}
                  onChange={(e) => setIncludeDiagnostics(e.target.checked)}
                  className="mt-0.5 rounded border-slate-300 text-indigo-600 focus:ring-indigo-500"
                />
                <label htmlFor="diag-consent" className="text-xs text-slate-600 dark:text-slate-400">
                  {t.ticketIncludeDiagnosticsLabel}
                </label>
              </div>

              <div className="flex items-center justify-end gap-3 pt-3">
                <button
                  type="submit"
                  disabled={submitting}
                  className="inline-flex items-center gap-2 px-5 py-2.5 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg disabled:opacity-50"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{submitting ? t.processingBtn : t.ticketSubmitBtn}</span>
                </button>
              </div>
            </form>
          )}

          {/* TAB 2: MY TICKETS & DETAIL */}
          {activeTab === 'list' && (
            <div className="space-y-4">
              {!selectedTicket ? (
                tickets.length === 0 ? (
                  <div className="py-12 text-center space-y-3">
                    <p className="text-xs text-slate-500">{t.noTicketsFound}</p>
                    <button
                      type="button"
                      onClick={() => setActiveTab('new')}
                      className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg"
                    >
                      {t.tabNewTicket}
                    </button>
                  </div>
                ) : (
                  <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                    {tickets.map((tk) => (
                      <div
                        key={tk.id}
                        onClick={() => setSelectedTicket(tk)}
                        className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer flex items-center justify-between gap-4 transition-colors"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-xs font-semibold text-indigo-600 dark:text-indigo-400">
                              {tk.protocol}
                            </span>
                            <span className="text-slate-400">·</span>
                            <span className="text-xs font-semibold text-slate-900 dark:text-white truncate">
                              {tk.title}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-[11px] text-slate-500">
                            <span>{new Date(tk.createdAt).toLocaleDateString()}</span>
                            <span>·</span>
                            <span className="capitalize">{tk.category}</span>
                            <span>·</span>
                            <span className="capitalize">{tk.priority}</span>
                          </div>
                        </div>
                        <span className="shrink-0 text-xs font-medium px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300">
                          {tk.status}
                        </span>
                      </div>
                    ))}
                  </div>
                )
              ) : (
                /* Thread View */
                <div className="space-y-5">
                  <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <button
                        type="button"
                        onClick={() => setSelectedTicket(null)}
                        className="text-xs text-indigo-600 hover:underline mb-1 inline-block"
                      >
                        ← {t.backToDashboardBtn}
                      </button>
                      <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                        {selectedTicket.protocol} · {selectedTicket.title}
                      </h3>
                      <p className="text-xs text-slate-500">
                        Status: <strong className="text-slate-700 dark:text-slate-300">{selectedTicket.status}</strong>
                        {selectedTicket.resolutionVersion && ` · Resolução v${selectedTicket.resolutionVersion}`}
                      </p>
                    </div>
                  </div>

                  {/* Messages Thread */}
                  <div className="space-y-3 max-h-64 overflow-y-auto p-1">
                    {selectedTicket.messages.map((m) => (
                      <div
                        key={m.id}
                        className={`p-3.5 rounded-xl text-xs space-y-1 ${
                          m.authorRole === 'support'
                            ? 'bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 ml-4'
                            : 'bg-slate-50 dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 mr-4'
                        }`}
                      >
                        <div className="flex items-center justify-between text-[11px] text-slate-500">
                          <span className="font-semibold text-slate-800 dark:text-slate-200">
                            {m.authorName}
                          </span>
                          <span>{new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                        <p className="text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-wrap">
                          {m.text}
                        </p>
                      </div>
                    ))}
                  </div>

                  {/* Resolution survey if resolved/closed */}
                  {(selectedTicket.status === 'resolved' || selectedTicket.status === 'closed') && (
                    <div className="p-4 bg-emerald-50/70 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-emerald-900 dark:text-emerald-300">
                          {t.supportSurveyQuestion}
                        </span>
                        {selectedTicket.userFeedbackScore ? (
                          <span className="text-xs text-emerald-700 font-medium">
                            {selectedTicket.userFeedbackScore === 'helpful' ? '👍 Útil' : '👎 Não útil'}
                          </span>
                        ) : (
                          <div className="flex items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleFeedbackScore('helpful')}
                              className="p-1.5 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded-md text-emerald-700 dark:text-emerald-300"
                              aria-label="Sim, resolveu"
                            >
                              <ThumbsUp className="w-4 h-4" />
                            </button>
                            <button
                              type="button"
                              onClick={() => handleFeedbackScore('not_helpful')}
                              className="p-1.5 hover:bg-red-100 dark:hover:bg-red-900 rounded-md text-red-600 dark:text-red-400"
                              aria-label="Não resolveu"
                            >
                              <ThumbsDown className="w-4 h-4" />
                            </button>
                          </div>
                        )}
                      </div>
                      {feedbackSuccess && (
                        <p className="text-[11px] text-emerald-700 dark:text-emerald-400">{feedbackSuccess}</p>
                      )}

                      {/* Reopen Box */}
                      <div className="pt-2 border-t border-emerald-200 dark:border-emerald-800/60">
                        <p className="text-xs text-slate-600 dark:text-slate-400 mb-2">
                          {t.supportReopenPrompt}
                        </p>
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={reopenReason}
                            onChange={(e) => setReopenReason(e.target.value)}
                            placeholder={t.supportReopenPlaceholder}
                            className="flex-1 px-3 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg"
                          />
                          <button
                            type="button"
                            onClick={handleReopenTicket}
                            disabled={!reopenReason.trim() || submitting}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-white bg-amber-600 hover:bg-amber-700 rounded-lg disabled:opacity-50"
                          >
                            <RotateCcw className="w-3.5 h-3.5" />
                            <span>{t.supportReopenBtn}</span>
                          </button>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Reply Input (when active) */}
                  {selectedTicket.status !== 'closed' && (
                    <div className="space-y-2 pt-2">
                      <textarea
                        rows={3}
                        value={replyText}
                        onChange={(e) => setReplyText(e.target.value)}
                        placeholder={t.supportReplyPlaceholder}
                        className="w-full p-3 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                      />
                      <div className="flex justify-end">
                        <button
                          type="button"
                          onClick={handleSendReply}
                          disabled={!replyText.trim() || submitting}
                          className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg disabled:opacity-50"
                        >
                          <Send className="w-3.5 h-3.5" />
                          <span>{t.supportReplyBtn}</span>
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}

          {/* TAB 3: FAQ / HELP CENTER */}
          {activeTab === 'faq' && (
            <div className="space-y-4">
              <div>
                <input
                  type="text"
                  value={faqSearch}
                  onChange={(e) => setFaqSearch(e.target.value)}
                  placeholder={t.faqSearchPlaceholder}
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
              <div className="space-y-3">
                {FAQ_ARTICLES.filter((art) => {
                  if (!faqSearch) return true;
                  const query = faqSearch.toLowerCase();
                  return (
                    art.title.pt.toLowerCase().includes(query) ||
                    art.title.fr.toLowerCase().includes(query) ||
                    art.keywords.some((k) => k.includes(query))
                  );
                }).map((art, idx) => (
                  <div key={idx} className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 rounded-xl space-y-1.5">
                    <h4 className="font-semibold text-xs text-slate-900 dark:text-white">
                      {art.title[language] || art.title.pt}
                    </h4>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {art.answer[language] || art.answer.pt}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
