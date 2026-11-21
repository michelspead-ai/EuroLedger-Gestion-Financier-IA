export type AppMode = 'demo' | 'production';
export type CurrencyCode = 'EUR' | 'BRL' | 'USD' | 'GBP';
export type PlanId = 'free' | 'pro' | 'business' | 'gold';
export type StripeStatus = 'none' | 'active' | 'past_due' | 'canceled' | 'trialing' | 'vip_override';
export type LanguageCode = 'pt' | 'fr' | 'en' | 'es';
export type PeriodFilter =
  | 'week'
  | '7d'
  | '30d'
  | '90d'
  | '12m'
  | 'ytd'
  | 'month'
  | 'month_range'
  | 'year'
  | 'all'
  | 'custom';

export type ByokAiProvider = 'gemini' | 'openai' | 'anthropic' | 'custom';

export interface ByokConfig {
  provider: ByokAiProvider;
  apiKey: string;
  model?: string;
  endpoint?: string;
}

export interface PlanConfig {
  id: PlanId;
  name: string;
  audience: string;
  priceEur: number;
  monthlyLimit: number;
  overageUnitEur: number;
  hardBlocked: boolean;
  requiresByok: boolean;
}

export interface UserProfile {
  uid: string;
  email: string;
  displayName: string;
  plan: PlanId;
  stripeStatus: StripeStatus;
  stripeCustomerId?: string;
  stripeSubscriptionId?: string;
  monthlyInvoicesUsed: number;
  usageMonth: string; // YYYY-MM
  goldOverageCapEur?: number;
  vipCode?: string;
  vipExpiresAt?: string;
  vipQuotaLimit?: number;
  gdprConsent: boolean;
  gdprConsentAt: string;
  preferredCurrency: CurrencyCode;
  preferredLanguage: LanguageCode;
  companySegment?: CompanySegment;
  companyName?: string;
  vatNumber?: string;
  countryCode?: string;
  defaultVatRate?: number;
  purchaseApprovalLimitEur?: number;
  branches?: Branch[];
  customFieldDefinitions?: CustomFieldDefinition[];
  enabledModules?: {
    cashFlowForecast?: boolean;
    branches?: boolean;
    purchaseOrders?: boolean;
    monthlyClosing?: boolean;
    costCenters?: boolean;
    customFields?: boolean;
  };
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InvoiceLineItem {
  description: string;
  quantity: number;
  unitPrice: number;
  sku?: string;
}

export type SushiChannel = 'dine_in' | 'takeaway' | 'delivery';

export type ExpenseCategoryGroup =
  | 'fixed_rent'
  | 'fixed_payroll'
  | 'variable_ingredients'
  | 'variable_packaging'
  | 'variable_energy'
  | 'variable_commissions'
  | 'variable_maintenance';

export interface Invoice {
  id: string;
  userId: string;
  vendor: string;
  invoiceNumber: string;
  issueDate: string; // YYYY-MM-DD
  dueDate?: string;
  paidAt?: string; // Confirmed YYYY-MM-DD receipt/payment date (never inferred from issueDate)
  type: 'expense' | 'income';
  documentKind?: 'invoice' | 'credit_note' | 'payroll_entry';
  salesChannel?: SushiChannel;
  expenseCategoryGroup?: ExpenseCategoryGroup;
  category: string;
  currency: CurrencyCode;
  subtotal: number;
  taxRate: number; // % e.g. 20 for TVA France, 23 for IVA Portugal
  taxAmount: number;
  totalAmount: number;
  eurEquivalent: number;
  sha256Hash: string;
  status: 'pending' | 'paid' | 'reconciled';
  source: 'manual' | 'upload' | 'camera' | 'email';
  costCenter?: string;
  branchId?: string;
  itemsSummary?: string;
  lineItems?: InvoiceLineItem[];
  customFields?: Record<string, unknown>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryItem {
  id: string;
  userId: string;
  sku: string;
  name: string;
  category: string;
  quantity: number;
  minStock: number;
  maxStock?: number;
  unitCost: number;
  currency: CurrencyCode;
  unit?: string;
  branchId?: string;
  lotNumber?: string;
  supplierName?: string;
  expiryDate?: string; // YYYY-MM-DD
  customFields?: Record<string, unknown>;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface InventoryMonthlyLedgerEntry {
  month: string; // YYYY-MM
  sku: string;
  name: string;
  unit: string;
  lotNumber: string;
  supplierName: string;
  expiryDate: string; // YYYY-MM-DD
  openingQty: number;
  purchasesQty: number;
  recipeConsumptionQty: number;
  wasteOrReturnQty: number;
  closingQty: number;
}

export interface BankTransaction {
  id: string;
  userId: string;
  date: string; // YYYY-MM-DD
  description: string;
  amount: number;
  currency: CurrencyCode;
  reconciled: boolean;
  costCenter?: string;
  branchId?: string;
  matchedInvoiceId?: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AccountantShare {
  id: string;
  ownerId: string;
  ownerLabel: string;
  accountantEmail?: string;
  active: boolean;
  expiresAt?: string;
  ledgerJson: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface VipKey {
  code: string;
  daysValid: number;
  maxQuota: number;
  maxUses: number;
  usedCount: number;
  active: boolean;
  createdBy: string;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLog {
  id: string;
  userId: string;
  action: string;
  plan: PlanId;
  metadataSummary: string;
  createdAt?: string | unknown;
}

export type EmailProvider = 'gmail' | 'outlook';

export interface EmailCandidate {
  messageId: string;
  threadId: string;
  provider: EmailProvider;
  subject: string;
  from: string;
  date: string;
  snippet: string;
  bodyText?: string;
  attachments: Array<{
    attachmentId: string;
    filename: string;
    mimeType: string;
    size: number;
    inlineData?: string;
  }>;
}

export type GmailCandidate = EmailCandidate;

export interface PublicRuntimeConfig {
  appMode: AppMode;
  adminConfigured: boolean;
  stripeConfigured: boolean;
  ecbRates: Record<CurrencyCode, number>;
  ecbRatesSource: string;
  ecbRatesDate: string;
  outlookClientId?: string;
}

export type CompanySegment =
  | 'restaurant'
  | 'retail'
  | 'services'
  | 'construction'
  | 'wholesale'
  | 'craft_manufacturing'
  | 'recurring_services'
  | 'association_nonprofit'
  | 'custom';

export interface SegmentPresetConfig {
  segment: CompanySegment;
  name: Record<LanguageCode, string>;
  description: Record<LanguageCode, string>;
  suggestedIncomeCategories: Record<LanguageCode, string[]>;
  suggestedExpenseCategories: Record<LanguageCode, string[]>;
  suggestedUnits: Record<LanguageCode, string[]>;
  suggestedCostCenters?: Record<LanguageCode, string[]>;
  keyModules: Array<
    | 'recipes'
    | 'lots_expiry'
    | 'returns_replenish'
    | 'projects_services'
    | 'custom_inventory'
    | 'job_costing'
    | 'warehouses'
    | 'recurring_billing'
    | 'grants_funds'
  >;
  kpiHighlights: Record<LanguageCode, string[]>;
}

export interface CsvMappingConfig {
  id: string;
  name: string;
  origin: string;
  delimiter: ',' | ';' | '\t';
  hasHeader: boolean;
  dateColumn: string;
  dateFormat: 'YYYY-MM-DD' | 'DD/MM/YYYY' | 'MM/DD/YYYY';
  vendorColumn: string;
  invoiceNumberColumn?: string;
  amountColumn: string;
  typeColumn?: string;
  categoryColumn?: string;
  vatRateColumn?: string;
  costCenterColumn?: string;
}

export interface CostCenterSummary {
  costCenter: string;
  totalIncome: number;
  totalExpense: number;
  netMargin: number;
  marginPercent: number;
  invoiceCount: number;
}

export type TicketCategory = 'bug' | 'feature' | 'billing' | 'account' | 'other';
export type TicketPriority = 'low' | 'medium' | 'high' | 'urgent';
export type TicketStatus = 'open' | 'in_progress' | 'waiting_user' | 'resolved' | 'closed';

export interface TicketMessage {
  id: string;
  authorId: string;
  authorRole: 'user' | 'support' | 'system';
  authorName: string;
  text: string;
  isInternalNote: boolean;
  createdAt: string;
}

export interface TicketStatusChange {
  status: TicketStatus;
  changedBy: string;
  changedAt: string;
  reason?: string;
}

export interface SupportTicket {
  id: string;
  protocol: string;
  userId: string;
  userEmail: string;
  title: string;
  category: TicketCategory;
  priority: TicketPriority;
  status: TicketStatus;
  affectedModule?: string;
  resolutionVersion?: string;
  assignedTo?: string;
  diagnosticData?: {
    appVersion: string;
    userAgent: string;
    module: string;
    errorCode?: string;
  };
  messages: TicketMessage[];
  statusHistory: TicketStatusChange[];
  idempotencyKey?: string;
  userFeedbackScore?: 'helpful' | 'not_helpful';
  createdAt: string;
  updatedAt: string;
}

export interface AppFeedback {
  id: string;
  userId: string;
  userEmail: string;
  type: 'problem' | 'suggestion';
  module: string;
  description: string;
  createdAt: string;
}

export interface ServiceStatusItem {
  id: string;
  nameKey: string;
  status: 'operational' | 'degraded' | 'maintenance' | 'outage';
  updatedAt: string;
  incidents?: Array<{
    id: string;
    title: string;
    status: 'investigating' | 'identified' | 'monitoring' | 'resolved';
    createdAt: string;
    updatedAt: string;
    message: string;
    linkedTicketProtocols?: string[];
  }>;
}
export interface CustomFieldDefinition {
  id: string;
  form?: 'invoice' | 'inventory' | 'contact';
  target?: 'invoice' | 'inventory' | 'contact';
  key: string;
  label: string;
  type: 'text' | 'number' | 'date' | 'select' | 'boolean';
  options?: string[];
  required?: boolean;
  defaultValue?: unknown;
  showInList?: boolean;
}

export interface Branch {
  id: string;
  name: string;
  code?: string;
  isHeadquarters?: boolean;
  isMain?: boolean;
  address?: string;
  city?: string;
  active?: boolean;
}

export interface InventoryTransfer {
  id: string;
  fromBranchId: string;
  toBranchId: string;
  sku: string;
  quantity: number;
  date: string; // YYYY-MM-DD
  notes?: string;
  transferCostEur: number;
}

export interface PurchaseOrderItem {
  sku: string;
  description: string;
  quantity: number;
  receivedQty?: number;
  invoicedQty?: number;
  unitPrice: number;
  unitCost?: number;
  taxRate?: number;
  totalAmount: number;
}

export interface PurchaseOrderReceipt {
  id: string;
  orderId?: string;
  date?: string;
  receivedAt?: string;
  receivedBy: string;
  items: Array<{ sku: string; quantity: number }>;
  notes?: string;
}

export type PurchaseOrderStatus =
  | 'draft'
  | 'pending_approval'
  | 'approved'
  | 'partially_received'
  | 'received'
  | 'invoiced'
  | 'canceled';

export interface PurchaseOrder {
  id: string;
  userId?: string;
  orderNumber: string;
  poNumber?: string;
  vendor: string;
  date: string; // YYYY-MM-DD
  issueDate?: string;
  dueDate?: string;
  status: PurchaseOrderStatus;
  items: PurchaseOrderItem[];
  subtotal: number;
  taxAmount: number;
  totalAmount: number;
  totalAmountEur?: number;
  approvalLimitEur?: number;
  currency: CurrencyCode;
  branchId?: string;
  approvedBy?: string;
  approvedAt?: string;
  approvalRequired?: boolean;
  receipts: PurchaseOrderReceipt[];
  linkedInvoiceId?: string;
  notes?: string;
  createdAt?: unknown;
}

export interface MonthlyClosing {
  id: string;
  month: string; // YYYY-MM
  closedAt: string;
  closedBy: string;
  version: number;
  status: 'closed' | 'reopened';
  snapshot: {
    totalIncome: number;
    totalExpense: number;
    netResult: number;
    vatPayable: number;
    stockValuationEur: number;
    invoiceCount: number;
    reportHash: string;
  };
  reopenings: Array<{
    reopenedAt: string;
    reopenedBy: string;
    reason: string;
    approvedBy: string;
  }>;
}

export interface CashFlowForecastItem {
  date: string;
  type: 'income' | 'expense';
  description: string;
  amountEur: number;
  runningBalanceEur: number;
  source: 'confirmed_bank' | 'invoice_due' | 'recurring';
  isShortfallTrigger?: boolean;
}

export interface CashFlowForecastSummary {
  currentConfirmedBalanceEur: number;
  projectedBalance30dEur: number;
  projectedBalance60dEur: number;
  projectedBalance90dEur: number;
  minimumProjectedBalanceEur: number;
  firstShortfallDate?: string;
  firstShortfallDeficitEur?: number;
  shortfallExplanatoryItems: CashFlowForecastItem[];
  forecastItems: CashFlowForecastItem[];
}
