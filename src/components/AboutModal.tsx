import React from 'react';
import { Info, ShieldCheck, Mail, Globe, X } from 'lucide-react';
import type { LanguageCode } from '../types';
import { getTranslations } from '../lib/i18n';

interface AboutModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
}

export const AboutModal: React.FC<AboutModalProps> = ({ isOpen, onClose, language }) => {
  const t = getTranslations(language);
  const copy = {
    pt: ['Gestão financeira e contabilidade', 'Tarifas de referência do Banco Central Europeu', 'Atendimento para chamados críticos', 'Status, documentação e portal do contador'],
    fr: ['Gestion financière et comptabilité', 'Taux de référence de la Banque centrale européenne', 'Assistance pour les demandes critiques', 'État des services, documentation et portail comptable'],
    en: ['Financial management and accounting', 'European Central Bank reference rates', 'Support for critical requests', 'Service status, documentation and accountant portal'],
    es: ['Gestión financiera y contabilidad', 'Tipos de referencia del Banco Central Europeo', 'Asistencia para solicitudes críticas', 'Estado de servicios, documentación y portal contable'],
  }[language];
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <Info className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.aboutModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                EuroLedger v2.4.0 · {copy[0]}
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

        {/* Content */}
        <div className="p-6 space-y-5 text-xs text-slate-600 dark:text-slate-300 overflow-y-auto max-h-[75vh]">
          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900 dark:text-white text-sm">
              {t.aboutPurposeTitle}
            </h3>
            <p className="leading-relaxed">
              {t.aboutPurposeDesc}
            </p>
          </div>

          <div className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-2">
            <h4 className="font-semibold text-slate-900 dark:text-white flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-emerald-600" />
              <span>{t.aboutStandardsTitle}</span>
            </h4>
            <ul className="list-disc list-inside space-y-1 text-slate-500 dark:text-slate-400 pl-1">
              <li>{t.aboutStandardFec || "FEC"} (Art. A.47 A-1 LPF)</li>
              <li>{t.aboutStandardSaft || "SAF-T (PT)"} (Portaria 302/2016)</li>
              {t.aboutStandardGdpr && <li>{t.aboutStandardGdpr}</li>}
              <li>{copy[1]}</li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="font-semibold text-slate-900 dark:text-white">
              {t.aboutSupportChannelsTitle}
            </h3>
            <div className="space-y-2">
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                <Mail className="w-4 h-4 text-indigo-600" />
                <span>suporte@euroledger.app · {copy[2]}</span>
              </div>
              <div className="flex items-center gap-2.5 text-slate-700 dark:text-slate-300">
                <Globe className="w-4 h-4 text-indigo-600" />
                <span>https://euroledger.app · {copy[3]}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50 flex justify-end">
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
