import React, { useEffect, useState } from 'react';
import { CreditCard, KeyRound, ShieldCheck, Ticket, X } from 'lucide-react';
import type { AppMode, ByokAiProvider, ByokConfig, LanguageCode, PlanId, UserProfile } from '../types';
import { getTranslations } from '../lib/i18n';
import { checkQuotaEligibility, formatMoney, getCurrentYearMonth, PLAN_CONFIGS } from '../utils/finance';

export interface CustomerPortalResult {
  opened: boolean;
  simulated?: boolean;
  requiresSubscription?: boolean;
  message?: string;
}

interface BillingPlansViewProps {
  appMode: AppMode;
  language: LanguageCode;
  profile: UserProfile;
  hasByokKey: boolean;
  byokConfig?: ByokConfig;
  isOwner?: boolean;
  onSaveByokConfig: (config: ByokConfig) => Promise<void>;
  onSelectPlanCheckout: (planId: Exclude<PlanId, 'free'>) => Promise<void>;
  onOpenCustomerPortal: () => Promise<CustomerPortalResult>;
  onUpdateGoldCap: (capEur: number) => Promise<void>;
  onRedeemVipKey: (code: string) => Promise<void>;
}

const DEFAULT_MODEL_PLACEHOLDERS: Record<ByokAiProvider, string> = {
  gemini: 'gemini-4-hydrogen',
  openai: 'gpt-4o-mini',
  anthropic: 'claude-3-5-sonnet-latest',
  custom: 'gpt-4o-mini',
};

const KEY_PLACEHOLDERS: Record<ByokAiProvider, string> = {
  gemini: 'AIza...',
  openai: 'sk-...',
  anthropic: 'sk-ant-...',
  custom: 'sk-...',
};

