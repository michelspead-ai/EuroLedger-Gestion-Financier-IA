import React, { useState } from 'react';
import { UploadCloud, CheckCircle2, AlertTriangle, FileSpreadsheet, X } from 'lucide-react';
import type { CsvMappingConfig, Invoice, LanguageCode } from '../types';
import { getTranslations } from '../lib/i18n';
import { parseCsvWithMapping } from '../utils/finance';

interface CsvImportModalProps {
  isOpen: boolean;
  onClose: () => void;
  onImport: (invoices: Invoice[]) => void;
  existingInvoices: Invoice[];
  userId: string;
  language: LanguageCode;
}

const PRESET_MAPPINGS: CsvMappingConfig[] = [
  {
    id: 'preset_euroledger',
    name: 'EuroLedger Padrão (Data; Fornecedor; Total; Categoria; CentroCusto)',
    origin: 'EuroLedger Standard',
    delimiter: ';',
    hasHeader: true,
    dateColumn: 'Data',
    dateFormat: 'YYYY-MM-DD',
    vendorColumn: 'Fornecedor',
    amountColumn: 'Total',
    categoryColumn: 'Categoria',
    costCenterColumn: 'CentroCusto',
  },
  {
    id: 'preset_bnp',
    name: 'BNP Paribas / Crédit Agricole (Extrato bancário / Faturas)',
    origin: 'Banque Française',
    delimiter: ';',
    hasHeader: true,
    dateColumn: 'Date opération',
    dateFormat: 'DD/MM/YYYY',
    vendorColumn: 'Libellé',
    amountColumn: 'Montant',
  },
  {
    id: 'preset_shopify',
    name: 'Shopify / E-commerce Orders CSV',
    origin: 'Shopify Store',
    delimiter: ',',
    hasHeader: true,
    dateColumn: 'Created at',
    dateFormat: 'YYYY-MM-DD',
    vendorColumn: 'Customer / Channel',
    amountColumn: 'Total',
  },
];

