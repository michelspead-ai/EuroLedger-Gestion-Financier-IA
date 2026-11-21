import React, { useState } from 'react';
import {
  Building2,
  Check,
  CheckCircle2,
  Copy,
  Download,
  Eye,
  Layers,
  Link2,
  Plus,
  RotateCcw,
  Settings,
  Shield,
  ShieldAlert,
  Sliders,
  Sparkles,
  Trash2,
  UserCheck,
  Wallet,
  X,
} from 'lucide-react';
import type {
  AccountantShare,
  CompanySegment,
  CurrencyCode,
  CustomFieldDefinition,
  InventoryItem,
  Invoice,
  LanguageCode,
  SegmentPresetConfig,
  UserProfile,
} from '../types';
import { getTranslations } from '../lib/i18n';
import { SEGMENT_PRESETS } from '../lib/segmentPresets';

interface SettingsGdprViewProps {
  profile: UserProfile;
  invoices: Invoice[];
  inventory: InventoryItem[];
  shares: AccountantShare[];
  language: LanguageCode;
  onLanguageChange: (lang: LanguageCode) => Promise<void>;
  onCreateAccountantShare: (accountantEmail?: string, expiresDays?: number) => Promise<string>;
  onRevokeShare: (token: string) => Promise<void>;
  onDeleteAllAccountData: () => Promise<void>;
  onUpdateCompanySettings?: (settings: Partial<UserProfile>) => Promise<void>;
  onLoadPresetFixtures?: (presetKey: 'restaurant' | 'retail' | 'services' | 'construction') => void;
  onOpenBranches?: () => void;
  onOpenCashFlowForecast?: () => void;
  onOpenPurchaseOrders?: () => void;
  onOpenMonthlyClosing?: () => void;
}

