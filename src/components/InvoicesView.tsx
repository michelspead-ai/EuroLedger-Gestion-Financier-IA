import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Camera,
  ChevronDown,
  ChevronRight,
  Download,
  Eye,
  FileSpreadsheet,
  FileText,
  Lock,
  Mail,
  Printer,
  Search,
  ShoppingCart,
  Trash2,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import type {
  Branch,
  CurrencyCode,
  CustomFieldDefinition,
  Invoice,
  InvoiceLineItem,
  LanguageCode,
  UserProfile,
} from '../types';
import {
  getLocalizedCostCenter,
  getLocalizedInvoiceCategory,
  getLocalizedInvoiceVendor,
  getTranslations,
} from '../lib/i18n';
import {
  convertCurrency,
  detectDuplicateInvoice,
  exportFrenchFEC,
  exportInvoicesToCsv,
  extractInvoiceDraftLocally,
  formatMoney,
  groupInvoicesByMonth,
  normalizeInvoiceMimeType,
  validateFecTechnicalFormat,
  validateInvoiceUpload,
} from '../utils/finance';
import { computeSha256Hex } from '../lib/cryptoLocal';
import {
  deleteInvoiceAttachment,
  getInvoiceAttachment,
  listStoredAttachmentIds,
  saveInvoiceAttachment,
  type StoredInvoiceAttachment,
} from '../lib/docStorage';

interface InvoicesViewProps {
  invoices: Invoice[];
  displayCurrency: CurrencyCode;
  language: LanguageCode;
  quotaAllowed: boolean;
  quotaReason?: string;
  pendingAction?: 'camera' | 'upload' | null;
  onClearPendingAction?: () => void;
  onSaveInvoice: (inv: Invoice, lineItems?: InvoiceLineItem[]) => Promise<void>;
  onUpdateStatus: (id: string, status: Invoice['status']) => Promise<void>;
  onDeleteInvoice: (id: string) => Promise<void>;
  onRunAiExtraction: (payload: {
    base64Data?: string;
    mimeType?: string;
    textContent?: string;
    filename: string;
    fileHash: string;
    source: 'upload' | 'camera';
  }) => Promise<Partial<Invoice> & { lineItems?: InvoiceLineItem[] }>;
  branches?: Branch[];
  activeBranchId?: string;
  onSelectBranch?: (id: string) => void;
  customFieldDefinitions?: CustomFieldDefinition[];
  onOpenCsvImport?: () => void;
  onOpenEmailSync?: () => void;
  onOpenCashFlowForecast?: () => void;
  onOpenPurchaseOrders?: () => void;
  onOpenMonthlyClosing?: () => void;
  enabledModules?: UserProfile['enabledModules'];
}

function downloadBlob(filename: string, content: string, mime: string) {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  a.click();
  URL.revokeObjectURL(url);
}

