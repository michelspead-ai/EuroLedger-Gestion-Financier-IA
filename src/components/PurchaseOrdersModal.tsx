import React, { useState } from 'react';
import { ShoppingCart, CheckCircle2, AlertCircle, PackageCheck, FileText, Plus, X } from 'lucide-react';
import type { CurrencyCode, InventoryItem, Invoice, LanguageCode, PurchaseOrder, PurchaseOrderItem } from '../types';
import { getTranslations } from '../lib/i18n';
import { evaluatePurchaseOrderApproval, formatMoney } from '../utils/finance';

interface PurchaseOrdersModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: LanguageCode;
  currency: CurrencyCode;
  purchaseOrders: PurchaseOrder[];
  inventory: InventoryItem[];
  approvalLimitEur?: number;
  userEmail: string;
  userId: string;
  onCreatePO: (po: PurchaseOrder) => void;
  onReceivePO: (poId: string, receivedItems: Array<{ sku: string; quantity: number }>) => void;
  onInvoicePO: (po: PurchaseOrder) => void;
}

export const PurchaseOrdersModal: React.FC<PurchaseOrdersModalProps> = ({
  isOpen,
  onClose,
  language,
  currency,
  purchaseOrders,
  inventory,
  approvalLimitEur = 1000,
  userEmail,
  userId,
  onCreatePO,
  onReceivePO,
  onInvoicePO,
}) => {
  const t = getTranslations(language);
  const [activeTab, setActiveTab] = useState<'list' | 'create'>('list');
  const [selectedPO, setSelectedPO] = useState<PurchaseOrder | null>(null);

  // New PO Form State
  const [vendor, setVendor] = useState('');
  const [sku, setSku] = useState(inventory[0]?.sku || '');
  const [description, setDescription] = useState(inventory[0]?.name || '');
  const [quantity, setQuantity] = useState('20');
  const [unitPrice, setUnitPrice] = useState('15');
  const [taxRate, setTaxRate] = useState('20');
  const [receiveQtyInput, setReceiveQtyInput] = useState<Record<string, string>>({});

  if (!isOpen) return null;

  const handleCreatePO = (e: React.FormEvent) => {
    e.preventDefault();
    if (!vendor.trim()) return;

    const qty = Math.max(1, Number(quantity) || 1);
    const price = Math.max(0, Number(unitPrice) || 0);
    const tax = Math.max(0, Number(taxRate) || 20);
    const subtotal = qty * price;
    const taxAmount = (subtotal * tax) / 100;
    const totalAmount = subtotal + taxAmount;

    const approvalCheck = evaluatePurchaseOrderApproval(totalAmount, approvalLimitEur);
    const needsApproval = approvalCheck.requiresApproval;

    const items: PurchaseOrderItem[] = [
      {
        sku,
        description,
        quantity: qty,
        receivedQty: 0,
        invoicedQty: 0,
        unitPrice: price,
        taxRate: tax,
        totalAmount,
      },
    ];

    const orderNumber = `PO-2026-${Math.floor(1000 + Math.random() * 9000)}`;
    const newPO: PurchaseOrder = {
      id: `po-${Date.now()}`,
      orderNumber,
      vendor: vendor.trim(),
      date: new Date().toISOString().slice(0, 10),
      dueDate: new Date(Date.now() + 30 * 86400000).toISOString().slice(0, 10),
      status: needsApproval ? 'pending_approval' : 'approved',
      items,
      subtotal,
      taxAmount,
      totalAmount,
      currency,
      approvalRequired: needsApproval,
      receipts: [],
      createdAt: new Date().toISOString(),
    };

    onCreatePO(newPO);
    setSelectedPO(newPO);
    setActiveTab('list');
    setVendor('');
  };

  const handleApprovePO = (po: PurchaseOrder) => {
    const updated: PurchaseOrder = {
      ...po,
      status: 'approved',
      approvedBy: userEmail || 'Administrador',
      approvedAt: new Date().toISOString(),
    };
    onCreatePO(updated);
    setSelectedPO(updated);
  };

  const handleReceiveItems = (po: PurchaseOrder) => {
    const itemsToReceive: Array<{ sku: string; quantity: number }> = [];
    for (const it of po.items) {
      const q = Number(receiveQtyInput[it.sku] || 0);
      if (q > 0) {
        itemsToReceive.push({ sku: it.sku, quantity: q });
      }
    }
    if (itemsToReceive.length === 0) return;

    onReceivePO(po.id, itemsToReceive);
    setReceiveQtyInput({});
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col overflow-hidden max-h-[90vh]">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <ShoppingCart className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.poModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.poModalSubtitle} · Limite de Aprovação: {formatMoney(approvalLimitEur, currency)}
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
            onClick={() => {
              setActiveTab('list');
              setSelectedPO(null);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'list' && !selectedPO
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <ShoppingCart className="w-4 h-4" />
            <span>{t.tabPoList} ({purchaseOrders.length})</span>
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab('create');
              setSelectedPO(null);
            }}
            className={`flex items-center gap-2 px-4 py-2.5 text-xs font-medium border-b-2 transition-colors ${
              activeTab === 'create'
                ? 'border-indigo-600 text-indigo-600 dark:text-indigo-400 font-semibold'
                : 'border-transparent text-slate-500 hover:text-slate-800 dark:hover:text-slate-200'
            }`}
          >
            <Plus className="w-4 h-4" />
            <span>{t.tabNewPo}</span>
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* TAB 1: LIST OR DETAIL */}
          {activeTab === 'list' && !selectedPO && (
            <div className="space-y-4">
              {purchaseOrders.length === 0 ? (
                <div className="py-12 text-center space-y-3">
                  <p className="text-xs text-slate-500">{t.noPoFound}</p>
                  <button
                    type="button"
                    onClick={() => setActiveTab('create')}
                    className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg"
                  >
                    {t.tabNewPo}
                  </button>
                </div>
              ) : (
                <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden divide-y divide-slate-100 dark:divide-slate-800">
                  {purchaseOrders.map((po) => (
                    <div
                      key={po.id}
                      onClick={() => setSelectedPO(po)}
                      className="p-4 hover:bg-slate-50 dark:hover:bg-slate-800/50 cursor-pointer flex items-center justify-between gap-4 transition-colors"
                    >
                      <div className="space-y-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs font-bold text-slate-900 dark:text-white">
                            {po.orderNumber}
                          </span>
                          <span className="text-slate-400">·</span>
                          <span className="text-xs font-medium text-slate-800 dark:text-slate-200 truncate">
                            {po.vendor}
                          </span>
                        </div>
                        <div className="flex items-center gap-3 text-[11px] text-slate-500">
                          <span>{po.date}</span>
                          <span>·</span>
                          <span>{po.items.length} itens</span>
                          <span>·</span>
                          <span className="font-mono tabular-nums font-semibold text-slate-800 dark:text-slate-200">
                            {formatMoney(po.totalAmount, po.currency)}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-2 shrink-0">
                        <span className={`text-xs font-medium px-2 py-0.5 rounded capitalize ${
                          po.status === 'invoiced'
                            ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300'
                            : po.status === 'pending_approval'
                            ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300'
                            : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                        }`}>
                          {po.status === 'pending_approval' ? 'Pendente Aprovação' : po.status}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {/* DETAIL VIEW OF SELECTED PO */}
          {selectedPO && (
            <div className="space-y-5">
              <div className="flex items-center justify-between pb-3 border-b border-slate-200 dark:border-slate-800">
                <div>
                  <button
                    type="button"
                    onClick={() => setSelectedPO(null)}
                    className="text-xs text-indigo-600 hover:underline mb-1 inline-block"
                  >
                    ← {t.tabPoList}
                  </button>
                  <h3 className="font-display text-sm font-bold text-slate-900 dark:text-white">
                    {selectedPO.orderNumber} · {selectedPO.vendor}
                  </h3>
                  <p className="text-xs text-slate-500">
                    Status: <strong className="capitalize">{selectedPO.status}</strong> · Total: {formatMoney(selectedPO.totalAmount, selectedPO.currency)}
                  </p>
                </div>

                <div className="flex items-center gap-2">
                  {selectedPO.status === 'pending_approval' && (
                    <button
                      type="button"
                      onClick={() => handleApprovePO(selectedPO)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-600 hover:bg-emerald-700 rounded-lg flex items-center gap-1.5"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Aprovar Pedido</span>
                    </button>
                  )}

                  {selectedPO.status !== 'invoiced' && selectedPO.status !== 'pending_approval' && (
                    <button
                      type="button"
                      onClick={() => onInvoicePO(selectedPO)}
                      className="px-3 py-1.5 text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-700 rounded-lg flex items-center gap-1.5"
                    >
                      <FileText className="w-3.5 h-3.5" />
                      <span>Faturar Pedido</span>
                    </button>
                  )}
                </div>
              </div>

              {/* Items Table with Partial Receiving */}
              <div className="border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                    <tr>
                      <th className="py-2.5 px-3">Item / SKU</th>
                      <th className="py-2.5 px-3 text-right">Qtd Pedida</th>
                      <th className="py-2.5 px-3 text-right">Qtd Recebida</th>
                      <th className="py-2.5 px-3 text-right">Preço Unit.</th>
                      <th className="py-2.5 px-3 text-right">Receber Agora</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                    {selectedPO.items.map((it) => {
                      const recQty = it.receivedQty || 0;
                      const pendingToReceive = Math.max(0, it.quantity - recQty);
                      return (
                        <tr key={it.sku}>
                          <td className="py-2 px-3 font-medium text-slate-900 dark:text-white">
                            {it.description} <span className="font-mono text-slate-400">[{it.sku}]</span>
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">{it.quantity}</td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums text-emerald-600 font-semibold">
                            {recQty}
                          </td>
                          <td className="py-2 px-3 text-right font-mono tabular-nums">
                            {formatMoney(it.unitPrice, selectedPO.currency)}
                          </td>
                          <td className="py-2 px-3 text-right">
                            {pendingToReceive > 0 && selectedPO.status !== 'pending_approval' ? (
                              <input
                                type="number"
                                min="1"
                                max={pendingToReceive}
                                placeholder={`máx ${pendingToReceive}`}
                                value={receiveQtyInput[it.sku] || ''}
                                onChange={(e) =>
                                  setReceiveQtyInput((prev) => ({ ...prev, [it.sku]: e.target.value }))
                                }
                                className="w-20 px-2 py-1 text-xs text-right font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded"
                              />
                            ) : (
                              <span className="text-slate-400">Completo</span>
                            )}
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              {/* Confirm Partial Receipt Button */}
              {selectedPO.status !== 'invoiced' && selectedPO.status !== 'pending_approval' && (
                <div className="flex justify-end pt-2">
                  <button
                    type="button"
                    onClick={() => handleReceiveItems(selectedPO)}
                    className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg"
                  >
                    <PackageCheck className="w-4 h-4" />
                    <span>Confirmar Entrada Física no Estoque</span>
                  </button>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: CREATE PO */}
          {activeTab === 'create' && (
            <form onSubmit={handleCreatePO} className="space-y-4">
              <div>
                <label htmlFor="po-vendor" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                  Fornecedor
                </label>
                <input
                  id="po-vendor"
                  type="text"
                  required
                  value={vendor}
                  onChange={(e) => setVendor(e.target.value)}
                  placeholder="Ex: Métro Cash & Carry Lyon"
                  className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="po-sku" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Produto / SKU
                  </label>
                  <select
                    id="po-sku"
                    value={sku}
                    onChange={(e) => {
                      setSku(e.target.value);
                      const match = inventory.find((it) => it.sku === e.target.value);
                      if (match) setDescription(match.name);
                    }}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  >
                    {inventory.map((it) => (
                      <option key={it.id} value={it.sku}>
                        {it.name} ({it.sku})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="po-desc" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Descrição do Item
                  </label>
                  <input
                    id="po-desc"
                    type="text"
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-3">
                <div>
                  <label htmlFor="po-qty" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Quantidade
                  </label>
                  <input
                    id="po-qty"
                    type="number"
                    min="1"
                    value={quantity}
                    onChange={(e) => setQuantity(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>

                <div>
                  <label htmlFor="po-price" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Preço Unitário (€)
                  </label>
                  <input
                    id="po-price"
                    type="number"
                    step="0.01"
                    min="0"
                    value={unitPrice}
                    onChange={(e) => setUnitPrice(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>

                <div>
                  <label htmlFor="po-tax" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                    Taxa IVA / TVA (%)
                  </label>
                  <input
                    id="po-tax"
                    type="number"
                    value={taxRate}
                    onChange={(e) => setTaxRate(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              </div>

              <div className="p-3 bg-slate-50 dark:bg-slate-800/40 rounded-xl border border-slate-200 dark:border-slate-700 flex justify-between items-center text-xs">
                <span className="text-slate-600 dark:text-slate-400">Total Estimado do Pedido:</span>
                <span className="font-mono font-bold text-sm text-slate-900 dark:text-white tabular-nums">
                  {formatMoney(
                    (Number(quantity) || 1) * (Number(unitPrice) || 0) * (1 + (Number(taxRate) || 20) / 100),
                    currency,
                  )}
                </span>
              </div>

              <div className="flex justify-end pt-2">
                <button
                  type="submit"
                  className="px-5 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 rounded-lg"
                >
                  Salvar Pedido de Compra
                </button>
              </div>
            </form>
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