export const BillingPlansView: React.FC<BillingPlansViewProps> = ({
  appMode,
  language,
  profile,
  hasByokKey,
  byokConfig,
  isOwner = false,
  onSaveByokConfig,
  onSelectPlanCheckout,
  onOpenCustomerPortal,
  onUpdateGoldCap,
  onRedeemVipKey,
}) => {
  const t = getTranslations(language);
  const [byokProvider, setByokProvider] = useState<ByokAiProvider>(byokConfig?.provider || 'gemini');
  const [byokInput, setByokInput] = useState('');
  const [byokModel, setByokModel] = useState(byokConfig?.model || '');
  const [byokEndpoint, setByokEndpoint] = useState(byokConfig?.endpoint || '');
  const [vipInput, setVipInput] = useState('');
  const [goldCapInput, setGoldCapInput] = useState(
    String(profile.goldOverageCapEur ?? 25),
  );
  const [statusMsg, setStatusMsg] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [portalModal, setPortalModal] = useState<CustomerPortalResult | null>(null);

  useEffect(() => {
    if (byokConfig) {
      setByokProvider(byokConfig.provider);
      setByokModel(byokConfig.model || '');
      setByokEndpoint(byokConfig.endpoint || '');
    }
  }, [byokConfig]);

  const quota = checkQuotaEligibility(
    profile,
    getCurrentYearMonth(),
    new Date().toISOString(),
    hasByokKey,
    appMode === 'production',
    isOwner,
  );

  const handleSaveByok = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    const effectiveKey = byokInput.trim() || byokConfig?.apiKey || '';
    if (!effectiveKey && hasByokKey) {
      await onSaveByokConfig({
        provider: byokProvider,
        apiKey: '',
        model: undefined,
        endpoint: undefined,
      });
      setStatusMsg(t.byokSavedMsg);
      return;
    }
    await onSaveByokConfig({
      provider: byokProvider,
      apiKey: byokInput.trim(),
      model: byokModel.trim() || undefined,
      endpoint: byokProvider === 'custom' ? byokEndpoint.trim() || undefined : undefined,
    });
    setByokInput('');
    setStatusMsg(t.byokSavedMsg);
  };

  const handleRedeemVip = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setStatusMsg('');
    if (!vipInput.trim()) return;
    setLoading(true);
    try {
      const codeUpper = vipInput.trim().toUpperCase();
      await onRedeemVipKey(codeUpper);
      setStatusMsg(`${t.vipActivatedPrefix} ${codeUpper}`);
      setVipInput('');
    } catch (err) {
      setError(err instanceof Error ? err.message : t.vipInvalidErr);
    } finally {
      setLoading(false);
    }
  };

  const handleCheckout = async (planId: Exclude<PlanId, 'free'>) => {
    setError('');
    setStatusMsg('');
    setLoading(true);
    try {
      await onSelectPlanCheckout(planId);
      setStatusMsg(`${t.planUpdatedPrefix} ${PLAN_CONFIGS[planId].name}`);
      setPortalModal(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Stripe error');
    } finally {
      setLoading(false);
    }
  };

  const handlePortalClick = async () => {
    setError('');
    setLoading(true);
    try {
      const res = await onOpenCustomerPortal();
      if (!res.opened) {
        setPortalModal(res);
      }
    } catch (err) {
      setPortalModal({
        opened: false,
        requiresSubscription: !profile.stripeCustomerId,
        message: err instanceof Error ? err.message : t.stripePortalNoCustomerDesc,
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Current Quota Summary */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl min-w-0">
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {appMode === 'demo' && !isOwner
              ? t.subDemoTestStripe
              : `${t.subConfirmedStatusPrefix} ${isOwner ? 'admin_owner' : profile.stripeStatus}`}{' '}
            · {t.regionLabel}
          </p>
          <h2 className="font-display text-xl font-bold text-slate-900 dark:text-white break-words">
            {isOwner
              ? t.adminPlanName
              : `${t.planWord} ${PLAN_CONFIGS[profile.plan].name}${
                  profile.stripeStatus === 'vip_override' && profile.vipCode
                    ? ` + ${t.vipInvitePrefix} (${profile.vipCode})`
                    : ''
                }`}
          </h2>
          {isOwner && (
            <p className="text-xs text-indigo-700 dark:text-indigo-300 font-medium">
              {t.adminPlanDesc}
            </p>
          )}
          <p className="text-xs font-mono text-slate-600 dark:text-slate-300 tabular-nums">
            {t.monthlyAiUsagePrefix} {quota.used}
            {quota.limit > 0 ? ` / ${quota.limit} ${t.invoicesUnit}` : ` ${t.invoicesUnit}`}
            {quota.isOverage ? ` · ${t.estimatedOveragePrefix} ${formatMoney(quota.estimatedOverageEur, 'EUR')}` : ''}
          </p>
          <p className="text-[11px] text-slate-500 dark:text-slate-400">
            {t.stripeTechnicalNote}
          </p>
        </div>

        <button
          type="button"
          disabled={loading}
          onClick={handlePortalClick}
          className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap disabled:opacity-50"
        >
          <CreditCard className="w-4 h-4" aria-hidden="true" />
          <span>{t.stripeCustomerPortalBtn}</span>
        </button>
      </div>

      {error && (
        <div role="alert" className="p-3.5 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300">
          {error}
        </div>
      )}
      {statusMsg && (
        <div role="status" className="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs text-emerald-700 dark:text-emerald-300">
          {statusMsg}
        </div>
      )}

      {/* 4 Euro Plans Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-4 gap-4">
        {(['free', 'pro', 'business', 'gold'] as PlanId[]).map((planId) => {
          const cfg = PLAN_CONFIGS[planId];
          const isCurrent = !isOwner && profile.plan === planId;
          return (
            <div
              key={planId}
              className={`bg-white dark:bg-slate-900 rounded-xl p-5 border flex flex-col justify-between ${
                isCurrent
                  ? 'border-indigo-600 dark:border-indigo-500'
                  : 'border-slate-200 dark:border-slate-800'
              }`}
            >
              <div className="space-y-3">
                <div>
                  <p className="text-xs text-slate-500 dark:text-slate-400">{cfg.audience}</p>
                  <h3 className="font-display text-lg font-bold text-slate-900 dark:text-white mt-0.5">
                    {cfg.name}
                  </h3>
                </div>
                <p className="font-mono text-2xl font-bold text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(cfg.priceEur, 'EUR')}
                  <span className="text-xs font-normal text-slate-500"> {t.perMonthSuffix}</span>
                </p>
                <ul className="space-y-1.5 text-xs text-slate-600 dark:text-slate-300 pt-2 border-t border-slate-100 dark:border-slate-800">
                  <li>
                    {planId === 'free'
                      ? t.freeNativeUnlimitedBullet
                      : `${cfg.monthlyLimit.toLocaleString(language)} ${t.aiInvoicesPerMonthSuffix}`}
                  </li>
                  <li>
                    {planId === 'free'
                      ? t.freeByokBullet
                      : cfg.hardBlocked
                        ? t.hardBlockBullet
                        : t.goldOverageBullet}
                  </li>
                  <li>{t.exportsBullet}</li>
                </ul>
              </div>

              <div className="pt-5">
                {planId === 'free' ? (
                  <span className="block text-center py-2 text-xs font-medium text-slate-500 dark:text-slate-400 border border-slate-200 dark:border-slate-800 rounded-lg">
                    {isCurrent ? t.basePlanActive : t.basePlanLabel}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={loading || isCurrent}
                    onClick={() => handleCheckout(planId)}
                    className={`w-full min-h-[40px] py-2 px-3 text-xs font-semibold rounded-lg transition-colors ${
                      isCurrent
                        ? 'bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800'
                        : 'bg-slate-900 dark:bg-indigo-600 text-white hover:bg-slate-800 dark:hover:bg-indigo-500'
                    }`}
                  >
                    {isCurrent ? t.activePlanBtn : `${t.subscribePlanPrefix} ${cfg.name}`}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Gold Cap + Free Multi-AI BYOK + VIP Key Redemption */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <form
          onSubmit={handleSaveByok}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <KeyRound className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <h3>{t.byokTitle}</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.byokDesc}
          </p>

          <div>
            <label htmlFor="byok-provider" className="block text-[11px] font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t.byokProviderLabel}
            </label>
            <select
              id="byok-provider"
              value={byokProvider}
              onChange={(e) => setByokProvider(e.target.value as ByokAiProvider)}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              <option value="gemini">Google Gemini</option>
              <option value="openai">OpenAI (ChatGPT)</option>
              <option value="anthropic">Anthropic (Claude)</option>
              <option value="custom">Custom (OpenAI-compatible HTTPS)</option>
            </select>
          </div>

          <input
            type="password"
            aria-label={t.byokAria}
            value={byokInput}
            onChange={(e) => setByokInput(e.target.value)}
            placeholder={hasByokKey ? t.byokPlaceholderSaved : KEY_PLACEHOLDERS[byokProvider]}
            className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
          />

          <input
            type="text"
            aria-label={t.byokModelLabel}
            value={byokModel}
            onChange={(e) => setByokModel(e.target.value)}
            placeholder={`${t.byokModelLabel}: ${DEFAULT_MODEL_PLACEHOLDERS[byokProvider]}`}
            className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
          />

          {byokProvider === 'custom' && (
            <input
              type="url"
              aria-label={t.byokEndpointLabel}
              value={byokEndpoint}
              onChange={(e) => setByokEndpoint(e.target.value)}
              placeholder="https://api.seu-provedor.com/v1/chat/completions"
              className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          )}

          <button
            type="submit"
            className="w-full min-h-[40px] py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors"
          >
            {t.byokSaveBtn}
          </button>
        </form>

        <form
          onSubmit={handleRedeemVip}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <Ticket className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <h3>{t.vipTitle}</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.vipDesc}
          </p>
          <input
            type="text"
            aria-label={t.vipAria}
            value={vipInput}
            onChange={(e) => setVipInput(e.target.value.toUpperCase())}
            placeholder="VIP-30DIAS"
            className="w-full px-3 py-2 text-xs font-mono uppercase bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full min-h-[40px] py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800 dark:hover:bg-indigo-500 transition-colors"
          >
            {t.vipActivateBtn}
          </button>
        </form>

        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-5 space-y-3">
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900 dark:text-white">
            <ShieldCheck className="w-4 h-4 text-indigo-600" aria-hidden="true" />
            <h3>{t.goldCapTitle}</h3>
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {t.goldCapDesc}
          </p>
          <div className="flex items-center gap-2">
            <input
              type="number"
              min="0"
              step="1"
              aria-label={t.goldCapAria}
              value={goldCapInput}
              onChange={(e) => setGoldCapInput(e.target.value)}
              className="flex-1 px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
            <span className="text-xs font-mono text-slate-500">{t.eurPerMonth}</span>
          </div>
          <button
            type="button"
            onClick={async () => {
              await onUpdateGoldCap(Math.max(0, Number(goldCapInput) || 0));
              setStatusMsg(t.goldCapUpdatedMsg);
            }}
            className="w-full min-h-[40px] py-2 text-xs font-semibold border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            {t.goldCapSaveBtn}
          </button>
        </div>
      </div>

      {/* Informative Stripe Customer Portal Modal when session is unlinked or in preview */}
      {portalModal && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="stripe-portal-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <CreditCard className="w-5 h-5 text-indigo-600 shrink-0" aria-hidden="true" />
                <h3
                  id="stripe-portal-modal-title"
                  className="font-display text-base font-bold text-slate-900 dark:text-white"
                >
                  {t.stripePortalModalTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPortalModal(null)}
                aria-label={t.closeBtn}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-slate-200"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 space-y-1 text-xs">
              <p className="font-semibold text-slate-900 dark:text-white">
                {isOwner ? t.adminPlanName : `${t.planWord} ${PLAN_CONFIGS[profile.plan].name}`}
              </p>
              <p className="text-slate-500 dark:text-slate-400 font-mono">
                Stripe Status: {profile.stripeStatus}
                {profile.stripeCustomerId ? ` · ${profile.stripeCustomerId}` : ''}
              </p>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {portalModal.message ||
                (portalModal.requiresSubscription
                  ? t.stripePortalNoCustomerDesc
                  : t.stripePortalActiveDesc)}
            </p>

            {(!profile.stripeCustomerId && !isOwner) && (
              <div className="grid grid-cols-3 gap-2 pt-1">
                {(['pro', 'business', 'gold'] as const).map((pid) => (
                  <button
                    key={pid}
                    type="button"
                    disabled={loading}
                    onClick={() => handleCheckout(pid)}
                    className="py-2 px-2 text-xs font-semibold bg-slate-900 dark:bg-indigo-600 text-white rounded-lg hover:bg-slate-800 dark:hover:bg-indigo-500"
                  >
                    {PLAN_CONFIGS[pid].name}
                  </button>
                ))}
              </div>
            )}

            <button
              type="button"
              onClick={() => setPortalModal(null)}
              className="w-full min-h-[40px] py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              {t.closeBtn}
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
