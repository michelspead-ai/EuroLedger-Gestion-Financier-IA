import React from 'react';
import { WifiOff } from 'lucide-react';
import type { LanguageCode } from '../types';
import { useOnlineStatus } from '../hooks/useOnlineStatus';

const OFFLINE_TEXT: Record<LanguageCode, string> = {
  pt: 'Modo Offline — Dados em cache local ativos.',
  fr: 'Mode Hors-ligne — Données en cache local actives.',
  en: 'Offline Mode — Local cached data active.',
  es: 'Modo Sin Conexión — Datos en caché local activos.',
};

export const OfflineIndicator: React.FC<{ language?: LanguageCode }> = ({ language = 'pt' }) => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-lg bg-amber-600 px-3.5 py-2 text-xs font-medium text-white shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5" aria-hidden="true" />
      <span>{OFFLINE_TEXT[language] || OFFLINE_TEXT.pt}</span>
    </div>
  );
};
