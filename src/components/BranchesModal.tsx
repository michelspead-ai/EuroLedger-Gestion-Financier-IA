import React, { useState } from 'react';
import { Building2, ArrowLeftRight, CheckCircle2, AlertCircle, X, Plus } from 'lucide-react';
import type { Branch, InventoryItem, LanguageCode } from '../types';
import { getTranslations } from '../lib/i18n';
import { executeStockTransfer } from '../utils/finance';

interface BranchesModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
  branches: Branch[];
  inventory: InventoryItem[];
  onUpdateInventory: (updated: InventoryItem[]) => void;
  onAddBranch: (branch: Branch) => void;
}

export const BranchesModal: React.FC<BranchesModalProps> = ({
  isOpen,
  onClose,
  language,
  branches,
  inventory,
  onUpdateInventory,
  onAddBranch,
}) => {
  const t = getTranslations(language);
  const [activeTab, setActiveTab] = useState<'transfer' | 'branches'>('transfer');

  // Stock Transfer Form State
  const [fromBranchId, setFromBranchId] = useState(branches[0]?.id || '');
  const [toBranchId, setToBranchId] = useState(branches[1]?.id || '');
  const [selectedSku, setSelectedSku] = useState(inventory[0]?.sku || '');
  const [quantity, setQuantity] = useState('10');
  const [transferNotes, setTransferNotes] = useState('');
  const [transferSuccess, setTransferSuccess] = useState('');
  const [transferError, setTransferError] = useState('');

  // New Branch Form State
  const [newBranchName, setNewBranchName] = useState('');
  const [newBranchCode, setNewBranchCode] = useState('');
  const [newBranchAddress, setNewBranchAddress] = useState('');

  if (!isOpen) return null;

  const handleExecuteTransfer = (e: React.FormEvent) => {
    e.preventDefault();
    setTransferSuccess('');
    setTransferError('');

    const qty = Number(quantity);
    if (!qty || qty <= 0) {
      setTransferError('Quantidade inválida.');
      return;
    }
    if (!fromBranchId || !toBranchId || fromBranchId === toBranchId) {
      setTransferError('Selecione filiais de origem e destino distintas.');
      return;
    }

    try {
      const res = executeStockTransfer({
        inventory,
        fromBranchId,
        toBranchId,
        sku: selectedSku,
        quantity: qty,
        date: new Date().toISOString().slice(0, 10),
        notes: transferNotes.trim() || undefined,
      });

      onUpdateInventory(res.updatedInventory);
      setTransferSuccess(
        `Transferência de ${qty} unidades do SKU ${selectedSku} realizada com sucesso. Nenhum faturamento fictício foi gerado.`,
      );
      setQuantity('10');
      setTransferNotes('');
    } catch (err) {
      setTransferError(err instanceof Error ? err.message : 'Erro na transferência.');
    }
  };

  const handleCreateBranch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newBranchName.trim() || !newBranchCode.trim()) return;

    const b: Branch = {
      id: `branch-${Date.now()}`,
      name: newBranchName.trim(),
      code: newBranchCode.trim().toUpperCase(),
      address: newBranchAddress.trim() || undefined,
      isHeadquarters: branches.length === 0,
      active: true,
    };
    onAddBranch(b);
    setNewBranchName('');
    setNewBranchCode('');
    setNewBranchAddress('');
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <Building2 className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.branchesModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.branchesModalSubtitle}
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

        {/* Tab switch */}
        <div className="flex items-center gap-1 px-6 pt-3 border-b border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={() => setActiveTab('transfer')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'transfer'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <ArrowLeftRight className="w-4 h-4" />
            <span>{t.tabStockTransfer}</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('branches')}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'branches'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Building2 className="w-4 h-4" />
            <span>{t.tabManageBranches} ({branches.length})</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {activeTab === 'transfer' && (
            <form onSubmit={handleExecuteTransfer} className="space-y-4">
              <div className="p-3 bg-indigo-50/60 dark:bg-indigo-950/30 border border-indigo-200 dark:border-indigo-800 rounded-xl text-xs text-indigo-900 dark:text-indigo-300">
                <strong>Regra Contábil Europeia:</strong> Transferências internas entre filiais relocalizam saldos físicos ao custo médio ponderado sem gerar receita ou faturas fictícias de TVA/IVA.
              </div>

              {transferSuccess && (
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl text-xs text-emerald-800 dark:text-emerald-300 flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                  <span>{transferSuccess}</span>
                </div>
              )}

              {transferError && (
                <div className="p-3 bg-red-50 dark:bg-red-950/30 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-800 dark:text-red-300 flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
                  <span>{transferError}</span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="from-branch" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.transferOriginBranchLabel}
                  </label>
                  <select
                    id="from-branch"
                    value={fromBranchId}
                    onChange={(e) => setFromBranchId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code}){b.isHeadquarters ? ' · Matriz' : ''}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="to-branch" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    {t.transferDestBranchLabel}
                  </label>
                  <select
                    id="to-branch"
                    value={toBranchId}
                    onChange={(e) => setToBranchId(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {branches.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.name} ({b.code}){b.isHeadquarters ? ' · Matriz' : ''}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label htmlFor="sku-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Produto / SKU
                  </label>
                  <select
                    id="sku-select"
                    value={selectedSku}
                    onChange={(e) => setSelectedSku(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {inventory.map((it) => (
                      <option key={it.id} value={it.sku}>
                        {it.name} ({it.sku}) · Qtd: {it.quantity}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="qty-transfer" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Quantidade a Transferir
                  </label>
                  <input
                    id="qty-transfer"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="transfer-notes" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Observações / Justificativa Interna (opcional)
                </label>
                <input
                  id="transfer-notes"
                  type="text"
                  value={transferNotes}
                  onChange={(e) => setTransferNotes(e.target.value)}
                  placeholder="Ex: Reabastecimento semanal da filial Centro."
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="inline-flex items-center gap-2 px-5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg"
                >
                  <ArrowLeftRight className="w-3.5 h-3.5" />
                  <span>{t.transferSubmitBtn}</span>
                </button>
              </div>
            </form>
          )}

          {activeTab === 'branches' && (
            <div className="space-y-5">
              {/* Branch list */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                {branches.map((b) => (
                  <div key={b.id} className="p-3.5 flex items-center justify-between text-xs">
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="font-semibold text-slate-900 dark:text-white">{b.name}</span>
                        <span className="font-mono text-slate-400">[{b.code}]</span>
                        {b.isHeadquarters && (
                          <span className="text-[10px] px-1.5 py-0.5 rounded bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 font-semibold">
                            Matriz
                          </span>
                        )}
                      </div>
                      {b.address && <p className="text-slate-500 text-[11px] mt-0.5">{b.address}</p>}
                    </div>
                    <span className="text-emerald-600 dark:text-emerald-400 font-medium">Ativa</span>
                  </div>
                ))}
              </div>

              {/* Add Branch form */}
              <form onSubmit={handleCreateBranch} className="p-4 bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 rounded-xl space-y-3">
                <h4 className="text-xs font-semibold text-slate-900 dark:text-white flex items-center gap-1.5">
                  <Plus className="w-3.5 h-3.5 text-indigo-600" />
                  <span>Adicionar Nova Filial / Ponto de Venda</span>
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  <input
                    type="text"
                    required
                    value={newBranchName}
                    onChange={(e) => setNewBranchName(e.target.value)}
                    placeholder="Nome da Filial (Ex: Filial Villeurbanne)"
                    className="px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                  <input
                    type="text"
                    required
                    value={newBranchCode}
                    onChange={(e) => setNewBranchCode(e.target.value)}
                    placeholder="Código (Ex: FIL-VLB)"
                    className="px-3 py-2 text-xs uppercase font-mono bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
                <input
                  type="text"
                  value={newBranchAddress}
                  onChange={(e) => setNewBranchAddress(e.target.value)}
                  placeholder="Endereço físico (opcional)"
                  className="w-full px-3 py-2 text-xs bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-lg"
                />
                <div className="flex justify-end">
                  <button
                    type="submit"
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg"
                  >
                    Salvar Filial
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex justify-end px-6 py-3 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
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
