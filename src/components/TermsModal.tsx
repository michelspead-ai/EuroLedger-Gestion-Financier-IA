import React, { useState } from 'react';
import { FileText, ShieldAlert, CheckCircle2, X } from 'lucide-react';
import type { LanguageCode } from '../types';
import { getTranslations } from '../lib/i18n';

interface TermsModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
  isOwner?: boolean;
}

export const TermsModal: React.FC<TermsModalProps> = ({
  isOpen,
  onClose,
  language,
  isOwner = false,
}) => {
  const t = getTranslations(language);
  const [approvedByOwner, setApprovedByOwner] = useState(false);
  const [ownerNote, setOwnerNote] = useState('');

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <FileText className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.termsModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.termsVersionLabel}: <strong>v2026.11.1</strong> · {t.termsEffectiveDateLabel}: 17/11/2026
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

        {/* Owner approval banner if owner */}
        {isOwner && (
          <div className="px-6 py-3 bg-amber-50 dark:bg-amber-950/40 border-b border-amber-200 dark:border-amber-900/60 flex items-center justify-between gap-4">
            <div className="flex items-center gap-2 text-xs text-amber-900 dark:text-amber-200">
              <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                <strong>Painel de Homologação do Proprietário:</strong> Esta versão aguarda revisão formal antes da publicação.
              </span>
            </div>
            <button
              type="button"
              onClick={() => setApprovedByOwner(!approvedByOwner)}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-colors shrink-0 ${
                approvedByOwner
                  ? 'bg-emerald-600 text-white'
                  : 'bg-amber-600 text-white hover:bg-amber-700'
              }`}
            >
              {approvedByOwner ? '✓ Aprovado para Publicação' : 'Homologar Termos'}
            </button>
          </div>
        )}

        {/* Content Body */}
        <div className="p-6 space-y-5 text-xs text-slate-600 dark:text-slate-300 overflow-y-auto leading-relaxed">
          <section className="space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
              1. {t.termsSection1Title}
            </h3>
            <p>
              O EuroLedger é uma plataforma europeia de gestão contábil, conciliação e inventário destinada a empresas, profissionais autônomos e gabinetes de contabilidade. Ao acessar a aplicação em modo demo ou autenticado, o utilizador concorda com os presentes termos.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
              2. {t.termsSection2Title}
            </h3>
            <p>
              Em conformidade com o Regulamento Geral de Proteção de Dados (RGPD/GDPR - UE 2016/679), os dados financeiros e documentos carregados pertencem exclusivamente ao utilizador. A extração por IA via Gemini opera sob estrita minimização de dados, com chaves BYOK mantidas apenas em memória temporária.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
              3. {t.termsSection3Title}
            </h3>
            <p>
              As faturas emitidas e o ficheiro FEC (Fichier des Écritures Comptables para França) e SAF-T (Portugal) obedecem às normas das administrações tributárias europeias. O utilizador é responsável pela conferência documental antes de submissões oficiais.
            </p>
          </section>

          <section className="space-y-1.5">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
              4. {t.termsSection4Title}
            </h3>
            <p>
              O utilizador pode revogar acessos ou solicitar a exclusão permanente de sua conta e de todas as faturas, inventários e logs a qualquer momento através do menu Segurança e RGPD.
            </p>
          </section>

          {isOwner && (
            <div className="pt-2 border-t border-slate-200 dark:border-slate-800 space-y-2">
              <label htmlFor="owner-terms-note" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
                Observações de Auditoria Jurídica do Proprietário (opcional):
              </label>
              <textarea
                id="owner-terms-note"
                rows={2}
                value={ownerNote}
                onChange={(e) => setOwnerNote(e.target.value)}
                placeholder="Ex: Cláusula 3 revisada com gabinete fiscal de Lyon em 17/11/2026."
                className="w-full p-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
              />
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
          <span className="text-[11px] text-slate-500">
            {approvedByOwner ? (
              <span className="text-emerald-600 dark:text-emerald-400 font-medium flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" /> Homologado pelo proprietário
              </span>
            ) : (
              'Em vigor a partir de 17 de novembro de 2026'
            )}
          </span>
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