export const InvoicesView: React.FC<InvoicesViewProps> = ({
  invoices,
  displayCurrency,
  language,
  quotaAllowed,
  quotaReason,
  pendingAction = null,
  onClearPendingAction,
  onSaveInvoice,
  onUpdateStatus,
  onDeleteInvoice,
  onRunAiExtraction,
  branches,
  activeBranchId,
  onSelectBranch,
  customFieldDefinitions,
  onOpenCsvImport,
  onOpenEmailSync,
  onOpenCashFlowForecast,
  onOpenPurchaseOrders,
  onOpenMonthlyClosing,
}) => {
  const t = getTranslations(language);
  const [search, setSearch] = useState('');
  const [typeFilter, setTypeFilter] = useState<'all' | 'expense' | 'income'>('all');
  const [costCenterFilter, setCostCenterFilter] = useState<'all' | string>('all');
  const [branchFilter, setBranchFilter] = useState<'all' | string>(activeBranchId || 'all');
  const [showManualForm, setShowManualForm] = useState(false);
  const [extracting, setExtracting] = useState(false);
  const [error, setError] = useState('');
  const [freeNotice, setFreeNotice] = useState('');
  const [fecNotice, setFecNotice] = useState('');
  const [duplicateWarning, setDuplicateWarning] = useState<{
    candidate: Invoice;
    reason: string;
    matchedVendor: string;
    matchedNumber: string;
    lineItems?: InvoiceLineItem[];
    attachment?: StoredInvoiceAttachment;
  } | null>(null);

  // Local IndexedDB original document attachments & preview modal
  const [storedAttachmentIds, setStoredAttachmentIds] = useState<Set<string>>(() => new Set());
  const [previewAttachment, setPreviewAttachment] = useState<StoredInvoiceAttachment | null>(null);
  const [pendingDraftAttachment, setPendingDraftAttachment] =
    useState<StoredInvoiceAttachment | null>(null);
  const [pendingDraftSource, setPendingDraftSource] = useState<'manual' | 'camera' | 'upload'>(
    'manual',
  );
  const [pendingDraftHash, setPendingDraftHash] = useState<string>('');
  const [collapsedMonths, setCollapsedMonths] = useState<Set<string>>(() => new Set());

  // Manual / Extracted draft fields
  const [vendor, setVendor] = useState('');
  const [invoiceNumber, setInvoiceNumber] = useState('');
  const [issueDate, setIssueDate] = useState(new Date().toISOString().slice(0, 10));
  const [invType, setInvType] = useState<'expense' | 'income'>('expense');
  const [category, setCategory] = useState(t.defaultInvoiceCategory);
  const [costCenter, setCostCenter] = useState('');
  const [currency, setCurrency] = useState<CurrencyCode>('EUR');
  const [subtotal, setSubtotal] = useState('100.00');
  const [taxRate, setTaxRate] = useState('20');
  const [itemsSummary, setItemsSummary] = useState('');
  const [customValues, setCustomValues] = useState<Record<string, string>>({});

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    let active = true;
    listStoredAttachmentIds().then((ids) => {
      if (active) setStoredAttachmentIds(new Set(ids));
    });
    return () => {
      active = false;
    };
  }, [invoices.length]);

  useEffect(() => {
    if (!pendingAction) return;
    const timer = window.setTimeout(() => {
      try {
        if (pendingAction === 'camera') {
          cameraInputRef.current?.click();
        } else if (pendingAction === 'upload') {
          fileInputRef.current?.click();
        }
      } catch {
        // Browsers on iOS/Android may require direct user tap on the banner label below
      }
    }, 80);
    return () => window.clearTimeout(timer);
  }, [pendingAction]);

  const uniqueCostCenters = useMemo(() => {
    const set = new Set<string>();
    for (const inv of invoices) {
      if (inv.costCenter) set.add(inv.costCenter);
    }
    return Array.from(set).sort();
  }, [invoices]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoices.filter((inv) => {
      if (typeFilter !== 'all' && inv.type !== typeFilter) return false;
      if (costCenterFilter !== 'all' && (inv.costCenter || '') !== costCenterFilter) return false;
      if (branchFilter !== 'all' && (inv.branchId || '') !== branchFilter) return false;
      if (!q) return true;
      const locV = getLocalizedInvoiceVendor(inv, t).toLowerCase();
      const locC = getLocalizedInvoiceCategory(inv, t).toLowerCase();
      return (
        inv.vendor.toLowerCase().includes(q) ||
        locV.includes(q) ||
        inv.invoiceNumber.toLowerCase().includes(q) ||
        inv.category.toLowerCase().includes(q) ||
        locC.includes(q)
      );
    });
  }, [invoices, search, typeFilter, costCenterFilter, branchFilter, t]);

  const monthGroups = useMemo(() => groupInvoicesByMonth(filtered), [filtered]);

  const toggleMonthCollapsed = (month: string) => {
    setCollapsedMonths((prev) => {
      const next = new Set(prev);
      if (next.has(month)) next.delete(month);
      else next.add(month);
      return next;
    });
  };

  const sourceLabel = (src: Invoice['source']) => {
    if (src === 'manual') return t.sourceManual;
    if (src === 'upload') return t.sourceUpload;
    if (src === 'camera') return t.sourceCamera;
    if (src === 'email') return t.sourceEmail;
    return src;
  };

  const handleOpenOriginalDoc = async (invoiceId: string) => {
    const doc = await getInvoiceAttachment(invoiceId);
    if (doc) {
      setPreviewAttachment(doc);
    }
  };

  const handleFileSelected = async (
    e: React.ChangeEvent<HTMLInputElement>,
    source: 'upload' | 'camera',
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    onClearPendingAction?.();
    if (!file) return;
    setError('');
    setFreeNotice('');
    setFecNotice('');
    setDuplicateWarning(null);

    const normalizedMime = normalizeInvoiceMimeType(file.type, file.name);
    const uploadCheck = validateInvoiceUpload({
      sizeBytes: file.size,
      mimeType: normalizedMime,
      filename: file.name,
    });
    if (!uploadCheck.ok) {
      setError(uploadCheck.reason);
      return;
    }

    setExtracting(true);
    try {
      const arrayBuf = await file.arrayBuffer();
      const fileHash = await computeSha256Hex(arrayBuf);
      const bytes = new Uint8Array(arrayBuf);
      let binary = '';
      for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
      }
      const base64Data = btoa(binary);
      const dataUrl = `data:${normalizedMime};base64,${base64Data}`;

      const rawAttachment: StoredInvoiceAttachment = {
        invoiceId: '',
        filename: file.name,
        mimeType: normalizedMime,
        dataUrl,
        sizeBytes: file.size,
        savedAt: new Date().toISOString(),
      };

      // Free plan (without BYOK or exhausted credits): Mobile Camera & File Upload remain enabled!
      // Populate deterministic 0-token draft into the editable review form & attach original document locally.
      if (!quotaAllowed) {
        const textHint = normalizedMime.startsWith('text/')
          ? new TextDecoder().decode(bytes).slice(0, 4000)
          : undefined;
        const draft = extractInvoiceDraftLocally({
          filename: file.name,
          textHint,
          sha256Hash: fileHash,
          source,
          defaultCurrency: displayCurrency,
        });
        setVendor(draft.vendor || '');
        setInvoiceNumber(draft.invoiceNumber || `DOC-${Date.now().toString().slice(-6)}`);
        setIssueDate(draft.issueDate || new Date().toISOString().slice(0, 10));
        setInvType(draft.type === 'income' ? 'income' : 'expense');
        setCategory(draft.category || t.defaultInvoiceCategory);
        setCurrency((draft.currency as CurrencyCode) || displayCurrency);
        setSubtotal(String(draft.subtotal ?? 0));
        setTaxRate(String(draft.taxRate ?? 20));
        setItemsSummary(draft.itemsSummary || file.name);
        setPendingDraftAttachment(rawAttachment);
        setPendingDraftSource(source);
        setPendingDraftHash(fileHash);
        setFreeNotice(quotaReason ? `${t.cameraFreeNotice} (${quotaReason})` : t.cameraFreeNotice);
        setShowManualForm(true);
        return;
      }

      const extracted = await onRunAiExtraction({
        base64Data,
        mimeType: normalizedMime,
        filename: file.name,
        fileHash,
        source,
      });

      const sub = Number(extracted.subtotal ?? 0);
      const rate = Number(extracted.taxRate ?? 0);
      const tax = Number(extracted.taxAmount ?? Number(((sub * rate) / 100).toFixed(2)));
      const tot = Number(extracted.totalAmount ?? Number((sub + tax).toFixed(2)));
      const cur = (extracted.currency || 'EUR') as CurrencyCode;

      const candidate: Invoice = {
        id: `inv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        userId: '',
        vendor: String(extracted.vendor || file.name.replace(/\.[^.]+$/, '')),
        invoiceNumber: String(extracted.invoiceNumber || `DOC-${Date.now().toString().slice(-6)}`),
        issueDate: String(extracted.issueDate || new Date().toISOString().slice(0, 10)).slice(
          0,
          10,
        ),
        type: extracted.type === 'income' ? 'income' : 'expense',
        category: String(extracted.category || t.defaultInvoiceCategory),
        ...(branchFilter !== 'all' ? { branchId: branchFilter } : {}),
        currency: ['EUR', 'BRL', 'USD', 'GBP'].includes(cur) ? cur : 'EUR',
        subtotal: sub,
        taxRate: rate,
        taxAmount: tax,
        totalAmount: tot,
        eurEquivalent: convertCurrency(tot, cur, 'EUR'),
        sha256Hash: fileHash,
        status: 'pending',
        source,
        itemsSummary: extracted.lineItems
          ?.map((l) => `${l.description} (${l.quantity}x)`)
          .join(', ')
          .slice(0, 1900),
        lineItems: extracted.lineItems,
      };

      const boundAttachment: StoredInvoiceAttachment = {
        ...rawAttachment,
        invoiceId: candidate.id,
      };

      const dup = detectDuplicateInvoice(candidate, invoices);
      if (dup.isDuplicate && dup.matchedInvoice) {
        setDuplicateWarning({
          candidate,
          reason:
            dup.reason === 'sha256_match'
              ? t.dupReasonSha256
              : dup.reason === 'invoice_number_vendor_match'
                ? t.dupReasonVendorNumber
                : t.dupReasonAmountDate,
          matchedVendor: dup.matchedInvoice.vendor,
          matchedNumber: dup.matchedInvoice.invoiceNumber,
          lineItems: extracted.lineItems,
          attachment: boundAttachment,
        });
      } else {
        await saveInvoiceAttachment(boundAttachment);
        setStoredAttachmentIds((prev) => new Set(prev).add(candidate.id));
        await onSaveInvoice(candidate, extracted.lineItems);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : t.extractAiError);
    } finally {
      setExtracting(false);
    }
  };

  const handleManualSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setDuplicateWarning(null);
    const sub = Number(subtotal);
    const rate = Number(taxRate);
    if (!vendor.trim() || !invoiceNumber.trim() || !Number.isFinite(sub) || sub < 0) {
      setError(t.manualFormValidationError);
      return;
    }
    const tax = Number(((sub * rate) / 100).toFixed(2));
    const tot = Number((sub + tax).toFixed(2));
    const hash =
      pendingDraftHash ||
      (await computeSha256Hex(`${vendor}|${invoiceNumber}|${issueDate}|${tot.toFixed(2)}`));

    const cleanedCustom: Record<string, string | number> = {};
    for (const [k, v] of Object.entries(customValues)) {
      if (v.trim()) cleanedCustom[k] = v.trim();
    }

    const invId = `inv-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    const candidate: Invoice = {
      id: invId,
      userId: '',
      vendor: vendor.trim(),
      invoiceNumber: invoiceNumber.trim(),
      issueDate,
      type: invType,
      category: category.trim() || t.defaultInvoiceCategory,
      ...(costCenter.trim() ? { costCenter: costCenter.trim() } : {}),
      ...(branchFilter !== 'all' ? { branchId: branchFilter } : {}),
      ...(Object.keys(cleanedCustom).length > 0 ? { customFields: cleanedCustom } : {}),
      currency,
      subtotal: sub,
      taxRate: rate,
      taxAmount: tax,
      totalAmount: tot,
      eurEquivalent: convertCurrency(tot, currency, 'EUR'),
      sha256Hash: hash,
      status: 'pending',
      source: pendingDraftSource,
      itemsSummary: itemsSummary.trim() || undefined,
    };

    const boundAttachment = pendingDraftAttachment
      ? { ...pendingDraftAttachment, invoiceId: candidate.id }
      : undefined;

    const dup = detectDuplicateInvoice(candidate, invoices);
    if (dup.isDuplicate && dup.matchedInvoice) {
      setDuplicateWarning({
        candidate,
        reason: t.dupReasonManual,
        matchedVendor: dup.matchedInvoice.vendor,
        matchedNumber: dup.matchedInvoice.invoiceNumber,
        attachment: boundAttachment,
      });
      return;
    }

    if (boundAttachment) {
      await saveInvoiceAttachment(boundAttachment);
      setStoredAttachmentIds((prev) => new Set(prev).add(candidate.id));
    }
    await onSaveInvoice(candidate);
    setVendor('');
    setInvoiceNumber('');
    setItemsSummary('');
    setCostCenter('');
    setCustomValues({});
    setPendingDraftAttachment(null);
    setPendingDraftSource('manual');
    setPendingDraftHash('');
    setFreeNotice('');
    setShowManualForm(false);
  };

  return (
    <div className="space-y-6">
      {/* Contextual Dashboard Quick-Action Banner for Mobile Tap Reliability */}
      {pendingAction && (
        <div className="p-4 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-indigo-900 dark:text-indigo-200">
            {pendingAction === 'camera' ? (
              <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
            ) : (
              <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            )}
            <span className="font-medium">
              {pendingAction === 'camera' ? t.mobileCameraBtn : t.extractPdfImgAiBtn}
            </span>
          </div>
          <div className="flex items-center gap-2">
            <label
              htmlFor={
                pendingAction === 'camera' ? 'invoice-camera-input' : 'invoice-upload-input'
              }
              className="inline-flex items-center gap-2 px-4 min-h-[44px] text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg cursor-pointer"
            >
              {pendingAction === 'camera' ? t.quickTakePhotoBtn : t.quickImportInvoiceBtn}
            </label>
            <button
              type="button"
              onClick={() => onClearPendingAction?.()}
              aria-label={t.closeDetailsBtn}
              className="p-2 min-h-[44px] min-w-[44px] inline-flex items-center justify-center rounded-lg border border-indigo-200 dark:border-indigo-700 text-indigo-800 dark:text-indigo-200"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>
      )}

      {/* Action Toolbar */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4">
        <div className="flex flex-wrap items-center gap-2">
          <input
            id="invoice-upload-input"
            ref={fileInputRef}
            type="file"
            accept="application/pdf,image/*"
            disabled={extracting}
            className="sr-only"
            onChange={(e) => handleFileSelected(e, 'upload')}
          />
          <input
            id="invoice-camera-input"
            ref={cameraInputRef}
            type="file"
            accept="image/*"
            capture="environment"
            disabled={extracting}
            className="sr-only"
            onChange={(e) => handleFileSelected(e, 'camera')}
          />

          <label
            htmlFor="invoice-upload-input"
            className={`inline-flex items-center justify-center gap-2 px-4 min-h-[44px] text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800 dark:hover:bg-indigo-500 whitespace-nowrap cursor-pointer ${
              extracting ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{extracting ? t.extractingAiBtn : t.extractPdfImgAiBtn}</span>
          </label>

          <label
            htmlFor="invoice-camera-input"
            className={`inline-flex items-center justify-center gap-2 px-3.5 min-h-[44px] text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 rounded-lg hover:bg-slate-200 dark:hover:bg-slate-700 whitespace-nowrap cursor-pointer ${
              extracting ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <Camera className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{t.mobileCameraBtn}</span>
          </label>

          <button
            type="button"
            onClick={() => {
              setFreeNotice('');
              setPendingDraftAttachment(null);
              setPendingDraftSource('manual');
              setShowManualForm((v) => !v);
            }}
            className="inline-flex items-center gap-2 px-3.5 min-h-[44px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileText className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{showManualForm ? t.closeFormBtn : t.manualEntryBtn}</span>
          </button>

          {onOpenCsvImport && (
            <button
              type="button"
              onClick={onOpenCsvImport}
              className="inline-flex items-center gap-2 px-3.5 min-h-[44px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-600 shrink-0" aria-hidden="true" />
              <span>Importar CSV</span>
            </button>
          )}

          {onOpenEmailSync && (
            <button
              type="button"
              onClick={onOpenEmailSync}
              className="inline-flex items-center gap-2 px-3.5 min-h-[44px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Mail className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
              <span>{t.emailAttachFromInvoicesBtn}</span>
            </button>
          )}

          {onOpenCashFlowForecast && (
            <button
              type="button"
              onClick={onOpenCashFlowForecast}
              className="inline-flex items-center gap-2 px-3.5 min-h-[44px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <TrendingUp className="w-4 h-4 text-indigo-600 shrink-0" aria-hidden="true" />
              <span>{t.kpiNetCashflowTitle} (30/60/90d)</span>
            </button>
          )}

          {onOpenPurchaseOrders && (
            <button
              type="button"
              onClick={onOpenPurchaseOrders}
              className="inline-flex items-center gap-2 px-3.5 min-h-[44px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <ShoppingCart className="w-4 h-4 text-amber-600 shrink-0" aria-hidden="true" />
              <span>Compras & Pedidos</span>
            </button>
          )}

          {onOpenMonthlyClosing && (
            <button
              type="button"
              onClick={onOpenMonthlyClosing}
              className="inline-flex items-center gap-2 px-3.5 min-h-[44px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Lock className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
              <span>Fechamento Mensal</span>
            </button>
          )}
        </div>

        {/* Native Exports */}
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() =>
              downloadBlob(
                `euroledger-faturas-${new Date().toISOString().slice(0, 10)}.csv`,
                exportInvoicesToCsv(filtered),
                'text/csv;charset=utf-8;',
              )
            }
            className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.csvExcelBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => {
              const fec = exportFrenchFEC(filtered);
              const validation = validateFecTechnicalFormat(fec);
              downloadBlob(
                `FEC-${new Date().toISOString().slice(0, 10).replace(/-/g, '')}.txt`,
                fec,
                'text/plain;charset=utf-8;',
              );
              setFecNotice(
                `${t.fecGeneratedPrefix} (${validation.lineCount} ${t.fecLinesLabel}, ${validation.balancedWritings} ${t.fecBalancedLabel}). ${validation.disclaimer}`,
              );
            }}
            className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.frenchFecBtn}</span>
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 min-h-[40px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" aria-hidden="true" />
            <span>{t.pdfBtn}</span>
          </button>
        </div>
      </div>

      {freeNotice && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 text-xs text-indigo-800 dark:text-indigo-200"
        >
          {freeNotice}
        </div>
      )}

      {fecNotice && (
        <div
          role="status"
          className="p-3.5 rounded-xl bg-indigo-50 dark:bg-indigo-950/40 border border-indigo-200 dark:border-indigo-900 text-xs text-indigo-800 dark:text-indigo-200"
        >
          {fecNotice}
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-900 text-xs text-red-700 dark:text-red-300 flex items-center gap-2"
        >
          <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{error}</span>
        </div>
      )}

      {duplicateWarning && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-300 dark:border-amber-800 flex flex-wrap items-center justify-between gap-4"
        >
          <div className="space-y-1 text-xs">
            <p className="font-semibold text-amber-900 dark:text-amber-200">
              {t.dupAlertTitle}
            </p>
            <p className="text-amber-800 dark:text-amber-300">
              {duplicateWarning.reason} {t.dupMatchPrefix}: {duplicateWarning.matchedVendor} (
              {duplicateWarning.matchedNumber}).
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setDuplicateWarning(null)}
              className="px-3 py-2 text-xs font-medium bg-white dark:bg-slate-900 border border-amber-300 dark:border-amber-700 rounded-lg text-amber-900 dark:text-amber-200"
            >
              {t.discardBtn}
            </button>
            <button
              type="button"
              onClick={async () => {
                if (duplicateWarning.attachment) {
                  await saveInvoiceAttachment(duplicateWarning.attachment);
                  setStoredAttachmentIds((prev) =>
                    new Set(prev).add(duplicateWarning.candidate.id),
                  );
                }
                await onSaveInvoice(duplicateWarning.candidate, duplicateWarning.lineItems);
                setDuplicateWarning(null);
                setPendingDraftAttachment(null);
                setPendingDraftSource('manual');
                setPendingDraftHash('');
                setFreeNotice('');
                setShowManualForm(false);
              }}
              className="px-3 py-2 text-xs font-semibold bg-amber-700 text-white rounded-lg hover:bg-amber-600"
            >
              {t.saveAnywayBtn}
            </button>
          </div>
        </div>
      )}

      {showManualForm && (
        <form
          onSubmit={handleManualSubmit}
          className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-6 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4"
        >
          {pendingDraftAttachment && (
            <div className="sm:col-span-2 lg:col-span-4 flex flex-wrap items-center justify-between gap-2 p-3 rounded-lg bg-slate-50 dark:bg-slate-950/60 border border-slate-200 dark:border-slate-800 text-xs">
              <span className="font-mono text-slate-700 dark:text-slate-300 truncate">
                {pendingDraftAttachment.filename} ({Math.ceil(pendingDraftAttachment.sizeBytes / 1024)} KB)
              </span>
              <button
                type="button"
                onClick={() => setPreviewAttachment(pendingDraftAttachment)}
                className="inline-flex items-center gap-1.5 text-indigo-600 dark:text-indigo-400 font-medium hover:underline"
              >
                <Eye className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.originalDocViewBtn}</span>
              </button>
            </div>
          )}

          <div>
            <label
              htmlFor="inv-vendor"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              {t.vendorLabel}
            </label>
            <input
              id="inv-vendor"
              required
              value={vendor}
              onChange={(e) => setVendor(e.target.value)}
              placeholder="OVHcloud SAS"
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label
              htmlFor="inv-num"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              {t.invoiceNumLabel}
            </label>
            <input
              id="inv-num"
              required
              value={invoiceNumber}
              onChange={(e) => setInvoiceNumber(e.target.value)}
              placeholder="FR-2026-019"
              className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label
              htmlFor="inv-date"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              {t.issueDateLabel}
            </label>
            <input
              id="inv-date"
              type="date"
              required
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label
              htmlFor="inv-type"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              {t.typeAndCurrencyLabel}
            </label>
            <div className="flex gap-2">
              <select
                id="inv-type"
                value={invType}
                onChange={(e) => setInvType(e.target.value as 'expense' | 'income')}
                className="flex-1 px-2.5 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="expense">{t.expenseOpt}</option>
                <option value="income">{t.incomeOpt}</option>
              </select>
              <select
                aria-label={t.invoiceCurrencyAria}
                value={currency}
                onChange={(e) => setCurrency(e.target.value as CurrencyCode)}
                className="w-24 px-2.5 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
              >
                <option value="EUR">EUR</option>
                <option value="BRL">BRL</option>
                <option value="USD">USD</option>
                <option value="GBP">GBP</option>
              </select>
            </div>
          </div>
          <div>
            <label
              htmlFor="inv-sub"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              {t.subtotalNoVatLabel}
            </label>
            <input
              id="inv-sub"
              type="number"
              step="0.01"
              min="0"
              required
              value={subtotal}
              onChange={(e) => setSubtotal(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label
              htmlFor="inv-tax"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              {t.vatRateLabel}
            </label>
            <input
              id="inv-tax"
              type="number"
              step="0.1"
              min="0"
              max="100"
              required
              value={taxRate}
              onChange={(e) => setTaxRate(e.target.value)}
              className="w-full px-3 py-2 text-sm font-mono bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label
              htmlFor="inv-cat"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              {t.accountingCategoryLabel}
            </label>
            <input
              id="inv-cat"
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div>
            <label
              htmlFor="inv-cc"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              {t.costCenterLabel}
            </label>
            <input
              id="inv-cc"
              value={costCenter}
              onChange={(e) => setCostCenter(e.target.value)}
              placeholder={t.optionalPlaceholder}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>
          <div className="sm:col-span-2 lg:col-span-4">
            <label
              htmlFor="inv-items"
              className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
            >
              {t.itemsDescLabel}
            </label>
            <input
              id="inv-items"
              value={itemsSummary}
              onChange={(e) => setItemsSummary(e.target.value)}
              placeholder={t.optionalPlaceholder}
              className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          {customFieldDefinitions &&
            customFieldDefinitions
              .filter((cf) => cf.target === 'invoice')
              .map((cf) => (
                <div key={cf.id}>
                  <label
                    htmlFor={`cf-${cf.id}`}
                    className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1"
                  >
                    {cf.label}
                  </label>
                  <input
                    id={`cf-${cf.id}`}
                    type={cf.type === 'number' ? 'number' : cf.type === 'date' ? 'date' : 'text'}
                    required={Boolean(cf.required)}
                    value={customValues[cf.key] || ''}
                    onChange={(e) =>
                      setCustomValues((prev) => ({ ...prev, [cf.key]: e.target.value }))
                    }
                    className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
                  />
                </div>
              ))}

          <div className="sm:col-span-2 lg:col-span-4 flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={() => {
                setShowManualForm(false);
                setPendingDraftAttachment(null);
                setPendingDraftSource('manual');
                setFreeNotice('');
              }}
              className="px-4 min-h-[40px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg"
            >
              {t.cancelBtn}
            </button>
            <button
              type="submit"
              className="px-4 min-h-[40px] text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg"
            >
              {t.saveInvoiceBtn}
            </button>
          </div>
        </form>
      )}

      {/* Search & Filter Toolbar */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
        <div className="p-4 border-b border-slate-200 dark:border-slate-800 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="relative flex-1 w-full md:max-w-sm">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-2.5" aria-hidden="true" />
            <input
              type="search"
              aria-label={t.searchInvoicesAria}
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.searchInvoicesPlaceholder}
              className="w-full pl-9 pr-3 py-2 text-xs bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-lg">
              {(['all', 'expense', 'income'] as const).map((tp) => (
                <button
                  key={tp}
                  type="button"
                  onClick={() => setTypeFilter(tp)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md whitespace-nowrap ${
                    typeFilter === tp
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white shadow-sm'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {tp === 'all' ? t.filterAll : tp === 'expense' ? t.filterExpenses : t.filterIncome}
                </button>
              ))}
            </div>

            {uniqueCostCenters.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500 font-medium whitespace-nowrap">Centro:</span>
                <select
                  value={costCenterFilter}
                  onChange={(e) => setCostCenterFilter(e.target.value)}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                >
                  <option value="all">{t.allCostCentersOpt}</option>
                  {uniqueCostCenters.map((cc) => (
                    <option key={cc} value={cc}>
                      {getLocalizedCostCenter(cc, t) || cc}
                    </option>
                  ))}
                </select>
              </div>
            )}

            {branches && branches.length > 0 && (
              <div className="flex items-center gap-1.5 text-xs">
                <span className="text-slate-500 font-medium whitespace-nowrap">Filial:</span>
                <select
                  value={branchFilter}
                  onChange={(e) => {
                    setBranchFilter(e.target.value);
                    if (onSelectBranch) onSelectBranch(e.target.value);
                  }}
                  className="px-2.5 py-1.5 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                >
                  <option value="all">Todas as filiais</option>
                  {branches.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} ({b.code}){b.isHeadquarters ? ' · Matriz' : ''}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>
        </div>

        {/* Chronological Month-by-Month Accordion Ledger */}
        {monthGroups.length === 0 ? (
          <div className="py-12 px-4 text-center text-xs text-slate-500">{t.noMatchingInvoices}</div>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {monthGroups.map((group) => {
              const isCollapsed = collapsedMonths.has(group.month);
              const groupIncomeDisplay = convertCurrency(
                group.totalIncomeEur,
                'EUR',
                displayCurrency,
              );
              const groupExpenseDisplay = convertCurrency(
                group.totalExpenseEur,
                'EUR',
                displayCurrency,
              );

              return (
                <section key={group.month} className="bg-white dark:bg-slate-900">
                  <button
                    type="button"
                    onClick={() => toggleMonthCollapsed(group.month)}
                    aria-expanded={!isCollapsed}
                    className="w-full px-4 py-3 bg-slate-50/80 dark:bg-slate-950/50 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 flex flex-wrap items-center justify-between gap-2 text-left transition-colors"
                  >
                    <div className="flex items-center gap-2 min-w-0">
                      {isCollapsed ? (
                        <ChevronRight className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                      ) : (
                        <ChevronDown className="w-4 h-4 text-slate-500 shrink-0" aria-hidden="true" />
                      )}
                      <span className="font-mono text-xs sm:text-sm font-bold text-slate-900 dark:text-white">
                        {group.month}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 dark:text-slate-400">
                        ({group.count} {t.invoicesCountLabel})
                      </span>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 text-xs font-mono tabular-nums">
                      {group.totalIncomeEur > 0 && (
                        <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                          +{formatMoney(groupIncomeDisplay, displayCurrency)}
                        </span>
                      )}
                      {group.totalExpenseEur > 0 && (
                        <span className="text-slate-700 dark:text-slate-300 font-semibold">
                          -{formatMoney(groupExpenseDisplay, displayCurrency)}
                        </span>
                      )}
                    </div>
                  </button>

                  {!isCollapsed && (
                    <>
                      {/* Mobile Cards */}
                      <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                        {group.invoices.map((inv) => {
                          const conv = convertCurrency(
                            inv.totalAmount,
                            inv.currency,
                            displayCurrency,
                          );
                          const locVendor = getLocalizedInvoiceVendor(inv, t);
                          const locCategory = getLocalizedInvoiceCategory(inv, t);
                          const hasDoc = storedAttachmentIds.has(inv.id);

                          return (
                            <div key={inv.id} className="p-4 space-y-2.5 text-xs">
                              <div className="flex items-start justify-between gap-2">
                                <div className="min-w-0">
                                  <p className="font-semibold text-slate-900 dark:text-white truncate">
                                    {locVendor}
                                  </p>
                                  <p className="font-mono text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                                    {inv.issueDate} · {inv.invoiceNumber}
                                  </p>
                                  <p className="text-[11px] text-slate-500 dark:text-slate-400">
                                    {locCategory} · {sourceLabel(inv.source)}
                                  </p>
                                </div>
                                <p
                                  className={`font-mono text-sm font-bold tabular-nums shrink-0 ${
                                    inv.type === 'income'
                                      ? 'text-emerald-700 dark:text-emerald-400'
                                      : 'text-slate-900 dark:text-white'
                                  }`}
                                >
                                  {inv.type === 'income' ? '+' : '-'}
                                  {formatMoney(conv, displayCurrency)}
                                </p>
                              </div>

                              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                                <select
                                  aria-label={`${t.invoiceStatusAriaPrefix} ${inv.invoiceNumber}`}
                                  value={inv.status}
                                  onChange={(e) =>
                                    onUpdateStatus(inv.id, e.target.value as Invoice['status'])
                                  }
                                  className="px-2.5 min-h-[38px] text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                                >
                                  <option value="pending">{t.statusPending}</option>
                                  <option value="paid">{t.statusPaid}</option>
                                  <option value="reconciled">{t.statusReconciled}</option>
                                </select>

                                <div className="flex items-center gap-1.5">
                                  {hasDoc && (
                                    <button
                                      type="button"
                                      onClick={() => handleOpenOriginalDoc(inv.id)}
                                      aria-label={t.originalDocViewBtn}
                                      title={t.originalDocViewBtn}
                                      className="p-2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-indigo-600 dark:text-indigo-400 border border-indigo-200 dark:border-indigo-800 rounded-md"
                                    >
                                      <Eye className="w-4 h-4" />
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      await deleteInvoiceAttachment(inv.id);
                                      setStoredAttachmentIds((prev) => {
                                        const next = new Set(prev);
                                        next.delete(inv.id);
                                        return next;
                                      });
                                      await onDeleteInvoice(inv.id);
                                    }}
                                    aria-label={`${t.deleteInvoiceAriaPrefix} ${inv.invoiceNumber}`}
                                    className="p-2 min-h-[38px] min-w-[38px] inline-flex items-center justify-center text-slate-400 hover:text-red-600 rounded-md"
                                  >
                                    <Trash2 className="w-4 h-4" />
                                  </button>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>

                      {/* Desktop Table */}
                      <div className="hidden md:block overflow-x-auto">
                        <table className="w-full text-left border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-slate-200 dark:border-slate-800 text-slate-500 dark:text-slate-400">
                              <th className="py-2.5 px-4 font-medium">{t.colDate}</th>
                              <th className="py-2.5 px-4 font-medium">{t.colVendorNum}</th>
                              <th className="py-2.5 px-4 font-medium">{t.colSource}</th>
                              <th className="py-2.5 px-4 font-medium text-right">{t.colVat}</th>
                              <th className="py-2.5 px-4 font-medium text-right">{t.colOriginal}</th>
                              <th className="py-2.5 px-4 font-medium text-right">
                                {t.colTotal} ({displayCurrency})
                              </th>
                              <th className="py-2.5 px-4 font-medium">{t.colStatus}</th>
                              <th className="py-2.5 px-4 font-medium text-right">{t.colActions}</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                            {group.invoices.map((inv) => {
                              const conv = convertCurrency(
                                inv.totalAmount,
                                inv.currency,
                                displayCurrency,
                              );
                              const locVendor = getLocalizedInvoiceVendor(inv, t);
                              const locCategory = getLocalizedInvoiceCategory(inv, t);
                              const locCostCenter = getLocalizedCostCenter(inv.costCenter, t);
                              const hasDoc = storedAttachmentIds.has(inv.id);

                              return (
                                <tr
                                  key={inv.id}
                                  className="hover:bg-slate-50 dark:hover:bg-slate-800/50"
                                >
                                  <td className="py-3 px-4 font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    {inv.issueDate}
                                  </td>
                                  <td className="py-3 px-4">
                                    <p className="font-medium text-slate-900 dark:text-white">
                                      {locVendor}
                                    </p>
                                    <p className="text-slate-500 dark:text-slate-400 font-mono">
                                      {inv.invoiceNumber} · {locCategory}
                                      {locCostCenter && (
                                        <span className="ml-1 text-slate-400 font-sans text-[11px]">
                                          · {locCostCenter}
                                        </span>
                                      )}
                                      {inv.documentKind === 'payroll_entry' && (
                                        <span className="ml-1.5 inline-block px-1.5 py-0.5 text-[10px] font-sans font-semibold bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 rounded">
                                          {t.payrollBadge}
                                        </span>
                                      )}
                                    </p>
                                  </td>
                                  <td className="py-3 px-4 text-slate-500 dark:text-slate-400 whitespace-nowrap">
                                    {sourceLabel(inv.source)}
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    {inv.taxRate}% ({formatMoney(inv.taxAmount, inv.currency)})
                                  </td>
                                  <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-600 dark:text-slate-300 whitespace-nowrap">
                                    {formatMoney(inv.totalAmount, inv.currency)}
                                  </td>
                                  <td
                                    className={`py-3 px-4 text-right font-mono font-semibold tabular-nums whitespace-nowrap ${
                                      inv.type === 'income'
                                        ? 'text-emerald-700 dark:text-emerald-400'
                                        : 'text-slate-900 dark:text-white'
                                    }`}
                                  >
                                    {inv.type === 'income' ? '+' : '-'}
                                    {formatMoney(conv, displayCurrency)}
                                  </td>
                                  <td className="py-3 px-4">
                                    <select
                                      aria-label={`${t.invoiceStatusAriaPrefix} ${inv.invoiceNumber}`}
                                      value={inv.status}
                                      onChange={(e) =>
                                        onUpdateStatus(inv.id, e.target.value as Invoice['status'])
                                      }
                                      className="px-2 py-1 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-md"
                                    >
                                      <option value="pending">{t.statusPending}</option>
                                      <option value="paid">{t.statusPaid}</option>
                                      <option value="reconciled">{t.statusReconciled}</option>
                                    </select>
                                  </td>
                                  <td className="py-3 px-4 text-right whitespace-nowrap">
                                    <div className="inline-flex items-center gap-1">
                                      {hasDoc && (
                                        <button
                                          type="button"
                                          onClick={() => handleOpenOriginalDoc(inv.id)}
                                          aria-label={t.originalDocViewBtn}
                                          title={t.originalDocViewBtn}
                                          className="p-1.5 text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/50 rounded-md transition-colors"
                                        >
                                          <Eye className="w-4 h-4" />
                                        </button>
                                      )}
                                      <button
                                        type="button"
                                        onClick={async () => {
                                          await deleteInvoiceAttachment(inv.id);
                                          setStoredAttachmentIds((prev) => {
                                            const next = new Set(prev);
                                            next.delete(inv.id);
                                            return next;
                                          });
                                          await onDeleteInvoice(inv.id);
                                        }}
                                        aria-label={`${t.deleteInvoiceAriaPrefix} ${inv.invoiceNumber}`}
                                        className="p-1.5 text-slate-400 hover:text-red-600 rounded-md transition-colors"
                                      >
                                        <Trash2 className="w-4 h-4" />
                                      </button>
                                    </div>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>
                    </>
                  )}
                </section>
              );
            })}
          </div>
        )}
      </div>

      {/* Original Document Attachment Preview Modal */}
      {previewAttachment && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={t.originalDocModalTitle}
          className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-3 sm:p-6"
        >
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl max-w-3xl w-full p-4 sm:p-6 space-y-4 shadow-xl max-h-[92vh] flex flex-col">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <h3 className="font-display text-sm sm:text-base font-bold text-slate-900 dark:text-white">
                  {t.originalDocModalTitle}
                </h3>
                <p className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate">
                  {previewAttachment.filename}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                aria-label={t.closeDetailsBtn}
                className="p-2 rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="flex-1 overflow-auto bg-slate-50 dark:bg-slate-950 rounded-xl border border-slate-200 dark:border-slate-800 p-2 sm:p-4 flex items-center justify-center">
              {previewAttachment.mimeType.startsWith('image/') ? (
                <img
                  src={previewAttachment.dataUrl}
                  alt={previewAttachment.filename}
                  className="max-h-[60vh] w-auto object-contain rounded-lg"
                />
              ) : previewAttachment.mimeType === 'application/pdf' ? (
                <iframe
                  src={previewAttachment.dataUrl}
                  title={previewAttachment.filename}
                  className="w-full h-[60vh] rounded-lg border border-slate-200 dark:border-slate-800 bg-white"
                />
              ) : (
                <div className="text-center space-y-2 py-8">
                  <FileText className="w-8 h-8 text-slate-400 mx-auto" />
                  <p className="text-xs text-slate-500">{previewAttachment.filename}</p>
                </div>
              )}
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2">
              <a
                href={previewAttachment.dataUrl}
                download={previewAttachment.filename}
                className="inline-flex items-center gap-2 px-4 min-h-[40px] text-xs font-semibold text-white bg-indigo-600 hover:bg-indigo-500 rounded-lg"
              >
                <Download className="w-3.5 h-3.5" aria-hidden="true" />
                <span>{t.originalDocDownloadBtn}</span>
              </a>
              <button
                type="button"
                onClick={() => setPreviewAttachment(null)}
                className="px-4 min-h-[40px] text-xs font-medium border border-slate-200 dark:border-slate-700 rounded-lg text-slate-700 dark:text-slate-200"
              >
                {t.closeDetailsBtn}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