export const CsvImportModal: React.FC<CsvImportModalProps> = ({
  isOpen,
  onClose,
  onImport,
  existingInvoices,
  userId,
  language,
}) => {
  const t = getTranslations(language);
  const [selectedPresetId, setSelectedPresetId] = useState('preset_euroledger');
  const [csvContent, setCsvContent] = useState('');
  const [parsedResult, setParsedResult] = useState<{
    validRows: Invoice[];
    duplicates: Invoice[];
    errors: string[];
  } | null>(null);

  if (!isOpen) return null;

  const activePreset = PRESET_MAPPINGS.find((p) => p.id === selectedPresetId) || PRESET_MAPPINGS[0];

  const handlePreview = () => {
    if (!csvContent.trim()) return;
    const res = parseCsvWithMapping({
      csvText: csvContent,
      config: activePreset,
      existingInvoices,
      defaultUserId: userId,
    });
    setParsedResult(res);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = String(evt.target?.result || '');
      setCsvContent(text);
      const res = parseCsvWithMapping({
        csvText: text,
        config: activePreset,
        existingInvoices,
        defaultUserId: userId,
      });
      setParsedResult(res);
    };
    reader.readAsText(file, 'UTF-8');
  };

  const handleConfirmImport = () => {
    if (!parsedResult || parsedResult.validRows.length === 0) return;
    onImport(parsedResult.validRows);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-950/60 backdrop-blur-xs">
      <div className="relative w-full max-w-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-xl flex flex-col max-h-[90vh] overflow-hidden">
        {/* Header */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5">
            <div className="p-2 bg-indigo-50 dark:bg-indigo-950/50 text-indigo-600 dark:text-indigo-400 rounded-lg">
              <FileSpreadsheet className="w-5 h-5" aria-hidden="true" />
            </div>
            <div>
              <h2 className="font-display text-base font-bold text-slate-900 dark:text-white">
                {t.csvModalTitle}
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {t.csvModalSubtitle}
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

        {/* Body */}
        <div className="p-6 space-y-5 overflow-y-auto">
          {/* Preset Selector */}
          <div>
            <label htmlFor="csv-preset-select" className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
              {t.csvPresetLabel}
            </label>
            <select
              id="csv-preset-select"
              value={selectedPresetId}
              onChange={(e) => {
                setSelectedPresetId(e.target.value);
                setParsedResult(null);
              }}
              className="w-full px-3 py-2 text-xs bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            >
              {PRESET_MAPPINGS.map((p) => (
                <option key={p.id} value={p.id}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>

          {/* File input or text drop */}
          <div className="space-y-2">
            <label htmlFor="csv-file-upload" className="block text-xs font-semibold text-slate-700 dark:text-slate-300">
              {t.csvFileSelectLabel}
            </label>
            <div className="flex items-center gap-3">
              <label
                htmlFor="csv-file-upload"
                className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
              >
                <UploadCloud className="w-4 h-4 text-slate-500" aria-hidden="true" />
                <span>{t.csvBrowseBtn}</span>
              </label>
              <input
                id="csv-file-upload"
                type="file"
                accept=".csv,.txt"
                onChange={handleFileUpload}
                className="sr-only"
              />
              <span className="text-xs text-slate-500">
                {csvContent ? `${csvContent.split('\n').length} linhas carregadas` : t.csvNoFileChosen}
              </span>
            </div>
          </div>

          {/* Direct Textarea */}
          <div>
            <label htmlFor="csv-textarea" className="block text-xs font-medium text-slate-600 dark:text-slate-400 mb-1">
              {t.csvPasteTextareaLabel}
            </label>
            <textarea
              id="csv-textarea"
              rows={4}
              value={csvContent}
              onChange={(e) => {
                setCsvContent(e.target.value);
                setParsedResult(null);
              }}
              placeholder={`Data;Fornecedor;Total;Categoria;CentroCusto\n2026-11-20;Métro Cash & Carry;350.00;Ingredientes;Cozinha\n2026-11-21;EDF Électricité;180.50;Energia;Salão`}
              className="w-full p-3 text-xs font-mono bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:outline-hidden"
            />
          </div>

          {!parsedResult && csvContent && (
            <button
              type="button"
              onClick={handlePreview}
              className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 rounded-lg hover:bg-slate-800"
            >
              {t.csvPreviewBtn}
            </button>
          )}

          {/* Validation & Preview Output */}
          {parsedResult && (
            <div className="space-y-4 pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="grid grid-cols-2 gap-3 text-xs">
                <div className="p-3 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800 rounded-xl flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                  <span className="font-semibold text-emerald-800 dark:text-emerald-300">
                    {parsedResult.validRows.length} {t.csvValidRowsCount}
                  </span>
                </div>
                <div className="p-3 bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800 rounded-xl flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                  <span className="font-semibold text-amber-800 dark:text-amber-300">
                    {parsedResult.duplicates.length} {t.csvDuplicatesIgnoredCount}
                  </span>
                </div>
              </div>

              {parsedResult.validRows.length > 0 && (
                <div className="max-h-48 overflow-y-auto border border-slate-200 dark:border-slate-800 rounded-lg">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-slate-800/60 text-slate-500 border-b border-slate-200 dark:border-slate-800">
                      <tr>
                        <th className="py-2 px-3">Data</th>
                        <th className="py-2 px-3">Fornecedor</th>
                        <th className="py-2 px-3 text-right">Total</th>
                        <th className="py-2 px-3">Categoria</th>
                        <th className="py-2 px-3">Centro de Custo</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                      {parsedResult.validRows.slice(0, 10).map((r) => (
                        <tr key={r.id}>
                          <td className="py-1.5 px-3 font-mono">{r.issueDate}</td>
                          <td className="py-1.5 px-3 font-medium text-slate-900 dark:text-white truncate max-w-[140px]">
                            {r.vendor}
                          </td>
                          <td className="py-1.5 px-3 text-right font-mono tabular-nums">
                            {r.totalAmount.toFixed(2)} €
                          </td>
                          <td className="py-1.5 px-3 text-slate-500">{r.category}</td>
                          <td className="py-1.5 px-3 text-slate-400 font-mono text-[11px]">{r.costCenter || '—'}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-950/50">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 text-xs font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-lg"
          >
            {t.cancelBtn}
          </button>
          <button
            type="button"
            disabled={!parsedResult || parsedResult.validRows.length === 0}
            onClick={handleConfirmImport}
            className="px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-indigo-600 hover:bg-slate-800 dark:hover:bg-indigo-700 rounded-lg disabled:opacity-40 disabled:cursor-not-allowed transition-colors"
          >
            {t.csvConfirmImportBtn}
          </button>
        </div>
      </div>
    </div>
  );
};
