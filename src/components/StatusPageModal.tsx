import React, { useState, useEffect } from 'react';
import { Activity, CheckCircle2, AlertCircle, Wrench, X, RefreshCw } from 'lucide-react';
import type { LanguageCode, ServiceStatusItem } from '../types';
import { getTranslations } from '../lib/i18n';

interface StatusPageModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
}

export const StatusPageModal: React.FC<StatusPageModalProps> = ({
  isOpen,
  onClose,
  language,
}) => {
  const t = getTranslations(language);
  const [services, setServices] = useState<ServiceStatusItem[]>([
    { id: 'auth', nameKey: 'statusAuth', status: 'operational', updatedAt: '2026-11-17T16:00:00Z' },
    { id: 'ai_extraction', nameKey: 'statusAi', status: 'operational', updatedAt: '2026-11-17T16:00:00Z' },
    { id: 'bank_import', nameKey: 'statusBank', status: 'operational', updatedAt: '2026-11-17T16:00:00Z' },
    { id: 'fec_saft', nameKey: 'statusExport', status: 'operational', updatedAt: '2026-11-17T16:00:00Z' },
  ]);
  const [incidents, setIncidents] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);

  const fetchStatus = async () => {
    setLoading(true);
    try {
      const resp = await fetch('/api/status');
      if (resp.ok) {
        const data = await resp.json();
        if (data.services) setServices(data.services);
        if (data.incidents) setIncidents(data.incidents);
      }
    } catch {
      // Offline fallback
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchStatus();
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const getServiceName = (key: string) => {
    switch (key) {
      case 'statusAuth': return t.statusServiceNameAuth;
      case 'statusAi': return t.statusServiceNameAi;
      case 'statusBank': return t.statusServiceNameBank;
      case 'statusExport': return t.statusServiceNameExport;
      default: return key;
    }
  };

  const demoIncidentTitle = 'Latência pontual na OCR de imagens de baixa resolução';
  const demoIncidentMessage = 'Otimização dos pré-processadores concluída.';
  const demoIncidentCopy = {
    pt: [demoIncidentTitle, demoIncidentMessage],
    fr: ['Ralentissement ponctuel de l’OCR sur les images de faible résolution', 'Optimisation du prétraitement terminée.'],
    en: ['Temporary OCR slowdown on low-resolution images', 'Image preprocessing optimization completed.'],
    es: ['Ralentización puntual del OCR con imágenes de baja resolución', 'Optimización del preprocesamiento completada.'],
  }[language];
  const allOperational = services.every((s) => s.status === 'operational');

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-emerald-50 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 rounded-lg">
              <Activity className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.statusModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.statusModalSubtitle}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={fetchStatus}
              aria-label={t.revalidateTokenBtn}
              className="p-1.5 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
            >
              <RefreshCw className={`w-4 h-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeBtn}
              className="p-1 text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 rounded-lg"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Overall Status Banner */}
        <div className="p-6 space-y-5 overflow-y-auto">
          <div
            className={`p-4 rounded-xl border flex items-center gap-3 ${
              allOperational
                ? 'bg-emerald-50/70 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800'
                : 'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800'
            }`}
          >
            {allOperational ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
            ) : (
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
            )}
            <div>
              <p className="text-xs font-bold text-slate-900 dark:text-white">
                {allOperational ? t.statusAllSystemsOperational : t.statusSomeSystemsDegraded}
              </p>
              <p className="text-[11px] text-slate-600 dark:text-slate-400 mt-0.5">
                {t.statusUptimeNotice}
              </p>
            </div>
          </div>

          {/* Service List */}
          <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {services.map((srv) => (
              <div key={srv.id} className="p-3.5 flex items-center justify-between text-xs">
                <span className="font-medium text-slate-800 dark:text-slate-200">
                  {getServiceName(srv.nameKey)}
                </span>
                <div className="flex items-center gap-2">
                  {srv.status === 'operational' ? (
                    <span className="text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      {t.statusOperational}
                    </span>
                  ) : srv.status === 'maintenance' ? (
                    <span className="text-amber-600 dark:text-amber-400 font-semibold flex items-center gap-1">
                      <Wrench className="w-3.5 h-3.5" />
                      {t.statusMaintenance}
                    </span>
                  ) : (
                    <span className="text-red-600 dark:text-red-400 font-semibold flex items-center gap-1">
                      <AlertCircle className="w-3.5 h-3.5" />
                      {t.statusDegraded}
                    </span>
                  )}
                </div>
              </div>
            ))}
          </div>

          {/* Incidents timeline */}
          <div className="space-y-2 pt-2">
            <h3 className="text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.statusIncidentHistoryTitle}
            </h3>
            {incidents.length === 0 ? (
              <p className="text-xs text-slate-500 py-3 text-center">
                {t.statusNoRecentIncidents}
              </p>
            ) : (
              <div className="space-y-2">
                {incidents.map((inc) => (
                  <div key={inc.id} className="p-3 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl text-xs space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-slate-900 dark:text-white">{inc.title === demoIncidentTitle && inc.message === demoIncidentMessage ? demoIncidentCopy[0] : inc.title}</span>
                      <span className="text-[11px] text-emerald-600 font-medium capitalize">{({ resolved: { pt: 'Resolvido', fr: 'Résolu', en: 'Resolved', es: 'Resuelto' }, investigating: { pt: 'Em investigação', fr: 'En cours d’analyse', en: 'Investigating', es: 'En investigación' }, monitoring: { pt: 'Em monitoramento', fr: 'Sous surveillance', en: 'Monitoring', es: 'En seguimiento' } } as Record<string, Record<LanguageCode, string>>)[inc.status]?.[language] ?? inc.status}</span>
                    </div>
                    <p className="text-slate-600 dark:text-slate-300 text-[11px]">{inc.title === demoIncidentTitle && inc.message === demoIncidentMessage ? demoIncidentCopy[1] : inc.message}</p>
                    <p className="text-slate-400 text-[10px]">{new Date(inc.updatedAt).toLocaleString(language)}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
