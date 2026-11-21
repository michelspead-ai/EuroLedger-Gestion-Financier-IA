import React, { useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  auth,
  consumeGoogleRedirectResult,
  createAccountantShare,
  deleteUserInventoryItem,
  deleteUserInvoice,
  ensureUserProfile,
  getAccountantShareByToken,
  listOwnerAccountantShares,
  listUserBankTransactions,
  listUserInventory,
  listUserInvoices,
  logoutAccount,
  permanentlyDeleteUserAccountAndData,
  redeemVipKeyInFirestore,
  resendVerificationEmail,
  revokeAccountantShare,
  saveUserBankTransaction,
  saveUserInventoryItem,
  saveUserInvoice,
  subscribeAuth,
  testFirestoreConnection,
  updateBankTransactionMatch,
  updateUserInventoryQuantity,
  updateUserInvoiceStatus,
  updateUserPreferences,
  writeAuditLog,
} from './lib/firebase';
import { getTranslations, isValidLanguageCode, localizeFirebaseAuthError } from './lib/i18n';
import type {
  AccountantShare,
  AuditLog,
  BankTransaction,
  Branch,
  ByokConfig,
  CompanySegment,
  CurrencyCode,
  CustomFieldDefinition,
  InventoryItem,
  Invoice,
  InvoiceLineItem,
  LanguageCode,
  MonthlyClosing,
  PlanId,
  PublicRuntimeConfig,
  PurchaseOrder,
  UserProfile,
  VipKey,
} from './types';
import {
  applyInvoiceToInventory,
  applySimulatedPurchaseToDemoState,
  applySimulatedSaleToDemoState,
  checkQuotaEligibility,
  convertCurrency,
  ECB_RATES_METADATA,
  getCurrentYearMonth,
  isAccountantShareValid,
  normalizeInvoiceMimeType,
  type PurchaseSimulationResult,
  type SaleSimulationResult,
} from './utils/finance';
import { canDisplayAdminUi, isVerifiedOwner } from './utils/adminAuth';
import {
  createConstructionDemoFixtures,
  createRetailDemoFixtures,
  createServicesDemoFixtures,
} from './lib/segmentPresets';
import {
  clearEncryptedByokKey,
  loadEncryptedByokConfig,
  saveEncryptedByokConfig,
} from './lib/cryptoLocal';
import {
  clearAllInvoiceAttachments,
  deleteInvoiceAttachment,
} from './lib/docStorage';
import {
  createDemoBankTransactions,
  createDemoInventory,
  createDemoInvoices,
  createDemoProfile,
  DEMO_AUDIT_LOGS,
  DEMO_REFERENCE_MONTH,
  DEMO_USER_ID,
  DEMO_VIP_KEYS,
} from './lib/demoData';
import { ErrorBoundary } from './components/ErrorBoundary';
import { AuthView } from './components/AuthView';
import { SidebarNav, type NavTab } from './components/SidebarNav';
import { TopHeader } from './components/TopHeader';
import { DashboardView } from './components/DashboardView';
import { InvoicesView } from './components/InvoicesView';
import { EmailScannerView } from './components/EmailScannerView';
import { InventoryView } from './components/InventoryView';
import { BankReconciliationView } from './components/BankReconciliationView';
import { BillingPlansView, type CustomerPortalResult } from './components/BillingPlansView';
import { SettingsGdprView } from './components/SettingsGdprView';
import { AdminView } from './components/AdminView';
import { AccountantPortalView } from './components/AccountantPortalView';
import { OfflineIndicator } from './components/OfflineIndicator';
import { CsvImportModal } from './components/CsvImportModal';
import { CashFlowForecastModal } from './components/CashFlowForecastModal';
import { BranchesModal } from './components/BranchesModal';
import { PurchaseOrdersModal } from './components/PurchaseOrdersModal';
import { MonthlyClosingModal } from './components/MonthlyClosingModal';
import { SupportModal } from './components/SupportModal';
import { FeedbackModal } from './components/FeedbackModal';
import { StatusPageModal } from './components/StatusPageModal';
import { AboutModal } from './components/AboutModal';
import { TermsModal } from './components/TermsModal';

const LANGUAGE_STORAGE_KEY = 'euroledger_language';

function loadInitialLanguage(): LanguageCode {
  try {
    const saved = localStorage.getItem(LANGUAGE_STORAGE_KEY);
    if (isValidLanguageCode(saved)) return saved;
  } catch {
    // Ignore storage read error
  }
  return 'fr';
}

