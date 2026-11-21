import React from 'react';
import {
  LayoutDashboard,
  FileText,
  Mail,
  Package,
  ArrowLeftRight,
  CreditCard,
  Shield,
  Lock,
  LogOut,
  X,
} from 'lucide-react';
import type { LanguageCode, UserProfile } from '../types';
import { getTranslations } from '../lib/i18n';
import { PLAN_CONFIGS } from '../utils/finance';

export type NavTab =
  | 'dashboard'
  | 'invoices'
  | 'emails'
  | 'inventory'
  | 'reconcile'
  | 'billing'
  | 'settings'
  | 'admin';

interface SidebarNavProps {
  activeTab: NavTab;
  onSelectTab: (tab: NavTab) => void;
  profile: UserProfile;
  isAdmin: boolean;
  isDemoSession: boolean;
  language: LanguageCode;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  onLogout: () => void;
}

export const SidebarNav: React.FC<SidebarNavProps> = ({
  activeTab,
  onSelectTab,
  profile,
  isAdmin,
  isDemoSession,
  language,
  mobileOpen,
  onCloseMobile,
  onLogout,
}) => {
  const t = getTranslations(language);
  const planCfg = PLAN_CONFIGS[profile.plan] ?? PLAN_CONFIGS.free;

  const navItems: Array<{ id: NavTab; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: t.navDashboard, icon: LayoutDashboard },
    { id: 'invoices', label: t.navInvoices, icon: FileText },
    { id: 'emails', label: t.navEmails, icon: Mail },
    { id: 'inventory', label: t.navInventory, icon: Package },
    { id: 'reconcile', label: t.navReconcile, icon: ArrowLeftRight },
    { id: 'billing', label: t.navBilling, icon: CreditCard },
    { id: 'settings', label: t.navSettings, icon: Shield },
  ];

  if (isAdmin) {
    navItems.push({ id: 'admin', label: t.navAdmin, icon: Lock });
  }

  const content = (
    <div className="h-full flex flex-col justify-between bg-white dark:bg-slate-900 border-r border-slate-200 dark:border-slate-800 w-64 max-w-[85vw] overflow-y-auto">
      <div>
        <div className="h-16 px-5 flex items-center justify-between border-b border-slate-200 dark:border-slate-800">
          <span className="font-display text-lg font-bold tracking-tight text-slate-900 dark:text-white whitespace-nowrap">
            EuroLedger
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            aria-label={t.closeMenuAria}
            className="lg:hidden p-1.5 rounded-md text-slate-500 hover:text-slate-900 dark:hover:text-white"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <nav aria-label={t.mainNavAria} className="p-3 space-y-1">
          {navItems.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  onCloseMobile();
                }}
                className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-slate-900 text-white dark:bg-indigo-600'
                    : 'text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      <div className="p-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
        <div className="text-xs space-y-1">
          <p className="font-medium text-slate-900 dark:text-slate-100 truncate">
            {profile.displayName}
          </p>
          <p className="text-slate-500 dark:text-slate-400 truncate">
            {isAdmin ? t.adminPlanName : planCfg.name} · {profile.monthlyInvoicesUsed} {t.aiPerMonthSuffix}
            {isDemoSession ? ` · ${t.demoTag}` : ''}
          </p>
        </div>
        <button
          type="button"
          onClick={onLogout}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
        >
          <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
          <span>{isDemoSession ? t.exitDemoBtn : t.logoutBtn}</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      <aside className="hidden lg:block shrink-0">{content}</aside>
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div className="fixed inset-0 bg-slate-950/50" onClick={onCloseMobile} />
          <div className="relative z-10 h-full">{content}</div>
        </div>
      )}
    </>
  );
};