export const SettingsGdprView: React.FC<SettingsGdprViewProps> = ({
  profile,
  invoices,
  inventory,
  shares,
  language,
  onLanguageChange,
  onCreateAccountantShare,
  onRevokeShare,
  onDeleteAllAccountData,
  onUpdateCompanySettings,
  onLoadPresetFixtures,
  onOpenBranches,
  onOpenCashFlowForecast,
  onOpenPurchaseOrders,
  onOpenMonthlyClosing,
}) => {
  const t = getTranslations(language);

  // General state
  const [statusMsg, setStatusMsg] = useState('');
  const [loading, setLoading] = useState(false);

  // Segment Preset Selection & Preview
  const currentSegment: CompanySegment = profile.companySegment || 'restaurant';
  const [selectedSegment, setSelectedSegment] = useState<CompanySegment>(currentSegment);
  const [previewPresetModal, setPreviewPresetModal] = useState<SegmentPresetConfig | null>(null);

  // Regional & Tax form state
  const [companyName, setCompanyName] = useState(profile.companyName || 'Sakura Sushi Lyon SAS');
  const [vatNumber, setVatNumber] = useState(profile.vatNumber || 'FR89912345678');
  const [countryCode, setCountryCode] = useState(profile.countryCode || 'FR');
  const [preferredCurrency, setPreferredCurrency] = useState<CurrencyCode>(profile.preferredCurrency || 'EUR');
  const [defaultVatRate, setDefaultVatRate] = useState<number>(profile.defaultVatRate ?? 20);

  // Modules state
  const [enabledModules, setEnabledModules] = useState({
    cashFlowForecast: profile.enabledModules?.cashFlowForecast ?? true,
    branches: profile.enabledModules?.branches ?? true,
    purchaseOrders: profile.enabledModules?.purchaseOrders ?? true,
    monthlyClosing: profile.enabledModules?.monthlyClosing ?? true,
    costCenters: profile.enabledModules?.costCenters ?? true,
    customFields: profile.enabledModules?.customFields ?? true,
  });
  const [purchaseApprovalLimit, setPurchaseApprovalLimit] = useState<number>(
    profile.purchaseApprovalLimitEur ?? 1000,
  );

  // Custom Fields State
  const [customFields, setCustomFields] = useState<CustomFieldDefinition[]>(
    profile.customFieldDefinitions || [
      { id: 'cf-order-num', key: 'orderRef', label: 'Nº Pedido Externo', target: 'invoice', type: 'text', required: false },
      { id: 'cf-delivery-table', key: 'tableNo', label: 'Mesa / Canal', target: 'invoice', type: 'text', required: false },
      { id: 'cf-lot-temp', key: 'storageTemp', label: 'Temperatura de Armazenamento (°C)', target: 'inventory', type: 'number', required: false },
    ],
  );
  const [newFieldTarget, setNewFieldTarget] = useState<'invoice' | 'inventory' | 'contact'>('invoice');
  const [newFieldKey, setNewFieldKey] = useState('');
  const [newFieldLabel, setNewFieldLabel] = useState('');
  const [newFieldType, setNewFieldType] = useState<'text' | 'number' | 'date' | 'select' | 'boolean'>('text');
  const [newFieldOptions, setNewFieldOptions] = useState('');
  const [newFieldRequired, setNewFieldRequired] = useState(false);

  // Accountant State
  const [accountantEmail, setAccountantEmail] = useState('');
  const [expiresDays, setExpiresDays] = useState(30);
  const [generatedUrl, setGeneratedUrl] = useState('');

  // Delete Account State
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);
  const [deleteTyped, setDeleteTyped] = useState('');

  const handleOpenPresetPreview = (seg: CompanySegment) => {
    setSelectedSegment(seg);
    const preset = SEGMENT_PRESETS[seg];
    if (preset) {
      setPreviewPresetModal(preset);
    }
  };

  const handleApplySegmentPreset = async (preset: SegmentPresetConfig) => {
    if (!onUpdateCompanySettings || loading) return;
    setStatusMsg('');
    setLoading(true);
    try {
      await onUpdateCompanySettings({ companySegment: preset.segment });
      setSelectedSegment(preset.segment);
      setPreviewPresetModal(null);
      setStatusMsg({ pt: 'Modelo aplicado. Os dados existentes foram preservados.', fr: 'Modèle appliqué. Les données existantes sont conservées.', en: 'Template applied. Existing data was preserved.', es: 'Modelo aplicado. Los datos existentes se conservaron.' }[language]);
    } catch {
      const message = { pt: 'Não foi possível aplicar o modelo. Tente novamente.', fr: 'Impossible d’appliquer le modèle. Réessayez.', en: 'Could not apply the template. Try again.', es: 'No se pudo aplicar el modelo. Inténtelo de nuevo.' }[language];
      setStatusMsg(message);
    } finally {
      setLoading(false);
    }
  };

  const handleSaveRegionalSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg('');
    try {
      if (onUpdateCompanySettings) {
        await onUpdateCompanySettings({
          companyName: companyName.trim(),
          vatNumber: vatNumber.trim(),
          countryCode,
          preferredCurrency,
          defaultVatRate,
          enabledModules,
          purchaseApprovalLimitEur: purchaseApprovalLimit,
          customFieldDefinitions: customFields,
        });
      }
      setStatusMsg('Configurações regionais e fiscais salvas com sucesso.');
    } finally {
      setLoading(false);
    }
  };

  const handleAddCustomField = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFieldKey.trim() || !newFieldLabel.trim()) return;
    const cleanKey = newFieldKey.trim().replace(/[^a-zA-Z0-9_]/g, '_');
    const newDef: CustomFieldDefinition = {
      id: `cf-${Date.now()}`,
      key: cleanKey,
      label: newFieldLabel.trim(),
      target: newFieldTarget,
      type: newFieldType,
      options: newFieldType === 'select' ? newFieldOptions.split(',').map((o) => o.trim()).filter(Boolean) : undefined,
      required: newFieldRequired,
    };
    const updated = [...customFields, newDef];
    setCustomFields(updated);
    if (onUpdateCompanySettings) {
      onUpdateCompanySettings({ customFieldDefinitions: updated });
    }
    setNewFieldKey('');
    setNewFieldLabel('');
    setNewFieldOptions('');
    setNewFieldRequired(false);
    setStatusMsg(`Campo personalizado "${newDef.label}" adicionado ao formulário de ${newDef.target}.`);
  };

  const handleDeleteCustomField = (id: string) => {
    const updated = customFields.filter((cf) => cf.id !== id);
    setCustomFields(updated);
    if (onUpdateCompanySettings) {
      onUpdateCompanySettings({ customFieldDefinitions: updated });
    }
  };

  const handleGenerateInvite = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setStatusMsg('');
    try {
      const token = await onCreateAccountantShare(accountantEmail.trim() || undefined, expiresDays);
      const url = `${window.location.origin}?accountantToken=${token}`;
      setGeneratedUrl(url);
      setAccountantEmail('');
      setStatusMsg(`${t.linkCreatedMsg} (${expiresDays} ${t.daysSuffix}).`);
    } finally {
      setLoading(false);
    }
  };

  const handleExportGdprPortability = () => {
    const bundle = {
      exportedAt: new Date().toISOString(),
      region: 'europe-west1',
      profile: {
        ...profile,
        companySegment: selectedSegment,
        enabledModules,
        customFieldDefinitions: customFields,
      },
      invoices,
      inventory,
    };
    const blob = new Blob([JSON.stringify(bundle, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `euroledger-rgpd-export-${profile.uid}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-8 max-w-6xl mx-auto">
      {statusMsg && (
        <div
          role="status"
          className="p-4 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900 text-xs font-medium text-emerald-800 dark:text-emerald-200 flex items-center justify-between"
        >
          <span>{statusMsg}</span>
          <button
            type="button"
            onClick={() => setStatusMsg('')}
            className="text-emerald-700 hover:text-emerald-900 dark:hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* 1. Multi-Sector Segment Model Presets */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-start gap-3">
            <Building2 className="w-5 h-5 text-indigo-600 mt-1 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.companySegmentTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
                {t.companySegmentDesc}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <span className="text-xs font-mono px-2.5 py-1 rounded-md bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              Ativo: {SEGMENT_PRESETS[currentSegment]?.name[language] || currentSegment}
            </span>
          </div>
        </div>

        {/* 9 Segment Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {(Object.keys(SEGMENT_PRESETS) as CompanySegment[]).map((segKey) => {
            const preset = SEGMENT_PRESETS[segKey];
            const isSelected = selectedSegment === segKey;
            const isCurrent = currentSegment === segKey;
            return (
              <div
                key={segKey}
                className={`p-4 rounded-xl border text-left transition-all flex flex-col justify-between gap-3 ${
                  isCurrent
                    ? 'border-indigo-500 bg-indigo-50/40 dark:bg-indigo-950/20 shadow-sm'
                    : isSelected
                      ? 'border-indigo-300 dark:border-indigo-700 bg-slate-50 dark:bg-slate-950/40'
                      : 'border-slate-200 dark:border-slate-800 hover:border-slate-300 dark:hover:border-slate-700 bg-white dark:bg-slate-900'
                }`}
              >
                <div>
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-bold text-slate-900 dark:text-white">
                      {preset.name[language] || preset.name.pt}
                    </p>
                    {isCurrent && (
                      <span className="text-[10px] font-semibold text-emerald-700 dark:text-emerald-400 bg-emerald-100 dark:bg-emerald-950/80 px-2 py-0.5 rounded">
                        {{ pt: 'Atual', fr: 'Actuel', en: 'Current', es: 'Actual' }[language]}
                      </span>
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 line-clamp-2">
                    {preset.description[language] || preset.description.pt}
                  </p>
                </div>

                <div className="flex items-center gap-2 pt-2 border-t border-slate-100 dark:border-slate-800/80">
                  <button
                    type="button"
                    onClick={() => handleOpenPresetPreview(segKey)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                  >
                    <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{t.segmentChangePreviewBtn}</span>
                  </button>
                  {!isCurrent && (
                    <button
                      type="button"
                      onClick={() => handleApplySegmentPreset(preset)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg transition-colors ml-auto"
                    >
                      {t.segmentApplyBtn}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Demo Scenarios Quick Switcher (Preview testing) */}
        {onLoadPresetFixtures && (
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-semibold text-slate-800 dark:text-slate-200 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5 text-amber-500" />
                Carregar Dados de Demonstração por Segmento (Ambiente de Teste)
              </span>
              <span className="text-[11px] text-slate-500">Isolado em memória</span>
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <button
                type="button"
                onClick={() => onLoadPresetFixtures('restaurant')}
                className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:border-indigo-500 text-slate-800 dark:text-slate-200 transition-colors"
              >
                🍱 Restauração (Sakura Sushi Lyon · €503k Anual)
              </button>
              <button
                type="button"
                onClick={() => onLoadPresetFixtures('retail')}
                className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:border-indigo-500 text-slate-800 dark:text-slate-200 transition-colors"
              >
                🛍️ Varejo & E-commerce (Boutique & Marketplaces)
              </button>
              <button
                type="button"
                onClick={() => onLoadPresetFixtures('services')}
                className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:border-indigo-500 text-slate-800 dark:text-slate-200 transition-colors"
              >
                💼 Serviços Profissionais (Projetos & Honorários)
              </button>
              <button
                type="button"
                onClick={() => onLoadPresetFixtures('construction')}
                className="px-3 py-1.5 text-xs font-medium bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 rounded-lg hover:border-indigo-500 text-slate-800 dark:text-slate-200 transition-colors"
              >
                🏗️ Construção & Manutenção (Chantiers & Materiais)
              </button>
            </div>
          </div>
        )}
      </section>

      {/* 2. Guided Regional & Tax Settings */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
          <Sliders className="w-5 h-5 text-indigo-600 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
              Configuração Regional, Fiscal e Moeda
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              País, moeda, taxa de IVA padrão e idioma configurados separadamente para total conformidade europeia.
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveRegionalSettings} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div>
              <label htmlFor="company-name" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Razão Social / Nome da Empresa
              </label>
              <input
                id="company-name"
                type="text"
                value={companyName}
                onChange={(e) => setCompanyName(e.target.value)}
                placeholder="Ex: Minha Empresa SAS"
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="company-vat" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Nº de IVA / NIF Intracomunitário
              </label>
              <input
                id="company-vat"
                type="text"
                value={vatNumber}
                onChange={(e) => setVatNumber(e.target.value)}
                placeholder="Ex: FR89912345678 ou PT509123456"
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="pref-country" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                País de Domicílio Fiscal
              </label>
              <select
                id="pref-country"
                value={countryCode}
                onChange={(e) => setCountryCode(e.target.value)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
              >
                <option value="FR">França (France · TVA)</option>
                <option value="PT">Portugal (IVA)</option>
                <option value="ES">Espanha (España · IVA)</option>
                <option value="DE">Alemanha (Deutschland · MwSt)</option>
                <option value="BE">Bélgica (Belgique · TVA)</option>
                <option value="GB">Reino Unido (United Kingdom · VAT)</option>
                <option value="BR">Brasil (BRL)</option>
                <option value="OTHER">Outro país europeu / internacional</option>
              </select>
            </div>

            <div>
              <label htmlFor="pref-currency" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Moeda Principal de Operação
              </label>
              <select
                id="pref-currency"
                value={preferredCurrency}
                onChange={(e) => setPreferredCurrency(e.target.value as CurrencyCode)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
              >
                <option value="EUR">Euro (€ EUR)</option>
                <option value="USD">Dólar Americano ($ USD)</option>
                <option value="GBP">Libra Esterlina (£ GBP)</option>
                <option value="BRL">Real Brasileiro (R$ BRL)</option>
              </select>
            </div>

            <div>
              <label htmlFor="pref-vat-rate" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Taxa de IVA / Imposto Padrão (%)
              </label>
              <input
                id="pref-vat-rate"
                type="number"
                step="0.1"
                min="0"
                max="100"
                value={defaultVatRate}
                onChange={(e) => setDefaultVatRate(Number(e.target.value))}
                className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
              />
            </div>

            <div>
              <label htmlFor="pref-lang" className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                {t.langInterfaceLabel}
              </label>
              <select
                id="pref-lang"
                value={language}
                onChange={(e) => onLanguageChange(e.target.value as LanguageCode)}
                className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-slate-800 dark:text-slate-100"
              >
                <option value="pt">Português (PT)</option>
                <option value="fr">Français (FR)</option>
                <option value="en">English (EN)</option>
                <option value="es">Español (ES)</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end pt-2">
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 rounded-lg shadow-sm transition-colors"
            >
              Salvar Configurações Regionais
            </button>
          </div>
        </form>
      </section>

      {/* 3. EuroLedger Advanced Modules Activation */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-5">
        <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <Layers className="w-5 h-5 text-indigo-600 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Módulos do EuroLedger (Ativação Seletiva)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Ative apenas os módulos necessários ao seu perfil. Recursos avançados ficam organizados e limpos.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {/* Cash Flow Forecast */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex flex-col justify-between gap-3">
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabledModules.cashFlowForecast}
                  onChange={(e) =>
                    setEnabledModules((prev) => ({ ...prev, cashFlowForecast: e.target.checked }))
                  }
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Previsão de Fluxo de Caixa (30/60/90d)
                </span>
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-6">
                Projeção por vencimentos, saldo bancário confirmado e itens que causam a primeira falta prevista.
              </p>
            </div>
            {onOpenCashFlowForecast && (
              <button
                type="button"
                onClick={onOpenCashFlowForecast}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg hover:bg-indigo-100 self-start ml-6"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Abrir Previsão</span>
              </button>
            )}
          </div>

          {/* Branches / Multi-location */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex flex-col justify-between gap-3">
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabledModules.branches}
                  onChange={(e) =>
                    setEnabledModules((prev) => ({ ...prev, branches: e.target.checked }))
                  }
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Filiais & Múltiplas Unidades
                </span>
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-6">
                Visão por filial e consolidada, transferências internas de estoque sem receita ou IVA fictício.
              </p>
            </div>
            {onOpenBranches && (
              <button
                type="button"
                onClick={onOpenBranches}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg hover:bg-indigo-100 self-start ml-6"
              >
                <Building2 className="w-3.5 h-3.5" />
                <span>Gerenciar Filiais</span>
              </button>
            )}
          </div>

          {/* Purchase Orders with Approval Limit */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex flex-col justify-between gap-3">
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabledModules.purchaseOrders}
                  onChange={(e) =>
                    setEnabledModules((prev) => ({ ...prev, purchaseOrders: e.target.checked }))
                  }
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Compras com Aprovação & Recebimento Parcial
                </span>
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-6">
                Distingue pedido, entrega de estoque e fatura financeira, com limite de aprovação em EUR.
              </p>
              {enabledModules.purchaseOrders && (
                <div className="mt-2.5 pl-6">
                  <label htmlFor="po-limit" className="block text-[11px] text-slate-600 dark:text-slate-300 font-medium mb-1">
                    Limite para aprovação automática (€):
                  </label>
                  <input
                    id="po-limit"
                    type="number"
                    min="0"
                    step="50"
                    value={purchaseApprovalLimit}
                    onChange={(e) => setPurchaseApprovalLimit(Number(e.target.value))}
                    className="w-28 px-2.5 py-1 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-md"
                  />
                </div>
              )}
            </div>
            {onOpenPurchaseOrders && (
              <button
                type="button"
                onClick={onOpenPurchaseOrders}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg hover:bg-indigo-100 self-start ml-6"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Ordens de Compra</span>
              </button>
            )}
          </div>

          {/* Monthly Closing */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex flex-col justify-between gap-3">
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabledModules.monthlyClosing}
                  onChange={(e) =>
                    setEnabledModules((prev) => ({ ...prev, monthlyClosing: e.target.checked }))
                  }
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Fechamento Mensal Auditado
                </span>
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-6">
                Relatório versionado com snapshot SHA-256 e reabertura auditada por motivo.
              </p>
            </div>
            {onOpenMonthlyClosing && (
              <button
                type="button"
                onClick={onOpenMonthlyClosing}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/50 rounded-lg hover:bg-indigo-100 self-start ml-6"
              >
                <Shield className="w-3.5 h-3.5" />
                <span>Fechamento Mensal</span>
              </button>
            )}
          </div>

          {/* Cost Centers & Margins */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex flex-col justify-between gap-3">
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabledModules.costCenters}
                  onChange={(e) =>
                    setEnabledModules((prev) => ({ ...prev, costCenters: e.target.checked }))
                  }
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Centros de Custo & Margem
                </span>
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-6">
                Acompanhe receitas, custos operacionais e margem por projeto, atividade ou departamento.
              </p>
            </div>
          </div>

          {/* Custom Fields */}
          <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/30 flex flex-col justify-between gap-3">
            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={enabledModules.customFields}
                  onChange={(e) =>
                    setEnabledModules((prev) => ({ ...prev, customFields: e.target.checked }))
                  }
                  className="rounded text-indigo-600 focus:ring-indigo-500"
                />
                <span className="text-xs font-semibold text-slate-900 dark:text-white">
                  Campos Personalizados
                </span>
              </label>
              <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1 pl-6">
                Adicione atributos extras a faturas, produtos de estoque e contatos, disponíveis em filtros e exportações.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* 4. Custom Fields Manager */}
      {enabledModules.customFields && (
        <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-5">
          <div className="flex items-center gap-3 pb-3 border-b border-slate-100 dark:border-slate-800">
            <Plus className="w-5 h-5 text-indigo-600 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                Gerenciador de Campos Personalizados (Custom Fields)
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Campos configurados aparecem de forma limpa nos formulários e são exportados no CSV/JSON.
              </p>
            </div>
          </div>

          {/* Add Form */}
          <form onSubmit={handleAddCustomField} className="p-4 rounded-xl bg-slate-50 dark:bg-slate-950/50 border border-slate-200 dark:border-slate-800 space-y-3">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Formulário Destino
                </label>
                <select
                  value={newFieldTarget}
                  onChange={(e) => setNewFieldTarget(e.target.value as 'invoice' | 'inventory' | 'contact')}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="invoice">Faturas / Documentos</option>
                  <option value="inventory">Inventário / SKU</option>
                  <option value="contact">Contatos / Clientes</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Chave Interna (ID)
                </label>
                <input
                  type="text"
                  value={newFieldKey}
                  onChange={(e) => setNewFieldKey(e.target.value)}
                  placeholder="ex: obra_id, mesa"
                  className="w-full px-2.5 py-1.5 text-xs font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Rótulo Visível
                </label>
                <input
                  type="text"
                  value={newFieldLabel}
                  onChange={(e) => setNewFieldLabel(e.target.value)}
                  placeholder="ex: Nº do Chantier / Obra"
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Tipo de Dado
                </label>
                <select
                  value={newFieldType}
                  onChange={(e) => setNewFieldType(e.target.value as 'text' | 'number' | 'date' | 'select' | 'boolean')}
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                >
                  <option value="text">Texto livre</option>
                  <option value="number">Numérico</option>
                  <option value="date">Data</option>
                  <option value="select">Lista de Opções</option>
                  <option value="boolean">Sim / Não (Booleano)</option>
                </select>
              </div>

              <div className="flex items-end gap-2">
                <label className="flex items-center gap-1.5 text-xs text-slate-600 dark:text-slate-300 cursor-pointer pb-2">
                  <input
                    type="checkbox"
                    checked={newFieldRequired}
                    onChange={(e) => setNewFieldRequired(e.target.checked)}
                    className="rounded text-indigo-600"
                  />
                  <span>Obrigatório</span>
                </label>
                <button
                  type="submit"
                  className="flex-1 px-3 py-1.5 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg"
                >
                  Adicionar
                </button>
              </div>
            </div>

            {newFieldType === 'select' && (
              <div>
                <label className="block text-[11px] font-medium text-slate-700 dark:text-slate-300 mb-1">
                  Opções da lista (separadas por vírgula):
                </label>
                <input
                  type="text"
                  value={newFieldOptions}
                  onChange={(e) => setNewFieldOptions(e.target.value)}
                  placeholder="Opção 1, Opção 2, Opção 3"
                  className="w-full px-2.5 py-1.5 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>
            )}
          </form>

          {/* List of Custom Fields */}
          <div className="space-y-2">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              Campos Ativos ({customFields.length})
            </p>
            {customFields.length === 0 ? (
              <p className="text-xs text-slate-500">Nenhum campo personalizado configurado.</p>
            ) : (
              <div className="divide-y divide-slate-100 dark:divide-slate-800 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                {customFields.map((cf) => (
                  <div
                    key={cf.id}
                    className="p-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <div className="flex items-center gap-3">
                      <span className="font-semibold text-slate-900 dark:text-white">
                        {cf.label}
                      </span>
                      <span className="font-mono text-slate-500 bg-slate-100 dark:bg-slate-800 px-2 py-0.5 rounded text-[11px]">
                        {cf.key}
                      </span>
                      <span className="text-[11px] text-indigo-700 dark:text-indigo-300 bg-indigo-50 dark:bg-indigo-950/40 px-2 py-0.5 rounded">
                        {cf.target === 'invoice' ? 'Fatura' : cf.target === 'inventory' ? 'Estoque' : 'Contato'} · {cf.type}
                      </span>
                      {cf.required && (
                        <span className="text-[10px] text-amber-700 dark:text-amber-400 font-medium">
                          (obrigatório)
                        </span>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteCustomField(cf.id)}
                      className="text-red-600 hover:text-red-700 p-1"
                      title="Excluir campo"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </section>
      )}

      {/* 5. Accountant Read-Only Mode (Preserved) */}
      <section className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 sm:p-7 space-y-4">
        <div className="flex items-start gap-3">
          <UserCheck className="w-5 h-5 text-indigo-600 mt-0.5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
              {t.accountantTitle}
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
              {t.accountantDesc}
            </p>
          </div>
        </div>

        <form onSubmit={handleGenerateInvite} className="flex flex-wrap items-center gap-3">
          <input
            type="email"
            aria-label={t.accountantEmailAria}
            value={accountantEmail}
            onChange={(e) => setAccountantEmail(e.target.value)}
            placeholder={t.accountantEmailPlaceholder}
            className="flex-1 min-w-[200px] px-3.5 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
          />
          <select
            aria-label={t.inviteValidityAria}
            value={expiresDays}
            onChange={(e) => setExpiresDays(Number(e.target.value))}
            className="px-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
          >
            <option value={7}>{t.expiresInDaysPrefix} 7 {t.daysSuffix}</option>
            <option value={14}>{t.expiresInDaysPrefix} 14 {t.daysSuffix}</option>
            <option value={30}>{t.expiresInDaysPrefix} 30 {t.daysSuffix}</option>
            <option value={90}>{t.expiresInDaysPrefix} 90 {t.daysSuffix}</option>
          </select>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800 whitespace-nowrap"
          >
            <Link2 className="w-4 h-4" aria-hidden="true" />
            <span>{t.generateReadOnlyLinkBtn}</span>
          </button>
        </form>

        {generatedUrl && (
          <div className="p-3.5 rounded-lg bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <code className="text-xs font-mono text-slate-700 dark:text-slate-300 break-all">
              {generatedUrl}
            </code>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(generatedUrl);
                  setStatusMsg(t.linkCopiedMsg);
                }}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-md"
              >
                <Copy className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.copyBtn}</span>
              </button>
              <a
                href={generatedUrl}
                className="px-3 py-1.5 text-xs font-medium bg-indigo-600 text-white rounded-md"
              >
                {t.openAccountantPortalBtn}
              </a>
            </div>
          </div>
        )}

        {shares.length > 0 && (
          <div className="pt-2 border-t border-slate-100 dark:border-slate-800 space-y-2">
            <p className="text-xs font-medium text-slate-700 dark:text-slate-300">
              {t.activeInvitesTitle} ({shares.length})
            </p>
            {shares.map((s) => (
              <div
                key={s.id}
                className="flex flex-wrap items-center justify-between gap-2 text-xs py-2 border-b border-slate-100 dark:border-slate-800 last:border-none"
              >
                <span className="font-mono text-slate-600 dark:text-slate-300">
                  {s.accountantEmail || t.directLinkLabel} · Token {s.id.slice(0, 10)}...
                  {s.expiresAt ? ` · ${t.expiresPrefix} ${s.expiresAt.slice(0, 10)}` : ''}
                </span>
                <button
                  type="button"
                  onClick={() => onRevokeShare(s.id)}
                  className="text-red-600 hover:underline font-medium"
                >
                  {t.revokeAccessBtn}
                </button>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* 6. Regional Preferences & GDPR Portability (Preserved) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4">
          <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
            {t.langAndPortabilityTitle}
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Exporte todos os dados fiscais, itens de estoque e perfil no formato aberto JSON para plena conformidade com o Artigo 20 do RGPD.
          </p>
          <button
            type="button"
            onClick={handleExportGdprPortability}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg hover:bg-slate-50 dark:hover:bg-slate-800"
          >
            <Download className="w-4 h-4" aria-hidden="true" />
            <span>{t.downloadGdprJsonBtn}</span>
          </button>
        </div>

        {/* Right to Erasure */}
        <div className="bg-white dark:bg-slate-900 border border-red-200 dark:border-red-900/60 rounded-2xl p-6 space-y-4">
          <div className="flex items-start gap-3">
            <ShieldAlert className="w-5 h-5 text-red-600 mt-0.5 shrink-0" aria-hidden="true" />
            <div>
              <h2 className="font-display text-base font-semibold text-slate-900 dark:text-white">
                {t.rightToErasureTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
                {t.rightToErasureDesc}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => setConfirmDeleteOpen(true)}
            className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-red-600 rounded-lg hover:bg-red-700"
          >
            <Trash2 className="w-4 h-4" aria-hidden="true" />
            <span>{t.deleteAccountBtn}</span>
          </button>
        </div>
      </div>

      {/* Preset Preview Modal */}
      {previewPresetModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-3">
              <div>
                <span className="text-[11px] font-semibold text-indigo-600 dark:text-indigo-400 uppercase tracking-wider">
                  {t.segmentPreviewTitle}
                </span>
                <h3 className="font-display text-base font-bold text-slate-900 dark:text-white mt-0.5">
                  {previewPresetModal.name[language] || previewPresetModal.name.pt}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPreviewPresetModal(null)}
                className="p-1 rounded-md text-slate-400 hover:text-slate-600 dark:hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              {previewPresetModal.description[language] || previewPresetModal.description.pt}
            </p>

            <div className="p-3.5 rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-900 text-xs text-amber-800 dark:text-amber-200">
              <p className="font-medium">Garantia de Preservação de Dados:</p>
              <p className="mt-0.5 text-[11px]">
                {t.segmentPreviewDesc}
              </p>
            </div>

            <div className="space-y-3 text-xs">
              <div>
                <p className="font-semibold text-slate-900 dark:text-white mb-1.5">
                  {t.segmentSuggestedIncome}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(previewPresetModal.suggestedIncomeCategories[language] || previewPresetModal.suggestedIncomeCategories.pt).map((cat) => (
                    <span key={cat} className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                      {cat}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-semibold text-slate-900 dark:text-white mb-1.5">
                  {t.segmentSuggestedExpense}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(previewPresetModal.suggestedExpenseCategories[language] || previewPresetModal.suggestedExpenseCategories.pt).map((cat) => (
                    <span key={cat} className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[11px]">
                      {cat}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <p className="font-semibold text-slate-900 dark:text-white mb-1.5">
                  {t.segmentSuggestedUnits}:
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {(previewPresetModal.suggestedUnits[language] || previewPresetModal.suggestedUnits.pt).map((unit) => (
                    <span key={unit} className="px-2.5 py-1 rounded bg-indigo-50 dark:bg-indigo-950/40 text-indigo-700 dark:text-indigo-300 font-mono text-[11px]">
                      {unit}
                    </span>
                  ))}
                </div>
              </div>

              {previewPresetModal.suggestedCostCenters && (
                <div>
                  <p className="font-semibold text-slate-900 dark:text-white mb-1.5">
                    {t.segmentSuggestedCostCenters}:
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {(previewPresetModal.suggestedCostCenters[language] || previewPresetModal.suggestedCostCenters.pt).map((cc) => (
                      <span key={cc} className="px-2.5 py-1 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 text-[11px]">
                        {cc}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-3 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={() => setPreviewPresetModal(null)}
                className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-300"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                onClick={() => handleApplySegmentPreset(previewPresetModal)}
                className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg shadow-sm transition-colors"
              >
                <Check className="w-4 h-4" />
                <span>{t.segmentApplyBtn}</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Account Modal (Preserved) */}
      {confirmDeleteOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/60 p-4">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-6 space-y-4">
            <h3 className="font-display text-base font-bold text-slate-900 dark:text-white">
              {t.confirmDeleteTitle}
            </h3>
            <p className="text-xs text-slate-600 dark:text-slate-300">
              {t.confirmDeleteDescPrefix} <strong className="font-mono">{t.deleteConfirmWord}</strong> {t.confirmDeleteDescSuffix}
            </p>
            <input
              type="text"
              aria-label={t.deleteConfirmWord}
              value={deleteTyped}
              onChange={(e) => setDeleteTyped(e.target.value)}
              placeholder={t.deleteConfirmWord}
              className="w-full px-3 py-2 text-xs font-mono border border-slate-300 dark:border-slate-700 rounded-lg bg-white dark:bg-slate-950"
            />
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmDeleteOpen(false);
                  setDeleteTyped('');
                }}
                className="px-4 py-2 text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                {t.cancelBtn}
              </button>
              <button
                type="button"
                disabled={deleteTyped !== t.deleteConfirmWord}
                onClick={async () => {
                  await onDeleteAllAccountData();
                  setConfirmDeleteOpen(false);
                }}
                className="px-4 py-2 text-xs font-semibold text-white bg-red-600 rounded-lg disabled:opacity-40"
              >
                {t.confirmDeleteBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