function AppShell() {
  const [publicConfig, setPublicConfig] = useState<PublicRuntimeConfig>({
    appMode: 'demo',
    adminConfigured: false,
    stripeConfigured: false,
    ecbRates: { EUR: 1, USD: 1.08, GBP: 0.84, BRL: 6.15 },
    ecbRatesSource: ECB_RATES_METADATA.source,
    ecbRatesDate: ECB_RATES_METADATA.date,
  });

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isDemoSession, setIsDemoSession] = useState<boolean>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('autostart') === '1';
  });

  const [accountantShare, setAccountantShare] = useState<AccountantShare | null>(null);
  const [accountantShareError, setAccountantShareError] = useState<string>('');
  const [accountantLoading, setAccountantLoading] = useState(false);

  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [inventory, setInventory] = useState<InventoryItem[]>([]);
  const [bankTxs, setBankTxs] = useState<BankTransaction[]>([]);
  const [shares, setShares] = useState<AccountantShare[]>([]);

  // Server-verified Admin state (never trusted from demo or client email alone)
  const [adminAuthorized, setAdminAuthorized] = useState(false);
  const [verifiedAdminEmail, setVerifiedAdminEmail] = useState('');
  const [adminCheckNonce, setAdminCheckNonce] = useState(0);
  const [adminUsers, setAdminUsers] = useState<UserProfile[]>([]);
  const [vipKeys, setVipKeys] = useState<VipKey[]>(DEMO_VIP_KEYS);
  const [auditLogs, setAuditLogs] = useState<AuditLog[]>(DEMO_AUDIT_LOGS);

  const [activeTab, setActiveTab] = useState<NavTab>(() =>
    window.location.pathname === '/admin' ? 'admin' : 'dashboard',
  );
  const [displayCurrency, setDisplayCurrency] = useState<CurrencyCode>('EUR');
  const [language, setLanguage] = useState<LanguageCode>(() => loadInitialLanguage());
  const [darkMode, setDarkMode] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hasByokKey, setHasByokKey] = useState(false);
  const [byokConfig, setByokConfig] = useState<ByokConfig>({ provider: 'gemini', apiKey: '' });
  const [pendingInvoiceAction, setPendingInvoiceAction] = useState<'camera' | 'upload' | null>(
    null,
  );
  const [emailVerificationNotice, setEmailVerificationNotice] = useState(false);
  const [verificationFeedback, setVerificationFeedback] = useState('');
  const [redirectAuthError, setRedirectAuthError] = useState('');
  const [demoModified, setDemoModified] = useState(false);

  // Business Extensions & Multi-Sector states
  const [branches, setBranches] = useState<Branch[]>([
    { id: 'branch-lyon-main', name: 'Siège / Lyon Bellecour', city: 'Lyon', isMain: true },
    { id: 'branch-lyon-partdieu', name: 'Succursale Part-Dieu', city: 'Lyon', isMain: false },
  ]);
  const [activeBranchId, setActiveBranchId] = useState<string>('all');
  const [purchaseOrders, setPurchaseOrders] = useState<PurchaseOrder[]>([
    {
      id: 'po-2026-001',
      userId: DEMO_USER_ID,
      orderNumber: 'PO-2026-11-01',
      poNumber: 'PO-2026-11-01',
      vendor: 'Marché Poissonnier de Lyon SAS',
      date: '2026-11-20',
      issueDate: '2026-11-20',
      status: 'approved',
      items: [
        { sku: 'SKU-SALMON-01', description: 'Salmão Fresco Atlântico (Filé)', quantity: 20, unitPrice: 22.0, totalAmount: 440.0, receivedQty: 10 },
      ],
      subtotal: 400.0,
      taxAmount: 40.0,
      totalAmount: 440.0,
      totalAmountEur: 440.0,
      approvalLimitEur: 1000.0,
      currency: 'EUR',
      approvedAt: '2026-11-20T10:00:00Z',
      approvedBy: 'Auto-Aprovado (< €1.000)',
      receipts: [
        { id: 'rcpt-1', receivedAt: '2026-11-21', receivedBy: 'Chef Sushi', items: [{ sku: 'SKU-SALMON-01', quantity: 10 }] },
      ],
    },
  ]);
  const [monthlyClosings, setMonthlyClosings] = useState<MonthlyClosing[]>([]);
  const [customFieldDefinitions, setCustomFieldDefinitions] = useState<CustomFieldDefinition[]>([
    { id: 'cf-order-num', key: 'orderRef', label: 'Nº Pedido Externo', target: 'invoice', type: 'text', required: false },
    { id: 'cf-table-no', key: 'tableNo', label: 'Mesa / Canal', target: 'invoice', type: 'text', required: false },
  ]);

  // Modals state
  const [isCsvImportOpen, setIsCsvImportOpen] = useState(false);
  const [isCashFlowOpen, setIsCashFlowOpen] = useState(false);
  const [isBranchesOpen, setIsBranchesOpen] = useState(false);
  const [isPoOpen, setIsPoOpen] = useState(false);
  const [isClosingOpen, setIsClosingOpen] = useState(false);
  const [isSupportOpen, setIsSupportOpen] = useState(false);
  const [isFeedbackOpen, setIsFeedbackOpen] = useState(false);
  const [isStatusOpen, setIsStatusOpen] = useState(false);
  const [isAboutOpen, setIsAboutOpen] = useState(false);
  const [isTermsOpen, setIsTermsOpen] = useState(false);

  const isOwner = React.useMemo(() => {
    return !isDemoSession && isVerifiedOwner({
      uid: firebaseUser?.uid,
      email: firebaseUser?.email,
      emailVerified: firebaseUser?.emailVerified === true,
    });
  }, [firebaseUser, isDemoSession]);

  const handleUpdateCompanySettings = async (settings: Partial<UserProfile>) => {
    if (!isDemoSession && profile) {
      await updateUserPreferences(profile.uid, settings);
    }
    setProfile((prev) => (prev ? { ...prev, ...settings } : prev));
  };

  const handleLoadPresetFixtures = (presetKey: 'restaurant' | 'retail' | 'services' | 'construction') => {
    if (presetKey === 'restaurant') {
      resetDemoScenario();
      if (profile) setProfile({ ...profile, companySegment: 'restaurant' });
      return;
    }
    const uid = profile?.uid || DEMO_USER_ID;
    if (presetKey === 'retail') {
      const fixtures = createRetailDemoFixtures(uid);
      setInvoices(fixtures.invoices);
      setInventory(fixtures.inventory);
      setBankTxs(fixtures.bankTransactions);
      if (profile) setProfile({ ...profile, companySegment: 'retail' });
    } else if (presetKey === 'services') {
      const fixtures = createServicesDemoFixtures(uid);
      setInvoices(fixtures.invoices);
      setInventory(fixtures.inventory);
      setBankTxs(fixtures.bankTransactions);
      if (profile) setProfile({ ...profile, companySegment: 'services' });
    } else if (presetKey === 'construction') {
      const fixtures = createConstructionDemoFixtures(uid);
      setInvoices(fixtures.invoices);
      setInventory(fixtures.inventory);
      setBankTxs(fixtures.bankTransactions);
      if (profile) setProfile({ ...profile, companySegment: 'construction' });
    }
  };

  const resetAuthenticatedAppState = () => {
    clearEncryptedByokKey();
    setHasByokKey(false);
    setByokConfig({ provider: 'gemini', apiKey: '' });
    setPendingInvoiceAction(null);
    setProfile(null);
    setInvoices([]);
    setInventory([]);
    setBankTxs([]);
    setShares([]);
    setAdminAuthorized(false);
    setVerifiedAdminEmail('');
    setAdminUsers([]);
    setVipKeys(DEMO_VIP_KEYS);
    setAuditLogs(DEMO_AUDIT_LOGS);
    setEmailVerificationNotice(false);
    setVerificationFeedback('');
    setDemoModified(false);
    setActiveTab('dashboard');
    if (window.location.pathname === '/admin') {
      window.history.replaceState({}, '', '/');
    }
  };

  const resetDemoScenario = () => {
    const demoProf = createDemoProfile();
    setProfile(demoProf);
    setDisplayCurrency('EUR');
    setInvoices(createDemoInvoices());
    setInventory(createDemoInventory());
    setBankTxs(createDemoBankTransactions());
    setShares([]);
    setAdminUsers([demoProf]);
    setVipKeys(DEMO_VIP_KEYS);
    setAuditLogs(DEMO_AUDIT_LOGS);
    setDemoModified(false);
  };

  const t = getTranslations(language);

  const handleChangeLanguage = (nextLang: LanguageCode) => {
    setLanguage(nextLang);
    try {
      localStorage.setItem(LANGUAGE_STORAGE_KEY, nextLang);
    } catch {
      // Ignore storage write error
    }
    document.documentElement.lang = nextLang;
    auth.languageCode = nextLang;
  };

  useEffect(() => {
    document.documentElement.lang = language;
    auth.languageCode = language;
  }, [language]);

  // Toggle dark class on <html>
  useEffect(() => {
    document.documentElement.classList.toggle('dark', darkMode);
  }, [darkMode]);

  // Fetch public server config + test Firestore connection + load BYOK state
  useEffect(() => {
    testFirestoreConnection();
    fetch('/api/config/public')
      .then((r) => (r.ok ? r.json() : null))
      .then((cfg: PublicRuntimeConfig | null) => {
        if (cfg) setPublicConfig(cfg);
      })
      .catch(() => {});
    loadEncryptedByokConfig().then((cfg) => {
      setByokConfig(cfg);
      setHasByokKey(Boolean(cfg.apiKey));
    });
  }, []);

  // Check for Read-Only Accountant Token in URL
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const token = params.get('accountantToken');
    if (!token) return;

    setAccountantLoading(true);
    setAccountantShareError('');
    if (token.startsWith('demo-share-')) {
      setAccountantShare({
        id: token,
        ownerId: 'demo',
        ownerLabel: 'Sakura Sushi Lyon SAS (Demo)',
        active: true,
        expiresAt: new Date(Date.now() + 30 * 86400000).toISOString(),
        ledgerJson: JSON.stringify(createDemoInvoices()),
      });
      setAccountantLoading(false);
      return;
    }

    getAccountantShareByToken(token)
      .then((share) => {
        if (isAccountantShareValid(share)) {
          setAccountantShare(share);
        } else {
          setAccountantShareError('expired');
        }
      })
      .catch(() => {
        setAccountantShareError('invalid');
      })
      .finally(() => setAccountantLoading(false));
  }, []);

  // Process Google Sign-In / Workspace redirect fallback result once on startup
  useEffect(() => {
    consumeGoogleRedirectResult().catch((err) => {
      const currentT = getTranslations(loadInitialLanguage());
      setRedirectAuthError(
        localizeFirebaseAuthError(err, currentT, currentT.errGoogleAuthFailed),
      );
    });
  }, []);

  // Subscribe Firebase Auth
  useEffect(() => {
    const unsub = subscribeAuth(async (user) => {
      setFirebaseUser(user);
      if (user) {
        setRedirectAuthError('');
        setIsDemoSession(false);
        if (!user.emailVerified) {
          setEmailVerificationNotice(true);
          setAuthReady(true);
          return;
        }
        setEmailVerificationNotice(false);
        try {
          const prof = await ensureUserProfile(user, language);
          setProfile(prof);
          setDisplayCurrency(prof.preferredCurrency);
          try {
            if (!localStorage.getItem(LANGUAGE_STORAGE_KEY) && isValidLanguageCode(prof.preferredLanguage)) {
              handleChangeLanguage(prof.preferredLanguage);
            }
          } catch {
            // Ignore storage check error
          }

          const [invs, invItems, txs, ownerShares] = await Promise.all([
            listUserInvoices(user.uid),
            listUserInventory(user.uid),
            listUserBankTransactions(user.uid),
            listOwnerAccountantShares(user.uid),
          ]);
          setInvoices(invs);
          setInventory(invItems);
          setBankTxs(txs);
          setShares(ownerShares);
        } catch (err) {
          console.error('Erro ao carregar dados do utilizador:', err);
        }
      } else {
        const isAuto = new URLSearchParams(window.location.search).get('autostart') === '1';
        if (!isAuto) {
          setIsDemoSession(false);
          resetAuthenticatedAppState();
        }
      }
      setAuthReady(true);
    });
    return () => unsub();
  }, []);

  // Load Demo Data when Demo Session active
  useEffect(() => {
    if (isDemoSession && !firebaseUser) {
      resetDemoScenario();
    }
  }, [isDemoSession, firebaseUser]);

  // Verify Admin claim + ADMIN_EMAIL both in ID token claims and via /api/admin/session
  useEffect(() => {
    let cancelled = false;
    async function verifyAdmin() {
      if (!firebaseUser || isDemoSession || !firebaseUser.emailVerified) {
        if (!cancelled) {
          setAdminAuthorized(false);
          setVerifiedAdminEmail('');
        }
        return;
      }
      try {
        const tokenResult = await firebaseUser.getIdTokenResult(
          activeTab === 'admin' || adminCheckNonce > 0,
        );
        if (tokenResult.claims?.admin !== true) {
          if (!cancelled) {
            setAdminAuthorized(false);
            setVerifiedAdminEmail('');
          }
          return;
        }
        const resp = await fetch('/api/admin/session', {
          headers: { Authorization: `Bearer ${tokenResult.token}` },
        });
        if (!resp.ok) {
          if (!cancelled) {
            setAdminAuthorized(false);
            setVerifiedAdminEmail('');
          }
          return;
        }
        const sessionData = (await resp.json()) as { authorized?: boolean; email?: string };
        const allowed =
          Boolean(sessionData.authorized) &&
          canDisplayAdminUi({
            isDemoSession,
            emailVerified: firebaseUser.emailVerified,
            email: firebaseUser.email,
            claims: tokenResult.claims,
            serverAuthorized: Boolean(sessionData.authorized),
            configuredAdminEmail: sessionData.email || '',
          });
        if (!cancelled) {
          setAdminAuthorized(allowed);
          setVerifiedAdminEmail(allowed ? sessionData.email || '' : '');
        }
      } catch {
        if (!cancelled) {
          setAdminAuthorized(false);
          setVerifiedAdminEmail('');
        }
      }
    }
    verifyAdmin();
    return () => {
      cancelled = true;
    };
  }, [firebaseUser, isDemoSession, activeTab, adminCheckNonce]);

  const isPrimaryAdmin = adminAuthorized && !isDemoSession;

  // Load Admin metadata exclusively via protected server endpoint /api/admin/metadata
  useEffect(() => {
    if (activeTab === 'admin' && firebaseUser && isPrimaryAdmin) {
      firebaseUser
        .getIdToken()
        .then((idToken) =>
          fetch('/api/admin/metadata', {
            headers: { Authorization: `Bearer ${idToken}` },
          }),
        )
        .then((r) => (r.ok ? r.json() : null))
        .then((data: { users?: UserProfile[]; vipKeys?: VipKey[]; auditLogs?: AuditLog[] } | null) => {
          if (!data) return;
          if (data.users) setAdminUsers(data.users);
          if (data.vipKeys) setVipKeys(data.vipKeys);
          if (data.auditLogs) setAuditLogs(data.auditLogs);
        })
        .catch(() => {});
    }
  }, [activeTab, firebaseUser, isPrimaryAdmin]);

  // Accountant Read-Only Mode screen
  if (accountantLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500">
        {t.loadingAccountantPortal}
      </div>
    );
  }
  if (accountantShareError) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {t.accountantUnavailableTitle}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {accountantShareError === 'expired'
              ? t.accountantExpiredOrRevoked
              : t.accountantInvalidInvite}
          </p>
          <button
            type="button"
            onClick={() => {
              window.history.replaceState({}, '', '/');
              setAccountantShareError('');
            }}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg"
          >
            {t.backToLogin}
          </button>
        </div>
      </div>
    );
  }
  if (accountantShare) {
    const parsedInvoices = JSON.parse(accountantShare.ledgerJson || '[]') as Invoice[];
    return (
      <AccountantPortalView
        ownerLabel={accountantShare.ownerLabel}
        invoices={parsedInvoices}
        language={language}
        onExitPortal={() => {
          window.history.replaceState({}, '', '/');
          setAccountantShare(null);
        }}
      />
    );
  }

  // Waiting for initial Auth state
  if (!authReady) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 text-sm text-slate-500">
        {t.initializingApp}
      </div>
    );
  }

  // Unverified Email/Password holding state
  if (firebaseUser && emailVerificationNotice && !isDemoSession) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 dark:bg-slate-950 p-6">
        <div className="max-w-md w-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 space-y-4">
          <h1 className="font-display text-xl font-bold text-slate-900 dark:text-white">
            {t.verifyEmailTitle}
          </h1>
          <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
            {t.verifyEmailBodyPrefix}{' '}
            <strong>{firebaseUser.email}</strong>. {t.verifyEmailBodySuffix}
          </p>
          {verificationFeedback && (
            <p className="text-xs font-medium text-indigo-700 dark:text-indigo-300">
              {verificationFeedback}
            </p>
          )}
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={async () => {
                setVerificationFeedback('');
                await firebaseUser.reload();
                if (auth.currentUser?.emailVerified) {
                  setEmailVerificationNotice(false);
                  window.location.reload();
                } else {
                  setVerificationFeedback(t.verifyEmailStillPendingMsg);
                }
              }}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg"
            >
              {t.verifyEmailCheckBtn}
            </button>
            <button
              type="button"
              onClick={async () => {
                await resendVerificationEmail(firebaseUser, language);
                setVerificationFeedback(t.verifyEmailResentMsg);
              }}
              className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              {t.verifyEmailResendBtn}
            </button>
            <button
              type="button"
              onClick={() => logoutAccount()}
              className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              {t.signOutBtn}
            </button>
          </div>
        </div>
      </div>
    );
  }

  // Auth Screen if not signed in and not in Demo mode
  if (!profile) {
    return (
      <AuthView
        appMode={publicConfig.appMode}
        language={language}
        initialAuthError={redirectAuthError}
        onLanguageChange={handleChangeLanguage}
        onEnterDemo={() => setIsDemoSession(true)}
        onGoogleAuthenticated={() => {
          setRedirectAuthError('');
        }}
      />
    );
  }

  const isAdminOrOwner = isOwner || isPrimaryAdmin;
  const quotaStatus = checkQuotaEligibility(
    profile,
    getCurrentYearMonth(),
    new Date().toISOString(),
    hasByokKey,
    publicConfig.appMode === 'production',
    isAdminOrOwner,
  );

  // Handlers
  const handleRunAiExtraction = async (payload: {
    base64Data?: string;
    mimeType?: string;
    textContent?: string;
    filename: string;
    fileHash: string;
    source: 'upload' | 'camera' | 'email';
  }): Promise<Partial<Invoice> & { lineItems?: InvoiceLineItem[] }> => {
    if (isDemoSession) {
      // Deterministic realistic extraction preview in Demo Sandbox (zero unauthenticated API call)
      await new Promise((r) => setTimeout(r, 450));
      setProfile((prev) =>
        prev ? { ...prev, monthlyInvoicesUsed: prev.monthlyInvoicesUsed + 1 } : prev,
      );
      return {
        vendor: payload.filename.replace(/\.[^.]+$/, '') || 'Fournisseur Européen SAS',
        invoiceNumber: `FA-${new Date().getFullYear()}-${Math.floor(1000 + Math.random() * 8999)}`,
        issueDate: new Date().toISOString().slice(0, 10),
        type: 'expense',
        category: 'Serviços & Operações',
        currency: 'EUR',
        subtotal: 120,
        taxRate: 20,
        taxAmount: 24,
        totalAmount: 144,
        lineItems: [{ description: 'Serviço Digital EU', quantity: 1, unitPrice: 120 }],
      };
    }

    const idToken = await auth.currentUser?.getIdToken();
    if (!idToken) throw new Error('Sessão expirada. Inicie sessão novamente.');

    const shouldSendByok =
      !isAdminOrOwner &&
      profile.plan === 'free' &&
      profile.stripeStatus !== 'vip_override';
    const byokCfg = shouldSendByok
      ? await loadEncryptedByokConfig()
      : { provider: 'gemini' as const, apiKey: '' };
    const byokKey = byokCfg.apiKey.trim();
    const normalizedPayload = {
      ...payload,
      mimeType: payload.mimeType
        ? normalizeInvoiceMimeType(payload.mimeType, payload.filename)
        : undefined,
    };
    const resp = await fetch('/api/ai/extract-invoice', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
        ...(byokKey
          ? {
              'X-User-Ai-Provider': byokCfg.provider,
              'X-User-Ai-Key': byokKey,
              ...(byokCfg.model ? { 'X-User-Ai-Model': byokCfg.model } : {}),
              ...(byokCfg.endpoint ? { 'X-User-Ai-Endpoint': byokCfg.endpoint } : {}),
              ...(byokCfg.provider === 'gemini' ? { 'X-User-Gemini-Key': byokKey } : {}),
            }
          : {}),
      },
      body: JSON.stringify(normalizedPayload),
    });

    const data = (await resp.json()) as {
      extracted?: Partial<Invoice> & { lineItems?: InvoiceLineItem[] };
      slotNumber?: number;
      usageMonth?: string;
      error?: string;
    };
    if (!resp.ok || !data.extracted) {
      throw new Error(data.error || 'Erro ao extrair dados com Gemini AI.');
    }

    // Server /api/ai/extract-invoice already atomically reserved & incremented quota in Firestore
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            monthlyInvoicesUsed:
              typeof data.slotNumber === 'number'
                ? data.slotNumber
                : prev.monthlyInvoicesUsed + 1,
            usageMonth: data.usageMonth || getCurrentYearMonth(),
          }
        : prev,
    );
    await writeAuditLog(
      profile.uid,
      'ai_invoice_extracted',
      profile.plan,
      `OCR (${payload.source}) · 1 documento`,
    );
    return data.extracted;
  };

  const handleSaveInvoice = async (inv: Invoice, lineItems?: InvoiceLineItem[]) => {
    const enriched: Invoice = { ...inv, userId: profile.uid };
    if (!isDemoSession) {
      await saveUserInvoice(profile.uid, enriched);
    }
    setInvoices((prev) => [enriched, ...prev]);

    if (lineItems && lineItems.length > 0) {
      const updatedInv = applyInvoiceToInventory(enriched.type, lineItems, inventory);
      for (let i = 0; i < updatedInv.length; i++) {
        if (updatedInv[i].quantity !== inventory[i].quantity && !isDemoSession) {
          await updateUserInventoryQuantity(profile.uid, updatedInv[i].id, updatedInv[i].quantity);
        }
      }
      setInventory(updatedInv);
    }
  };

  const handleUpdateInvoiceStatus = async (id: string, status: Invoice['status']) => {
    if (!isDemoSession) {
      await updateUserInvoiceStatus(profile.uid, id, status);
    }
    setInvoices((prev) => prev.map((inv) => (inv.id === id ? { ...inv, status } : inv)));
  };

  const handleDeleteInvoice = async (id: string) => {
    await deleteInvoiceAttachment(id);
    if (!isDemoSession) {
      await deleteUserInvoice(profile.uid, id);
    }
    setInvoices((prev) => prev.filter((inv) => inv.id !== id));
  };

  const handleSaveInventoryItem = async (item: InventoryItem) => {
    const enriched = { ...item, userId: profile.uid };
    if (!isDemoSession) {
      await saveUserInventoryItem(profile.uid, enriched);
    }
    setInventory((prev) => [enriched, ...prev]);
  };

  const handleUpdateInventoryQty = async (id: string, qty: number) => {
    if (!isDemoSession) {
      await updateUserInventoryQuantity(profile.uid, id, qty);
    }
    setInventory((prev) => prev.map((i) => (i.id === id ? { ...i, quantity: qty } : i)));
  };

  const handleDeleteInventoryItem = async (id: string) => {
    if (!isDemoSession) {
      await deleteUserInventoryItem(profile.uid, id);
    }
    setInventory((prev) => prev.filter((i) => i.id !== id));
  };

  const handleImportBankTransactions = async (rows: BankTransaction[]) => {
    const enriched = rows.map((r) => ({ ...r, userId: profile.uid }));
    if (!isDemoSession) {
      for (const tx of enriched) {
        await saveUserBankTransaction(profile.uid, tx);
      }
    }
    setBankTxs((prev) => [...enriched, ...prev]);
  };

  const handleUpdateBankMatch = async (
    txId: string,
    reconciled: boolean,
    invoiceId?: string,
  ) => {
    if (!isDemoSession) {
      await updateBankTransactionMatch(profile.uid, txId, reconciled, invoiceId);
    }
    const matchedTx = bankTxs.find((t) => t.id === txId);
    setBankTxs((prev) =>
      prev.map((t) =>
        t.id === txId ? { ...t, reconciled, matchedInvoiceId: invoiceId } : t,
      ),
    );
    if (reconciled && invoiceId) {
      const targetInv = invoices.find((inv) => inv.id === invoiceId);
      if (targetInv && targetInv.status !== 'reconciled') {
        if (!isDemoSession) {
          await updateUserInvoiceStatus(profile.uid, invoiceId, 'reconciled');
        }
        setInvoices((prev) =>
          prev.map((inv) =>
            inv.id === invoiceId
              ? {
                  ...inv,
                  status: 'reconciled',
                  paidAt: inv.paidAt || matchedTx?.date,
                }
              : inv,
          ),
        );
      }
    }
  };

  const handleApplyDemoPurchase = (sim: PurchaseSimulationResult, markPaid: boolean) => {
    if (!isDemoSession || !profile) return;
    const res = applySimulatedPurchaseToDemoState({
      simulation: sim,
      inventory,
      userId: profile.uid,
      dateIso: `${DEMO_REFERENCE_MONTH}-17`,
      markPaid,
    });
    setInventory(res.nextInventory);
    setInvoices((prev) => [res.nextInvoice, ...prev]);
    if (res.nextBankTransaction) {
      setBankTxs((prev) => [res.nextBankTransaction!, ...prev]);
    }
    setDemoModified(true);
  };

  const handleApplyDemoSale = (sim: SaleSimulationResult, markPaid: boolean) => {
    if (!isDemoSession || !profile) return;
    const res = applySimulatedSaleToDemoState({
      simulation: sim,
      inventory,
      userId: profile.uid,
      dateIso: `${DEMO_REFERENCE_MONTH}-17`,
      markPaid,
    });
    setInventory(res.nextInventory);
    setInvoices((prev) => [res.nextInvoice, ...prev]);
    if (res.nextBankTransaction) {
      setBankTxs((prev) => [res.nextBankTransaction!, ...prev]);
    }
    setDemoModified(true);
  };

  const handleSelectPlanCheckout = async (planId: Exclude<PlanId, 'free'>) => {
    if (isDemoSession) {
      setProfile((prev) =>
        prev ? { ...prev, plan: planId, stripeStatus: 'active' } : prev,
      );
      return;
    }

    const idToken = await auth.currentUser?.getIdToken();
    const resp = await fetch('/api/billing/create-checkout-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ planId }),
    });
    const data = (await resp.json()) as { url?: string; simulated?: boolean; error?: string };
    if (!resp.ok) throw new Error(data.error || 'Erro ao criar sessão Stripe.');

    if (data.url) {
      window.location.assign(data.url);
      return;
    }
    if (data.simulated && isPrimaryAdmin && firebaseUser) {
      const token = await firebaseUser.getIdToken();
      await fetch(`/api/admin/users/${encodeURIComponent(profile.uid)}/plan`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ plan: planId, stripeStatus: 'active' }),
      });
      setProfile((prev) => (prev ? { ...prev, plan: planId, stripeStatus: 'active' } : prev));
    }
  };

  const handleOpenCustomerPortal = async (): Promise<CustomerPortalResult> => {
    if (isDemoSession) {
      return {
        opened: false,
        simulated: true,
        requiresSubscription: true,
        message: t.stripePortalNoCustomerDesc,
      };
    }
    const idToken = await auth.currentUser?.getIdToken();
    const resp = await fetch('/api/billing/create-portal-session', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${idToken}`,
      },
      body: JSON.stringify({ stripeCustomerId: profile.stripeCustomerId }),
    });
    const data = (await resp.json().catch(() => ({}))) as {
      url?: string;
      simulated?: boolean;
      requiresSubscription?: boolean;
      error?: string;
      message?: string;
    };
    if (resp.ok && data.url) {
      window.location.assign(data.url);
      return { opened: true };
    }
    return {
      opened: false,
      simulated: Boolean(data.simulated),
      requiresSubscription: data.requiresSubscription ?? !profile.stripeCustomerId,
      message: data.message || data.error || t.stripePortalNoCustomerDesc,
    };
  };

  const handleRedeemVipKey = async (code: string) => {
    if (isDemoSession) {
      const found = vipKeys.find((k) => k.code === code && k.active);
      if (!found) throw new Error('Chave VIP inválida ou revogada.');
      const exp = new Date(Date.now() + found.daysValid * 86400000).toISOString();
      setProfile((prev) =>
        prev
          ? {
              ...prev,
              vipCode: found.code,
              vipExpiresAt: exp,
              vipQuotaLimit: found.maxQuota,
              stripeStatus: 'vip_override',
            }
          : prev,
      );
      setAdminUsers((prev) =>
        prev.map((u) =>
          u.uid === profile.uid
            ? { ...u, vipCode: found.code, vipExpiresAt: exp, vipQuotaLimit: found.maxQuota, stripeStatus: 'vip_override' }
            : u,
        ),
      );
      return;
    }
    const res = await redeemVipKeyInFirestore(profile.uid, code, profile.plan);
    setProfile((prev) =>
      prev
        ? {
            ...prev,
            vipCode: res.vipCode,
            vipExpiresAt: res.vipExpiresAt,
            vipQuotaLimit: res.vipQuotaLimit,
            stripeStatus: 'vip_override',
          }
        : prev,
    );
  };

  const handleCreateAccountantShare = async (
    accountantEmail?: string,
    expiresDays = 30,
  ): Promise<string> => {
    const token = isDemoSession
      ? `demo-share-${Date.now()}`
      : `share_${crypto.randomUUID().replace(/-/g, '')}`;
    const safeDays = Math.max(1, Math.min(365, expiresDays || 30));
    const expiresAt = new Date(Date.now() + safeDays * 86400000).toISOString();
    const newShare: AccountantShare = {
      id: token,
      ownerId: profile.uid,
      ownerLabel: profile.displayName,
      accountantEmail,
      active: true,
      expiresAt,
      ledgerJson: JSON.stringify(invoices),
    };
    if (!isDemoSession) {
      await createAccountantShare(newShare);
    }
    setShares((prev) => [newShare, ...prev]);
    return token;
  };

  return (
    <div className="min-h-screen flex bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100">
      <SidebarNav
        activeTab={activeTab}
        onSelectTab={(tab) => {
          setActiveTab(tab);
          if (tab === 'admin') window.history.replaceState({}, '', '/admin');
          else if (window.location.pathname === '/admin') window.history.replaceState({}, '', '/');
        }}
        profile={profile}
        isAdmin={isPrimaryAdmin}
        isDemoSession={isDemoSession}
        language={language}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={() => setMobileMenuOpen(false)}
        onLogout={async () => {
          if (isDemoSession) {
            const nextParams = new URLSearchParams(window.location.search);
            nextParams.delete('autostart');
            const qs = nextParams.toString();
            window.history.replaceState({}, '', qs ? `/?${qs}` : '/');
            setIsDemoSession(false);
            resetAuthenticatedAppState();
          } else {
            await logoutAccount();
            resetAuthenticatedAppState();
          }
        }}
      />

      <div className="flex-1 flex flex-col min-w-0">
        <TopHeader
          appMode={publicConfig.appMode}
          isDemoSession={isDemoSession}
          activeTab={activeTab}
          displayCurrency={displayCurrency}
          onCurrencyChange={async (c) => {
            setDisplayCurrency(c);
            if (!isDemoSession) {
              await updateUserPreferences(profile.uid, { preferredCurrency: c });
            }
          }}
          language={language}
          onLanguageChange={async (lang) => {
            handleChangeLanguage(lang);
            if (!isDemoSession) {
              await updateUserPreferences(profile.uid, { preferredLanguage: lang });
            }
          }}
          darkMode={darkMode}
          onToggleDark={() => setDarkMode((d) => !d)}
          onOpenMobileMenu={() => setMobileMenuOpen(true)}
          onNewInvoiceClick={() => setActiveTab('invoices')}
        />

        <main className="flex-1 p-4 lg:p-8 max-w-[1400px] w-full mx-auto">
          {activeTab === 'dashboard' && (
            <DashboardView
              invoices={invoices}
              inventory={inventory}
              bankTransactions={bankTxs}
              displayCurrency={displayCurrency}
              language={language}
              isDemoSession={isDemoSession}
              demoModified={demoModified}
              onResetDemoScenario={resetDemoScenario}
              ecbRates={publicConfig.ecbRates}
              ecbRatesSource={publicConfig.ecbRatesSource}
              ecbRatesDate={publicConfig.ecbRatesDate}
              onNavigateTab={(tab) => setActiveTab(tab)}
              onOpenCashFlowForecast={() => setIsCashFlowOpen(true)}
              onQuickInvoiceAction={(act) => {
                setPendingInvoiceAction(act);
                setActiveTab('invoices');
              }}
              onOpenEmailSync={() => setActiveTab('emails')}
            />
          )}

          {activeTab === 'invoices' && (
            <InvoicesView
              invoices={invoices}
              displayCurrency={displayCurrency}
              language={language}
              quotaAllowed={quotaStatus.allowed}
              quotaReason={quotaStatus.reason}
              pendingAction={pendingInvoiceAction}
              onClearPendingAction={() => setPendingInvoiceAction(null)}
              onSaveInvoice={handleSaveInvoice}
              onUpdateStatus={handleUpdateInvoiceStatus}
              onDeleteInvoice={handleDeleteInvoice}
              onRunAiExtraction={handleRunAiExtraction}
              branches={branches}
              activeBranchId={activeBranchId}
              onSelectBranch={(id) => setActiveBranchId(id)}
              customFieldDefinitions={customFieldDefinitions}
              onOpenCsvImport={() => setIsCsvImportOpen(true)}
              onOpenEmailSync={() => setActiveTab('emails')}
              onOpenCashFlowForecast={() => setIsCashFlowOpen(true)}
              onOpenPurchaseOrders={() => setIsPoOpen(true)}
              onOpenMonthlyClosing={() => setIsClosingOpen(true)}
              enabledModules={profile.enabledModules}
            />
          )}

          {activeTab === 'emails' && (
            <EmailScannerView
              key={profile.uid}
              userUid={profile.uid}
              appMode={publicConfig.appMode}
              isDemoSession={isDemoSession}
              language={language}
              outlookClientId={publicConfig.outlookClientId}
              existingInvoices={invoices}
              quotaAllowed={quotaStatus.allowed}
              quotaReason={quotaStatus.reason}
              quotaMode={quotaStatus.mode}
              quotaUsed={quotaStatus.used}
              quotaLimit={quotaStatus.limit}
              profilePlan={profile.plan}
              stripeStatus={profile.stripeStatus}
              isOwner={isAdminOrOwner}
              hasByokKey={hasByokKey}
              onOpenBilling={() => setActiveTab('billing')}
              onRunAiExtraction={handleRunAiExtraction}
              onSaveInvoice={handleSaveInvoice}
            />
          )}

          {activeTab === 'inventory' && (
            <InventoryView
              items={inventory}
              invoices={invoices}
              bankTransactions={bankTxs}
              displayCurrency={displayCurrency}
              language={language}
              isDemoSession={isDemoSession}
              demoModified={demoModified}
              ecbRates={publicConfig.ecbRates}
              ecbRatesSource={publicConfig.ecbRatesSource}
              ecbRatesDate={publicConfig.ecbRatesDate}
              onSaveItem={handleSaveInventoryItem}
              onUpdateQuantity={handleUpdateInventoryQty}
              onDeleteItem={handleDeleteInventoryItem}
              onApplyDemoPurchase={handleApplyDemoPurchase}
              onApplyDemoSale={handleApplyDemoSale}
              onResetDemoScenario={resetDemoScenario}
            />
          )}

          {activeTab === 'reconcile' && (
            <BankReconciliationView
              transactions={bankTxs}
              invoices={invoices}
              displayCurrency={displayCurrency}
              language={language}
              isDemoSession={isDemoSession}
              onImportTransactions={handleImportBankTransactions}
              onUpdateMatch={handleUpdateBankMatch}
            />
          )}

          {activeTab === 'billing' && (
            <BillingPlansView
              appMode={publicConfig.appMode}
              language={language}
              profile={profile}
              hasByokKey={hasByokKey}
              byokConfig={byokConfig}
              isOwner={isAdminOrOwner}
              onSaveByokConfig={async (cfg) => {
                await saveEncryptedByokConfig(cfg);
                setByokConfig(cfg);
                setHasByokKey(Boolean(cfg.apiKey.trim()));
              }}
              onSelectPlanCheckout={handleSelectPlanCheckout}
              onOpenCustomerPortal={handleOpenCustomerPortal}
              onUpdateGoldCap={async (cap) => {
                if (!isDemoSession) {
                  await updateUserPreferences(profile.uid, { goldOverageCapEur: cap });
                }
                setProfile((prev) => (prev ? { ...prev, goldOverageCapEur: cap } : prev));
              }}
              onRedeemVipKey={handleRedeemVipKey}
            />
          )}

          {activeTab === 'settings' && (
            <SettingsGdprView
              profile={profile}
              invoices={invoices}
              inventory={inventory}
              shares={shares}
              language={language}
              onLanguageChange={async (lang) => {
                handleChangeLanguage(lang);
                if (!isDemoSession) {
                  await updateUserPreferences(profile.uid, { preferredLanguage: lang });
                }
              }}
              onCreateAccountantShare={handleCreateAccountantShare}
              onRevokeShare={async (token) => {
                if (!isDemoSession) {
                  await revokeAccountantShare(token);
                }
                setShares((prev) => prev.filter((s) => s.id !== token));
              }}
              onDeleteAllAccountData={async () => {
                clearEncryptedByokKey();
                await clearAllInvoiceAttachments();
                if (isDemoSession) {
                  setInvoices([]);
                  setInventory([]);
                  setBankTxs([]);
                  setShares([]);
                  setIsDemoSession(false);
                  setProfile(null);
                } else if (firebaseUser) {
                  await permanentlyDeleteUserAccountAndData(firebaseUser);
                }
              }}
              onUpdateCompanySettings={handleUpdateCompanySettings}
              onLoadPresetFixtures={isDemoSession ? handleLoadPresetFixtures : undefined}
              onOpenBranches={() => setIsBranchesOpen(true)}
              onOpenCashFlowForecast={() => setIsCashFlowOpen(true)}
              onOpenPurchaseOrders={() => setIsPoOpen(true)}
              onOpenMonthlyClosing={() => setIsClosingOpen(true)}
            />
          )}

          {activeTab === 'admin' && !isPrimaryAdmin && (
            <div className="max-w-lg mx-auto mt-12 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-8 space-y-4 text-center">
              <h2 className="font-display text-lg font-bold text-slate-900 dark:text-white">
                403 · {t.adminAccessDeniedTitle}
              </h2>
              <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                {t.adminAccessDeniedDesc}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab('dashboard');
                    window.history.replaceState({}, '', '/');
                  }}
                  className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg"
                >
                  {t.backToDashboardBtn}
                </button>
                {firebaseUser && !isDemoSession && (
                  <button
                    type="button"
                    onClick={() => setAdminCheckNonce((n) => n + 1)}
                    className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {t.revalidateTokenBtn}
                  </button>
                )}
              </div>
            </div>
          )}

          {activeTab === 'admin' && isPrimaryAdmin && (
            <AdminView
              adminEmail={verifiedAdminEmail || profile.email}
              language={language}
              usersMetadata={adminUsers}
              vipKeys={vipKeys}
              auditLogs={auditLogs}
              isOwner={isOwner}
              onCreateVipKey={async (vip) => {
                const token = await firebaseUser?.getIdToken();
                if (!token) throw new Error('Token expirado.');
                const resp = await fetch('/api/admin/vip-keys', {
                  method: 'POST',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify(vip),
                });
                if (!resp.ok) {
                  const err = (await resp.json()) as { error?: string };
                  throw new Error(err.error || 'Erro ao criar chave VIP no servidor.');
                }
                setVipKeys((prev) => [vip, ...prev]);
              }}
              onToggleVipKey={async (code, active) => {
                const token = await firebaseUser?.getIdToken();
                if (!token) throw new Error('Token expirado.');
                const resp = await fetch(`/api/admin/vip-keys/${encodeURIComponent(code)}`, {
                  method: 'PATCH',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({ active }),
                });
                if (!resp.ok) {
                  const err = (await resp.json()) as { error?: string };
                  throw new Error(err.error || 'Erro ao atualizar chave VIP no servidor.');
                }
                setVipKeys((prev) =>
                  prev.map((k) => (k.code === code ? { ...k, active } : k)),
                );
              }}
              onUpdateUserPlan={async (uid, plan, status) => {
                const token = await firebaseUser?.getIdToken();
                if (!token) throw new Error('Token expirado.');
                const resp = await fetch(`/api/admin/users/${encodeURIComponent(uid)}/plan`, {
                  method: 'PATCH',
                  headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}`,
                  },
                  body: JSON.stringify({ plan, stripeStatus: status }),
                });
                if (!resp.ok) {
                  const err = (await resp.json()) as { error?: string };
                  throw new Error(err.error || 'Erro ao atualizar plano no servidor.');
                }
                setAdminUsers((prev) =>
                  prev.map((u) => (u.uid === uid ? { ...u, plan, stripeStatus: status } : u)),
                );
                if (profile.uid === uid) {
                  setProfile((prev) =>
                    prev ? { ...prev, plan, stripeStatus: status } : prev,
                  );
                }
              }}
            />
          )}
        </main>

        {/* Global Footer (All 4 Languages) */}
        <footer className="mt-auto border-t border-slate-200 dark:border-slate-800 bg-white/70 dark:bg-slate-900/70 backdrop-blur-xs py-4 px-6 text-xs text-slate-500 dark:text-slate-400">
          <div className="max-w-[1400px] mx-auto flex flex-col sm:flex-row items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="font-semibold text-slate-700 dark:text-slate-300">EuroLedger</span>
              <span>·</span>
              <span>{t.footerRights}</span>
            </div>
            <div className="flex flex-wrap items-center gap-4 text-xs">
              <button
                type="button"
                onClick={() => setIsSupportOpen(true)}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
              >
                {t.footerSupportBtn}
              </button>
              <button
                type="button"
                onClick={() => setIsFeedbackOpen(true)}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
              >
                {t.footerFeedbackBtn}
              </button>
              <button
                type="button"
                onClick={() => setIsStatusOpen(true)}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
              >
                {t.footerStatusBtn}
              </button>
              <button
                type="button"
                onClick={() => setIsAboutOpen(true)}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
              >
                {t.footerAboutBtn}
              </button>
              <button
                type="button"
                onClick={() => setIsTermsOpen(true)}
                className="hover:text-indigo-600 dark:hover:text-indigo-400 font-medium transition-colors"
              >
                {t.footerTermsBtn}
              </button>
            </div>
          </div>
        </footer>
      </div>

      {/* Global Modals */}
      <SupportModal
        isOpen={isSupportOpen}
        onClose={() => setIsSupportOpen(false)}
        language={language}
        userId={profile?.uid || DEMO_USER_ID}
        userEmail={profile?.email || 'demo@euroledger.eu'}
      />

      <FeedbackModal
        isOpen={isFeedbackOpen}
        onClose={() => setIsFeedbackOpen(false)}
        language={language}
        userId={profile?.uid || DEMO_USER_ID}
        userEmail={profile?.email || 'demo@euroledger.eu'}
      />

      <StatusPageModal
        isOpen={isStatusOpen}
        onClose={() => setIsStatusOpen(false)}
        language={language}
      />

      <AboutModal
        isOpen={isAboutOpen}
        onClose={() => setIsAboutOpen(false)}
        language={language}
      />

      <TermsModal
        isOpen={isTermsOpen}
        onClose={() => setIsTermsOpen(false)}
        language={language}
        isOwner={isOwner}
      />

      <CsvImportModal
        isOpen={isCsvImportOpen}
        onClose={() => setIsCsvImportOpen(false)}
        onImport={(imported) => {
          setInvoices((prev) => [...imported, ...prev]);
          setIsCsvImportOpen(false);
        }}
        existingInvoices={invoices}
        userId={profile?.uid || DEMO_USER_ID}
        language={language}
      />

      <CashFlowForecastModal
        isOpen={isCashFlowOpen}
        onClose={() => setIsCashFlowOpen(false)}
        language={language}
        currency={displayCurrency}
        bankTransactions={bankTxs}
        invoices={invoices}
      />

      <BranchesModal
        isOpen={isBranchesOpen}
        onClose={() => setIsBranchesOpen(false)}
        language={language}
        branches={branches}
        inventory={inventory}
        onUpdateInventory={(updated) => setInventory(updated)}
        onAddBranch={(newBranch) => setBranches((prev) => [...prev, newBranch])}
      />

      <PurchaseOrdersModal
        isOpen={isPoOpen}
        onClose={() => setIsPoOpen(false)}
        language={language}
        currency={displayCurrency}
        purchaseOrders={purchaseOrders}
        inventory={inventory}
        approvalLimitEur={profile?.purchaseApprovalLimitEur ?? 1000}
        userEmail={profile?.email || 'demo@euroledger.eu'}
        userId={profile?.uid || DEMO_USER_ID}
        onCreatePO={(po) => setPurchaseOrders((prev) => [po, ...prev])}
        onReceivePO={(poId, received) => {
          setPurchaseOrders((prev) =>
            prev.map((po) => {
              if (po.id !== poId) return po;
              const updatedItems = po.items.map((item) => {
                const rec = received.find((r) => r.sku === item.sku);
                return rec ? { ...item, receivedQty: (item.receivedQty || 0) + rec.quantity } : item;
              });
              const allDone = updatedItems.every((item) => (item.receivedQty || 0) >= item.quantity);
              return {
                ...po,
                items: updatedItems,
                status: allDone ? 'received' : 'partially_received',
              };
            }),
          );
          setInventory((prev) =>
            prev.map((item) => {
              const rec = received.find((r) => r.sku === item.sku);
              return rec ? { ...item, quantity: item.quantity + rec.quantity } : item;
            }),
          );
        }}
        onInvoicePO={(po) => {
          const poNum = po.poNumber || po.orderNumber;
          const amt = po.totalAmountEur ?? po.totalAmount ?? 0;
          const newInv: Invoice = {
            id: `inv-po-${po.id}`,
            userId: profile?.uid || DEMO_USER_ID,
            vendor: po.vendor,
            invoiceNumber: `FAC-${poNum}`,
            issueDate: new Date().toISOString().slice(0, 10),
            type: 'expense',
            category: 'Mercadorias & Compras',
            currency: 'EUR',
            subtotal: Number((amt * 0.8333).toFixed(2)),
            taxRate: 20,
            taxAmount: Number((amt * 0.1667).toFixed(2)),
            totalAmount: amt,
            eurEquivalent: amt,
            sha256Hash: `hash-${po.id}`,
            status: 'pending',
            source: 'manual',
            itemsSummary: `Faturamento referente a PO ${poNum}`,
          };
          setInvoices((prev) => [newInv, ...prev]);
        }}
      />

      <MonthlyClosingModal
        isOpen={isClosingOpen}
        onClose={() => setIsClosingOpen(false)}
        language={language}
        currency={displayCurrency}
        invoices={invoices}
        inventory={inventory}
        closings={monthlyClosings}
        onSaveClosing={(closing) => {
          setMonthlyClosings((prev) => {
            const filtered = prev.filter((c) => c.month !== closing.month);
            return [closing, ...filtered];
          });
        }}
        userEmail={profile?.email || 'demo@euroledger.eu'}
      />

      <OfflineIndicator language={language} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppShell />
    </ErrorBoundary>
  );
}
