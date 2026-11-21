import React, { useState } from 'react';
import { Menu, Moon, Sun, Download, Plus } from 'lucide-react';
import type { AppMode, CurrencyCode, LanguageCode } from '../types';
import type { NavTab } from './SidebarNav';
import { getTranslations } from '../lib/i18n';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface TopHeaderProps {
  appMode: AppMode;
  isDemoSession?: boolean;
  activeTab: NavTab;
  displayCurrency: CurrencyCode;
  onCurrencyChange: (c: CurrencyCode) => void;
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => void;
  darkMode: boolean;
  onToggleDark: () => void;
  onOpenMobileMenu: () => void;
  onNewInvoiceClick: () => void;
}

export const TopHeader: React.FC<TopHeaderProps> = ({
  isDemoSession = false,
  activeTab,
  displayCurrency,
  onCurrencyChange,
  language,
  onLanguageChange,
  darkMode,
  onToggleDark,
  onOpenMobileMenu,
  onNewInvoiceClick,
}) => {
  const t = getTranslations(language);
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  const tabTitles: Record<NavTab, string> = {
    dashboard: t.navDashboard,
    invoices: t.navInvoices,
    emails: t.navEmails,
    inventory: t.navInventory,
    reconcile: t.navReconcile,
    billing: t.navBilling,
    settings: t.navSettings,
    admin: t.navAdmin,
  };

  return (
    <header className="no-print bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 shrink-0">
      {isDemoSession && (
        <div
          role="status"
          className="bg-slate-900 dark:bg-indigo-950 text-slate-200 text-xs py-1.5 px-3 sm:px-4 text-center border-b border-slate-800 leading-snug break-words"
        >
          {t.demoBanner}
        </div>
      )}

      <div className="min-h-14 sm:h-16 px-3 sm:px-4 lg:px-8 py-2 sm:py-0 flex flex-wrap sm:flex-nowrap items-center justify-between gap-x-2 gap-y-1.5 sm:gap-4">
        {/* Left on mobile (order-1): Hamburger trigger */}
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label={t.openNavAria}
          className="order-1 lg:hidden p-2 -ml-1 rounded-lg text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 shrink-0"
        >
          <Menu className="w-5 h-5" />
        </button>

        {/* Title / Breadcrumbs: full-width second line on <sm (order-3), left-aligned inline on sm+ (sm:order-2) */}
        <div className="order-3 sm:order-2 w-full sm:w-auto sm:flex-1 flex items-center gap-2 text-sm min-w-0">
          <span className="text-slate-400 dark:text-slate-500 hidden sm:inline whitespace-nowrap">
            EuroLedger
          </span>
          <span className="text-slate-300 dark:text-slate-600 hidden sm:inline" aria-hidden="true">
            /
          </span>
          <h1 className="font-display text-base font-semibold text-slate-900 dark:text-white leading-snug break-words">
            {tabTitles[activeTab]}
          </h1>
        </div>

        {/* Controls: top-right on mobile (order-2 ml-auto), far right on sm+ (sm:order-3 sm:ml-0) */}
        <div className="order-2 sm:order-3 ml-auto sm:ml-0 flex items-center gap-1.5 sm:gap-2 shrink-0">
          <select
            aria-label={t.languageSelectLabel}
            value={language}
            onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
            className="px-1.5 sm:px-2 py-1.5 text-xs font-mono font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
          >
            <option value="pt">PT</option>
            <option value="fr">FR</option>
            <option value="en">EN</option>
            <option value="es">ES</option>
          </select>

          <select
            aria-label={t.displayCurrencyAria}
            value={displayCurrency}
            onChange={(e) => onCurrencyChange(e.target.value as CurrencyCode)}
            className="px-2 sm:px-2.5 py-1.5 text-xs font-mono font-medium bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
          >
            <option value="EUR">EUR</option>
            <option value="BRL">BRL</option>
            <option value="USD">USD</option>
            <option value="GBP">GBP</option>
          </select>

          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.installAppBtn}</span>
            </button>
          )}

          {!isInstalled && !isInstallable && isIOS && (
            <button
              type="button"
              onClick={() => setShowIOSGuide(true)}
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 whitespace-nowrap shrink-0"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{t.installIosBtn}</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleDark}
            aria-label={darkMode ? t.lightThemeAria : t.darkThemeAria}
            className="p-2 rounded-lg border border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
          >
            {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>

          <button
            type="button"
            onClick={onNewInvoiceClick}
            aria-label={t.newInvoiceBtn}
            className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{t.newInvoiceBtn}</span>
          </button>
        </div>
      </div>

      {showIOSGuide && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t.iosInstallTitle}
            </h3>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              {t.iosInstallStep1}
              <br />
              {t.iosInstallStep2}
            </p>
            <button
              type="button"
              onClick={() => setShowIOSGuide(false)}
              className="w-full py-2 text-sm font-medium bg-slate-900 text-white rounded-lg"
            >
              {t.closeBtn}
            </button>
          </div>
        </div>
      )}
    </header>
  );
};
