import type { LanguageCode } from '../types';

export interface Translations {
  // Brand & Shell
  appTagline: string;
  demoBanner: string;
  languageSelectLabel: string;
  openNavAria: string;
  closeMenuAria: string;
  mainNavAria: string;
  displayCurrencyAria: string;
  installAppBtn: string;
  installIosBtn: string;
  lightThemeAria: string;
  darkThemeAria: string;
  iosInstallTitle: string;
  iosInstallStep1: string;
  iosInstallStep2: string;
  closeBtn: string;
  cancelBtn: string;
  aiPerMonthSuffix: string;
  demoTag: string;
  exitDemoBtn: string;
  logoutBtn: string;

  // Navigation
  navDashboard: string;
  navInvoices: string;
  navEmails: string;
  navInventory: string;
  navReconcile: string;
  navBilling: string;
  navSettings: string;
  navAdmin: string;
  newInvoiceBtn: string;

  // Auth / Landing
  heroGdprBadge: string;
  heroHeadline: string;
  featureNativeTitle: string;
  featureNativeDesc: string;
  featureEmailTitle: string;
  featureEmailDesc: string;
  demoAvatarAlt: string;
  demoPersonaName: string;
  demoPersonaMeta: string;
  authSubtitle: string;
  loginTitle: string;
  registerTitle: string;
  forgotTitle: string;
  emailLabel: string;
  emailPlaceholder: string;
  passwordLabel: string;
  nameLabel: string;
  namePlaceholder: string;
  signInBtn: string;
  signUpBtn: string;
  processingBtn: string;
  forgotLink: string;
  sendResetBtn: string;
  backToLogin: string;
  resetSentMsg: string;
  registerVerificationSentMsg: string;
  orDivider: string;
  googleBtn: string;
  demoEnterBtn: string;
  gdprConsentLabel: string;
  gdprRequiredError: string;
  gdprStorageFooter: string;
  errMissingEmail: string;
  errResetFailed: string;
  errInvalidCredentialsInput: string;
  errAuthFailed: string;
  errGoogleAuthFailed: string;
  errEmailAlreadyInUse: string;
  errInvalidEmailFormat: string;
  errWeakPassword: string;
  errWrongCredentials: string;
  errTooManyRequests: string;
  errPopupClosed: string;
  errUserNotFound: string;
  initializingApp: string;
  loadingAccountantPortal: string;
  accountantUnavailableTitle: string;
  accountantExpiredOrRevoked: string;
  accountantInvalidInvite: string;
  verifyEmailTitle: string;
  verifyEmailBodyPrefix: string;
  verifyEmailBodySuffix: string;
  verifyEmailCheckBtn: string;
  verifyEmailResendBtn: string;
  verifyEmailResentMsg: string;
  verifyEmailStillPendingMsg: string;
  signOutBtn: string;
  adminAccessDeniedTitle: string;
  adminAccessDeniedDesc: string;
  backToDashboardBtn: string;
  revalidateTokenBtn: string;

  // Dashboard
  period7d: string;
  period30d: string;
  period90d: string;
  period12m: string;
  periodYtd: string;
  periodAll: string;
  periodCustom: string;
  startDateAria: string;
  endDateAria: string;
  dateRangeTo: string;
  kpiIncomeTitle: string;
  kpiVatCollected: string;
  kpiExpenseTitle: string;
  kpiVatDeductible: string;
  kpiNetCashflowTitle: string;
  invoicesCountLabel: string;
  reconciledCountLabel: string;
  kpiStockAlertsTitle: string;
  lowStockCountLabel: string;
  expiringCountLabel: string;
  chartMonthlyTitle: string;
  chartNativeCalcPrefix: string;
  chartZeroAiRatePrefix: string;
  legendIncome: string;
  legendExpense: string;
  noInvoicesInPeriod: string;
  addInvoiceBtn: string;
  expensesByCategoryTitle: string;
  autoDistributionIn: string;
  noExpensesInPeriod: string;
  pendingInvoicesPrefix: string;
  reconcileBankBtn: string;
  recentMovementsTitle: string;
  viewAllLink: string;
  colDate: string;
  colEntityInvoice: string;
  colStatus: string;
  colAmount: string;
  statusPending: string;
  statusPaid: string;
  statusReconciled: string;
  inventoryAlertsTitle: string;
  manageStockLink: string;
  lowStockPrefix: string;
  currentQtyLabel: string;
  minQtyLabel: string;
  expiringSoonPrefix: string;
  expiresOnLabel: string;
  allInventoryHealthy: string;
  cashHistoryTitle: string;
  cashHistorySubtitle: string;
  invoicedExpensesCard: string;
  collectedRevenueCard: string;
  cashDifferenceCard: string;
  openReceivablesCard: string;
  openReceivablesHint: string;
  legacyUnconfirmedTitle: string;
  legacyUnconfirmedDesc: string;
  dateSourceIssue: string;
  dateSourceBank: string;
  dateSourcePaidAt: string;
  dateSourceOpen: string;
  dateSourceLegacy: string;
  colMonth: string;
  colInvoicedRevenue: string;
  colInvoicedExpenses: string;
  colCollectedRevenue: string;
  colDifference: string;
  colOpenReceivables: string;
  clickRowDetailsHint: string;
  detailsDrawerTitle: string;
  closeDetailsBtn: string;
  colEffectiveDate: string;
  colDateOrigin: string;
  emptyCashHistoryTitle: string;
  emptyCashHistoryDesc: string;
  emptyRecentMovementsTitle: string;
  emptyRecentMovementsDesc: string;
  numberOriginNoticePrefix: string;
  withRatesFrom: string;

  // Invoices
  extractingAiBtn: string;
  extractPdfImgAiBtn: string;
  mobileCameraBtn: string;
  closeFormBtn: string;
  manualEntryBtn: string;
  csvExcelBtn: string;
  frenchFecBtn: string;
  pdfBtn: string;
  fecGeneratedPrefix: string;
  fecLinesLabel: string;
  fecBalancedLabel: string;
  quotaUnavailableDefault: string;
  extractAiError: string;
  manualFormValidationError: string;
  dupAlertTitle: string;
  dupReasonSha256: string;
  dupReasonVendorNumber: string;
  dupReasonAmountDate: string;
  dupReasonManual: string;
  dupMatchPrefix: string;
  discardBtn: string;
  saveAnywayBtn: string;
  vendorLabel: string;
  invoiceNumLabel: string;
  issueDateLabel: string;
  typeAndCurrencyLabel: string;
  expenseOpt: string;
  incomeOpt: string;
  invoiceCurrencyAria: string;
  subtotalNoVatLabel: string;
  vatRateLabel: string;
  accountingCategoryLabel: string;
  defaultInvoiceCategory: string;
  itemsDescLabel: string;
  optionalPlaceholder: string;
  saveInvoiceBtn: string;
  searchInvoicesAria: string;
  searchInvoicesPlaceholder: string;
  filterAll: string;
  filterExpenses: string;
  filterIncome: string;
  colVendorNum: string;
  colSource: string;
  colVat: string;
  colOriginal: string;
  colTotal: string;
  colActions: string;
  noMatchingInvoices: string;
  invoiceStatusAriaPrefix: string;
  deleteInvoiceAriaPrefix: string;
  sourceManual: string;
  sourceUpload: string;
  sourceCamera: string;
  sourceEmail: string;

  // Email Scanner
  emailScannerTitle: string;
  emailScannerSubtitle: string;
  demoEmailNotice: string;
  connectGmailBtn: string;
  connectOutlookBtn: string;
  emailSearchPlaceholder: string;
  emailSearchAria: string;
  loadSyntheticEmailsBtn: string;
  searchRealEmailsBtn: string;
  searchingBtn: string;
  gmailConnectedMsg: string;
  outlookConnectedMsg: string;
  gmailMissingTokenErr: string;
  gmailAuthErr: string;
  outlookNotConfiguredDemo: string;
  outlookNotConfiguredProd: string;
  outlookPopupBlocked: string;
  gmailSessionExpired: string;
  outlookSessionExpired: string;
  connectGmailFirst: string;
  connectOutlookFirst: string;
  noEmailsFoundMsg: string;
  syntheticFoundSuffix: string;
  realEmailsFoundSuffix: string;
  selectedOfTotalLabel: string;
  importNativeNoAiBtn: string;
  extractSelectedAiBtn: string;
  extractingSelectedBtn: string;
  selectedAttachmentsHint: string;
  syntheticBadge: string;
  emailReadyTitle: string;
  emailReadyConnectedDesc: string;
  emailReadyIdleDesc: string;
  emailNoAiSavedMsg: string;
  emailAiDoneMsg: string;
  emailNoQuotaErr: string;
  emailSyncNewBtn: string;
  emailSyncingBtn: string;
  emailAttachEmlBtn: string;
  emailAlreadySyncedBadge: string;
  emailSelectNewOnlyBtn: string;
  emailSkipDuplicateHint: string;
  emailAttachmentFetchErr: string;
  emailOutlookStateErr: string;
  emailApiAdminActive: string;
  emailApiPlanActive: string;
  emailApiByokActive: string;
  emailApiFreeNativeActive: string;
  emailFreeBatchLimitNotice: string;
  emailAttachFromInvoicesBtn: string;

  // Inventory
  inventoryTitle: string;
  inventorySubtitle: string;
  newSkuBtn: string;
  skuCodeLabel: string;
  productNameLabel: string;
  categoryLabel: string;
  defaultInventoryCategory: string;
  qtyAndMinLabel: string;
  minStockAria: string;
  unitCostLabel: string;
  itemCurrencyAria: string;
  expiryDateOptionalLabel: string;
  addToInventoryBtn: string;
  colSku: string;
  colItem: string;
  colStock: string;
  colMin: string;
  colValue: string;
  colAlerts: string;
  decreaseStockAria: string;
  increaseStockAria: string;
  removeItemAria: string;
  lowStockBadge: string;
  expiredBadge: string;
  expiresBadgePrefix: string;
  normalBadge: string;
  simSectionTitle: string;
  simSectionSubtitle: string;
  simPreviewBadge: string;
  simSelectItemLabel: string;
  simMinLimitLabel: string;
  simMaxLimitLabel: string;
  simInflowLabel: string;
  simOutflowLabel: string;
  simCurrentStockLabel: string;
  simProjectedStockLabel: string;
  simStatusLabel: string;
  simReplenishLabel: string;
  simExcessLabel: string;
  simStatusBelowMin: string;
  simStatusWithinRange: string;
  simStatusAboveMax: string;
  simScenariosLabel: string;
  simScenarioBelowBtn: string;
  simScenarioWithinBtn: string;
  simScenarioAboveBtn: string;
  simScenarioResetBtn: string;
  simErrNegative: string;
  simErrMinGtMax: string;
  simErrInvalidNumber: string;
  simUnfulfilledOutflowNote: string;
  simFormulaTitle: string;
  simFormulaDesc: string;
  inventoryEmptyTitle: string;
  inventoryEmptyDesc: string;
  inventoryOriginNote: string;

  // Inventory SKU Localization
  skuSalmonName: string;
  skuSalmonCategory: string;
  skuRiceName: string;
  skuRiceCategory: string;
  skuNoriName: string;
  skuNoriCategory: string;
  skuPackName: string;
  skuPackCategory: string;

  // Sushi Demo Premise & Monthly Channel Breakdown
  demoPremiseTitle: string;
  demoPremiseBadge: string;
  demoPremiseBody: string;
  demoPremiseNoDupNote: string;
  demoPremiseVatNote: string;
  demoResetBtn: string;
  demoResetDoneMsg: string;
  channelDineInLabel: string;
  channelTakeawayLabel: string;
  channelDeliveryLabel: string;
  channelCreditNotesLabel: string;
  channelGrossSalesLabel: string;
  channelNetMonthlyTotalLabel: string;
  channelInvoicedTotalLabel: string;
  channelCollectedTotalLabel: string;
  channelOpenTotalLabel: string;

  // Inventory Lots & Purchase/Recipe Operations Simulator
  lotShortLabel: string;
  supplierShortLabel: string;
  opsSimTitle: string;
  opsSimSubtitle: string;
  opsSimDemoBadge: string;
  opsSimProdBadge: string;
  opsTabPurchase: string;
  opsTabSale: string;
  opsPurchaseItemLabel: string;
  opsPurchaseQtyLabel: string;
  opsPurchaseCostLabel: string;
  opsPurchaseVatLabel: string;
  opsMarkPaidLabel: string;
  opsApplyPurchaseBtn: string;
  opsSaleRecipeLabel: string;
  opsSaleChannelLabel: string;
  opsSaleQtyLabel: string;
  opsApplySaleBtn: string;
  opsIngredientsNeededTitle: string;
  opsColIngredient: string;
  opsColRequired: string;
  opsColAvailable: string;
  opsColProjected: string;
  opsColState: string;
  opsInsufficientBadge: string;
  opsOkBadge: string;
  opsBelowMinWarnBadge: string;
  opsInsufficientError: string;
  opsProjectedImpactTitle: string;
  opsProjectedDocTotal: string;
  opsProjectedCashBalance: string;
  opsAppliedPurchaseMsg: string;
  opsAppliedSaleMsg: string;
  opsInvalidInputErr: string;
  opsProdPreviewNote: string;
  demoAnnualSectionTitle: string;
  demoMonthlyRefSectionTitle: string;
  annualInvoiced12mLabel: string;
  annualCollected12mLabel: string;
  annualOpen12mLabel: string;
  annualExpenses12mLabel: string;
  costStructureTitle: string;
  fixedCostsLabel: string;
  variableCostsLabel: string;
  payrollCostsLabel: string;
  supplierInvoicesLabel: string;
  payrollBadge: string;
  invLedgerTitle: string;
  invLedgerSubtitle: string;
  invLedgerMonthFilterLabel: string;
  invLedgerSkuFilterLabel: string;
  allMonthsOpt: string;
  allSkusOpt: string;
  colOpeningStock: string;
  colPurchasesIn: string;
  colRecipeOut: string;
  colWasteReturn: string;
  colClosingStock: string;
  invLedgerContinuityOk: string;
  invLedgerContinuityErr: string;

  // Bank Reconciliation
  reconcileTitle: string;
  reconcileSubtitle: string;
  importCsvOfxBtn: string;
  testSepaCsvBtn: string;
  reconcileNowBtn: string;
  reconcileParseErr: string;
  reconcileImportedSummary: string;
  reconcileAutoUpdatedMsg: string;
  reconcileNoNewMatchMsg: string;
  colBankDescription: string;
  colMatchedInvoice: string;
  matchInvoiceAriaPrefix: string;
  noMatchOpt: string;
  unreconciledLabel: string;

  // Billing & Plans
  subDemoTestStripe: string;
  subConfirmedStatusPrefix: string;
  regionLabel: string;
  planWord: string;
  vipInvitePrefix: string;
  monthlyAiUsagePrefix: string;
  invoicesUnit: string;
  estimatedOveragePrefix: string;
  stripeTechnicalNote: string;
  stripeCustomerPortalBtn: string;
  perMonthSuffix: string;
  freeNativeUnlimitedBullet: string;
  aiInvoicesPerMonthSuffix: string;
  freeByokBullet: string;
  hardBlockBullet: string;
  goldOverageBullet: string;
  exportsBullet: string;
  basePlanActive: string;
  basePlanLabel: string;
  activePlanBtn: string;
  subscribePlanPrefix: string;
  planUpdatedPrefix: string;
  byokSavedMsg: string;
  byokTitle: string;
  byokDesc: string;
  byokAria: string;
  byokPlaceholderSaved: string;
  byokSaveBtn: string;
  vipTitle: string;
  vipDesc: string;
  vipAria: string;
  vipActivateBtn: string;
  vipActivatedPrefix: string;
  vipInvalidErr: string;
  goldCapTitle: string;
  goldCapDesc: string;
  goldCapAria: string;
  eurPerMonth: string;
  goldCapSaveBtn: string;
  goldCapUpdatedMsg: string;

  // Settings & GDPR
  accountantTitle: string;
  accountantDesc: string;
  accountantEmailAria: string;
  accountantEmailPlaceholder: string;
  inviteValidityAria: string;
  expiresInDaysPrefix: string;
  daysSuffix: string;
  generateReadOnlyLinkBtn: string;
  linkCreatedMsg: string;
  linkCopiedMsg: string;
  copyBtn: string;
  openAccountantPortalBtn: string;
  activeInvitesTitle: string;
  directLinkLabel: string;
  expiresPrefix: string;
  revokeAccessBtn: string;
  langAndPortabilityTitle: string;
  langInterfaceLabel: string;
  downloadGdprJsonBtn: string;
  rightToErasureTitle: string;
  rightToErasureDesc: string;
  deleteAccountBtn: string;
  confirmDeleteTitle: string;
  confirmDeleteDescPrefix: string;
  confirmDeleteDescSuffix: string;
  deleteConfirmWord: string;
  confirmDeleteBtn: string;

  // Accountant Portal
  accountantPortalTitle: string;
  accountantPortalEntityPrefix: string;
  exportCsvExcelBtn: string;
  exportFecBtn: string;
  printPdfBtn: string;
  backBtn: string;
  totalIncomeEurLabel: string;
  totalExpensesEurLabel: string;
  vatDeductibleVsCollectedLabel: string;
  pieceNumberCol: string;

  // Admin Console
  adminBannerTitle: string;
  adminBannerDescPrefix: string;
  adminBannerDescSuffix: string;
  vipGeneratorTitle: string;
  vipGeneratorDesc: string;
  vipCodeLabel: string;
  vipDaysLabel: string;
  vipQuotaLabel: string;
  vipMaxUsesLabel: string;
  generateVipBtn: string;
  vipCreatedPrefix: string;
  issuedVipKeysTitle: string;
  colCode: string;
  colDays: string;
  colAiQuota: string;
  colUses: string;
  vipActiveRevoke: string;
  vipRevokedReactivate: string;
  usersMetadataTitle: string;
  colUser: string;
  colPlan: string;
  colStripeStatus: string;
  colAiInvoicesMonth: string;
  auditLogsTitle: string;

  // Cost Centers & Activities
  colCostCenter: string;
  costCenterFilterLabel: string;
  allCostCentersOpt: string;
  costCenterBreakdownTitle: string;
  costCenterMarginLabel: string;

  // CSV Importer with Mapping Presets
  csvImportBtn: string;
  csvImportModalTitle: string;
  csvOriginLabel: string;
  csvOriginPresetEuroledger: string;
  csvOriginPresetBnp: string;
  csvOriginPresetCreditAgricole: string;
  csvOriginPresetShopify: string;
  csvDelimiterLabel: string;
  csvDateColLabel: string;
  csvDateFormatLabel: string;
  csvVendorColLabel: string;
  csvAmountColLabel: string;
  csvCategoryColLabel: string;
  csvCostCenterColLabel: string;
  csvPreviewTitle: string;
  csvPreviewValidRows: string;
  csvPreviewDuplicates: string;
  csvImportConfirmBtn: string;
  csvImportSuccessMsg: string;

  // BYOK & Quota
  byokRequiredWarning: string;
  byokSetupPrompt: string;
  ownerQuotaBadge: string;

  // Categories & Descriptions for Dynamic Localization
  docCreditNoteCategory: string;
  docPayrollCategory: string;
  catFixedRent: string;
  catFixedPayroll: string;
  catVariableIngredients: string;
  catVariablePackaging: string;
  catVariableEnergy: string;
  catVariableCommissions: string;
  catVariableMaintenance: string;
  catDineIn: string;
  catTakeaway: string;
  catDelivery: string;
  catSimulatedPurchase: string;
  vendorDineInSim: string;
  vendorTakeawaySim: string;
  vendorDeliverySim: string;
  vendorDemoSupplier: string;
  demoSimBadge: string;
  simulatedSaleSummaryPrefix: string;
  demoCreditNoteSummary: string;
  sepaDebitSim: string;
  sepaCreditSim: string;
  unitPieces: string;
  unitPack: string;
  unitKg: string;
  unitHours: string;
  unitDays: string;

  // Footer & Modals
  footerFeedbackBtn: string;
  footerSupportBtn: string;
  footerAboutBtn: string;
  footerTermsBtn: string;
  adminPlanName: string;
  adminPlanDesc: string;
  stripePortalModalTitle: string;
  stripePortalNoCustomerDesc: string;
  stripePortalActiveDesc: string;
  byokProviderLabel: string;
  byokModelLabel: string;
  byokEndpointLabel: string;
  emailSendBtn: string;
  emailAutoSyncLockedTitle: string;
  emailAutoSyncLockedDesc: string;
  originalDocViewBtn: string;
  originalDocModalTitle: string;
  originalDocDownloadBtn: string;
  cameraFreeNotice: string;
  periodWeek: string;
  periodMonth: string;
  periodMonthRange: string;
  periodYear: string;
  vendorFilterAll: string;
  vendorBreakdownTitle: string;
  chartViewGeneral: string;
  chartViewVendor: string;
  chartViewCategory: string;
  momDeltaLabel: string;
  quickTakePhotoBtn: string;
  quickImportInvoiceBtn: string;
  quickSyncEmailBtn: string;
  footerStatusBtn: string;
  footerRights: string;
  feedbackModalTitle: string;
  feedbackCategoryProblem: string;
  feedbackCategorySuggestion: string;
  feedbackModuleLabel: string;
  feedbackDescLabel: string;
  feedbackSubmitBtn: string;
  feedbackSuccessMsg: string;

  // Support & Tickets
  supportModalTitle: string;
  mySupportTab: string;
  newTicketTab: string;
  helpCenterTab: string;
  ticketProtocolLabel: string;
  ticketTitleLabel: string;
  ticketCategoryLabel: string;
  ticketPriorityLabel: string;
  ticketDiagnosticLabel: string;
  ticketDiagnosticNote: string;
  ticketSubmitBtn: string;
  ticketSubmitSuccess: string;
  ticketStatusOpen: string;
  ticketStatusInProgress: string;
  ticketStatusWaitingUser: string;
  ticketStatusResolved: string;
  ticketStatusClosed: string;
  ticketReopenBtn: string;
  ticketReopenReasonPrompt: string;
  ticketSurveyPrompt: string;
  ticketSurveyYes: string;
  ticketSurveyNo: string;
  ticketSurveyThanks: string;
  ticketSendReplyBtn: string;
  ticketReplyPlaceholder: string;
  ticketInternalNoteBadge: string;
  ticketResolutionVersionLabel: string;
  statusPageTitle: string;
  statusAllOperational: string;
  aboutModalTitle: string;
  termsModalTitle: string;
  termsVersionBadge: string;
  termsOwnerReviewNotice: string;

  // Admin AI & Access Section
  adminTabUsers: string;
  adminTabAiAccess: string;
  adminTabSupport: string;
  adminTabAudit: string;
  adminAiStatusTitle: string;
  adminAiKeyStatus: string;
  adminAiKeyActive: string;
  adminAiKeyPaused: string;
  adminAiPauseBtn: string;
  adminAiResumeBtn: string;
  adminAiTestConnectionBtn: string;
  adminAiTestSuccess: string;
  adminAiMetricsTitle: string;
  adminAiExtractionsCount: string;
  adminAiTokensEstimated: string;
  adminAiCostEstimated: string;
  adminAiGlobalCapLabel: string;
  adminDevPermsTitle: string;
  adminDevAddBtn: string;
  adminDevEmailLabel: string;
  adminDevCanMetadata: string;
  adminDevCanAudit: string;
  adminDevCanVip: string;
  adminDevCanAi: string;
  adminDevCanTickets: string;
  adminDevSaveBtn: string;
  adminDevRevokeBtn: string;
  adminCoverageKeysTitle: string;
  adminCoverageKeyEmitBtn: string;
  adminCoverageKeyRevealTitle: string;
  adminCoverageKeyRevealWarning: string;
  adminAnalyzeFeedbackBtn: string;
  adminAnalyzeFeedbackTitle: string;
  adminAnalyzeFeedbackResults: string;

  // Company Segment Profiles
  companySegmentTitle: string;
  companySegmentDesc: string;
  segmentChangePreviewBtn: string;
  segmentPreviewTitle: string;
  segmentPreviewDesc: string;
  segmentApplyBtn: string;
  segmentSuggestedIncome: string;
  segmentSuggestedExpense: string;
  segmentSuggestedUnits: string;
  segmentKeyModules: string;
  segmentSuggestedCostCenters: string;

  // Purchase Orders Modal
  poModalTitle?: string;
  poModalSubtitle?: string;
  tabPoList?: string;
  tabNewPo?: string;
  noPoFound?: string;

  // Status Page Modal
  statusServiceNameAuth?: string;
  statusServiceNameAi?: string;
  statusServiceNameBank?: string;
  statusServiceNameExport?: string;
  statusModalTitle?: string;
  statusModalSubtitle?: string;
  statusAllSystemsOperational?: string;
  statusSomeSystemsDegraded?: string;
  statusUptimeNotice?: string;
  statusOperational?: string;
  statusMaintenance?: string;
  statusDegraded?: string;
  statusIncidentHistoryTitle?: string;
  statusNoRecentIncidents?: string;

  // Support Modal
  supportFeedbackRecordedMsg?: string;
  supportModalSubtitle?: string;
  tabNewTicket?: string;
  tabMyTickets?: string;
  tabHelpCenter?: string;
  ticketTitlePlaceholder?: string;
  catBug?: string;
  catFeature?: string;
  catBilling?: string;
  catAccount?: string;
  catOther?: string;
  priorityLow?: string;
  priorityMedium?: string;
  priorityHigh?: string;
  priorityUrgent?: string;
  ticketModuleLabel?: string;
  faqSuggestedArticlesTitle?: string;
  ticketMessageLabel?: string;
  ticketMessagePlaceholder?: string;
  ticketIncludeDiagnosticsLabel?: string;
  noTicketsFound?: string;
  supportSurveyQuestion?: string;
  supportReopenPrompt?: string;
  supportReopenPlaceholder?: string;
  supportReopenBtn?: string;
  supportReplyPlaceholder?: string;
  supportReplyBtn?: string;
  faqSearchPlaceholder?: string;

  // Terms Modal
  termsVersionLabel?: string;
  termsEffectiveDateLabel?: string;
  termsSection1Title?: string;
  termsSection2Title?: string;
  termsSection3Title?: string;
  termsSection4Title?: string;

  [key: string]: any;
}

const DICT: Record<LanguageCode, Translations> = {
  pt: {
    appTagline: 'Plataforma Europeia de Gestão Financeira, Faturas IA e Inventário (RGPD · europe-west1)',
    demoBanner: 'Ambiente de Demonstração (APP_MODE=demo) — Chaves de teste Stripe e chaves Demo/VIP ativas.',
    languageSelectLabel: 'Idioma',
    openNavAria: 'Abrir navegação',
    closeMenuAria: 'Fechar menu',
    mainNavAria: 'Navegação Principal',
    displayCurrencyAria: 'Moeda de exibição',
    installAppBtn: 'Instalar App',
    installIosBtn: 'Instalar iOS',
    lightThemeAria: 'Ativar tema claro',
    darkThemeAria: 'Ativar tema escuro',
    iosInstallTitle: 'Instalar EuroLedger no iOS',
    iosInstallStep1: '1. Toque no botão Partilhar do Safari.',
    iosInstallStep2: '2. Selecione Adicionar ao Ecrã Principal.',
    closeBtn: 'Fechar',
    cancelBtn: 'Cancelar',
    aiPerMonthSuffix: 'IA/mês',
    demoTag: 'Demo',
    exitDemoBtn: 'Sair da Demo',
    logoutBtn: 'Terminar Sessão',

    navDashboard: 'Painel',
    navInvoices: 'Faturas',
    navEmails: 'Conectar ao E-mail',
    navInventory: 'Inventário',
    navReconcile: 'Conciliação',
    navBilling: 'Planos & Cota',
    navSettings: 'RGPD & Contador',
    navAdmin: 'Administração',
    newInvoiceBtn: 'Nova Fatura',

    heroGdprBadge: 'RGPD · Região europe-west1 · Isolamento por Utilizador',
    heroHeadline: 'Gestão Financeira, Faturas IA e Contabilidade FEC num único livro-razão.',
    featureNativeTitle: 'Zero Tokens no Nativo',
    featureNativeDesc: 'Gráficos, inventário, SHA-256 anti-duplicação, OFX/CSV e FEC francês correm 100% no código.',
    featureEmailTitle: 'Leitura Sob Demanda',
    featureEmailDesc: 'Pesquise faturas no Gmail ou Outlook apenas quando clicar e escolha exatamente quais extrair.',
    demoAvatarAlt: 'Diretora Financeira EuroLedger',
    demoPersonaName: 'Kenji Takahashi · Sakura Sushi Lyon SAS',
    demoPersonaMeta: 'Lyon, França · EUR · Plano Business',
    authSubtitle: 'Autenticação Firebase EU · Dados isolados por utilizador',
    loginTitle: 'Entrar na sua conta EuroLedger',
    registerTitle: 'Criar conta em conformidade RGPD',
    forgotTitle: 'Recuperar palavra-passe',
    emailLabel: 'Endereço de e-mail',
    emailPlaceholder: 'finance@empresa.eu',
    passwordLabel: 'Palavra-passe',
    nameLabel: 'Nome ou empresa',
    namePlaceholder: 'Atelier Nord SAS',
    signInBtn: 'Entrar',
    signUpBtn: 'Criar conta gratuita',
    processingBtn: 'A processar...',
    forgotLink: 'Esqueci minha senha',
    sendResetBtn: 'Enviar link de recuperação',
    backToLogin: 'Voltar para o login',
    resetSentMsg: 'Se existir uma conta associada a este e-mail, enviámos instruções para redefinir a sua senha.',
    registerVerificationSentMsg: 'Conta criada. Verifique o link enviado para o seu e-mail para ativar gravações seguras na nuvem.',
    orDivider: 'ou',
    googleBtn: 'Continuar com Google',
    demoEnterBtn: 'Explorar Demonstração Interativa',
    gdprConsentLabel: 'Concordo com o processamento dos meus dados na União Europeia (europe-west1) em conformidade com o RGPD, com isolamento estrito por utilizador.',
    gdprRequiredError: 'É obrigatório aceitar o consentimento RGPD europeu para criar a conta.',
    gdprStorageFooter: 'Dados armazenados na União Europeia (europe-west1) · RGPD',
    errMissingEmail: 'Informe o seu endereço de e-mail.',
    errResetFailed: 'Erro ao enviar e-mail de recuperação de senha.',
    errInvalidCredentialsInput: 'Informe um e-mail válido e palavra-passe com pelo menos 6 caracteres.',
    errAuthFailed: 'Falha na autenticação. Verifique os seus dados e tente novamente.',
    errGoogleAuthFailed: 'Falha ao iniciar sessão com Google.',
    errEmailAlreadyInUse: 'Este endereço de e-mail já está registado.',
    errInvalidEmailFormat: 'O formato do endereço de e-mail é inválido.',
    errWeakPassword: 'A palavra-passe deve ter pelo menos 6 caracteres.',
    errWrongCredentials: 'E-mail ou palavra-passe incorretos.',
    errTooManyRequests: 'Demasiadas tentativas seguidas. Aguarde alguns minutos antes de tentar novamente.',
    errPopupClosed: 'A janela de início de sessão Google foi fechada antes de concluir.',
    errUserNotFound: 'Não foi encontrada nenhuma conta com este endereço de e-mail.',
    initializingApp: 'A inicializar EuroLedger (europe-west1)...',
    loadingAccountantPortal: 'A carregar portal do contador...',
    accountantUnavailableTitle: 'Portal do Contador Indisponível',
    accountantExpiredOrRevoked: 'Este convite de contador expirou ou foi revogado pelo titular.',
    accountantInvalidInvite: 'Convite de contador inválido, expirado ou revogado.',
    verifyEmailTitle: 'Confirme o seu e-mail',
    verifyEmailBodyPrefix: 'Por segurança RGPD, enviámos um link de verificação para',
    verifyEmailBodySuffix: 'Após confirmar o e-mail, clique no botão abaixo para entrar.',
    verifyEmailCheckBtn: 'Já verifiquei meu e-mail',
    verifyEmailResendBtn: 'Reenviar verificação',
    verifyEmailResentMsg: 'Novo e-mail de verificação enviado.',
    verifyEmailStillPendingMsg: 'O e-mail ainda consta como não confirmado. Verifique a caixa de entrada e o spam.',
    signOutBtn: 'Sair',
    adminAccessDeniedTitle: 'Acesso Restrito (/admin)',
    adminAccessDeniedDesc: 'A consola administrativa exige sessão autenticada com e-mail verificado, correspondência estrita com ADMIN_EMAIL e custom claim admin: true emitida no servidor.',
    backToDashboardBtn: 'Voltar ao Painel',
    revalidateTokenBtn: 'Revalidar Token',

    period7d: '7 dias',
    period30d: '30 dias',
    period90d: '90 dias',
    period12m: 'Últimos 12 meses',
    periodYtd: 'Ano Atual',
    periodAll: 'Tudo',
    periodCustom: 'Personalizado',
    startDateAria: 'Data inicial',
    endDateAria: 'Data final',
    dateRangeTo: 'até',
    kpiIncomeTitle: 'Receitas no Período',
    kpiVatCollected: 'IVA/TVA cobrado',
    kpiExpenseTitle: 'Despesas no Período',
    kpiVatDeductible: 'IVA/TVA dedutível',
    kpiNetCashflowTitle: 'Saldo Faturado Líquido',
    invoicesCountLabel: 'faturas',
    reconciledCountLabel: 'conciliadas',
    kpiStockAlertsTitle: 'Alertas de Estoque',
    lowStockCountLabel: 'baixo estoque',
    expiringCountLabel: 'a vencer',
    chartMonthlyTitle: 'Faturação Mensal (Receitas vs. Despesas)',
    chartNativeCalcPrefix: 'Cálculo nativo em',
    chartZeroAiRatePrefix: 'Zero consumo de tokens IA · Taxa',
    legendIncome: 'Receitas',
    legendExpense: 'Despesas',
    noInvoicesInPeriod: 'Nenhuma fatura encontrada no período selecionado.',
    addInvoiceBtn: 'Adicionar Fatura',
    expensesByCategoryTitle: 'Despesas por Categoria',
    autoDistributionIn: 'Distribuição automática em',
    noExpensesInPeriod: 'Sem despesas registadas neste período.',
    pendingInvoicesPrefix: 'Pendentes',
    reconcileBankBtn: 'Conciliar Banco',
    recentMovementsTitle: 'Últimos Movimentos Fiscais',
    viewAllLink: 'Ver todas',
    colDate: 'Data',
    colEntityInvoice: 'Entidade / Fatura',
    colStatus: 'Estado',
    colAmount: 'Valor',
    statusPending: 'Pendente',
    statusPaid: 'Paga',
    statusReconciled: 'Conciliada',
    inventoryAlertsTitle: 'Alertas de Inventário',
    manageStockLink: 'Gerir Stock',
    lowStockPrefix: 'Estoque baixo',
    currentQtyLabel: 'Atual',
    minQtyLabel: 'Mín',
    expiringSoonPrefix: 'Validade próxima',
    expiresOnLabel: 'Vence em',
    allInventoryHealthy: 'Todos os artigos estão acima do estoque mínimo e dentro da validade.',
    cashHistoryTitle: 'Despesas Faturadas vs. Histórico de Arrecadação',
    cashHistorySubtitle: 'Despesas agrupadas pela data de emissão; receitas efetivamente recebidas apenas com data de conciliação bancária ou recebimento confirmado (0 IA).',
    invoicedExpensesCard: 'Despesas Faturadas',
    collectedRevenueCard: 'Receitas Recebidas',
    cashDifferenceCard: 'Diferença receitas recebidas − despesas faturadas',
    openReceivablesCard: 'Valores em Aberto',
    openReceivablesHint: 'Faturas emitidas pendentes (fora da arrecadação)',
    legacyUnconfirmedTitle: 'Receitas pagas/conciliadas sem data de recebimento confirmada (excluídas da série de caixa)',
    legacyUnconfirmedDesc: 'Nunca inferimos pagamento pela data de emissão. Confirme a data na Conciliação Bancária ou clique para ver os detalhes:',
    dateSourceIssue: 'Emissão da fatura',
    dateSourceBank: 'Conciliação bancária',
    dateSourcePaidAt: 'Data de pagamento registada',
    dateSourceOpen: 'Pendente (em aberto)',
    dateSourceLegacy: 'Legado sem data confirmada',
    colMonth: 'Mês',
    colInvoicedRevenue: 'Rec. Faturadas',
    colInvoicedExpenses: 'Despesas Fat.',
    colCollectedRevenue: 'Receitas Rec.',
    colDifference: 'Diferença',
    colOpenReceivables: 'Em Aberto',
    clickRowDetailsHint: 'Clique num cartão ou mês para inspecionar as faturas e a origem das datas.',
    detailsDrawerTitle: 'Faturas e Origem dos Valores',
    closeDetailsBtn: 'Fechar detalhes',
    colEffectiveDate: 'Data Efetiva',
    colDateOrigin: 'Origem da Data / Valor',
    emptyCashHistoryTitle: 'Sem despesas faturadas ou receitas recebidas no período',
    emptyCashHistoryDesc: 'Ajuste o filtro de período acima, registe faturas em Faturas & IA ou concilie extratos em Conciliação.',
    emptyRecentMovementsTitle: 'Sem movimentos fiscais neste período',
    emptyRecentMovementsDesc: 'Altere o intervalo acima ou adicione uma nova fatura.',
    numberOriginNoticePrefix: 'Valores calculados nativamente em',
    withRatesFrom: 'com taxa de referência',

    extractingAiBtn: 'A extrair com IA...',
    extractPdfImgAiBtn: 'Extrair PDF/Imagem (IA)',
    mobileCameraBtn: 'Câmera Mobile',
    closeFormBtn: 'Fechar Formulário',
    manualEntryBtn: 'Registo Manual (0 Tokens)',
    csvExcelBtn: 'CSV / Excel',
    frenchFecBtn: 'FEC Francês',
    pdfBtn: 'PDF',
    fecGeneratedPrefix: 'FEC gerado',
    fecLinesLabel: 'linhas',
    fecBalancedLabel: 'lançamentos equilibrados',
    quotaUnavailableDefault: 'Cota de IA indisponível para o plano atual.',
    extractAiError: 'Erro ao extrair fatura com IA.',
    manualFormValidationError: 'Preencha fornecedor, número da fatura e subtotal válido.',
    dupAlertTitle: 'Alerta de Fatura Duplicada Detetada',
    dupReasonSha256: 'Hash SHA-256 idêntico ao arquivo já importado.',
    dupReasonVendorNumber: 'Mesmo número de fatura e fornecedor já registados.',
    dupReasonAmountDate: 'Mesmo fornecedor, data e valor total já registados.',
    dupReasonManual: 'Possível fatura duplicada detetada pelo motor nativo SHA-256 / Número / Valor.',
    dupMatchPrefix: 'Correspondência',
    discardBtn: 'Descartar',
    saveAnywayBtn: 'Guardar Mesmo Assim',
    vendorLabel: 'Fornecedor / Cliente',
    invoiceNumLabel: 'Número da Fatura',
    issueDateLabel: 'Data de Emissão',
    typeAndCurrencyLabel: 'Tipo & Moeda',
    expenseOpt: 'Despesa',
    incomeOpt: 'Receita',
    invoiceCurrencyAria: 'Moeda da fatura',
    subtotalNoVatLabel: 'Subtotal (sem IVA/TVA)',
    vatRateLabel: 'Taxa IVA / TVA (%)',
    accountingCategoryLabel: 'Categoria Contabilística',
    defaultInvoiceCategory: 'Serviços & Cloud',
    itemsDescLabel: 'Descrição / Itens',
    optionalPlaceholder: 'Opcional',
    saveInvoiceBtn: 'Guardar Fatura',
    searchInvoicesAria: 'Pesquisar faturas',
    searchInvoicesPlaceholder: 'Pesquisar fornecedor, número ou categoria...',
    filterAll: 'Todas',
    filterExpenses: 'Despesas',
    filterIncome: 'Receitas',
    colVendorNum: 'Fornecedor / Nº',
    colSource: 'Origem',
    colVat: 'IVA/TVA',
    colOriginal: 'Original',
    colTotal: 'Total',
    colActions: 'Ações',
    noMatchingInvoices: 'Nenhuma fatura corresponde ao filtro atual.',
    invoiceStatusAriaPrefix: 'Estado da fatura',
    deleteInvoiceAriaPrefix: 'Excluir fatura',
    sourceManual: 'Manual',
    sourceUpload: 'Upload',
    sourceCamera: 'Câmera',
    sourceEmail: 'E-mail',

    emailScannerTitle: 'Conectar ao E-mail',
    emailScannerSubtitle: 'Permissões mínimas de leitura (gmail.readonly / Mail.Read) apenas na sessão, sem leitura automática em segundo plano. Só enviamos para a IA os PDFs que você marcar.',
    demoEmailNotice: 'Modo Demonstração: explore a pesquisa e seleção com mensagens e PDFs sintéticos sem OAuth real e sem consumir tokens IA por padrão.',
    connectGmailBtn: 'Gmail',
    connectOutlookBtn: 'Outlook',
    emailSearchPlaceholder: 'Filtrar mensagens (ex: fatura, OVH, EDP, invoice)...',
    emailSearchAria: 'Filtrar mensagens por palavra-chave',
    loadSyntheticEmailsBtn: 'Explorar E-mails & PDFs Sintéticos (0 IA)',
    searchRealEmailsBtn: 'Pesquisar faturas',
    searchingBtn: 'A pesquisar...',
    gmailConnectedMsg: 'Gmail ligado em modo leitura mínima (gmail.readonly) sob demanda.',
    outlookConnectedMsg: 'Outlook conectado em modo leitura mínima (Mail.Read) na sessão atual.',
    gmailMissingTokenErr: 'Não foi possível obter o token de leitura do Gmail (escopo gmail.readonly).',
    gmailAuthErr: 'Erro ao conectar conta Google.',
    outlookNotConfiguredDemo: 'VITE_MICROSOFT_CLIENT_ID não configurado: use os e-mails sintéticos Outlook Demo abaixo ou configure um App Entra ID.',
    outlookNotConfiguredProd: 'VITE_MICROSOFT_CLIENT_ID não configurado para OAuth Outlook (Mail.Read).',
    outlookPopupBlocked: 'Permita pop-ups para concluir o login Microsoft Outlook (Mail.Read).',
    gmailSessionExpired: 'Sessão do Gmail expirada. Conecte o Gmail novamente.',
    outlookSessionExpired: 'Sessão do Outlook expirada. Reconecte com Mail.Read.',
    connectGmailFirst: 'Conecte o Gmail com permissão gmail.readonly primeiro.',
    connectOutlookFirst: 'Conecte o Outlook com permissão Mail.Read primeiro.',
    noEmailsFoundMsg: 'Nenhuma mensagem correspondente encontrada.',
    syntheticFoundSuffix: 'mensagem(ns) sintética(s) pronta(s). Selecione mensagens/PDFs abaixo (0 IA até clicar em Extrair).',
    realEmailsFoundSuffix: 'e-mail(s) encontrado(s). Selecione exatamente os anexos desejados.',
    selectedOfTotalLabel: 'selecionado(s)',
    importNativeNoAiBtn: 'Registar Metadados (0 IA · SHA-256)',
    extractSelectedAiBtn: 'Extrair com IA',
    extractingSelectedBtn: 'A extrair selecionados...',
    selectedAttachmentsHint: 'Clique no anexo PDF para selecionar o ficheiro alvo:',
    syntheticBadge: 'Sintético · Sem OAuth',
    emailReadyTitle: 'Pesquisa manual sob demanda pronta',
    emailReadyConnectedDesc: 'Clique em Pesquisar faturas acima para listar mensagens com anexos PDF ou imagem.',
    emailReadyIdleDesc: 'Explore os e-mails sintéticos com 0 tokens de IA ou conecte Gmail / Outlook acima.',
    emailNoAiSavedMsg: 'Registo nativo concluído (0 tokens IA):',
    emailAiDoneMsg: 'Processamento IA concluído:',
    emailNoQuotaErr: 'Cota mensal de IA esgotada.',
    emailSyncNewBtn: 'Sincronizar Faturas & Recibos',
    emailSyncingBtn: 'A sincronizar...',
    emailAttachEmlBtn: 'Anexar E-mail (.eml)',
    emailAlreadySyncedBadge: 'Já sincronizado',
    emailSelectNewOnlyBtn: 'Selecionar apenas novos',
    emailSkipDuplicateHint: 'E-mails repetidos e duplicatas de fatura são ignorados antes da IA.',
    emailAttachmentFetchErr: 'Falha ao transferir o anexo do e-mail.',
    emailOutlookStateErr: 'Falha de validação OAuth Outlook (state inválido). Tente reconectar.',
    emailApiAdminActive: 'Conta Admin · Chave API do Servidor ativa',
    emailApiPlanActive: 'Plano ativo · Chave API gerida pelo EuroLedger',
    emailApiByokActive: 'Plano Gratuito · Sua chave Gemini (BYOK) ativa',
    emailApiFreeNativeActive: 'Opção Gratuita (0 tokens IA) · Leitura nativa limitada por lote ou configure sua chave BYOK',
    emailFreeBatchLimitNotice: 'Modo Gratuito limitado a 15 e-mails novos por lote (0 tokens IA).',
    emailAttachFromInvoicesBtn: 'Anexar / Sincronizar E-mails',

    inventoryTitle: 'Controlo de Estoque Vinculado a Compras e Vendas',
    inventorySubtitle: 'Faturas com SKU correspondente ajustam as quantidades automaticamente sem consumir tokens de IA.',
    newSkuBtn: 'Novo Artigo SKU',
    skuCodeLabel: 'Código SKU',
    productNameLabel: 'Nome do Produto',
    categoryLabel: 'Categoria',
    defaultInventoryCategory: 'Suprimentos',
    qtyAndMinLabel: 'Quantidade / Estoque Mín.',
    minStockAria: 'Estoque mínimo',
    unitCostLabel: 'Custo Unitário',
    itemCurrencyAria: 'Moeda do artigo',
    expiryDateOptionalLabel: 'Data de Validade (opcional)',
    addToInventoryBtn: 'Adicionar ao Inventário',
    colSku: 'SKU',
    colItem: 'Artigo',
    colStock: 'Stock',
    colMin: 'Mínimo',
    colValue: 'Valor',
    colAlerts: 'Alertas',
    decreaseStockAria: 'Diminuir stock',
    increaseStockAria: 'Aumentar stock',
    removeItemAria: 'Remover artigo',
    lowStockBadge: 'Estoque baixo',
    expiredBadge: 'Expirado',
    expiresBadgePrefix: 'Vence',
    normalBadge: 'Normal',
    simSectionTitle: 'Simulador de Estoque Mínimo e Máximo (Prévia)',
    simSectionSubtitle: 'Teste limites mínimo/máximo e entradas ou saídas hipotéticas por item sem alterar o estoque real.',
    simPreviewBadge: 'Modo Prévia · Estoque Real Intacto',
    simSelectItemLabel: 'Artigo a simular',
    simMinLimitLabel: 'Limite Mínimo (Prévia)',
    simMaxLimitLabel: 'Limite Máximo (Prévia)',
    simInflowLabel: 'Entrada Hipotética (+)',
    simOutflowLabel: 'Saída Hipotética (-)',
    simCurrentStockLabel: 'Estoque Atual (Real)',
    simProjectedStockLabel: 'Estoque Projetado',
    simStatusLabel: 'Estado do estoque projetado',
    simReplenishLabel: 'Repor até ao Máximo',
    simExcessLabel: 'Excesso acima do Máximo',
    simStatusBelowMin: 'Abaixo do mínimo',
    simStatusWithinRange: 'Dentro da faixa',
    simStatusAboveMax: 'Acima do máximo',
    simScenariosLabel: 'Cenários sintéticos',
    simScenarioBelowBtn: 'Cenário: Abaixo do mín.',
    simScenarioWithinBtn: 'Cenário: Dentro da faixa',
    simScenarioAboveBtn: 'Cenário: Acima do máx.',
    simScenarioResetBtn: 'Repor Prévia',
    simErrNegative: 'Quantidades e limites devem ser não negativos (>= 0).',
    simErrMinGtMax: 'O estoque mínimo deve ser menor ou igual ao máximo.',
    simErrInvalidNumber: 'Indique valores numéricos válidos.',
    simUnfulfilledOutflowNote: 'A saída hipotética supera o disponível (atual + entrada); projeção limitada a 0 com défice de',
    simFormulaTitle: 'Cálculo e Comportamento no Limite',
    simFormulaDesc: 'Projetado = máx(0, Atual + Entrada − Saída). Limites inclusivos: quando Projetado = Mínimo ou Projetado = Máximo, o item permanece Dentro da faixa (sem alerta e reposição = 0). Se Projetado < Mínimo: Repor = Máximo − Projetado. Se Projetado > Máximo: Excesso = Projetado − Máximo.',
    inventoryEmptyTitle: 'Nenhum artigo SKU registado no inventário',
    inventoryEmptyDesc: 'Adicione um artigo SKU acima ou extraia uma fatura com itens correspondentes para atualizar quantidades automaticamente.',
    inventoryOriginNote: 'Quantidades têm origem nos registos SKU e lançamentos de faturas; avaliações convertidas nativamente via',

    // SKU Demo Localization
    skuSalmonName: 'Salmão Fresco Atlântico (Filé)',
    skuSalmonCategory: 'Pescado Fresco',
    skuRiceName: 'Arroz Shari Japonês Koshihikari',
    skuRiceCategory: 'Mercearia Japonesa',
    skuNoriName: 'Algas Nori Yaki (Pct 50 folhas)',
    skuNoriCategory: 'Mercearia Japonesa',
    skuPackName: 'Embalagens Bento & Hashi Kraft',
    skuPackCategory: 'Embalagens',

    demoPremiseTitle: 'Premissa da Demo · Sakura Sushi Lyon SAS (França, EUR)',
    demoPremiseBadge: 'Mês de ref.: 2026-11 · Meta €40.000,00 TTC · 0 IA',
    demoPremiseBody: 'Restaurante japonês fictício em Lyon com faturamento mensal líquido fechado em €40.000,00 TTC: Salão + Retirada + Entrega (€40.850,00 brutos) descontados da nota de crédito/avoir AV-2026-110 (-€850,00).',
    demoPremiseNoDupNote: 'Sem dupla contagem: extratos SEPA apenas atribuem data de caixa às faturas conciliadas e nunca são somados em duplicado ao faturado. Faturado, recebido e em aberto aparecem sempre separados.',
    demoPremiseVatNote: 'Aviso: taxas de TVA (10%, 5,5%, 20%) meramente ilustrativas para simulação; não constitui validação fiscal ou declaração legal.',
    demoResetBtn: 'Repor Cenário Demo',
    demoResetDoneMsg: 'Cenário demo restaurado para €40.000,00 TTC e lotes iniciais.',
    channelDineInLabel: 'Salão (Sur place)',
    channelTakeawayLabel: 'Retirada (À emporter)',
    channelDeliveryLabel: 'Entrega (Livraison)',
    channelCreditNotesLabel: 'Notas de crédito / Devol.',
    channelGrossSalesLabel: 'Vendas brutas do mês',
    channelNetMonthlyTotalLabel: 'Total líquido mensal TTC',
    channelInvoicedTotalLabel: 'Faturado (líq. mês)',
    channelCollectedTotalLabel: 'Efetivamente recebido',
    channelOpenTotalLabel: 'Em aberto (pendente)',

    lotShortLabel: 'Lote',
    supplierShortLabel: 'Forn.',
    opsSimTitle: 'Simulador Operacional: Compras & Vendas por Receita',
    opsSimSubtitle: 'Teste reposição de insumos ou saída de ingredientes pelas receitas do restaurante com cálculo nativo e saldo projetado.',
    opsSimDemoBadge: 'Sessão Demo (sem gravar no Firebase)',
    opsSimProdBadge: 'Prévia somente leitura',
    opsTabPurchase: 'Simular Compra',
    opsTabSale: 'Simular Venda (Receita)',
    opsPurchaseItemLabel: 'Insumo / Artigo',
    opsPurchaseQtyLabel: 'Quantidade comprada',
    opsPurchaseCostLabel: 'Custo unitário HT',
    opsPurchaseVatLabel: 'TVA ilustrativa (%)',
    opsMarkPaidLabel: 'Marcar como pago/conciliado no caixa demo',
    opsApplyPurchaseBtn: 'Registar Compra na Demo',
    opsSaleRecipeLabel: 'Receita / Prato vendido',
    opsSaleChannelLabel: 'Canal de venda',
    opsSaleQtyLabel: 'Quantidade vendida (unidades)',
    opsApplySaleBtn: 'Registar Venda na Demo',
    opsIngredientsNeededTitle: 'Baixa projetada de ingredientes por receita',
    opsColIngredient: 'Ingrediente (SKU)',
    opsColRequired: 'Necessário',
    opsColAvailable: 'Disponível',
    opsColProjected: 'Saldo após venda',
    opsColState: 'Estado',
    opsInsufficientBadge: 'Insuficiente',
    opsOkBadge: 'Disponível',
    opsBelowMinWarnBadge: 'Abaixo do mín.',
    opsInsufficientError: 'Estoque insuficiente para concluir esta venda. Reduza a quantidade ou simule uma compra antes.',
    opsProjectedImpactTitle: 'Impacto financeiro e saldo projetado (0 tokens IA)',
    opsProjectedDocTotal: 'Total do movimento (TTC)',
    opsProjectedCashBalance: 'Saldo líquido faturado projetado',
    opsAppliedPurchaseMsg: 'Compra aplicada apenas à sessão demo (sem envio ao Firebase).',
    opsAppliedSaleMsg: 'Venda e baixa de ingredientes aplicadas apenas à sessão demo.',
    opsInvalidInputErr: 'Informe quantidade positiva e valores não negativos válidos.',
    opsProdPreviewNote: 'Em conta real autenticada, utilize Faturas & IA para lançar documentos definitivos no Firestore.',
    demoAnnualSectionTitle: 'Resumo Anual (12 meses · dez/2025–nov/2026)',
    demoMonthlyRefSectionTitle: 'Mês de Referência (nov/2026 · Meta €40.000,00 TTC)',
    annualInvoiced12mLabel: 'Faturado (12 meses)',
    annualCollected12mLabel: 'Recebido em caixa (12m)',
    annualOpen12mLabel: 'Em aberto (12m)',
    annualExpenses12mLabel: 'Despesas + Folha (12m)',
    costStructureTitle: 'Estrutura de Custos (Período Ativo)',
    fixedCostsLabel: 'Custos fixos (aluguel + folha)',
    variableCostsLabel: 'Custos variáveis (insumos, energia, taxas)',
    payrollCostsLabel: 'Lançamentos de folha (0% TVA)',
    supplierInvoicesLabel: 'Faturas de fornecedores',
    payrollBadge: 'Folha · OD',
    invLedgerTitle: 'Razão Mensal de Estoque & Lotes (12 Competências)',
    invLedgerSubtitle: 'Saldo inicial + compras − consumo por receita − perdas/devoluções = saldo final transportado ao mês seguinte (sempre >= 0).',
    invLedgerMonthFilterLabel: 'Competência',
    invLedgerSkuFilterLabel: 'SKU',
    allMonthsOpt: 'Todos os 12 meses',
    allSkusOpt: 'Todos os SKUs',
    colOpeningStock: 'Inicial',
    colPurchasesIn: '+ Compras',
    colRecipeOut: '− Receitas',
    colWasteReturn: '− Perdas/Dev.',
    colClosingStock: 'Final',
    invLedgerContinuityOk: 'Continuidade 12 meses verificada (0 saldo negativo)',
    invLedgerContinuityErr: 'Divergência na continuidade de estoque',

    reconcileTitle: 'Conciliação Bancária Nativa (CSV & OFX)',
    reconcileSubtitle: 'Importe extratos bancários europeus CSV ou OFX e cruze automaticamente com faturas sem gastar tokens de IA.',
    importCsvOfxBtn: 'Importar Extrato CSV / OFX',
    testSepaCsvBtn: 'Testar CSV SEPA',
    reconcileNowBtn: 'Conciliar Agora',
    reconcileParseErr: 'Não foi possível extrair transações válidas deste arquivo CSV/OFX.',
    reconcileImportedSummary: 'movimento(s) importado(s)',
    reconcileAutoUpdatedMsg: 'movimento(s) conciliado(s) automaticamente.',
    reconcileNoNewMatchMsg: 'Nenhuma nova correspondência automática encontrada.',
    colBankDescription: 'Descrição Bancária',
    colMatchedInvoice: 'Fatura Associada',
    matchInvoiceAriaPrefix: 'Associar fatura ao movimento',
    noMatchOpt: 'Sem correspondência',
    unreconciledLabel: 'Por conciliar',

    subDemoTestStripe: 'Modo Demo Stripe Test',
    subConfirmedStatusPrefix: 'Estado confirmado:',
    regionLabel: 'Região europe-west1',
    planWord: 'Plano',
    vipInvitePrefix: 'Convite VIP',
    monthlyAiUsagePrefix: 'Uso mensal IA:',
    invoicesUnit: 'faturas',
    estimatedOveragePrefix: 'Excedente estimado:',
    stripeTechnicalNote: 'Nota técnica: webhooks assinados derivam a elegibilidade de uso na base. Emissão fiscal final e validações legais Stripe Tax/VAT dependem da conta Stripe configurada e revisão contabilística.',
    stripeCustomerPortalBtn: 'Portal do Cliente Stripe',
    perMonthSuffix: '/ mês',
    freeNativeUnlimitedBullet: 'Funcionalidades nativas ilimitadas',
    aiInvoicesPerMonthSuffix: 'faturas IA / mês',
    freeByokBullet: 'IA com chave própria (BYOK na sessão)',
    hardBlockBullet: 'Bloqueio estrito ao atingir o teto',
    goldOverageBullet: '0,03 € / fatura extra acima de 2.500',
    exportsBullet: 'Exportação CSV, PDF & FEC Francês',
    basePlanActive: 'Plano Base Ativo',
    basePlanLabel: 'Plano Base',
    activePlanBtn: 'Plano Ativo',
    subscribePlanPrefix: 'Assinar',
    planUpdatedPrefix: 'Plano atualizado:',
    byokSavedMsg: 'Chave Gemini BYOK cifrada na sessão local (AES-GCM) com sucesso.',
    byokTitle: 'Chave Gemini BYOK (Plano Gratuito)',
    byokDesc: 'No plano Gratuito, pode usar a sua própria chave Gemini API para OCR. É cifrada em AES-GCM apenas na sessão do navegador.',
    byokAria: 'Chave Gemini BYOK',
    byokPlaceholderSaved: 'Chave configurada na sessão (substituir)',
    byokSaveBtn: 'Guardar Cifrado na Sessão',
    vipTitle: 'Resgatar Chave Demo / VIP',
    vipDesc: 'Ative um código promocional (ex: VIP-30DIAS) para testar a IA do sistema sem cartão Stripe.',
    vipAria: 'Código Demo ou VIP',
    vipActivateBtn: 'Validar e Ativar Código',
    vipActivatedPrefix: 'Chave Demo/VIP ativada:',
    vipInvalidErr: 'Falha ao validar código VIP.',
    goldCapTitle: 'Trava de Limite Gold (Opcional)',
    goldCapDesc: 'Defina o teto máximo mensal (€) para faturas adicionais a 0,03 € acima da franquia de 2.500.',
    goldCapAria: 'Limite máximo extra em Euros',
    eurPerMonth: '€ / mês',
    goldCapSaveBtn: 'Guardar Trava Gold',
    goldCapUpdatedMsg: 'Trava opcional Gold atualizada.',

    accountantTitle: 'Modo Contador (Acesso Somente Leitura)',
    accountantDesc: 'Gere um link seguro para o seu contabilista consultar relatórios, faturas e exportar CSV/Excel e FEC Francês, sem permissão para editar ou excluir registos.',
    accountantEmailAria: 'E-mail do contador (opcional)',
    accountantEmailPlaceholder: 'contador@cabinet-expertise.fr (opcional)',
    inviteValidityAria: 'Validade do convite',
    expiresInDaysPrefix: 'Expira em',
    daysSuffix: 'dias',
    generateReadOnlyLinkBtn: 'Gerar Link Somente Leitura',
    linkCreatedMsg: 'Link somente leitura criado',
    linkCopiedMsg: 'Link copiado para a área de transferência.',
    copyBtn: 'Copiar',
    openAccountantPortalBtn: 'Abrir Portal Contador',
    activeInvitesTitle: 'Convites Ativos',
    directLinkLabel: 'Link direto',
    expiresPrefix: 'Expira',
    revokeAccessBtn: 'Revogar Acesso',
    langAndPortabilityTitle: 'Idioma & Portabilidade RGPD (Art. 20)',
    langInterfaceLabel: 'Idioma da Interface & E-mails de Recuperação',
    downloadGdprJsonBtn: 'Descarregar Todos os Meus Dados (JSON RGPD)',
    rightToErasureTitle: 'Direito ao Esquecimento (RGPD Art. 17)',
    rightToErasureDesc: 'Alojamento europeu em europe-west1. Ao confirmar abaixo, todas as suas faturas, estoque, extratos bancários, convites e conta são eliminados permanentemente.',
    deleteAccountBtn: 'Excluir minha conta e todos os meus dados',
    confirmDeleteTitle: 'Confirmar Exclusão Permanente RGPD',
    confirmDeleteDescPrefix: 'Esta ação é irreversível. Escreva',
    confirmDeleteDescSuffix: 'para confirmar a remoção permanente de todos os seus documentos na região europe-west1.',
    deleteConfirmWord: 'EXCLUIR',
    confirmDeleteBtn: 'Apagar Tudo Permanentemente',

    accountantPortalTitle: 'EuroLedger · Modo Contador (Somente Leitura)',
    accountantPortalEntityPrefix: 'Entidade auditada:',
    exportCsvExcelBtn: 'Exportar CSV / Excel',
    exportFecBtn: 'Exportar FEC Francês',
    printPdfBtn: 'Imprimir PDF',
    backBtn: 'Voltar',
    totalIncomeEurLabel: 'Total Receitas (EUR)',
    totalExpensesEurLabel: 'Total Despesas (EUR)',
    vatDeductibleVsCollectedLabel: 'TVA/IVA Dedutível vs. Cobrado',
    pieceNumberCol: 'Peça Nº',

    adminBannerTitle: 'Painel Administrativo RGPD-Compliant (/admin)',
    adminBannerDescPrefix: 'Acesso restrito a',
    adminBannerDescSuffix: 'As regras do Firestore bloqueiam leitura do conteúdo privado das faturas; apenas metadados operacionais são exibidos aqui.',
    vipGeneratorTitle: 'Gerador de Chaves Demo / Convites VIP',
    vipGeneratorDesc: 'Libera uso da IA do sistema sem cartão Stripe, com revogação automática por prazo ou cota.',
    vipCodeLabel: 'Código Personalizado',
    vipDaysLabel: 'Validade (dias)',
    vipQuotaLabel: 'Cota Faturas',
    vipMaxUsesLabel: 'Máx. Usos',
    generateVipBtn: 'Gerar Chave VIP',
    vipCreatedPrefix: 'Chave Demo/VIP criada:',
    issuedVipKeysTitle: 'Chaves Demo / VIP Emitidas',
    colCode: 'Código',
    colDays: 'Dias',
    colAiQuota: 'Cota IA',
    colUses: 'Usos',
    vipActiveRevoke: 'Ativa (Revogar)',
    vipRevokedReactivate: 'Revogada (Reativar)',
    usersMetadataTitle: 'Utilizadores & Metadados de Faturamento (Sem Conteúdo Privado)',
    colUser: 'Utilizador',
    colPlan: 'Plano',
    colStripeStatus: 'Estado Stripe',
    colAiInvoicesMonth: 'Faturas IA (Mês)',
    auditLogsTitle: 'Registos de Auditoria RGPD',

    colCostCenter: 'Centro de Custo / Atividade',
    costCenterFilterLabel: 'Filtrar por Centro de Custo',
    allCostCentersOpt: 'Todos os Centros de Custo',
    costCenterBreakdownTitle: 'Margem por Centro de Custo / Atividade',
    costCenterMarginLabel: 'Margem Líquida',

    csvImportBtn: 'Importar Faturas via CSV',
    csvImportModalTitle: 'Assistente de Importação CSV Multissetorial',
    csvOriginLabel: 'Origem do Arquivo / Mapeamento Salvo',
    csvOriginPresetEuroledger: 'Padrão EuroLedger (Data, Fornecedor, Valor, IVA, Categoria)',
    csvOriginPresetBnp: 'Extrato Empresarial BNP Paribas',
    csvOriginPresetCreditAgricole: 'Extrato Crédit Agricole',
    csvOriginPresetShopify: 'Relatório de Pedidos Shopify E-commerce',
    csvDelimiterLabel: 'Separador de Colunas',
    csvDateColLabel: 'Coluna da Data',
    csvDateFormatLabel: 'Formato da Data',
    csvVendorColLabel: 'Coluna de Fornecedor / Terceiro',
    csvAmountColLabel: 'Coluna do Valor Total',
    csvCategoryColLabel: 'Coluna de Categoria (Opcional)',
    csvCostCenterColLabel: 'Coluna de Centro de Custo (Opcional)',
    csvPreviewTitle: 'Prévia de Validação e Verificação de Duplicatas',
    csvPreviewValidRows: 'Linhas Válidas Prontas para Inclusão',
    csvPreviewDuplicates: 'Duplicatas Detectadas (Serão Ignoradas)',
    csvImportConfirmBtn: 'Confirmar e Importar Lançamentos',
    csvImportSuccessMsg: 'Lançamentos importados com sucesso sem duplicações.',

    byokRequiredWarning: 'Plano Gratuito requer sua chave Gemini API (BYOK) configurada ou upgrade para Pro/Business/Gold.',
    byokSetupPrompt: 'Insira sua chave Gemini API nas Configurações para ativar o leitor OCR IA gratuito.',
    ownerQuotaBadge: 'Acesso Administrativo do Proprietário · Cota Dedicada Ativa',

    docCreditNoteCategory: 'Nota de Crédito / Devolução',
    docPayrollCategory: 'Folha de Pagamento & Encargos',
    catFixedRent: 'Aluguel Comercial',
    catFixedPayroll: 'Pessoal & Encargos Sociais',
    catVariableIngredients: 'Ingredientes & Matérias-Primas',
    catVariablePackaging: 'Embalagens & Consumíveis',
    catVariableEnergy: 'Energia & Água',
    catVariableCommissions: 'Comissões de Plataformas',
    catVariableMaintenance: 'Manutenção & Higiene',
    catDineIn: 'Salão (Sur place)',
    catTakeaway: 'Retirada (À emporter)',
    catDelivery: 'Entrega (Livraison)',
    catSimulatedPurchase: 'Compra de Insumos (Simulação)',
    vendorDineInSim: 'TPE Salão Sakura Lyon (Simulação)',
    vendorTakeawaySim: 'Click & Collect Retirada Lyon (Simulação)',
    vendorDeliverySim: 'Livraison Traiteur Lyon (Simulação)',
    vendorDemoSupplier: 'Fornecedor Demo Lyon',
    demoSimBadge: 'Simulação Demo',
    simulatedSaleSummaryPrefix: 'Venda de Sushi Fictícia',
    demoCreditNoteSummary: 'Nota de Crédito / Cancelamento Fictício',
    sepaDebitSim: 'PRLV SEPA SIM',
    sepaCreditSim: 'VIR SEPA SIM',
    unitPieces: 'un',
    unitPack: 'pct',
    unitKg: 'kg',
    unitHours: 'horas',
    unitDays: 'dias',

    footerFeedbackBtn: 'Enviar feedback',
    footerSupportBtn: 'Falar com suporte',
    footerAboutBtn: 'Sobre o EuroLedger',
    footerTermsBtn: 'Termos de uso',
    adminPlanName: 'Plano Administrador',
    adminPlanDesc: 'Acesso irrestrito em produção com chave de servidor e diagnóstico.',
    stripePortalModalTitle: 'Portal do Cliente Stripe',
    stripePortalNoCustomerDesc: 'Nenhuma assinatura Stripe vinculada ainda. Escolha Pro, Business ou Gold abaixo ou ative um código VIP.',
    stripePortalActiveDesc: 'Gerencie sua assinatura, faturas e método de pagamento com segurança pela Stripe.',
    byokProviderLabel: 'Provedor de IA',
    byokModelLabel: 'Modelo (opcional)',
    byokEndpointLabel: 'Endpoint HTTPS compatível com OpenAI',
    emailSendBtn: 'Enviar por E-mail',
    emailAutoSyncLockedTitle: 'Sincronização automática de caixa de entrada disponível nos planos pagos ou VIP',
    emailAutoSyncLockedDesc: 'No Plano Gratuito você pode anexar arquivos .eml/.pdf locais e enviar faturas por e-mail. Para pesquisar e sincronizar Gmail ou Outlook automaticamente, ative um plano ou código VIP.',
    originalDocViewBtn: 'Ver documento original',
    originalDocModalTitle: 'Documento Original Anexado',
    originalDocDownloadBtn: 'Baixar original',
    cameraFreeNotice: 'Modo nativo gratuito: dados pré-preenchidos para revisão sem gastar créditos de IA (ou adicione sua chave BYOK para OCR automático).',
    periodWeek: 'Semana',
    periodMonth: 'Mês',
    periodMonthRange: 'Intervalo de meses',
    periodYear: 'Ano',
    vendorFilterAll: 'Todos os fornecedores',
    vendorBreakdownTitle: 'Gastos e Receitas por Fornecedor',
    chartViewGeneral: 'Geral',
    chartViewVendor: 'Por Fornecedor',
    chartViewCategory: 'Por Categoria',
    momDeltaLabel: 'var. mensal',
    quickTakePhotoBtn: 'Tirar Foto',
    quickImportInvoiceBtn: 'Importar Fatura',
    quickSyncEmailBtn: 'Sincronizar E-mails',
    footerStatusBtn: 'Estado dos Serviços',
    footerRights: 'EuroLedger SAS · Plataforma Contábil Europeia · RGPD & FEC Conforme',
    feedbackModalTitle: 'Enviar Comentário ou Relato de Melhoria',
    feedbackCategoryProblem: 'Problema ou Falha Técnica',
    feedbackCategorySuggestion: 'Sugestão ou Pedido de Recurso',
    feedbackModuleLabel: 'Módulo Afetado',
    feedbackDescLabel: 'Descrição Detalhada',
    feedbackSubmitBtn: 'Submeter Feedback',
    feedbackSuccessMsg: 'Agradecemos o seu envio. Nossa equipe analisará sua contribuição com rigor.',

    supportModalTitle: 'Central de Atendimento & Suporte Técnico',
    mySupportTab: 'Meus Chamados',
    newTicketTab: 'Abrir Novo Chamado',
    helpCenterTab: 'Base de Ajuda & Artigos Frequentes',
    ticketProtocolLabel: 'Protocolo Oficial',
    ticketTitleLabel: 'Assunto do Chamado',
    ticketCategoryLabel: 'Categoria',
    ticketPriorityLabel: 'Prioridade',
    ticketDiagnosticLabel: 'Incluir diagnóstico técnico seguro do navegador (versão, módulo, sem senhas/faturas)',
    ticketDiagnosticNote: 'Coleta apenas navegador, resolução de tela e versão do sistema para acelerar a resolução.',
    ticketSubmitBtn: 'Registrar Chamado no Sistema',
    ticketSubmitSuccess: 'Chamado aberto com sucesso. Protocolo gerado:',
    ticketStatusOpen: 'Aberto',
    ticketStatusInProgress: 'Em Atendimento',
    ticketStatusWaitingUser: 'Aguardando Usuário',
    ticketStatusResolved: 'Resolvido',
    ticketStatusClosed: 'Fechado',
    ticketReopenBtn: 'Reabrir Chamado (Problema Persiste)',
    ticketReopenReasonPrompt: 'Descreva por que o problema ainda persiste para reabrir a fila:',
    ticketSurveyPrompt: 'Esta resposta resolveu satisfatoriamente o seu problema?',
    ticketSurveyYes: 'Sim, resolveu',
    ticketSurveyNo: 'Não resolveu',
    ticketSurveyThanks: 'Obrigado por nos avaliar!',
    ticketSendReplyBtn: 'Enviar Resposta',
    ticketReplyPlaceholder: 'Escreva sua mensagem...',
    ticketInternalNoteBadge: 'Nota Interna (Visível apenas à Equipe)',
    ticketResolutionVersionLabel: 'Versão da Correção:',
    statusPageTitle: 'Monitor de Disponibilidade dos Serviços EuroLedger',
    statusAllOperational: 'Todos os sistemas operando normalmente (100% SLA europe-west1).',
    aboutModalTitle: 'Sobre o EuroLedger',
    termsModalTitle: 'Termos de Uso do EuroLedger',
    termsVersionBadge: 'Versão 2026.11 · Vigência a partir de 01/11/2026',
    termsOwnerReviewNotice: 'Documento controlado sob revisão e aprovação do proprietário antes de publicações públicas.',

    adminTabUsers: 'Utilizadores & Planos',
    adminTabAiAccess: 'IA e Acesso do Proprietário',
    adminTabSupport: 'Suporte & Chamados',
    adminTabAudit: 'Auditoria RGPD',
    adminAiStatusTitle: 'Status da Integração Gemini API',
    adminAiKeyStatus: 'Chave Gemini no Backend (Secret Manager)',
    adminAiKeyActive: 'Conectada e Pronta para OCR',
    adminAiKeyPaused: 'Pausada pelo Administrador',
    adminAiPauseBtn: 'Pausar Chamadas de IA (Trava de Segurança)',
    adminAiResumeBtn: 'Retomar Chamadas de IA',
    adminAiTestConnectionBtn: 'Testar Conexão com Entrada Sintética',
    adminAiTestSuccess: 'Conexão Gemini OK! Modelo respondeu com extração JSON válida.',
    adminAiMetricsTitle: 'Consumo Medido e Orçamento',
    adminAiExtractionsCount: 'Total de Extrações Processadas',
    adminAiTokensEstimated: 'Tokens Estimados Consumidos',
    adminAiCostEstimated: 'Custo Teórico Acumulado',
    adminAiGlobalCapLabel: 'Teto Orçamentário Global (€)',
    adminDevPermsTitle: 'Permissões de Desenvolvedores Delegados (Menor Privilégio)',
    adminDevAddBtn: 'Adicionar Desenvolvedor Autorizado',
    adminDevEmailLabel: 'E-mail Verificado do Desenvolvedor',
    adminDevCanMetadata: 'Consultar Metadados',
    adminDevCanAudit: 'Consultar Auditoria',
    adminDevCanVip: 'Gerir Chaves VIP',
    adminDevCanAi: 'Usar Cota de IA',
    adminDevCanTickets: 'Atender Chamados',
    adminDevSaveBtn: 'Salvar Permissões',
    adminDevRevokeBtn: 'Revogar Imediatamente',
    adminCoverageKeysTitle: 'Credenciais Secundárias Opacas (Chaves de Cobertura)',
    adminCoverageKeyEmitBtn: 'Emitir Nova Chave de Cobertura',
    adminCoverageKeyRevealTitle: 'Chave Emitida com Sucesso (Guarde Agora)',
    adminCoverageKeyRevealWarning: 'Por segurança máxima, este valor NÃO será exibido novamente. O servidor guarda apenas o hash SHA-256.',
    adminAnalyzeFeedbackBtn: 'Analisar Feedback com IA (Minimização RGPD)',
    adminAnalyzeFeedbackTitle: 'Síntese de Padrões & Diagnóstico Sugerido',
    adminAnalyzeFeedbackResults: 'Padrões Identificados pela IA:',

    companySegmentTitle: 'Segmento e Modelo Operacional da Empresa',
    companySegmentDesc: 'Personalize categorias, unidades e relatórios para a realidade do seu ramo de atividade sem alterar lançamentos existentes.',
    segmentChangePreviewBtn: 'Visualizar Prévia do Modelo',
    segmentPreviewTitle: 'Prévia de Adaptação ao Segmento',
    segmentPreviewDesc: 'Veja o catálogo de categorias e unidades sugeridas. Seus registros, documentos e saldos existentes permanecerão intactos.',
    segmentApplyBtn: 'Aplicar Modelo à Empresa',
    segmentSuggestedIncome: 'Categorias de Receita Sugeridas',
    segmentSuggestedExpense: 'Categorias de Despesa Sugeridas',
    segmentSuggestedUnits: 'Unidades Típicas do Ramo',
    segmentKeyModules: 'Módulos Operacionais Sugeridos',
    segmentSuggestedCostCenters: 'Centros de Custo Recomendados',

    poModalTitle: 'Ordens de Compra & Recebimento Parcial',
    poModalSubtitle: 'Gestão de pedidos de suprimento, aprovação por limite e entrada física',
    tabPoList: 'Ordens de Compra',
    tabNewPo: 'Novo Pedido',
    noPoFound: 'Nenhuma ordem de compra registrada.',

    statusServiceNameAuth: 'Autenticação & Sessão Europeia',
    statusServiceNameAi: 'Extração de Documentos por IA',
    statusServiceNameBank: 'Leitura OFX & Conciliação',
    statusServiceNameExport: 'Motor de Exportação FEC & SAF-T',
    statusModalTitle: 'Status dos Serviços EuroLedger',
    statusModalSubtitle: 'Disponibilidade e telemetria operacional europe-west1',
    statusAllSystemsOperational: 'Todos os sistemas operacionais',
    statusSomeSystemsDegraded: 'Alguns serviços com latência ou degradação',
    statusUptimeNotice: 'Conformidade com SLA de 99,9% na região Frankfurt / europe-west1',
    statusOperational: 'Operacional',
    statusMaintenance: 'Manutenção',
    statusDegraded: 'Degradado',
    statusIncidentHistoryTitle: 'Histórico de Incidentes Recentes',
    statusNoRecentIncidents: 'Nenhum incidente reportado nos últimos 90 dias.',

    supportFeedbackRecordedMsg: 'Obrigado! Sua avaliação foi registrada com sucesso.',
    supportModalSubtitle: 'Central de atendimento, chamados técnicos e base de conhecimento',
    tabNewTicket: 'Abrir Chamado',
    tabMyTickets: 'Meus Chamados',
    tabHelpCenter: 'Base de Ajuda',
    ticketTitlePlaceholder: 'Resumo breve do problema ou solicitação...',
    catBug: 'Falha ou Inconsistência',
    catFeature: 'Sugestão de Recurso',
    catBilling: 'Faturamento ou Planos',
    catAccount: 'Acesso e Conta',
    catOther: 'Outros Assuntos',
    priorityLow: 'Baixa',
    priorityMedium: 'Média',
    priorityHigh: 'Alta',
    priorityUrgent: 'Urgente',
    ticketModuleLabel: 'Módulo Relacionado',
    faqSuggestedArticlesTitle: 'Artigos sugeridos para sua dúvida:',
    ticketMessageLabel: 'Descrição Detalhada',
    ticketMessagePlaceholder: 'Descreva detalhadamente o ocorrido, passos para reproduzir ou a necessidade...',
    ticketIncludeDiagnosticsLabel: 'Incluir diagnóstico técnico anônimo (navegador, OS, versão do app)',
    noTicketsFound: 'Nenhum chamado aberto encontrado.',
    supportSurveyQuestion: 'Esta resposta resolveu satisfatoriamente seu problema?',
    supportReopenPrompt: 'Deseja reabrir este chamado? Informe o motivo:',
    supportReopenPlaceholder: 'Explique por que a dúvida ou problema persiste...',
    supportReopenBtn: 'Reabrir Chamado',
    supportReplyPlaceholder: 'Digite sua mensagem para o suporte...',
    supportReplyBtn: 'Enviar Resposta',
    faqSearchPlaceholder: 'Pesquisar na base de ajuda (ex: fatura, estoque, FEC)...',

    termsVersionLabel: 'Versão dos Termos',
    termsEffectiveDateLabel: 'Data de Vigência',
    termsSection1Title: '1. Objeto e Escopo do Serviço',
    termsSection2Title: '2. Conformidade com o RGPD e Segurança dos Dados',
    termsSection3Title: '3. Regras de Cobrança, Planos e Quotas de IA',
    termsSection4Title: '4. Isenção de Responsabilidade Contable',
  },
  fr: {
    appTagline: 'Plateforme Européenne de Gestion Financière, Factures IA et Stocks (RGPD · europe-west1)',
    demoBanner: 'Environnement de Démonstration (APP_MODE=demo) — Clés de test Stripe et codes VIP actifs.',
    languageSelectLabel: 'Langue',
    openNavAria: 'Ouvrir le menu',
    closeMenuAria: 'Fermer le menu',
    mainNavAria: 'Navigation principale',
    displayCurrencyAria: 'Devise d’affichage',
    installAppBtn: 'Installer l’app',
    installIosBtn: 'Installer iOS',
    lightThemeAria: 'Activer le thème clair',
    darkThemeAria: 'Activer le thème sombre',
    iosInstallTitle: 'Installer EuroLedger sur iOS',
    iosInstallStep1: '1. Appuyez sur Partager dans Safari.',
    iosInstallStep2: '2. Sélectionnez Sur l’écran d’accueil.',
    closeBtn: 'Fermer',
    cancelBtn: 'Annuler',
    aiPerMonthSuffix: 'IA/mois',
    demoTag: 'Démo',
    exitDemoBtn: 'Quitter la Démo',
    logoutBtn: 'Se déconnecter',

    navDashboard: 'Tableau de bord',
    navInvoices: 'Factures',
    navEmails: 'Connecter l’e-mail',
    navInventory: 'Inventaire',
    navReconcile: 'Rapprochement',
    navBilling: 'Plans & Quota',
    navSettings: 'RGPD & Comptable',
    navAdmin: 'Administration',
    newInvoiceBtn: 'Nouvelle Facture',

    heroGdprBadge: 'RGPD · Région europe-west1 · Isolation par Utilisateur',
    heroHeadline: 'Gestion Financière, Factures IA et Comptabilité FEC dans un seul grand livre.',
    featureNativeTitle: 'Zéro Jeton en Natif',
    featureNativeDesc: 'Graphiques, stocks, anti-doublon SHA-256, OFX/CSV et FEC français fonctionnent 100 % dans le code.',
    featureEmailTitle: 'Lecture à la Demande',
    featureEmailDesc: 'Recherchez les factures dans Gmail ou Outlook uniquement au clic et sélectionnez celles à extraire.',
    demoAvatarAlt: 'Directrice Financière EuroLedger',
    demoPersonaName: 'Kenji Takahashi · Sakura Sushi Lyon SAS',
    demoPersonaMeta: 'Lyon, France · EUR · Plan Business',
    authSubtitle: 'Authentification Firebase UE · Données isolées par utilisateur',
    loginTitle: 'Connexion à votre espace EuroLedger',
    registerTitle: 'Créer un compte conforme RGPD',
    forgotTitle: 'Mot de passe oublié',
    emailLabel: 'Adresse e-mail',
    emailPlaceholder: 'finance@entreprise.eu',
    passwordLabel: 'Mot de passe',
    nameLabel: 'Nom ou raison sociale',
    namePlaceholder: 'Atelier Nord SAS',
    signInBtn: 'Se connecter',
    signUpBtn: 'Créer un compte gratuit',
    processingBtn: 'Traitement en cours...',
    forgotLink: 'Mot de passe oublié ?',
    sendResetBtn: 'Envoyer le lien de réinitialisation',
    backToLogin: 'Retour à la connexion',
    resetSentMsg: 'Si un compte correspond à cet e-mail, nous avons envoyé les instructions de réinitialisation.',
    registerVerificationSentMsg: 'Compte créé. Cliquez sur le lien envoyé à votre e-mail pour activer la synchronisation sécurisée.',
    orDivider: 'ou',
    googleBtn: 'Continuer avec Google',
    demoEnterBtn: 'Explorer la Démo Interactive',
    gdprConsentLabel: 'J’accepte le traitement de mes données dans l’Union européenne (europe-west1) conformément au RGPD, avec isolation stricte par utilisateur.',
    gdprRequiredError: 'Le consentement RGPD européen est obligatoire pour créer un compte.',
    gdprStorageFooter: 'Données hébergées dans l’Union européenne (europe-west1) · RGPD',
    errMissingEmail: 'Veuillez saisir votre adresse e-mail.',
    errResetFailed: 'Impossible d’envoyer l’e-mail de réinitialisation.',
    errInvalidCredentialsInput: 'Saisissez un e-mail valide et un mot de passe d’au moins 6 caractères.',
    errAuthFailed: 'Échec de l’authentification. Vérifiez vos identifiants.',
    errGoogleAuthFailed: 'Échec de la connexion avec Google.',
    errEmailAlreadyInUse: 'Cette adresse e-mail est déjà utilisée.',
    errInvalidEmailFormat: 'Le format de l’adresse e-mail est invalide.',
    errWeakPassword: 'Le mot de passe doit contenir au moins 6 caractères.',
    errWrongCredentials: 'Adresse e-mail ou mot de passe incorrect.',
    errTooManyRequests: 'Trop de tentatives. Veuillez patienter quelques minutes.',
    errPopupClosed: 'La fenêtre de connexion Google a été fermée avant la fin.',
    errUserNotFound: 'Aucun compte trouvé pour cette adresse e-mail.',
    initializingApp: 'Initialisation d’EuroLedger (europe-west1)...',
    loadingAccountantPortal: 'Chargement du portail comptable...',
    accountantUnavailableTitle: 'Portail Comptable Indisponible',
    accountantExpiredOrRevoked: 'Cette invitation comptable a expiré ou a été révoquée par le titulaire.',
    accountantInvalidInvite: 'Invitation comptable invalide, expirée ou révoquée.',
    verifyEmailTitle: 'Confirmez votre adresse e-mail',
    verifyEmailBodyPrefix: 'Par sécurité RGPD, nous avons envoyé un lien de vérification à',
    verifyEmailBodySuffix: 'Après confirmation, cliquez sur le bouton ci-dessous pour accéder à votre espace.',
    verifyEmailCheckBtn: 'J’ai vérifié mon e-mail',
    verifyEmailResendBtn: 'Renvoyer le lien',
    verifyEmailResentMsg: 'Nouvel e-mail de vérification envoyé.',
    verifyEmailStillPendingMsg: 'L’e-mail n’est pas encore confirmé. Vérifiez votre boîte de réception et les spams.',
    signOutBtn: 'Se déconnecter',
    adminAccessDeniedTitle: 'Accès Restreint (/admin)',
    adminAccessDeniedDesc: 'La console d’administration exige un e-mail vérifié correspondant à ADMIN_EMAIL et le custom claim admin: true délivré côté serveur.',
    backToDashboardBtn: 'Retour au tableau de bord',
    revalidateTokenBtn: 'Revalider le jeton',

    period7d: '7 jours',
    period30d: '30 jours',
    period90d: '90 jours',
    period12m: '12 derniers mois',
    periodYtd: 'Année en cours',
    periodAll: 'Tout',
    periodCustom: 'Personnalisé',
    startDateAria: 'Date de début',
    endDateAria: 'Date de fin',
    dateRangeTo: 'au',
    kpiIncomeTitle: 'Recettes de la période',
    kpiVatCollected: 'TVA collectée',
    kpiExpenseTitle: 'Dépenses de la période',
    kpiVatDeductible: 'TVA déductible',
    kpiNetCashflowTitle: 'Solde facturé net',
    invoicesCountLabel: 'factures',
    reconciledCountLabel: 'rapprochées',
    kpiStockAlertsTitle: 'Alertes de stock',
    lowStockCountLabel: 'stock bas',
    expiringCountLabel: 'à expiration',
    chartMonthlyTitle: 'Facturation mensuelle (Recettes vs Dépenses)',
    chartNativeCalcPrefix: 'Calcul natif en',
    chartZeroAiRatePrefix: 'Zéro jeton IA · Taux',
    legendIncome: 'Recettes',
    legendExpense: 'Dépenses',
    noInvoicesInPeriod: 'Aucune facture trouvée sur la période sélectionnée.',
    addInvoiceBtn: 'Ajouter une facture',
    expensesByCategoryTitle: 'Dépenses par catégorie',
    autoDistributionIn: 'Répartition automatique en',
    noExpensesInPeriod: 'Aucune dépense enregistrée sur cette période.',
    pendingInvoicesPrefix: 'En attente',
    reconcileBankBtn: 'Rapprocher la banque',
    recentMovementsTitle: 'Derniers mouvements fiscaux',
    viewAllLink: 'Tout voir',
    colDate: 'Date',
    colEntityInvoice: 'Tiers / Facture',
    colStatus: 'Statut',
    colAmount: 'Montant',
    statusPending: 'En attente',
    statusPaid: 'Payée',
    statusReconciled: 'Rapprochée',
    inventoryAlertsTitle: 'Alertes d’inventaire',
    manageStockLink: 'Gérer le stock',
    lowStockPrefix: 'Stock bas',
    currentQtyLabel: 'Actuel',
    minQtyLabel: 'Min',
    expiringSoonPrefix: 'Expiration proche',
    expiresOnLabel: 'Expire le',
    allInventoryHealthy: 'Tous les articles sont au-dessus du stock minimum et valides.',
    cashHistoryTitle: 'Dépenses Facturées vs Historique d’Encaissement',
    cashHistorySubtitle: 'Dépenses regroupées par date d’émission ; recettes effectivement encaissées uniquement avec date de rapprochement ou paiement confirmé (0 IA).',
    invoicedExpensesCard: 'Dépenses Facturées',
    collectedRevenueCard: 'Recettes Encaissées',
    cashDifferenceCard: 'Écart recettes encaissées − dépenses facturées',
    openReceivablesCard: 'Montants Ouverts',
    openReceivablesHint: 'Factures émises en attente (hors encaissements)',
    legacyUnconfirmedTitle: 'Recettes payées/rapprochées sans date d’encaissement confirmée (exclues de la série de trésorerie)',
    legacyUnconfirmedDesc: 'Aucune date de paiement n’est déduite de la date d’émission. Rapprochez ces factures en banque ou consultez le détail :',
    dateSourceIssue: 'Date d’émission',
    dateSourceBank: 'Rapprochement bancaire',
    dateSourcePaidAt: 'Date de paiement enregistrée',
    dateSourceOpen: 'En attente (non encaissée)',
    dateSourceLegacy: 'Hérité sans date confirmée',
    colMonth: 'Mois',
    colInvoicedRevenue: 'CA Facturé',
    colInvoicedExpenses: 'Dép. Facturées',
    colCollectedRevenue: 'Rec. Encaissées',
    colDifference: 'Écart',
    colOpenReceivables: 'En Attente',
    clickRowDetailsHint: 'Cliquez sur une carte ou un mois pour inspecter les factures et l’origine des dates.',
    detailsDrawerTitle: 'Détail des Factures et Origine des Chiffres',
    closeDetailsBtn: 'Fermer le détail',
    colEffectiveDate: 'Date Effective',
    colDateOrigin: 'Origine Date / Montant',
    emptyCashHistoryTitle: 'Aucune dépense facturée ni recette encaissée sur cette période',
    emptyCashHistoryDesc: 'Élargissez le filtre de période, ajoutez une facture ou rapprochez un relevé bancaire.',
    emptyRecentMovementsTitle: 'Aucun mouvement fiscal sur cette période',
    emptyRecentMovementsDesc: 'Modifiez la période ci-dessus ou créez une nouvelle facture.',
    numberOriginNoticePrefix: 'Montants calculés nativement en',
    withRatesFrom: 'avec le taux de référence',

    extractingAiBtn: 'Extraction IA en cours...',
    extractPdfImgAiBtn: 'Extraire PDF/Image (IA)',
    mobileCameraBtn: 'Caméra mobile',
    closeFormBtn: 'Fermer le formulaire',
    manualEntryBtn: 'Saisie manuelle (0 Jeton)',
    csvExcelBtn: 'CSV / Excel',
    frenchFecBtn: 'FEC Français',
    pdfBtn: 'PDF',
    fecGeneratedPrefix: 'FEC généré',
    fecLinesLabel: 'lignes',
    fecBalancedLabel: 'écritures équilibrées',
    quotaUnavailableDefault: 'Quota IA indisponible pour le plan actuel.',
    extractAiError: 'Erreur lors de l’extraction IA de la facture.',
    manualFormValidationError: 'Veuillez saisir un fournisseur, un numéro et un sous-total valide.',
    dupAlertTitle: 'Alerte de facture en double détectée',
    dupReasonSha256: 'Empreinte SHA-256 identique à un fichier déjà importé.',
    dupReasonVendorNumber: 'Même numéro de facture et fournisseur déjà enregistrés.',
    dupReasonAmountDate: 'Même fournisseur, date et montant total déjà enregistrés.',
    dupReasonManual: 'Doublon potentiel détecté par le moteur natif SHA-256 / Numéro / Montant.',
    dupMatchPrefix: 'Correspondance',
    discardBtn: 'Ignorer',
    saveAnywayBtn: 'Enregistrer quand même',
    vendorLabel: 'Fournisseur / Client',
    invoiceNumLabel: 'Numéro de facture',
    issueDateLabel: 'Date d’émission',
    typeAndCurrencyLabel: 'Type & Devise',
    expenseOpt: 'Dépense',
    incomeOpt: 'Recette',
    invoiceCurrencyAria: 'Devise de la facture',
    subtotalNoVatLabel: 'Sous-total HT',
    vatRateLabel: 'Taux TVA (%)',
    accountingCategoryLabel: 'Catégorie comptable',
    defaultInvoiceCategory: 'Services & Cloud',
    itemsDescLabel: 'Description / Lignes',
    optionalPlaceholder: 'Optionnel',
    saveInvoiceBtn: 'Enregistrer la facture',
    searchInvoicesAria: 'Rechercher des factures',
    searchInvoicesPlaceholder: 'Rechercher un fournisseur, numéro ou catégorie...',
    filterAll: 'Toutes',
    filterExpenses: 'Dépenses',
    filterIncome: 'Recettes',
    colVendorNum: 'Fournisseur / N°',
    colSource: 'Source',
    colVat: 'TVA',
    colOriginal: 'Original',
    colTotal: 'Total',
    colActions: 'Actions',
    noMatchingInvoices: 'Aucune facture ne correspond au filtre actuel.',
    invoiceStatusAriaPrefix: 'Statut de la facture',
    deleteInvoiceAriaPrefix: 'Supprimer la facture',
    sourceManual: 'Manuel',
    sourceUpload: 'Téléversement',
    sourceCamera: 'Caméra',
    sourceEmail: 'E-mail',

    emailScannerTitle: 'Connecter l’e-mail',
    emailScannerSubtitle: 'Autorisations minimales en lecture seule (gmail.readonly / Mail.Read) limitées à la session, sans analyse en arrière-plan. Seuls les PDF cochés sont traités.',
    demoEmailNotice: 'Mode Démo : explorez la recherche et la sélection avec des messages et PDF synthétiques sans OAuth réel ni consommation IA par défaut.',
    connectGmailBtn: 'Gmail',
    connectOutlookBtn: 'Outlook',
    emailSearchPlaceholder: 'Filtrer les messages (ex : facture, OVH, EDP, invoice)...',
    emailSearchAria: 'Filtrer les messages par mot-clé',
    loadSyntheticEmailsBtn: 'Explorer E-mails & PDF Synthétiques (0 IA)',
    searchRealEmailsBtn: 'Rechercher des factures',
    searchingBtn: 'Recherche...',
    gmailConnectedMsg: 'Gmail connecté en lecture seule (gmail.readonly) à la demande.',
    outlookConnectedMsg: 'Outlook connecté en lecture seule (Mail.Read) pour cette session.',
    gmailMissingTokenErr: 'Impossible d’obtenir le jeton Gmail (portée gmail.readonly).',
    gmailAuthErr: 'Erreur lors de la connexion à Google.',
    outlookNotConfiguredDemo: 'VITE_MICROSOFT_CLIENT_ID non configuré : utilisez la boîte synthétique Outlook Démo ci-dessous.',
    outlookNotConfiguredProd: 'VITE_MICROSOFT_CLIENT_ID non configuré pour OAuth Outlook (Mail.Read).',
    outlookPopupBlocked: 'Autorisez les pop-ups pour finaliser la connexion Microsoft Outlook.',
    gmailSessionExpired: 'Session Gmail expirée. Veuillez reconnecter Gmail.',
    outlookSessionExpired: 'Session Outlook expirée. Veuillez reconnecter Mail.Read.',
    connectGmailFirst: 'Connectez d’abord Gmail avec la permission gmail.readonly.',
    connectOutlookFirst: 'Connectez d’abord Outlook avec la permission Mail.Read.',
    noEmailsFoundMsg: 'Aucun message correspondant trouvé.',
    syntheticFoundSuffix: 'message(s) synthétique(s) prêt(s). Cochez les messages/PDF ci-dessous (0 IA par défaut).',
    realEmailsFoundSuffix: 'e-mail(s) trouvé(s). Sélectionnez exactement les pièces jointes voulues.',
    selectedOfTotalLabel: 'sélectionné(s)',
    importNativeNoAiBtn: 'Enregistrer Métadonnées (0 IA · SHA-256)',
    extractSelectedAiBtn: 'Extraire par IA',
    extractingSelectedBtn: 'Extraction en cours...',
    selectedAttachmentsHint: 'Cliquez sur la pièce jointe PDF à cibler :',
    syntheticBadge: 'Synthétique · Sans OAuth',
    emailReadyTitle: 'Recherche manuelle à la demande prête',
    emailReadyConnectedDesc: 'Cliquez sur Rechercher des factures ci-dessus pour lister les pièces jointes PDF.',
    emailReadyIdleDesc: 'Explorez les e-mails synthétiques à 0 jeton IA ou connectez Gmail / Outlook ci-dessus.',
    emailNoAiSavedMsg: 'Enregistrement natif terminé (0 jeton IA) :',
    emailAiDoneMsg: 'Traitement IA terminé :',
    emailNoQuotaErr: 'Quota mensuel d’IA épuisé.',
    emailSyncNewBtn: 'Synchroniser Factures & Reçus',
    emailSyncingBtn: 'Synchronisation...',
    emailAttachEmlBtn: 'Joindre E-mail (.eml)',
    emailAlreadySyncedBadge: 'Déjà synchronisé',
    emailSelectNewOnlyBtn: 'Sélectionner uniquement les nouveaux',
    emailSkipDuplicateHint: 'Les e-mails répétés et doublons sont ignorés avant tout appel IA.',
    emailAttachmentFetchErr: 'Impossible de télécharger la pièce jointe.',
    emailOutlookStateErr: 'Validation OAuth Outlook invalide (state). Veuillez vous reconnecter.',
    emailApiAdminActive: 'Compte Admin · Clé API Serveur active',
    emailApiPlanActive: 'Forfait actif · Clé API gérée par EuroLedger',
    emailApiByokActive: 'Plan Gratuit · Votre clé Gemini (BYOK) active',
    emailApiFreeNativeActive: 'Option Gratuite (0 jeton IA) · Analyse native limitée par lot ou ajoutez votre clé BYOK',
    emailFreeBatchLimitNotice: 'Mode Gratuit limité à 15 nouveaux e-mails par lot (0 jeton IA).',
    emailAttachFromInvoicesBtn: 'Joindre / Synchroniser E-mails',

    inventoryTitle: 'Gestion des Stocks Liée aux Achats & Ventes',
    inventorySubtitle: 'Les factures comportant un SKU correspondant mettent à jour les quantités automatiquement sans aucun jeton IA.',
    newSkuBtn: 'Nouvel Article SKU',
    skuCodeLabel: 'Code SKU',
    productNameLabel: 'Nom du produit',
    categoryLabel: 'Catégorie',
    defaultInventoryCategory: 'Fournitures',
    qtyAndMinLabel: 'Quantité / Stock min.',
    minStockAria: 'Stock minimum',
    unitCostLabel: 'Coût unitaire',
    itemCurrencyAria: 'Devise de l’article',
    expiryDateOptionalLabel: 'Date d’expiration (optionnel)',
    addToInventoryBtn: 'Ajouter à l’inventaire',
    colSku: 'SKU',
    colItem: 'Article',
    colStock: 'Stock',
    colMin: 'Minimum',
    colValue: 'Valeur',
    colAlerts: 'Alertes',
    decreaseStockAria: 'Diminuer le stock',
    increaseStockAria: 'Augmenter le stock',
    removeItemAria: 'Supprimer l’article',
    lowStockBadge: 'Stock bas',
    expiredBadge: 'Expiré',
    expiresBadgePrefix: 'Expire',
    normalBadge: 'Normal',
    simSectionTitle: 'Simulateur Stock Minimum & Maximum (Aperçu)',
    simSectionSubtitle: 'Testez les seuils min/max et des entrées ou sorties hypothétiques par article sans modifier le stock réel.',
    simPreviewBadge: 'Aperçu · Stock Réel Inchangé',
    simSelectItemLabel: 'Article à simuler',
    simMinLimitLabel: 'Limite Min (Aperçu)',
    simMaxLimitLabel: 'Limite Max (Aperçu)',
    simInflowLabel: 'Entrée Hypothétique (+)',
    simOutflowLabel: 'Sortie Hypothétique (-)',
    simCurrentStockLabel: 'Stock Actuel (Réel)',
    simProjectedStockLabel: 'Stock Projeté',
    simStatusLabel: 'Statut du stock projeté',
    simReplenishLabel: 'Réappro. jusqu’au Max',
    simExcessLabel: 'Excédent au-dessus du Max',
    simStatusBelowMin: 'Sous le minimum',
    simStatusWithinRange: 'Dans la plage',
    simStatusAboveMax: 'Au-dessus du maximum',
    simScenariosLabel: 'Scénarios synthétiques',
    simScenarioBelowBtn: 'Scénario : Sous le min.',
    simScenarioWithinBtn: 'Scénario : Dans la plage',
    simScenarioAboveBtn: 'Scénario : Au-dessus max.',
    simScenarioResetBtn: 'Réinitialiser',
    simErrNegative: 'Les quantités et limites doivent être positives ou nulles (>= 0).',
    simErrMinGtMax: 'Le stock minimum doit être inférieur ou égal au maximum.',
    simErrInvalidNumber: 'Saisissez des valeurs numériques valides.',
    simUnfulfilledOutflowNote: 'La sortie hypothétique dépasse le disponible (actuel + entrée) ; projection bornée à 0 avec déficit de',
    simFormulaTitle: 'Calcul & Comportement aux Limites',
    simFormulaDesc: 'Projeté = max(0, Actuel + Entrée − Sortie). Bornes inclusives : lorsque Projeté = Min ou Projeté = Max, le statut reste Dans la plage (0 alerte, réappro = 0). Si Projeté < Min : Réappro = Max − Projeté. Si Projeté > Max : Excédent = Projeté − Max.',
    inventoryEmptyTitle: 'Aucun article SKU enregistré dans l’inventaire',
    inventoryEmptyDesc: 'Ajoutez un article SKU ci-dessus ou extrayez une facture liée à un SKU pour ajuster les stocks automatiquement.',
    inventoryOriginNote: 'Quantités issues des fiches SKU et des factures liées ; valorisations converties nativement via',

    // SKU Demo Localization
    skuSalmonName: 'Saumon Frais Atlantique (Filet)',
    skuSalmonCategory: 'Poisson frais',
    skuRiceName: 'Riz Shari Japonais Koshihikari',
    skuRiceCategory: 'Épicerie japonaise',
    skuNoriName: 'Algues Nori Grillées (Paquet 50 feuilles)',
    skuNoriCategory: 'Épicerie japonaise',
    skuPackName: 'Boîtes Bento & Emballages Kraft',
    skuPackCategory: 'Emballages',

    demoPremiseTitle: 'Hypothèse Démo · Sakura Sushi Lyon SAS (France, EUR)',
    demoPremiseBadge: 'Mois de réf. : 2026-11 · Cible 40 000,00 € TTC · 0 IA',
    demoPremiseBody: 'Restaurant japonais fictif à Lyon clôturant le mois de référence à 40 000,00 € TTC nets : Sur place + À emporter + Livraison (40 850,00 € bruts) diminués de l’avoir AV-2026-110 (-850,00 €).',
    demoPremiseNoDupNote: 'Sans double comptage : les écritures SEPA datent uniquement les encaissements rapprochés sans s’ajouter au chiffre facturé. Facturé, encaissé et en attente restent strictement séparés.',
    demoPremiseVatNote: 'Avertissement : taux de TVA (10 %, 5,5 %, 20 %) purement illustratifs ; ne constitue aucune validation fiscale ou légale.',
    demoResetBtn: 'Réinitialiser le Scénario Démo',
    demoResetDoneMsg: 'Scénario démo restauré à 40 000,00 € TTC et lots initiaux.',
    channelDineInLabel: 'Sur place (Salão)',
    channelTakeawayLabel: 'À emporter',
    channelDeliveryLabel: 'Livraison',
    channelCreditNotesLabel: 'Avoirs / Retours',
    channelGrossSalesLabel: 'Ventes brutes du mois',
    channelNetMonthlyTotalLabel: 'Total net mensuel TTC',
    channelInvoicedTotalLabel: 'Facturé (net mois)',
    channelCollectedTotalLabel: 'Effectivement encaissé',
    channelOpenTotalLabel: 'En attente (ouvert)',

    lotShortLabel: 'Lot',
    supplierShortLabel: 'Fourn.',
    opsSimTitle: 'Simulateur Opérationnel : Achats & Ventes par Recette',
    opsSimSubtitle: 'Testez un réapprovisionnement ou une vente avec déduction des ingrédients selon les recettes, sans écriture Firebase.',
    opsSimDemoBadge: 'Session Démo (sans Firebase)',
    opsSimProdBadge: 'Aperçu lecture seule',
    opsTabPurchase: 'Simuler un Achat',
    opsTabSale: 'Simuler une Vente (Recette)',
    opsPurchaseItemLabel: 'Ingrédient / Article',
    opsPurchaseQtyLabel: 'Quantité achetée',
    opsPurchaseCostLabel: 'Coût unitaire HT',
    opsPurchaseVatLabel: 'TVA illustrative (%)',
    opsMarkPaidLabel: 'Marquer comme payé / rapproché en démo',
    opsApplyPurchaseBtn: 'Appliquer l’Achat (Démo)',
    opsSaleRecipeLabel: 'Recette / Plateau vendu',
    opsSaleChannelLabel: 'Canal de vente',
    opsSaleQtyLabel: 'Quantité vendue (unités)',
    opsApplySaleBtn: 'Appliquer la Vente (Démo)',
    opsIngredientsNeededTitle: 'Sortie projetée des ingrédients par recette',
    opsColIngredient: 'Ingrédient (SKU)',
    opsColRequired: 'Requis',
    opsColAvailable: 'Disponible',
    opsColProjected: 'Solde projeté',
    opsColState: 'État',
    opsInsufficientBadge: 'Insuffisant',
    opsOkBadge: 'Disponible',
    opsBelowMinWarnBadge: 'Sous le min.',
    opsInsufficientError: 'Stock insuffisant pour cette vente. Réduisez la quantité ou simulez d’abord un achat.',
    opsProjectedImpactTitle: 'Impact financier & solde projeté (0 jeton IA)',
    opsProjectedDocTotal: 'Total du mouvement (TTC)',
    opsProjectedCashBalance: 'Solde net facturé projeté',
    opsAppliedPurchaseMsg: 'Achat appliqué uniquement en session démo (aucune écriture Firebase).',
    opsAppliedSaleMsg: 'Vente et sortie des ingrédients appliquées en session démo uniquement.',
    opsInvalidInputErr: 'Saisissez une quantité positive et des montants valides.',
    opsProdPreviewNote: 'Sur un compte réel, utilisez Factures & IA pour enregistrer vos pièces dans Firestore.',
    demoAnnualSectionTitle: 'Synthèse Annuelle (12 mois · déc. 2025–nov. 2026)',
    demoMonthlyRefSectionTitle: 'Mois de Référence (nov. 2026 · Cible 40 000,00 € TTC)',
    annualInvoiced12mLabel: 'Facturé (12 mois)',
    annualCollected12mLabel: 'Encaissé (12 mois)',
    annualOpen12mLabel: 'Ouvert (12 mois)',
    annualExpenses12mLabel: 'Dépenses + Paie (12m)',
    costStructureTitle: 'Structure des Coûts (Période Active)',
    fixedCostsLabel: 'Coûts fixes (loyer + paie)',
    variableCostsLabel: 'Coûts variables (achats, énergie, comm.)',
    payrollCostsLabel: 'Écritures de paie (0 % TVA)',
    supplierInvoicesLabel: 'Factures fournisseurs',
    payrollBadge: 'Paie · OD',
    invLedgerTitle: 'Grand Livre Mensuel des Stocks & Lots (12 Mois)',
    invLedgerSubtitle: 'Stock initial + achats − conso. recettes − pertes/retours = stock final reporté au mois suivant (toujours >= 0).',
    invLedgerMonthFilterLabel: 'Mois',
    invLedgerSkuFilterLabel: 'SKU',
    allMonthsOpt: 'Les 12 mois',
    allSkusOpt: 'Tous les SKU',
    colOpeningStock: 'Initial',
    colPurchasesIn: '+ Achats',
    colRecipeOut: '− Recettes',
    colWasteReturn: '− Pertes/Ret.',
    colClosingStock: 'Final',
    invLedgerContinuityOk: 'Continuité 12 mois vérifiée (0 stock négatif)',
    invLedgerContinuityErr: 'Écart de continuité de stock',

    reconcileTitle: 'Rapprochement Bancaire Natif (CSV & OFX)',
    reconcileSubtitle: 'Importez vos relevés bancaires européens CSV ou OFX et rapprochez-les des factures sans consommer d’IA.',
    importCsvOfxBtn: 'Importer Relevé CSV / OFX',
    testSepaCsvBtn: 'Tester CSV SEPA',
    reconcileNowBtn: 'Rapprocher Maintenant',
    reconcileParseErr: 'Impossible d’extraire des opérations valides depuis ce fichier CSV/OFX.',
    reconcileImportedSummary: 'opération(s) importée(s)',
    reconcileAutoUpdatedMsg: 'opération(s) rapprochée(s) automatiquement.',
    reconcileNoNewMatchMsg: 'Aucune nouvelle correspondance automatique trouvée.',
    colBankDescription: 'Libellé bancaire',
    colMatchedInvoice: 'Facture associée',
    matchInvoiceAriaPrefix: 'Associer une facture à l’opération',
    noMatchOpt: 'Aucune correspondance',
    unreconciledLabel: 'À rapprocher',

    subDemoTestStripe: 'Mode Démo Stripe Test',
    subConfirmedStatusPrefix: 'Statut confirmé :',
    regionLabel: 'Région europe-west1',
    planWord: 'Plan',
    vipInvitePrefix: 'Code VIP',
    monthlyAiUsagePrefix: 'Usage IA mensuel :',
    invoicesUnit: 'factures',
    estimatedOveragePrefix: 'Dépassement estimé :',
    stripeTechnicalNote: 'Note technique : les webhooks signés déterminent les droits d’usage. L’émission fiscale légale et Stripe Tax/VAT dépendent du compte Stripe configuré et d’une validation comptable.',
    stripeCustomerPortalBtn: 'Portail Client Stripe',
    perMonthSuffix: '/ mois',
    freeNativeUnlimitedBullet: 'Fonctions natives illimitées',
    aiInvoicesPerMonthSuffix: 'factures IA / mois',
    freeByokBullet: 'IA avec votre propre clé (BYOK session)',
    hardBlockBullet: 'Blocage strict au plafond atteint',
    goldOverageBullet: '0,03 € / facture au-delà de 2 500',
    exportsBullet: 'Export CSV, PDF & FEC Français',
    basePlanActive: 'Plan de base actif',
    basePlanLabel: 'Plan de base',
    activePlanBtn: 'Plan actif',
    subscribePlanPrefix: 'Souscrire',
    planUpdatedPrefix: 'Plan mis à jour :',
    byokSavedMsg: 'Clé Gemini BYOK chiffrée dans la session locale (AES-GCM).',
    byokTitle: 'Clé Gemini BYOK (Plan Gratuit)',
    byokDesc: 'Sur le plan Gratuit, utilisez votre propre clé Gemini API pour l’OCR. Chiffrée en AES-GCM uniquement en session navigateur.',
    byokAria: 'Clé Gemini BYOK',
    byokPlaceholderSaved: 'Clé enregistrée en session (remplacer)',
    byokSaveBtn: 'Enregistrer chiffré en session',
    vipTitle: 'Activer un Code Démo / VIP',
    vipDesc: 'Saisissez un code promotionnel (ex : VIP-30DIAS) pour tester l’IA sans carte Stripe.',
    vipAria: 'Code Démo ou VIP',
    vipActivateBtn: 'Valider et Activer',
    vipActivatedPrefix: 'Code Démo/VIP activé :',
    vipInvalidErr: 'Code VIP invalide ou expiré.',
    goldCapTitle: 'Plafond de Sécurité Gold (Optionnel)',
    goldCapDesc: 'Définissez le plafond mensuel maximal (€) pour les factures additionnelles à 0,03 € au-delà de 2 500.',
    goldCapAria: 'Plafond maximal en Euros',
    eurPerMonth: '€ / mois',
    goldCapSaveBtn: 'Enregistrer le plafond',
    goldCapUpdatedMsg: 'Plafond optionnel Gold mis à jour.',

    accountantTitle: 'Mode Comptable (Accès Lecture Seule)',
    accountantDesc: 'Générez un lien sécurisé permettant à votre expert-comptable de consulter rapports, factures et exporter CSV/Excel et FEC Français sans droit de modification.',
    accountantEmailAria: 'E-mail du comptable (optionnel)',
    accountantEmailPlaceholder: 'comptable@cabinet-expertise.fr (optionnel)',
    inviteValidityAria: 'Durée de validité',
    expiresInDaysPrefix: 'Expire sous',
    daysSuffix: 'jours',
    generateReadOnlyLinkBtn: 'Générer un Lien Lecture Seule',
    linkCreatedMsg: 'Lien lecture seule créé',
    linkCopiedMsg: 'Lien copié dans le presse-papiers.',
    copyBtn: 'Copier',
    openAccountantPortalBtn: 'Ouvrir Portail Comptable',
    activeInvitesTitle: 'Invitations actives',
    directLinkLabel: 'Lien direct',
    expiresPrefix: 'Expire le',
    revokeAccessBtn: 'Révoquer l’accès',
    langAndPortabilityTitle: 'Langue & Portabilité RGPD (Art. 20)',
    langInterfaceLabel: 'Langue de l’interface & e-mails de réinitialisation',
    downloadGdprJsonBtn: 'Télécharger toutes mes données (JSON RGPD)',
    rightToErasureTitle: 'Droit à l’Effacement (RGPD Art. 17)',
    rightToErasureDesc: 'Hébergement européen en europe-west1. La confirmation ci-dessous supprime définitivement factures, stocks, relevés, invitations et compte.',
    deleteAccountBtn: 'Supprimer mon compte et toutes mes données',
    confirmDeleteTitle: 'Confirmer la suppression définitive RGPD',
    confirmDeleteDescPrefix: 'Action irréversible. Tapez',
    confirmDeleteDescSuffix: 'pour confirmer la suppression définitive de vos données dans europe-west1.',
    deleteConfirmWord: 'SUPPRIMER',
    confirmDeleteBtn: 'Tout supprimer définitivement',

    accountantPortalTitle: 'EuroLedger · Mode Comptable (Lecture Seule)',
    accountantPortalEntityPrefix: 'Entité auditée :',
    exportCsvExcelBtn: 'Exporter CSV / Excel',
    exportFecBtn: 'Exporter FEC Français',
    printPdfBtn: 'Imprimer PDF',
    backBtn: 'Retour',
    totalIncomeEurLabel: 'Total Recettes (EUR)',
    totalExpensesEurLabel: 'Total Dépenses (EUR)',
    vatDeductibleVsCollectedLabel: 'TVA Déductible vs Collectée',
    pieceNumberCol: 'Pièce N°',

    adminBannerTitle: 'Console d’Administration Conforme RGPD (/admin)',
    adminBannerDescPrefix: 'Accès restreint à',
    adminBannerDescSuffix: 'Les règles Firestore bloquent toute lecture des factures privées ; seules les métadonnées opérationnelles sont affichées.',
    vipGeneratorTitle: 'Générateur de Codes Démo / VIP',
    vipGeneratorDesc: 'Autorise l’usage IA sans carte Stripe, avec révocation automatique par durée ou quota.',
    vipCodeLabel: 'Code personnalisé',
    vipDaysLabel: 'Validité (jours)',
    vipQuotaLabel: 'Quota factures',
    vipMaxUsesLabel: 'Utilisations max.',
    generateVipBtn: 'Créer le Code VIP',
    vipCreatedPrefix: 'Code Démo/VIP créé :',
    issuedVipKeysTitle: 'Codes Démo / VIP Émis',
    colCode: 'Code',
    colDays: 'Jours',
    colAiQuota: 'Quota IA',
    colUses: 'Usages',
    vipActiveRevoke: 'Actif (Révoquer)',
    vipRevokedReactivate: 'Révoqué (Réactiver)',
    usersMetadataTitle: 'Utilisateurs & Métadonnées (Sans Données Privées)',
    colUser: 'Utilisateur',
    colPlan: 'Plan',
    colStripeStatus: 'Statut Stripe',
    colAiInvoicesMonth: 'Factures IA (Mois)',
    auditLogsTitle: 'Journaux d’Audit RGPD',

    colCostCenter: 'Centre de Coût / Activité',
    costCenterFilterLabel: 'Filtrer par Centre de Coût',
    allCostCentersOpt: 'Tous les Centres de Coût',
    costCenterBreakdownTitle: 'Marge par Centre de Coût / Activité',
    costCenterMarginLabel: 'Marge Nette',

    csvImportBtn: 'Importer des Factures via CSV',
    csvImportModalTitle: 'Assistant d’Importation CSV Multisectoriel',
    csvOriginLabel: 'Source du Fichier / Profil Mémorisé',
    csvOriginPresetEuroledger: 'Standard EuroLedger (Date, Tiers, Montant, TVA, Catégorie)',
    csvOriginPresetBnp: 'Relevé Entreprise BNP Paribas',
    csvOriginPresetCreditAgricole: 'Relevé Entreprise Crédit Agricole',
    csvOriginPresetShopify: 'Commandes Shopify E-commerce',
    csvDelimiterLabel: 'Séparateur de Colonnes',
    csvDateColLabel: 'Colonne Date',
    csvDateFormatLabel: 'Format de Date',
    csvVendorColLabel: 'Colonne Tiers / Fournisseur',
    csvAmountColLabel: 'Colonne Montant Total',
    csvCategoryColLabel: 'Colonne Catégorie (Facultative)',
    csvCostCenterColLabel: 'Colonne Centre de Coût (Facultative)',
    csvPreviewTitle: 'Prévisualisation & Détection des Doublons',
    csvPreviewValidRows: 'Écritures Valides Prêtes pour l’Import',
    csvPreviewDuplicates: 'Doublons Détectés (Seront Ignorés)',
    csvImportConfirmBtn: 'Confirmer et Importer les Écritures',
    csvImportSuccessMsg: 'Écritures importées avec succès sans aucun doublon.',

    byokRequiredWarning: 'Le forfait Gratuit requiert votre clé Gemini API (BYOK) ou un abonnement Pro/Business/Gold.',
    byokSetupPrompt: 'Indiquez votre clé Gemini API dans les Paramètres pour activer l’OCR sans abonnement.',
    ownerQuotaBadge: 'Accès Propriétaire Administrateur · Quota Dédié Actif',

    docCreditNoteCategory: 'Avoir / Retour',
    docPayrollCategory: 'Paie & Salaires',
    catFixedRent: 'Loyer Commercial',
    catFixedPayroll: 'Personnel & Charges Sociales',
    catVariableIngredients: 'Ingrédients & Matières Premières',
    catVariablePackaging: 'Emballages & Consommables',
    catVariableEnergy: 'Énergie & Fluides',
    catVariableCommissions: 'Commissions Plateformes',
    catVariableMaintenance: 'Maintenance & Hygiène',
    catDineIn: 'Sur place (Salão)',
    catTakeaway: 'À emporter (Retirada)',
    catDelivery: 'Livraison (Entrega)',
    catSimulatedPurchase: 'Achat d’Ingrédients (Simulation)',
    vendorDineInSim: 'TPE Sur place Sakura Lyon (Simulation)',
    vendorTakeawaySim: 'Click & Collect À emporter Lyon (Simulation)',
    vendorDeliverySim: 'Livraison Traiteur Lyon (Simulation)',
    vendorDemoSupplier: 'Fournisseur Démo Lyon',
    demoSimBadge: 'Simulation Démo',
    simulatedSaleSummaryPrefix: 'Vente de Sushi Fictive',
    demoCreditNoteSummary: 'Avoir / Annulation Fictive',
    sepaDebitSim: 'PRLV SEPA SIM',
    sepaCreditSim: 'VIR SEPA SIM',
    unitPieces: 'pièces',
    unitPack: 'paquet',
    unitKg: 'kg',
    unitHours: 'heures',
    unitDays: 'jours',

    footerFeedbackBtn: 'Envoyer un commentaire',
    footerSupportBtn: 'Contacter le support',
    footerAboutBtn: 'À propos d’EuroLedger',
    footerTermsBtn: 'Conditions d’utilisation',
    adminPlanName: 'Plan Administrateur',
    adminPlanDesc: 'Accès illimité en production avec clé serveur et outils de diagnostic.',
    stripePortalModalTitle: 'Portail Client Stripe',
    stripePortalNoCustomerDesc: 'Aucun abonnement Stripe actif lié. Choisissez Pro, Business ou Gold ci-dessous ou activez un code VIP.',
    stripePortalActiveDesc: 'Gérez votre abonnement, vos factures et votre moyen de paiement via Stripe.',
    byokProviderLabel: 'Fournisseur IA',
    byokModelLabel: 'Modèle (optionnel)',
    byokEndpointLabel: 'Endpoint HTTPS compatible OpenAI',
    emailSendBtn: 'Envoyer par e-mail',
    emailAutoSyncLockedTitle: 'Synchronisation automatique réservée aux plans payants ou VIP',
    emailAutoSyncLockedDesc: 'Sur le plan Gratuit, vous pouvez joindre des fichiers .eml/.pdf locaux et envoyer des factures par e-mail. Passez à un plan supérieur ou activez un code VIP pour synchroniser Gmail/Outlook.',
    originalDocViewBtn: 'Voir le document original',
    originalDocModalTitle: 'Document Original Joint',
    originalDocDownloadBtn: 'Télécharger l’original',
    cameraFreeNotice: 'Mode natif gratuit : champs préremplis pour vérification sans jetons IA (ou ajoutez une clé BYOK pour l’OCR complet).',
    periodWeek: 'Semaine',
    periodMonth: 'Mois',
    periodMonthRange: 'Plage de mois',
    periodYear: 'Année',
    vendorFilterAll: 'Tous les fournisseurs',
    vendorBreakdownTitle: 'Dépenses et Revenus par Fournisseur',
    chartViewGeneral: 'Général',
    chartViewVendor: 'Par Fournisseur',
    chartViewCategory: 'Par Catégorie',
    momDeltaLabel: 'var. mensuelle',
    quickTakePhotoBtn: 'Prendre une Photo',
    quickImportInvoiceBtn: 'Importer Facture',
    quickSyncEmailBtn: 'Synchroniser E-mails',
    footerStatusBtn: 'État des services',
    footerRights: 'EuroLedger SAS · Plateforme Comptable Européenne · RGPD & FEC Conformes',
    feedbackModalTitle: 'Envoyer un Commentaire ou une Suggestion',
    feedbackCategoryProblem: 'Dysfonctionnement ou Problème Technique',
    feedbackCategorySuggestion: 'Suggestion d’Amélioration',
    feedbackModuleLabel: 'Module Concerné',
    feedbackDescLabel: 'Description Détaillée',
    feedbackSubmitBtn: 'Soumettre le Commentaire',
    feedbackSuccessMsg: 'Merci pour votre retour. Notre équipe l’examinera avec attention.',

    supportModalTitle: 'Assistance Technique & Support Utilisateur',
    mySupportTab: 'Mes Tickets',
    newTicketTab: 'Ouvrir un Nouveau Ticket',
    helpCenterTab: 'Centre d’Aide & Réponses Fréquentes',
    ticketProtocolLabel: 'Protocole Officiel',
    ticketTitleLabel: 'Objet du Ticket',
    ticketCategoryLabel: 'Catégorie',
    ticketPriorityLabel: 'Priorité',
    ticketDiagnosticLabel: 'Inclure un diagnostic technique sécurisé du navigateur (version, module, 0 mot de passe/facture)',
    ticketDiagnosticNote: 'Transmet uniquement le navigateur et la version applicative pour accélérer l’analyse.',
    ticketSubmitBtn: 'Créer le Ticket d’Assistance',
    ticketSubmitSuccess: 'Ticket enregistré avec succès. Protocole attribué :',
    ticketStatusOpen: 'Ouvert',
    ticketStatusInProgress: 'En Cours',
    ticketStatusWaitingUser: 'En Attente Utilisateur',
    ticketStatusResolved: 'Résolu',
    ticketStatusClosed: 'Clôturé',
    ticketReopenBtn: 'Rouvrir le Ticket (Le problème persiste)',
    ticketReopenReasonPrompt: 'Expliquez pourquoi le problème persiste pour rouvrir le dossier :',
    ticketSurveyPrompt: 'Cette réponse a-t-elle résolu votre problème ?',
    ticketSurveyYes: 'Oui, résolu',
    ticketSurveyNo: 'Non résolu',
    ticketSurveyThanks: 'Merci pour votre évaluation !',
    ticketSendReplyBtn: 'Envoyer la Réponse',
    ticketReplyPlaceholder: 'Rédigez votre message...',
    ticketInternalNoteBadge: 'Note Interne (Visible équipe support uniquement)',
    ticketResolutionVersionLabel: 'Version du Correctif :',
    statusPageTitle: 'État en Direct des Services EuroLedger',
    statusAllOperational: 'Tous les services sont opérationnels (100 % de disponibilité europe-west1).',
    aboutModalTitle: 'À Propos d’EuroLedger',
    termsModalTitle: 'Conditions Générales d’Utilisation',
    termsVersionBadge: 'Version 2026.11 · Applicable au 01/11/2026',
    termsOwnerReviewNotice: 'Document soumis à validation et approbation préalable du propriétaire.',

    adminTabUsers: 'Utilisateurs & Forfaits',
    adminTabAiAccess: 'IA & Accès Propriétaire',
    adminTabSupport: 'Support & Tickets',
    adminTabAudit: 'Audit RGPD',
    adminAiStatusTitle: 'État de l’Intégration Gemini API',
    adminAiKeyStatus: 'Clé Gemini Serveur (Secret Manager)',
    adminAiKeyActive: 'Connectée et Opérationnelle pour OCR',
    adminAiKeyPaused: 'Suspendue par l’Administrateur',
    adminAiPauseBtn: 'Mettre en Pause l’IA (Verrou de Sécurité)',
    adminAiResumeBtn: 'Réactiver l’IA',
    adminAiTestConnectionBtn: 'Tester la Connexion avec Entrée Synthétique',
    adminAiTestSuccess: 'Connexion Gemini validée ! Le modèle a extrait le schéma JSON attendu.',
    adminAiMetricsTitle: 'Consommation & Suivi Budgétaire',
    adminAiExtractionsCount: 'Nombre Total de Factures Traitées',
    adminAiTokensEstimated: 'Jetons Estimés Consommés',
    adminAiCostEstimated: 'Coût Estimé Cumulé',
    adminAiGlobalCapLabel: 'Plafond Budgétaire Global (€)',
    adminDevPermsTitle: 'Permissions Développeurs Délégués (Moindre Privilège)',
    adminDevAddBtn: 'Autoriser un Compte Développeur',
    adminDevEmailLabel: 'E-mail Vérifié du Développeur',
    adminDevCanMetadata: 'Lire les Métadonnées',
    adminDevCanAudit: 'Consulter l’Audit',
    adminDevCanVip: 'Gérer les Clés VIP',
    adminDevCanAi: 'Consommer le Quota IA',
    adminDevCanTickets: 'Traiter les Tickets',
    adminDevSaveBtn: 'Enregistrer les Droits',
    adminDevRevokeBtn: 'Révoquer Immédiatement',
    adminCoverageKeysTitle: 'Identifiants Secondaires Opaques (Clés de Couverture)',
    adminCoverageKeyEmitBtn: 'Générer une Clé de Couverture',
    adminCoverageKeyRevealTitle: 'Clé Générée avec Succès (À conserver)',
    adminCoverageKeyRevealWarning: 'Par mesure de sécurité, ce secret ne sera PLUS JAMAIS affiché. Seul le hachage SHA-256 est conservé.',
    adminAnalyzeFeedbackBtn: 'Analyser les Retours avec l’IA (Minimisation RGPD)',
    adminAnalyzeFeedbackTitle: 'Synthèse des Tendances & Hypothèses IA',
    adminAnalyzeFeedbackResults: 'Tendances Identifiées par le Modèle :',

    companySegmentTitle: 'Secteur d’Activité & Modèle de Gestion',
    companySegmentDesc: 'Adaptez les catégories, unités et modules de pilotage à votre métier sans impacter vos données antérieures.',
    segmentChangePreviewBtn: 'Aperçu du Modèle Métier',
    segmentPreviewTitle: 'Aperçu de la Configuration Sectorielle',
    segmentPreviewDesc: 'Consultez les catégories et unités préconisées. Vos écritures, factures et soldes existants resteront rigoureusement intacts.',
    segmentApplyBtn: 'Appliquer ce Modèle Métier',
    segmentSuggestedIncome: 'Catégories de Produits Suggerées',
    segmentSuggestedExpense: 'Catégories de Charges Suggerées',
    segmentSuggestedUnits: 'Unités Typiques du Métier',
    segmentKeyModules: 'Fonctionnalités Clés Associées',
    segmentSuggestedCostCenters: 'Centres de Coût Recommandés',

    poModalTitle: 'Bons de Commande & Réception Partielle',
    poModalSubtitle: 'Gestion des approvisionnements, seuils d’approbation et entrées en stock',
    tabPoList: 'Bons de Commande',
    tabNewPo: 'Nouveau Bon',
    noPoFound: 'Aucun bon de commande enregistré.',

    statusServiceNameAuth: 'Authentification & Sessions UE',
    statusServiceNameAi: 'Extraction de Documents par IA',
    statusServiceNameBank: 'Lecture OFX & Rapprochement Bancaire',
    statusServiceNameExport: 'Moteur d’Exportation FEC & SAF-T',
    statusModalTitle: 'État des Services EuroLedger',
    statusModalSubtitle: 'Disponibilité et métriques opérationnelles europe-west1',
    statusAllSystemsOperational: 'Tous les systèmes sont opérationnels',
    statusSomeSystemsDegraded: 'Certains services subissent des ralentissements',
    statusUptimeNotice: 'Conformité avec le SLA de 99,9 % en région Francfort / europe-west1',
    statusOperational: 'Opérationnel',
    statusMaintenance: 'Maintenance',
    statusDegraded: 'Dégradé',
    statusIncidentHistoryTitle: 'Historique des Incidents Récents',
    statusNoRecentIncidents: 'Aucun incident signalé au cours des 90 derniers jours.',

    supportFeedbackRecordedMsg: 'Merci ! Votre retour a bien été enregistré.',
    supportModalSubtitle: 'Support technique, tickets et base de connaissances',
    tabNewTicket: 'Ouvrir un Ticket',
    tabMyTickets: 'Mes Tickets',
    tabHelpCenter: 'Centre d’Aide',
    ticketTitlePlaceholder: 'Résumé succinct du problème ou de votre demande...',
    catBug: 'Anomalie ou Problème',
    catFeature: 'Demande d’Amélioration',
    catBilling: 'Facturation & Abonnements',
    catAccount: 'Accès & Compte',
    catOther: 'Autres questions',
    priorityLow: 'Basse',
    priorityMedium: 'Moyenne',
    priorityHigh: 'Haute',
    priorityUrgent: 'Urgente',
    ticketModuleLabel: 'Module Concerné',
    faqSuggestedArticlesTitle: 'Articles suggérés pour votre question :',
    ticketMessageLabel: 'Description Détaillée',
    ticketMessagePlaceholder: 'Décrivez précisément le comportement observé ou vos questions...',
    ticketIncludeDiagnosticsLabel: 'Inclure un diagnostic technique anonymisé (navigateur, OS, version de l’application)',
    noTicketsFound: 'Aucun ticket trouvé.',
    supportSurveyQuestion: 'Cette réponse a-t-elle résolu votre problème ?',
    supportReopenPrompt: 'Souhaitez-vous rouvrir ce ticket ? Précisez le motif :',
    supportReopenPlaceholder: 'Expliquez pourquoi le problème persiste...',
    supportReopenBtn: 'Rouvrir le Ticket',
    supportReplyPlaceholder: 'Écrivez votre message pour l’équipe support...',
    supportReplyBtn: 'Envoyer la Réponse',
    faqSearchPlaceholder: 'Rechercher dans l’aide (ex : facture, stock, FEC)...',

    termsVersionLabel: 'Version des Conditions',
    termsEffectiveDateLabel: 'Date d’Effet',
    termsSection1Title: '1. Objet et Portée du Service',
    termsSection2Title: '2. Conformité RGPD et Sécurité des Données',
    termsSection3Title: '3. Modalités de Facturation, Plans et Quotas IA',
    termsSection4Title: '4. Clause de Non-Responsabilité Comptable',
  },
  en: {
    appTagline: 'European Financial Ledger, AI Invoice OCR & Inventory Platform (GDPR · europe-west1)',
    demoBanner: 'Demo Environment (APP_MODE=demo) — Stripe test keys and VIP Demo keys active.',
    languageSelectLabel: 'Language',
    openNavAria: 'Open navigation',
    closeMenuAria: 'Close menu',
    mainNavAria: 'Main navigation',
    displayCurrencyAria: 'Display currency',
    installAppBtn: 'Install App',
    installIosBtn: 'Install iOS',
    lightThemeAria: 'Switch to light theme',
    darkThemeAria: 'Switch to dark theme',
    iosInstallTitle: 'Install EuroLedger on iOS',
    iosInstallStep1: '1. Tap the Share button in Safari.',
    iosInstallStep2: '2. Select Add to Home Screen.',
    closeBtn: 'Close',
    cancelBtn: 'Cancel',
    aiPerMonthSuffix: 'AI/mo',
    demoTag: 'Demo',
    exitDemoBtn: 'Exit Demo',
    logoutBtn: 'Sign out',

    navDashboard: 'Overview',
    navInvoices: 'Invoices',
    navEmails: 'Connect Email',
    navInventory: 'Inventory',
    navReconcile: 'Reconciliation',
    navBilling: 'Plans & Quota',
    navSettings: 'GDPR & Accountant',
    navAdmin: 'Admin Console',
    newInvoiceBtn: 'New Invoice',

    heroGdprBadge: 'GDPR · europe-west1 Region · Per-User Isolation',
    heroHeadline: 'Financial Ledger, AI Invoices and FEC Accounting in a single European workspace.',
    featureNativeTitle: 'Zero AI Tokens on Core',
    featureNativeDesc: 'Charts, inventory, SHA-256 duplicate checks, OFX/CSV and French FEC exports run 100% natively in code.',
    featureEmailTitle: 'On-Demand Email Scan',
    featureEmailDesc: 'Search Gmail or Outlook only when you click and pick exact PDFs to extract.',
    demoAvatarAlt: 'EuroLedger Chief Financial Officer',
    demoPersonaName: 'Kenji Takahashi · Sakura Sushi Lyon SAS',
    demoPersonaMeta: 'Lyon, France · EUR · Business Plan',
    authSubtitle: 'EU Firebase Authentication · Strict per-user data isolation',
    loginTitle: 'Sign in to EuroLedger',
    registerTitle: 'Create GDPR-compliant account',
    forgotTitle: 'Reset your password',
    emailLabel: 'Email address',
    emailPlaceholder: 'finance@company.eu',
    passwordLabel: 'Password',
    nameLabel: 'Full name or company',
    namePlaceholder: 'Atelier Nord SAS',
    signInBtn: 'Sign in',
    signUpBtn: 'Create free account',
    processingBtn: 'Processing...',
    forgotLink: 'Forgot password?',
    sendResetBtn: 'Send password reset link',
    backToLogin: 'Back to sign in',
    resetSentMsg: 'If an account matches this email, we have sent password reset instructions.',
    registerVerificationSentMsg: 'Account created. Please open the verification link sent to your email to enable secure cloud storage.',
    orDivider: 'or',
    googleBtn: 'Continue with Google',
    demoEnterBtn: 'Launch Interactive Demo',
    gdprConsentLabel: 'I consent to EU data processing (europe-west1) under GDPR with strict per-user isolation.',
    gdprRequiredError: 'Explicit European GDPR consent is required to create an account.',
    gdprStorageFooter: 'Data stored in the European Union (europe-west1) · GDPR',
    errMissingEmail: 'Please enter your email address.',
    errResetFailed: 'Unable to send password reset email.',
    errInvalidCredentialsInput: 'Enter a valid email address and a password of at least 6 characters.',
    errAuthFailed: 'Authentication failed. Check your credentials and try again.',
    errGoogleAuthFailed: 'Failed to sign in with Google.',
    errEmailAlreadyInUse: 'This email address is already registered.',
    errInvalidEmailFormat: 'The email address format is invalid.',
    errWeakPassword: 'Password must be at least 6 characters long.',
    errWrongCredentials: 'Invalid email or password.',
    errTooManyRequests: 'Too many attempts. Please wait a few minutes before retrying.',
    errPopupClosed: 'Google sign-in window was closed before completing.',
    errUserNotFound: 'No account was found with this email address.',
    initializingApp: 'Initializing EuroLedger (europe-west1)...',
    loadingAccountantPortal: 'Loading accountant portal...',
    accountantUnavailableTitle: 'Accountant Portal Unavailable',
    accountantExpiredOrRevoked: 'This accountant invite has expired or was revoked by the owner.',
    accountantInvalidInvite: 'Invalid, expired, or revoked accountant invite.',
    verifyEmailTitle: 'Verify your email address',
    verifyEmailBodyPrefix: 'For GDPR security, we sent a verification link to',
    verifyEmailBodySuffix: 'Once verified, click the button below to enter your workspace.',
    verifyEmailCheckBtn: 'I have verified my email',
    verifyEmailResendBtn: 'Resend verification',
    verifyEmailResentMsg: 'Verification email resent.',
    verifyEmailStillPendingMsg: 'Your email is not verified yet. Please check your inbox and spam folder.',
    signOutBtn: 'Sign out',
    adminAccessDeniedTitle: 'Restricted Access (/admin)',
    adminAccessDeniedDesc: 'The admin console requires a verified email matching ADMIN_EMAIL and a server-issued admin: true custom claim.',
    backToDashboardBtn: 'Back to Overview',
    revalidateTokenBtn: 'Revalidate Token',

    period7d: '7 days',
    period30d: '30 days',
    period90d: '90 days',
    period12m: 'Last 12 months',
    periodYtd: 'Year to Date',
    periodAll: 'All',
    periodCustom: 'Custom',
    startDateAria: 'Start date',
    endDateAria: 'End date',
    dateRangeTo: 'to',
    kpiIncomeTitle: 'Period Revenue',
    kpiVatCollected: 'VAT collected',
    kpiExpenseTitle: 'Period Expenses',
    kpiVatDeductible: 'VAT deductible',
    kpiNetCashflowTitle: 'Net Invoiced Balance',
    invoicesCountLabel: 'invoices',
    reconciledCountLabel: 'reconciled',
    kpiStockAlertsTitle: 'Inventory Alerts',
    lowStockCountLabel: 'low stock',
    expiringCountLabel: 'expiring soon',
    chartMonthlyTitle: 'Monthly Invoicing (Revenue vs. Expenses)',
    chartNativeCalcPrefix: 'Native calculation in',
    chartZeroAiRatePrefix: 'Zero AI tokens · Rate',
    legendIncome: 'Revenue',
    legendExpense: 'Expenses',
    noInvoicesInPeriod: 'No invoices found in the selected period.',
    addInvoiceBtn: 'Add Invoice',
    expensesByCategoryTitle: 'Expenses by Category',
    autoDistributionIn: 'Automatic breakdown in',
    noExpensesInPeriod: 'No expenses recorded in this period.',
    pendingInvoicesPrefix: 'Pending',
    reconcileBankBtn: 'Reconcile Bank',
    recentMovementsTitle: 'Recent Ledger Entries',
    viewAllLink: 'View all',
    colDate: 'Date',
    colEntityInvoice: 'Entity / Invoice',
    colStatus: 'Status',
    colAmount: 'Amount',
    statusPending: 'Pending',
    statusPaid: 'Paid',
    statusReconciled: 'Reconciled',
    inventoryAlertsTitle: 'Inventory Alerts',
    manageStockLink: 'Manage Stock',
    lowStockPrefix: 'Low stock',
    currentQtyLabel: 'Current',
    minQtyLabel: 'Min',
    expiringSoonPrefix: 'Expiring soon',
    expiresOnLabel: 'Expires',
    allInventoryHealthy: 'All inventory items are above minimum stock and valid.',
    cashHistoryTitle: 'Invoiced Expenses vs. Collected Revenue History',
    cashHistorySubtitle: 'Expenses grouped by issue date; income effectively collected only when bank reconciliation or payment date is confirmed (0 AI).',
    invoicedExpensesCard: 'Invoiced Expenses',
    collectedRevenueCard: 'Collected Revenue',
    cashDifferenceCard: 'Gap: collected revenue − invoiced expenses',
    openReceivablesCard: 'Open Receivables',
    openReceivablesHint: 'Issued pending invoices (excluded from collected)',
    legacyUnconfirmedTitle: 'Paid/reconciled revenue without confirmed receipt date (excluded from cash-date series)',
    legacyUnconfirmedDesc: 'Payment dates are never inferred from issue dates. Confirm via Bank Reconciliation or inspect details:',
    dateSourceIssue: 'Invoice issue date',
    dateSourceBank: 'Bank reconciliation',
    dateSourcePaidAt: 'Recorded payment date',
    dateSourceOpen: 'Pending (open receivable)',
    dateSourceLegacy: 'Legacy unconfirmed date',
    colMonth: 'Month',
    colInvoicedRevenue: 'Invoiced Rev.',
    colInvoicedExpenses: 'Invoiced Exp.',
    colCollectedRevenue: 'Collected Rev.',
    colDifference: 'Difference',
    colOpenReceivables: 'Open',
    clickRowDetailsHint: 'Click any summary card or month row to inspect contributing invoices and date origin.',
    detailsDrawerTitle: 'Contributing Invoices & Number Origin',
    closeDetailsBtn: 'Close details',
    colEffectiveDate: 'Effective Date',
    colDateOrigin: 'Date / Value Origin',
    emptyCashHistoryTitle: 'No invoiced expenses or confirmed collections in this period',
    emptyCashHistoryDesc: 'Widen the period filter above, record an invoice, or reconcile bank statements.',
    emptyRecentMovementsTitle: 'No ledger entries in the selected period',
    emptyRecentMovementsDesc: 'Adjust the period filter above or create an invoice in Invoices & AI.',
    numberOriginNoticePrefix: 'Values computed natively in',
    withRatesFrom: 'using reference rates from',

    extractingAiBtn: 'Extracting with AI...',
    extractPdfImgAiBtn: 'Extract PDF/Image (AI)',
    mobileCameraBtn: 'Mobile Camera',
    closeFormBtn: 'Close Form',
    manualEntryBtn: 'Manual Entry (0 Tokens)',
    csvExcelBtn: 'CSV / Excel',
    frenchFecBtn: 'French FEC',
    pdfBtn: 'PDF',
    fecGeneratedPrefix: 'FEC generated',
    fecLinesLabel: 'lines',
    fecBalancedLabel: 'balanced entries',
    quotaUnavailableDefault: 'AI quota unavailable for the current plan.',
    extractAiError: 'Failed to extract invoice with AI.',
    manualFormValidationError: 'Enter vendor, invoice number, and a valid subtotal.',
    dupAlertTitle: 'Duplicate Invoice Alert',
    dupReasonSha256: 'Identical SHA-256 hash to an existing document.',
    dupReasonVendorNumber: 'Same invoice number and vendor already recorded.',
    dupReasonAmountDate: 'Same vendor, issue date, and total amount already recorded.',
    dupReasonManual: 'Potential duplicate detected by native SHA-256 / Number / Amount engine.',
    dupMatchPrefix: 'Match',
    discardBtn: 'Discard',
    saveAnywayBtn: 'Save Anyway',
    vendorLabel: 'Vendor / Customer',
    invoiceNumLabel: 'Invoice Number',
    issueDateLabel: 'Issue Date',
    typeAndCurrencyLabel: 'Type & Currency',
    expenseOpt: 'Expense',
    incomeOpt: 'Revenue',
    invoiceCurrencyAria: 'Invoice currency',
    subtotalNoVatLabel: 'Subtotal (excl. VAT)',
    vatRateLabel: 'VAT Rate (%)',
    accountingCategoryLabel: 'Accounting Category',
    defaultInvoiceCategory: 'Services & Cloud',
    itemsDescLabel: 'Description / Line Items',
    optionalPlaceholder: 'Optional',
    saveInvoiceBtn: 'Save Invoice',
    searchInvoicesAria: 'Search invoices',
    searchInvoicesPlaceholder: 'Search vendor, invoice number, or category...',
    filterAll: 'All',
    filterExpenses: 'Expenses',
    filterIncome: 'Revenue',
    colVendorNum: 'Vendor / No.',
    colSource: 'Source',
    colVat: 'VAT',
    colOriginal: 'Original',
    colTotal: 'Total',
    colActions: 'Actions',
    noMatchingInvoices: 'No invoices match the current filter.',
    invoiceStatusAriaPrefix: 'Invoice status',
    deleteInvoiceAriaPrefix: 'Delete invoice',
    sourceManual: 'Manual',
    sourceUpload: 'Upload',
    sourceCamera: 'Camera',
    sourceEmail: 'Email',

    emailScannerTitle: 'Connect Email',
    emailScannerSubtitle: 'Minimal read-only scopes (gmail.readonly / Mail.Read) held in session memory only, with zero background polling. Only checked PDFs are sent to AI.',
    demoEmailNotice: 'Demo Mode: explore keyword search and synthetic PDF attachment selection with zero real OAuth and zero AI tokens by default.',
    connectGmailBtn: 'Gmail',
    connectOutlookBtn: 'Outlook',
    emailSearchPlaceholder: 'Filter messages (e.g. invoice, OVH, EDP)...',
    emailSearchAria: 'Filter messages by keyword',
    loadSyntheticEmailsBtn: 'Explore Synthetic Emails & PDFs (0 AI)',
    searchRealEmailsBtn: 'Search Invoices',
    searchingBtn: 'Searching...',
    gmailConnectedMsg: 'Gmail connected with read-only scope (gmail.readonly).',
    outlookConnectedMsg: 'Outlook connected with read-only scope (Mail.Read) in this session.',
    gmailMissingTokenErr: 'Could not retrieve Gmail read token (gmail.readonly).',
    gmailAuthErr: 'Failed to connect Google account.',
    outlookNotConfiguredDemo: 'VITE_MICROSOFT_CLIENT_ID not configured: explore the synthetic Outlook Demo messages below.',
    outlookNotConfiguredProd: 'VITE_MICROSOFT_CLIENT_ID not configured for Outlook OAuth (Mail.Read).',
    outlookPopupBlocked: 'Allow pop-ups to complete Microsoft Outlook sign-in.',
    gmailSessionExpired: 'Gmail session expired. Please reconnect Gmail.',
    outlookSessionExpired: 'Outlook session expired. Please reconnect Mail.Read.',
    connectGmailFirst: 'Connect Gmail with gmail.readonly permission first.',
    connectOutlookFirst: 'Connect Outlook with Mail.Read permission first.',
    noEmailsFoundMsg: 'No matching messages found.',
    syntheticFoundSuffix: 'synthetic message(s) loaded. Check messages and PDFs below (0 AI by default).',
    realEmailsFoundSuffix: 'email(s) found. Select exact attachments to process.',
    selectedOfTotalLabel: 'selected',
    importNativeNoAiBtn: 'Record Metadata (0 AI · SHA-256)',
    extractSelectedAiBtn: 'Extract with AI',
    extractingSelectedBtn: 'Extracting selected...',
    selectedAttachmentsHint: 'Click a PDF attachment to target:',
    syntheticBadge: 'Synthetic · No OAuth',
    emailReadyTitle: 'On-demand manual search ready',
    emailReadyConnectedDesc: 'Click Search Invoices above to list emails with PDF or image attachments.',
    emailReadyIdleDesc: 'Explore synthetic emails with 0 AI tokens or connect Gmail / Outlook above.',
    emailNoAiSavedMsg: 'Recorded natively (0 AI tokens):',
    emailAiDoneMsg: 'AI processing complete:',
    emailNoQuotaErr: 'Monthly AI quota exhausted.',
    emailSyncNewBtn: 'Sync Invoices & Receipts',
    emailSyncingBtn: 'Syncing...',
    emailAttachEmlBtn: 'Attach Email (.eml)',
    emailAlreadySyncedBadge: 'Already synced',
    emailSelectNewOnlyBtn: 'Select new only',
    emailSkipDuplicateHint: 'Repeated emails and duplicate invoices are skipped before AI extraction.',
    emailAttachmentFetchErr: 'Failed to download email attachment.',
    emailOutlookStateErr: 'Outlook OAuth state mismatch. Please reconnect.',
    emailApiAdminActive: 'Admin Account · Server API Key active',
    emailApiPlanActive: 'Active Plan · EuroLedger-managed API Key',
    emailApiByokActive: 'Free Plan · Personal Gemini Key (BYOK) active',
    emailApiFreeNativeActive: 'Free Option (0 AI tokens) · Limited batch native parser or configure a BYOK key',
    emailFreeBatchLimitNotice: 'Free Native Sync capped at 15 new emails per batch (0 AI tokens).',
    emailAttachFromInvoicesBtn: 'Attach / Sync Emails',

    inventoryTitle: 'Inventory Control Linked to Purchases & Sales',
    inventorySubtitle: 'Invoices with matching SKUs adjust stock levels automatically with zero AI tokens.',
    newSkuBtn: 'New SKU Item',
    skuCodeLabel: 'SKU Code',
    productNameLabel: 'Product Name',
    categoryLabel: 'Category',
    defaultInventoryCategory: 'Supplies',
    qtyAndMinLabel: 'Quantity / Min. Stock',
    minStockAria: 'Minimum stock',
    unitCostLabel: 'Unit Cost',
    itemCurrencyAria: 'Item currency',
    expiryDateOptionalLabel: 'Expiry Date (optional)',
    addToInventoryBtn: 'Add to Inventory',
    colSku: 'SKU',
    colItem: 'Item',
    colStock: 'Stock',
    colMin: 'Min',
    colValue: 'Value',
    colAlerts: 'Alerts',
    decreaseStockAria: 'Decrease stock',
    increaseStockAria: 'Increase stock',
    removeItemAria: 'Remove item',
    lowStockBadge: 'Low stock',
    expiredBadge: 'Expired',
    expiresBadgePrefix: 'Expires',
    normalBadge: 'Normal',
    simSectionTitle: 'Min/Max Stock Simulator (Preview Mode)',
    simSectionSubtitle: 'Test minimum/maximum thresholds and hypothetical inflows/outflows per item without altering real stock.',
    simPreviewBadge: 'Preview Only · Real Stock Unchanged',
    simSelectItemLabel: 'Item to Simulate',
    simMinLimitLabel: 'Preview Min Limit',
    simMaxLimitLabel: 'Preview Max Limit',
    simInflowLabel: 'Hypothetical Inflow (+)',
    simOutflowLabel: 'Hypothetical Outflow (-)',
    simCurrentStockLabel: 'Real Current Stock',
    simProjectedStockLabel: 'Projected Stock',
    simStatusLabel: 'Projected stock status',
    simReplenishLabel: 'Replenish to Max',
    simExcessLabel: 'Excess Above Max',
    simStatusBelowMin: 'Below Minimum',
    simStatusWithinRange: 'Within Range',
    simStatusAboveMax: 'Above Maximum',
    simScenariosLabel: 'Synthetic scenarios',
    simScenarioBelowBtn: 'Scenario: Below Min',
    simScenarioWithinBtn: 'Scenario: Within Range',
    simScenarioAboveBtn: 'Scenario: Above Max',
    simScenarioResetBtn: 'Reset Preview',
    simErrNegative: 'Quantities and thresholds must be non-negative (>= 0).',
    simErrMinGtMax: 'Minimum stock must be less than or equal to maximum stock.',
    simErrInvalidNumber: 'Enter valid numeric values.',
    simUnfulfilledOutflowNote: 'Hypothetical outflow exceeds available stock (current + inflow); projected stock floors at 0 with deficit of',
    simFormulaTitle: 'Calculation & Boundary Behavior',
    simFormulaDesc: 'Projected = max(0, Current + Inflow − Outflow). Inclusive boundaries: Projected = Min or Projected = Max remains Within Range (no alert, replenish = 0). Below Min (< Min) sets Replenish = Max − Projected; Above Max (> Max) sets Excess = Projected − Max.',
    inventoryEmptyTitle: 'No inventory SKUs registered yet',
    inventoryEmptyDesc: 'Add a SKU item above or extract an invoice with matching SKU lines to sync stock automatically.',
    inventoryOriginNote: 'Quantities originate from SKU entries and linked invoice line items; valuations convert natively via',

    // SKU Demo Localization
    skuSalmonName: 'Fresh Atlantic Salmon (Fillet)',
    skuSalmonCategory: 'Fresh Fish',
    skuRiceName: 'Koshihikari Japanese Shari Rice',
    skuRiceCategory: 'Japanese Groceries',
    skuNoriName: 'Roasted Nori Seaweed (Pack of 50 sheets)',
    skuNoriCategory: 'Japanese Groceries',
    skuPackName: 'Kraft Bento Boxes & Packaging',
    skuPackCategory: 'Packaging',

    demoPremiseTitle: 'Demo Premise · Sakura Sushi Lyon SAS (France, EUR)',
    demoPremiseBadge: 'Ref. month: 2026-11 · Net €40,000.00 TTC · 0 AI',
    demoPremiseBody: 'Fictional French sushi restaurant in Lyon closing the reference month at €40,000.00 TTC net sales: Dine-in + Takeaway + Delivery (€40,850.00 gross) minus credit note AV-2026-110 (-€850.00).',
    demoPremiseNoDupNote: 'No double counting: SEPA bank lines only supply cash dates for matched invoices and are never added on top of invoiced totals. Invoiced, collected, and open amounts remain separate.',
    demoPremiseVatNote: 'Notice: VAT rates (10%, 5.5%, 20%) are purely illustrative for demo modeling and do not constitute tax validation.',
    demoResetBtn: 'Reset Demo Scenario',
    demoResetDoneMsg: 'Demo scenario reset to €40,000.00 TTC and initial inventory lots.',
    channelDineInLabel: 'Dine-in',
    channelTakeawayLabel: 'Takeaway',
    channelDeliveryLabel: 'Delivery',
    channelCreditNotesLabel: 'Credit Notes / Returns',
    channelGrossSalesLabel: 'Gross monthly sales',
    channelNetMonthlyTotalLabel: 'Net monthly sales TTC',
    channelInvoicedTotalLabel: 'Invoiced (month net)',
    channelCollectedTotalLabel: 'Effectively collected',
    channelOpenTotalLabel: 'Open receivables',

    lotShortLabel: 'Lot',
    supplierShortLabel: 'Vendor',
    opsSimTitle: 'Operations Simulator: Purchases & Recipe Sales',
    opsSimSubtitle: 'Test ingredient restocking or dish sales with automatic recipe depletion and projected balance, without writing to Firebase.',
    opsSimDemoBadge: 'Demo Session (No Firebase write)',
    opsSimProdBadge: 'Read-only preview',
    opsTabPurchase: 'Simulate Purchase',
    opsTabSale: 'Simulate Sale (Recipe)',
    opsPurchaseItemLabel: 'Ingredient / SKU',
    opsPurchaseQtyLabel: 'Purchased quantity',
    opsPurchaseCostLabel: 'Unit cost (excl. VAT)',
    opsPurchaseVatLabel: 'Illustrative VAT (%)',
    opsMarkPaidLabel: 'Mark as paid / reconciled in demo cash',
    opsApplyPurchaseBtn: 'Apply Demo Purchase',
    opsSaleRecipeLabel: 'Recipe / Platter sold',
    opsSaleChannelLabel: 'Sales channel',
    opsSaleQtyLabel: 'Quantity sold (units)',
    opsApplySaleBtn: 'Apply Demo Sale',
    opsIngredientsNeededTitle: 'Projected ingredient depletion per recipe',
    opsColIngredient: 'Ingredient (SKU)',
    opsColRequired: 'Required',
    opsColAvailable: 'Available',
    opsColProjected: 'Projected bal.',
    opsColState: 'Status',
    opsInsufficientBadge: 'Insufficient',
    opsOkBadge: 'Available',
    opsBelowMinWarnBadge: 'Below min.',
    opsInsufficientError: 'Insufficient stock to complete this sale. Lower the quantity or simulate a purchase first.',
    opsProjectedImpactTitle: 'Financial impact & projected balance (0 AI tokens)',
    opsProjectedDocTotal: 'Document total (TTC)',
    opsProjectedCashBalance: 'Projected net invoiced balance',
    opsAppliedPurchaseMsg: 'Purchase applied to demo session only (no Firebase write).',
    opsAppliedSaleMsg: 'Sale and recipe stock depletion applied to demo session only.',
    opsInvalidInputErr: 'Enter a positive quantity and valid non-negative amounts.',
    opsProdPreviewNote: 'In a live authenticated account, use Invoices & AI to record persistent entries in Firestore.',
    demoAnnualSectionTitle: 'Annual Summary (12 months · Dec 2025–Nov 2026)',
    demoMonthlyRefSectionTitle: 'Reference Month (Nov 2026 · Target €40,000.00 TTC)',
    annualInvoiced12mLabel: 'Invoiced (12 months)',
    annualCollected12mLabel: 'Collected (12m)',
    annualOpen12mLabel: 'Open (12m)',
    annualExpenses12mLabel: 'Expenses + Payroll (12m)',
    costStructureTitle: 'Cost Structure (Active Period)',
    fixedCostsLabel: 'Fixed costs (rent + payroll)',
    variableCostsLabel: 'Variable costs (supplies, energy, fees)',
    payrollCostsLabel: 'Payroll entries (0% VAT)',
    supplierInvoicesLabel: 'Supplier invoices',
    payrollBadge: 'Payroll · OD',
    invLedgerTitle: '12-Month Stock & Lot Continuity Ledger',
    invLedgerSubtitle: 'Opening balance + purchases − recipe usage − waste/returns = closing balance carried forward (always >= 0).',
    invLedgerMonthFilterLabel: 'Month',
    invLedgerSkuFilterLabel: 'SKU',
    allMonthsOpt: 'All 12 months',
    allSkusOpt: 'All SKUs',
    colOpeningStock: 'Opening',
    colPurchasesIn: '+ Purchases',
    colRecipeOut: '− Recipes',
    colWasteReturn: '− Waste/Ret.',
    colClosingStock: 'Closing',
    invLedgerContinuityOk: '12-month continuity verified (0 negative stock)',
    invLedgerContinuityErr: 'Stock continuity mismatch',

    reconcileTitle: 'Native Bank Reconciliation (CSV & OFX)',
    reconcileSubtitle: 'Import European CSV or OFX bank statements and auto-match against invoices without AI tokens.',
    importCsvOfxBtn: 'Import CSV / OFX Statement',
    testSepaCsvBtn: 'Test SEPA CSV',
    reconcileNowBtn: 'Reconcile Now',
    reconcileParseErr: 'No valid transactions could be parsed from this CSV/OFX file.',
    reconcileImportedSummary: 'transaction(s) imported',
    reconcileAutoUpdatedMsg: 'transaction(s) auto-reconciled.',
    reconcileNoNewMatchMsg: 'No new automatic matches found.',
    colBankDescription: 'Bank Description',
    colMatchedInvoice: 'Matched Invoice',
    matchInvoiceAriaPrefix: 'Match invoice to transaction',
    noMatchOpt: 'Unmatched',
    unreconciledLabel: 'Unreconciled',

    subDemoTestStripe: 'Demo Mode · Stripe Test',
    subConfirmedStatusPrefix: 'Confirmed status:',
    regionLabel: 'europe-west1 region',
    planWord: 'Plan',
    vipInvitePrefix: 'VIP Pass',
    monthlyAiUsagePrefix: 'Monthly AI usage:',
    invoicesUnit: 'invoices',
    estimatedOveragePrefix: 'Estimated overage:',
    stripeTechnicalNote: 'Technical note: signed webhooks derive billing entitlements. Legal VAT/tax invoicing relies on configured Stripe Tax settings and accounting review.',
    stripeCustomerPortalBtn: 'Stripe Customer Portal',
    perMonthSuffix: '/ month',
    freeNativeUnlimitedBullet: 'Unlimited native features',
    aiInvoicesPerMonthSuffix: 'AI invoices / month',
    freeByokBullet: 'Bring Your Own Gemini Key (session)',
    hardBlockBullet: 'Hard cap at monthly limit',
    goldOverageBullet: '€0.03 / extra invoice above 2,500',
    exportsBullet: 'CSV, PDF & French FEC Export',
    basePlanActive: 'Base Plan Active',
    basePlanLabel: 'Base Plan',
    activePlanBtn: 'Active Plan',
    subscribePlanPrefix: 'Subscribe',
    planUpdatedPrefix: 'Plan updated:',
    byokSavedMsg: 'Gemini BYOK key encrypted in local browser session (AES-GCM).',
    byokTitle: 'Gemini BYOK Key (Free Plan)',
    byokDesc: 'On Free, supply your own Gemini API key for OCR. Encrypted via AES-GCM inside the browser session only.',
    byokAria: 'Gemini BYOK key',
    byokPlaceholderSaved: 'Session key active (replace)',
    byokSaveBtn: 'Save Encrypted in Session',
    vipTitle: 'Redeem Demo / VIP Key',
    vipDesc: 'Activate a promotional pass (e.g. VIP-30DIAS) to test system AI without a Stripe card.',
    vipAria: 'Demo or VIP code',
    vipActivateBtn: 'Validate & Activate',
    vipActivatedPrefix: 'Demo/VIP key activated:',
    vipInvalidErr: 'Invalid or expired VIP key.',
    goldCapTitle: 'Gold Overage Safety Cap (Optional)',
    goldCapDesc: 'Set a maximum monthly cap (€) for extra metered invoices at €0.03 above 2,500.',
    goldCapAria: 'Monthly overage cap in Euros',
    eurPerMonth: '€ / month',
    goldCapSaveBtn: 'Save Gold Cap',
    goldCapUpdatedMsg: 'Optional Gold cap updated.',

    accountantTitle: 'Accountant Mode (Read-Only Access)',
    accountantDesc: 'Generate a time-limited link for your accountant to inspect reports, invoices and export CSV/Excel and French FEC without edit or delete permissions.',
    accountantEmailAria: 'Accountant email (optional)',
    accountantEmailPlaceholder: 'accountant@firm.eu (optional)',
    inviteValidityAria: 'Invite expiration',
    expiresInDaysPrefix: 'Expires in',
    daysSuffix: 'days',
    generateReadOnlyLinkBtn: 'Generate Read-Only Link',
    linkCreatedMsg: 'Read-only link created',
    linkCopiedMsg: 'Link copied to clipboard.',
    copyBtn: 'Copy',
    openAccountantPortalBtn: 'Open Accountant Portal',
    activeInvitesTitle: 'Active Invites',
    directLinkLabel: 'Direct link',
    expiresPrefix: 'Expires',
    revokeAccessBtn: 'Revoke Access',
    langAndPortabilityTitle: 'Language & GDPR Portability (Art. 20)',
    langInterfaceLabel: 'Interface Language & Password Reset Emails',
    downloadGdprJsonBtn: 'Download All My Data (GDPR JSON)',
    rightToErasureTitle: 'Right to Erasure (GDPR Art. 17)',
    rightToErasureDesc: 'Hosted in europe-west1. Confirming below permanently deletes all invoices, inventory, bank records, invites, and your account.',
    deleteAccountBtn: 'Delete my account and all my data',
    confirmDeleteTitle: 'Confirm Permanent GDPR Erasure',
    confirmDeleteDescPrefix: 'This action is irreversible. Type',
    confirmDeleteDescSuffix: 'to confirm permanent deletion across europe-west1.',
    deleteConfirmWord: 'DELETE',
    confirmDeleteBtn: 'Permanently Erase Everything',

    accountantPortalTitle: 'EuroLedger · Accountant Mode (Read-Only)',
    accountantPortalEntityPrefix: 'Audited entity:',
    exportCsvExcelBtn: 'Export CSV / Excel',
    exportFecBtn: 'Export French FEC',
    printPdfBtn: 'Print PDF',
    backBtn: 'Back',
    totalIncomeEurLabel: 'Total Revenue (EUR)',
    totalExpensesEurLabel: 'Total Expenses (EUR)',
    vatDeductibleVsCollectedLabel: 'Deductible vs. Collected VAT',
    pieceNumberCol: 'Document No.',

    adminBannerTitle: 'GDPR-Compliant Admin Console (/admin)',
    adminBannerDescPrefix: 'Restricted to',
    adminBannerDescSuffix: 'Firestore rules block reading private customer invoice content; only operational metadata is shown here.',
    vipGeneratorTitle: 'Demo / VIP Key Generator',
    vipGeneratorDesc: 'Grants system AI quota without a Stripe card, automatically revoked by expiry or usage cap.',
    vipCodeLabel: 'Custom Code',
    vipDaysLabel: 'Validity (days)',
    vipQuotaLabel: 'Invoice Quota',
    vipMaxUsesLabel: 'Max Uses',
    generateVipBtn: 'Create VIP Key',
    vipCreatedPrefix: 'Demo/VIP key created:',
    issuedVipKeysTitle: 'Issued Demo / VIP Keys',
    colCode: 'Code',
    colDays: 'Days',
    colAiQuota: 'AI Quota',
    colUses: 'Uses',
    vipActiveRevoke: 'Active (Revoke)',
    vipRevokedReactivate: 'Revoked (Reactivate)',
    usersMetadataTitle: 'Users & Billing Metadata (No Private Content)',
    colUser: 'User',
    colPlan: 'Plan',
    colStripeStatus: 'Stripe Status',
    colAiInvoicesMonth: 'AI Invoices (Month)',
    auditLogsTitle: 'GDPR Audit Logs',

    colCostCenter: 'Cost Center / Activity',
    costCenterFilterLabel: 'Filter by Cost Center',
    allCostCentersOpt: 'All Cost Centers',
    costCenterBreakdownTitle: 'Margin by Cost Center / Activity',
    costCenterMarginLabel: 'Net Margin',

    csvImportBtn: 'Import Invoices via CSV',
    csvImportModalTitle: 'Multi-Industry CSV Import Assistant',
    csvOriginLabel: 'File Source / Saved Mapping',
    csvOriginPresetEuroledger: 'Standard EuroLedger (Date, Vendor, Total, VAT, Category)',
    csvOriginPresetBnp: 'BNP Paribas Corporate Statement',
    csvOriginPresetCreditAgricole: 'Crédit Agricole Statement',
    csvOriginPresetShopify: 'Shopify E-commerce Order Report',
    csvDelimiterLabel: 'Column Delimiter',
    csvDateColLabel: 'Date Column',
    csvDateFormatLabel: 'Date Format',
    csvVendorColLabel: 'Vendor / Third Party Column',
    csvAmountColLabel: 'Total Amount Column',
    csvCategoryColLabel: 'Category Column (Optional)',
    csvCostCenterColLabel: 'Cost Center Column (Optional)',
    csvPreviewTitle: 'Validation Preview & Duplicate Review',
    csvPreviewValidRows: 'Valid Entries Ready for Import',
    csvPreviewDuplicates: 'Duplicates Detected (Will Be Skipped)',
    csvImportConfirmBtn: 'Confirm and Import Transactions',
    csvImportSuccessMsg: 'Transactions successfully imported with zero duplicates.',

    byokRequiredWarning: 'Free Plan requires your Gemini API key (BYOK) or an upgrade to Pro/Business/Gold.',
    byokSetupPrompt: 'Enter your Gemini API key in Settings to activate free OCR.',
    ownerQuotaBadge: 'Owner Administrator Access · Dedicated Quota Active',

    docCreditNoteCategory: 'Credit Note / Return',
    docPayrollCategory: 'Payroll & Salaries',
    catFixedRent: 'Commercial Rent',
    catFixedPayroll: 'Staff & Payroll Taxes',
    catVariableIngredients: 'Ingredients & Raw Materials',
    catVariablePackaging: 'Packaging & Supplies',
    catVariableEnergy: 'Energy & Utilities',
    catVariableCommissions: 'Platform Commissions',
    catVariableMaintenance: 'Maintenance & Hygiene',
    catDineIn: 'Dine-in (Sur place)',
    catTakeaway: 'Takeaway (À emporter)',
    catDelivery: 'Delivery (Livraison)',
    catSimulatedPurchase: 'Ingredient Purchase (Simulation)',
    vendorDineInSim: 'POS Dine-in Sakura Lyon (Simulation)',
    vendorTakeawaySim: 'Click & Collect Takeaway Lyon (Simulation)',
    vendorDeliverySim: 'Catering Delivery Lyon (Simulation)',
    vendorDemoSupplier: 'Lyon Demo Supplier',
    demoSimBadge: 'Demo Simulation',
    simulatedSaleSummaryPrefix: 'Simulated Sushi Sale',
    demoCreditNoteSummary: 'Simulated Credit Note / Reversal',
    sepaDebitSim: 'PRLV SEPA SIM',
    sepaCreditSim: 'VIR SEPA SIM',
    unitPieces: 'pcs',
    unitPack: 'pack',
    unitKg: 'kg',
    unitHours: 'hours',
    unitDays: 'days',

    footerFeedbackBtn: 'Send feedback',
    footerSupportBtn: 'Contact support',
    footerAboutBtn: 'About EuroLedger',
    footerTermsBtn: 'Terms of service',
    adminPlanName: 'Administrator Plan',
    adminPlanDesc: 'Unrestricted production access with server-side AI key and diagnostics.',
    stripePortalModalTitle: 'Stripe Customer Portal',
    stripePortalNoCustomerDesc: 'No Stripe subscription linked yet. Select Pro, Business, or Gold below or redeem a VIP code.',
    stripePortalActiveDesc: 'Manage your subscription, billing history, and payment method securely via Stripe.',
    byokProviderLabel: 'AI Provider',
    byokModelLabel: 'Model (optional)',
    byokEndpointLabel: 'OpenAI-compatible HTTPS Endpoint',
    emailSendBtn: 'Send by Email',
    emailAutoSyncLockedTitle: 'Automatic inbox sync requires a paid plan or VIP code',
    emailAutoSyncLockedDesc: 'On the Free plan you can still attach local .eml/.pdf files and send invoices via email. Upgrade or redeem a VIP code to auto-sync Gmail or Outlook.',
    originalDocViewBtn: 'View original document',
    originalDocModalTitle: 'Attached Original Document',
    originalDocDownloadBtn: 'Download original',
    cameraFreeNotice: 'Free native mode: draft pre-filled for review using 0 AI tokens (or add a BYOK key for full OCR).',
    periodWeek: 'Week',
    periodMonth: 'Month',
    periodMonthRange: 'Month range',
    periodYear: 'Year',
    vendorFilterAll: 'All vendors',
    vendorBreakdownTitle: 'Spend & Income by Vendor',
    chartViewGeneral: 'Overall',
    chartViewVendor: 'By Vendor',
    chartViewCategory: 'By Category',
    momDeltaLabel: 'MoM delta',
    quickTakePhotoBtn: 'Take Photo',
    quickImportInvoiceBtn: 'Import Invoice',
    quickSyncEmailBtn: 'Sync Emails',
    footerStatusBtn: 'Service status',
    footerRights: 'EuroLedger SAS · European Financial Platform · GDPR & FEC Compliant',
    feedbackModalTitle: 'Submit Feedback or Feature Request',
    feedbackCategoryProblem: 'Technical Issue or Bug',
    feedbackCategorySuggestion: 'Improvement Suggestion',
    feedbackModuleLabel: 'Affected Module',
    feedbackDescLabel: 'Detailed Description',
    feedbackSubmitBtn: 'Submit Feedback',
    feedbackSuccessMsg: 'Thank you for your feedback. Our team will review your contribution carefully.',

    supportModalTitle: 'Technical Support & Help Desk',
    mySupportTab: 'My Tickets',
    newTicketTab: 'Open New Ticket',
    helpCenterTab: 'Help Center & Common Answers',
    ticketProtocolLabel: 'Official Protocol',
    ticketTitleLabel: 'Ticket Subject',
    ticketCategoryLabel: 'Category',
    ticketPriorityLabel: 'Priority',
    ticketDiagnosticLabel: 'Include secure browser diagnostic info (version, module, zero passwords/invoices)',
    ticketDiagnosticNote: 'Collects only browser and system version to speed up troubleshooting.',
    ticketSubmitBtn: 'Submit Support Ticket',
    ticketSubmitSuccess: 'Ticket opened successfully. Assigned protocol:',
    ticketStatusOpen: 'Open',
    ticketStatusInProgress: 'In Progress',
    ticketStatusWaitingUser: 'Waiting on User',
    ticketStatusResolved: 'Resolved',
    ticketStatusClosed: 'Closed',
    ticketReopenBtn: 'Reopen Ticket (Issue Persists)',
    ticketReopenReasonPrompt: 'Explain why the issue still persists to reopen the ticket:',
    ticketSurveyPrompt: 'Did this answer resolve your issue?',
    ticketSurveyYes: 'Yes, resolved',
    ticketSurveyNo: 'Not resolved',
    ticketSurveyThanks: 'Thank you for your feedback!',
    ticketSendReplyBtn: 'Send Reply',
    ticketReplyPlaceholder: 'Type your message...',
    ticketInternalNoteBadge: 'Internal Note (Support staff only)',
    ticketResolutionVersionLabel: 'Fix Version:',
    statusPageTitle: 'Live EuroLedger Service Health',
    statusAllOperational: 'All systems operational (100% uptime europe-west1).',
    aboutModalTitle: 'About EuroLedger',
    termsModalTitle: 'Terms of Service',
    termsVersionBadge: 'Version 2026.11 · Effective November 1, 2026',
    termsOwnerReviewNotice: 'Controlled document under owner review and approval prior to public release.',

    adminTabUsers: 'Users & Plans',
    adminTabAiAccess: 'AI & Owner Access',
    adminTabSupport: 'Support & Tickets',
    adminTabAudit: 'GDPR Audit',
    adminAiStatusTitle: 'Gemini API Integration Health',
    adminAiKeyStatus: 'Backend Gemini Key (Secret Manager)',
    adminAiKeyActive: 'Connected and Ready for OCR',
    adminAiKeyPaused: 'Paused by Administrator',
    adminAiPauseBtn: 'Pause AI Calls (Safety Lock)',
    adminAiResumeBtn: 'Resume AI Calls',
    adminAiTestConnectionBtn: 'Test Connection with Synthetic Payload',
    adminAiTestSuccess: 'Gemini connection verified! Model returned valid structured JSON.',
    adminAiMetricsTitle: 'Measured Usage & Cost Forecast',
    adminAiExtractionsCount: 'Total Invoices Processed',
    adminAiTokensEstimated: 'Estimated Tokens Used',
    adminAiCostEstimated: 'Estimated Accrued Cost',
    adminAiGlobalCapLabel: 'Global Budget Cap (€)',
    adminDevPermsTitle: 'Delegated Developer Permissions (Least Privilege)',
    adminDevAddBtn: 'Authorize Developer Account',
    adminDevEmailLabel: 'Verified Developer Email',
    adminDevCanMetadata: 'View Metadata',
    adminDevCanAudit: 'View Audit Logs',
    adminDevCanVip: 'Manage VIP Keys',
    adminDevCanAi: 'Use AI Quota',
    adminDevCanTickets: 'Handle Tickets',
    adminDevSaveBtn: 'Save Permissions',
    adminDevRevokeBtn: 'Revoke Immediately',
    adminCoverageKeysTitle: 'Secondary Opaque Credentials (Coverage Keys)',
    adminCoverageKeyEmitBtn: 'Issue New Coverage Key',
    adminCoverageKeyRevealTitle: 'Key Issued Successfully (Save Now)',
    adminCoverageKeyRevealWarning: 'For maximum security, this secret will NEVER be displayed again. Only the SHA-256 hash is kept.',
    adminAnalyzeFeedbackBtn: 'Analyze Feedback with AI (GDPR Minimization)',
    adminAnalyzeFeedbackTitle: 'Pattern Synthesis & Suggested Hypotheses',
    adminAnalyzeFeedbackResults: 'Patterns Identified by AI Model:',

    companySegmentTitle: 'Industry Profile & Operational Template',
    companySegmentDesc: 'Tailor categories, units, and dashboard metrics to your specific business sector without altering past entries.',
    segmentChangePreviewBtn: 'Preview Sector Template',
    segmentPreviewTitle: 'Industry Configuration Preview',
    segmentPreviewDesc: 'Review the suggested category catalog and units. Your existing transactions, documents, and balances remain intact.',
    segmentApplyBtn: 'Apply Template to Business',
    segmentSuggestedIncome: 'Suggested Revenue Categories',
    segmentSuggestedExpense: 'Suggested Expense Categories',
    segmentSuggestedUnits: 'Typical Industry Units',
    segmentKeyModules: 'Key Operational Features',
    segmentSuggestedCostCenters: 'Recommended Cost Centers',
  },
  es: {
    appTagline: 'Plataforma Europea de Gestión Financiera, Facturas IA e Inventario (RGPD · europe-west1)',
    demoBanner: 'Entorno de Demostración (APP_MODE=demo) — Claves de prueba Stripe y códigos VIP activos.',
    languageSelectLabel: 'Idioma',
    openNavAria: 'Abrir navegación',
    closeMenuAria: 'Cerrar menú',
    mainNavAria: 'Navegación principal',
    displayCurrencyAria: 'Moneda de visualización',
    installAppBtn: 'Instalar App',
    installIosBtn: 'Instalar iOS',
    lightThemeAria: 'Activar tema claro',
    darkThemeAria: 'Activar tema oscuro',
    iosInstallTitle: 'Instalar EuroLedger en iOS',
    iosInstallStep1: '1. Pulsa Compartir en Safari.',
    iosInstallStep2: '2. Selecciona Añadir a pantalla de inicio.',
    closeBtn: 'Cerrar',
    cancelBtn: 'Cancelar',
    aiPerMonthSuffix: 'IA/mes',
    demoTag: 'Demo',
    exitDemoBtn: 'Salir de Demo',
    logoutBtn: 'Cerrar sesión',

    navDashboard: 'Panel',
    navInvoices: 'Facturas',
    navEmails: 'Conectar Correo',
    navInventory: 'Inventario',
    navReconcile: 'Conciliación',
    navBilling: 'Planes & Cuota',
    navSettings: 'RGPD & Contador',
    navAdmin: 'Administración',
    newInvoiceBtn: 'Nueva Factura',

    heroGdprBadge: 'RGPD · Región europe-west1 · Aislamiento por Usuario',
    heroHeadline: 'Gestión Financiera, Facturas IA y Contabilidad FEC en un único libro mayor.',
    featureNativeTitle: 'Cero Tokens en lo Nativo',
    featureNativeDesc: 'Gráficos, inventario, antiduplicados SHA-256, OFX/CSV y FEC francés se ejecutan 100 % en código.',
    featureEmailTitle: 'Lectura Bajo Demanda',
    featureEmailDesc: 'Busca facturas en Gmail u Outlook solo al hacer clic y elige exactamente cuáles extraer.',
    demoAvatarAlt: 'Directora Financiera EuroLedger',
    demoPersonaName: 'Kenji Takahashi · Sakura Sushi Lyon SAS',
    demoPersonaMeta: 'Lyon, Francia · EUR · Plan Business',
    authSubtitle: 'Autenticación Firebase UE · Datos aislados por usuario',
    loginTitle: 'Acceder a EuroLedger',
    registerTitle: 'Crear cuenta conforme al RGPD',
    forgotTitle: 'Restablecer contraseña',
    emailLabel: 'Correo electrónico',
    emailPlaceholder: 'finanzas@empresa.eu',
    passwordLabel: 'Contraseña',
    nameLabel: 'Nombre o empresa',
    namePlaceholder: 'Atelier Nord SAS',
    signInBtn: 'Iniciar sesión',
    signUpBtn: 'Crear cuenta gratuita',
    processingBtn: 'Procesando...',
    forgotLink: '¿Olvidaste tu contraseña?',
    sendResetBtn: 'Enviar enlace de recuperación',
    backToLogin: 'Volver al inicio',
    resetSentMsg: 'Si existe una cuenta con ese correo, enviamos las instrucciones de recuperación.',
    registerVerificationSentMsg: 'Cuenta creada. Confirma el enlace enviado a tu correo para activar el guardado seguro en la nube.',
    orDivider: 'o',
    googleBtn: 'Continuar con Google',
    demoEnterBtn: 'Explorar Demo Interactiva',
    gdprConsentLabel: 'Acepto el tratamiento de mis datos en la Unión Europea (europe-west1) bajo el RGPD, con aislamiento estricto por usuario.',
    gdprRequiredError: 'El consentimiento explícito del RGPD europeo es obligatorio para crear la cuenta.',
    gdprStorageFooter: 'Datos almacenados en la Unión Europea (europe-west1) · RGPD',
    errMissingEmail: 'Introduce tu dirección de correo electrónico.',
    errResetFailed: 'Error al enviar el correo de recuperación.',
    errInvalidCredentialsInput: 'Introduce un correo válido y una contraseña de al menos 6 caracteres.',
    errAuthFailed: 'Error de autenticación. Revisa tus credenciales e inténtalo de nuevo.',
    errGoogleAuthFailed: 'No se pudo iniciar sesión con Google.',
    errEmailAlreadyInUse: 'Este correo electrónico ya está registrado.',
    errInvalidEmailFormat: 'El formato del correo electrónico no es válido.',
    errWeakPassword: 'La contraseña debe tener al menos 6 caracteres.',
    errWrongCredentials: 'Correo electrónico o contraseña incorrectos.',
    errTooManyRequests: 'Demasiados intentos seguidos. Espera unos minutos antes de reintentar.',
    errPopupClosed: 'Se cerró la ventana de inicio de sesión con Google antes de completar.',
    errUserNotFound: 'No se encontró ninguna cuenta con este correo electrónico.',
    initializingApp: 'Inicializando EuroLedger (europe-west1)...',
    loadingAccountantPortal: 'Cargando portal del asesor...',
    accountantUnavailableTitle: 'Portal del Asesor No Disponible',
    accountantExpiredOrRevoked: 'Esta invitación ha expirado o fue revocada por el titular.',
    accountantInvalidInvite: 'Invitación de asesor inválida, expirada o revocada.',
    verifyEmailTitle: 'Confirma tu correo electrónico',
    verifyEmailBodyPrefix: 'Por seguridad RGPD, enviamos un enlace de verificación a',
    verifyEmailBodySuffix: 'Tras confirmarlo, pulsa el botón inferior para entrar.',
    verifyEmailCheckBtn: 'Ya verifiqué mi correo',
    verifyEmailResendBtn: 'Reenviar verificación',
    verifyEmailResentMsg: 'Correo de verificación reenviado.',
    verifyEmailStillPendingMsg: 'Tu correo aún no aparece confirmado. Revisa tu bandeja de entrada y spam.',
    signOutBtn: 'Salir',
    adminAccessDeniedTitle: 'Acceso Restringido (/admin)',
    adminAccessDeniedDesc: 'La consola administrativa requiere correo verificado coincidente con ADMIN_EMAIL y el custom claim admin: true emitido en el servidor.',
    backToDashboardBtn: 'Volver al Panel',
    revalidateTokenBtn: 'Revalidar Token',

    period7d: '7 días',
    period30d: '30 días',
    period90d: '90 días',
    period12m: 'Últimos 12 meses',
    periodYtd: 'Año actual',
    periodAll: 'Todo',
    periodCustom: 'Personalizado',
    startDateAria: 'Fecha inicial',
    endDateAria: 'Fecha final',
    dateRangeTo: 'a',
    kpiIncomeTitle: 'Ingresos del período',
    kpiVatCollected: 'IVA repercutido',
    kpiExpenseTitle: 'Gastos del período',
    kpiVatDeductible: 'IVA soportado',
    kpiNetCashflowTitle: 'Saldo facturado neto',
    invoicesCountLabel: 'facturas',
    reconciledCountLabel: 'conciliadas',
    kpiStockAlertsTitle: 'Alertas de stock',
    lowStockCountLabel: 'stock bajo',
    expiringCountLabel: 'por caducar',
    chartMonthlyTitle: 'Facturación mensual (Ingresos vs. Gastos)',
    chartNativeCalcPrefix: 'Cálculo nativo en',
    chartZeroAiRatePrefix: 'Cero tokens IA · Tasa',
    legendIncome: 'Ingresos',
    legendExpense: 'Gastos',
    noInvoicesInPeriod: 'No se encontraron facturas en el período seleccionado.',
    addInvoiceBtn: 'Añadir Factura',
    expensesByCategoryTitle: 'Gastos por categoría',
    autoDistributionIn: 'Distribución automática en',
    noExpensesInPeriod: 'Sin gastos registrados en este período.',
    pendingInvoicesPrefix: 'Pendientes',
    reconcileBankBtn: 'Conciliar Banco',
    recentMovementsTitle: 'Últimos movimientos fiscales',
    viewAllLink: 'Ver todas',
    colDate: 'Fecha',
    colEntityInvoice: 'Entidad / Factura',
    colStatus: 'Estado',
    colAmount: 'Importe',
    statusPending: 'Pendiente',
    statusPaid: 'Pagada',
    statusReconciled: 'Conciliada',
    inventoryAlertsTitle: 'Alertas de inventario',
    manageStockLink: 'Gestionar Stock',
    lowStockPrefix: 'Stock bajo',
    currentQtyLabel: 'Actual',
    minQtyLabel: 'Mín',
    expiringSoonPrefix: 'Caducidad próxima',
    expiresOnLabel: 'Caduca el',
    allInventoryHealthy: 'Todos los artículos están por encima del mínimo y vigentes.',
    cashHistoryTitle: 'Gastos Facturados vs. Histórico de Cobros',
    cashHistorySubtitle: 'Gastos agrupados por fecha de emisión; ingresos cobrados únicamente con fecha de conciliación bancaria o cobro confirmado (0 IA).',
    invoicedExpensesCard: 'Gastos Facturados',
    collectedRevenueCard: 'Ingresos Cobrados',
    cashDifferenceCard: 'Diferencia ingresos cobrados − gastos facturados',
    openReceivablesCard: 'Importes Pendientes',
    openReceivablesHint: 'Facturas emitidas pendientes (fuera de cobros)',
    legacyUnconfirmedTitle: 'Ingresos pagados/conciliados sin fecha de cobro confirmada (excluidos de la serie de caja)',
    legacyUnconfirmedDesc: 'Nunca inferimos cobros desde la fecha de emisión. Confírmalos en Conciliación o revisa el detalle:',
    dateSourceIssue: 'Fecha de emisión',
    dateSourceBank: 'Conciliación bancaria',
    dateSourcePaidAt: 'Fecha de cobro registrada',
    dateSourceOpen: 'Pendiente (sin cobrar)',
    dateSourceLegacy: 'Legado sin fecha confirmada',
    colMonth: 'Mes',
    colInvoicedRevenue: 'Ing. Facturados',
    colInvoicedExpenses: 'Gastos Fact.',
    colCollectedRevenue: 'Ingresos Cob.',
    colDifference: 'Diferencia',
    colOpenReceivables: 'Pendiente',
    clickRowDetailsHint: 'Haz clic en cualquier tarjeta o mes para inspeccionar las facturas y el origen de las fechas.',
    detailsDrawerTitle: 'Detalle de Facturas y Origen de los Datos',
    closeDetailsBtn: 'Cerrar detalle',
    colEffectiveDate: 'Fecha Efectiva',
    colDateOrigin: 'Origen Fecha / Importe',
    emptyCashHistoryTitle: 'Sin gastos facturados ni cobros confirmados en este período',
    emptyCashHistoryDesc: 'Amplía el filtro de período, registra una factura o concilia extractos bancarios.',
    emptyRecentMovementsTitle: 'Sin movimientos fiscales en este período',
    emptyRecentMovementsDesc: 'Cambia el período arriba o registra una nueva factura.',
    numberOriginNoticePrefix: 'Importes calculados nativamente en',
    withRatesFrom: 'con tasas de referencia de',

    extractingAiBtn: 'Extrayendo con IA...',
    extractPdfImgAiBtn: 'Extraer PDF/Imagen (IA)',
    mobileCameraBtn: 'Cámara móvil',
    closeFormBtn: 'Cerrar formulario',
    manualEntryBtn: 'Registro manual (0 Tokens)',
    csvExcelBtn: 'CSV / Excel',
    frenchFecBtn: 'FEC Francés',
    pdfBtn: 'PDF',
    fecGeneratedPrefix: 'FEC generado',
    fecLinesLabel: 'líneas',
    fecBalancedLabel: 'asientos cuadrados',
    quotaUnavailableDefault: 'Cuota IA no disponible para el plan actual.',
    extractAiError: 'Error al extraer la factura con IA.',
    manualFormValidationError: 'Completa proveedor, número de factura y subtotal válido.',
    dupAlertTitle: 'Alerta de factura duplicada detectada',
    dupReasonSha256: 'Hash SHA-256 idéntico a un archivo ya importado.',
    dupReasonVendorNumber: 'Mismo número de factura y proveedor ya registrados.',
    dupReasonAmountDate: 'Mismo proveedor, fecha e importe total ya registrados.',
    dupReasonManual: 'Posible duplicado detectado por el motor nativo SHA-256 / Número / Importe.',
    dupMatchPrefix: 'Coincidencia',
    discardBtn: 'Descartar',
    saveAnywayBtn: 'Guardar de todas formas',
    vendorLabel: 'Proveedor / Cliente',
    invoiceNumLabel: 'Número de factura',
    issueDateLabel: 'Fecha de emisión',
    typeAndCurrencyLabel: 'Tipo & Moneda',
    expenseOpt: 'Gasto',
    incomeOpt: 'Ingreso',
    invoiceCurrencyAria: 'Moneda de la factura',
    subtotalNoVatLabel: 'Base imponible (sin IVA)',
    vatRateLabel: 'Tipo de IVA (%)',
    accountingCategoryLabel: 'Categoría contable',
    defaultInvoiceCategory: 'Servicios & Cloud',
    itemsDescLabel: 'Descripción / Conceptos',
    optionalPlaceholder: 'Opcional',
    saveInvoiceBtn: 'Guardar factura',
    searchInvoicesAria: 'Buscar facturas',
    searchInvoicesPlaceholder: 'Buscar proveedor, número o categoría...',
    filterAll: 'Todas',
    filterExpenses: 'Gastos',
    filterIncome: 'Ingresos',
    colVendorNum: 'Proveedor / Nº',
    colSource: 'Origen',
    colVat: 'IVA',
    colOriginal: 'Original',
    colTotal: 'Total',
    colActions: 'Acciones',
    noMatchingInvoices: 'Ninguna factura coincide con el filtro actual.',
    invoiceStatusAriaPrefix: 'Estado de la factura',
    deleteInvoiceAriaPrefix: 'Eliminar factura',
    sourceManual: 'Manual',
    sourceUpload: 'Subida',
    sourceCamera: 'Cámara',
    sourceEmail: 'Correo',

    emailScannerTitle: 'Conectar Correo',
    emailScannerSubtitle: 'Permisos mínimos de solo lectura (gmail.readonly / Mail.Read) en sesión, sin lectura automática en segundo plano. Solo se envían a IA los PDF seleccionados.',
    demoEmailNotice: 'Modo Demo: explora búsqueda por palabra clave y selección de mensajes y PDF sintéticos sin OAuth real ni consumo IA por defecto.',
    connectGmailBtn: 'Gmail',
    connectOutlookBtn: 'Outlook',
    emailSearchPlaceholder: 'Filtrar mensajes (ej: fatura, OVH, EDP, invoice)...',
    emailSearchAria: 'Filtrar mensajes por palabra clave',
    loadSyntheticEmailsBtn: 'Explorar Correos & PDF Sintéticos (0 IA)',
    searchRealEmailsBtn: 'Buscar facturas',
    searchingBtn: 'Buscando...',
    gmailConnectedMsg: 'Gmail conectado con permiso de solo lectura (gmail.readonly).',
    outlookConnectedMsg: 'Outlook conectado con permiso de solo lectura (Mail.Read) en esta sesión.',
    gmailMissingTokenErr: 'No se pudo obtener el token de Gmail (gmail.readonly).',
    gmailAuthErr: 'Error al conectar la cuenta de Google.',
    outlookNotConfiguredDemo: 'VITE_MICROSOFT_CLIENT_ID sin configurar: explora los correos sintéticos Outlook Demo abajo.',
    outlookNotConfiguredProd: 'VITE_MICROSOFT_CLIENT_ID no configurado para OAuth Outlook (Mail.Read).',
    outlookPopupBlocked: 'Permite ventanas emergentes para completar el login de Outlook.',
    gmailSessionExpired: 'Sesión de Gmail caducada. Conecta de nuevo.',
    outlookSessionExpired: 'Sesión de Outlook caducada. Reconecta Mail.Read.',
    connectGmailFirst: 'Conecta primero Gmail con permiso gmail.readonly.',
    connectOutlookFirst: 'Conecta primero Outlook con permiso Mail.Read.',
    noEmailsFoundMsg: 'No se encontraron mensajes coincidentes.',
    syntheticFoundSuffix: 'mensaje(s) sintético(s) listo(s). Marca mensajes/PDF abajo (0 IA por defecto).',
    realEmailsFoundSuffix: 'correo(s) encontrado(s). Selecciona exactamente los adjuntos deseados.',
    selectedOfTotalLabel: 'seleccionado(s)',
    importNativeNoAiBtn: 'Guardar Metadatos (0 IA · SHA-256)',
    extractSelectedAiBtn: 'Extraer con IA',
    extractingSelectedBtn: 'Extrayendo seleccionados...',
    selectedAttachmentsHint: 'Haz clic en el adjunto PDF a procesar:',
    syntheticBadge: 'Sintético · Sin OAuth',
    emailReadyTitle: 'Búsqueda manual bajo demanda lista',
    emailReadyConnectedDesc: 'Pulsa Buscar facturas arriba para listar correos con adjuntos PDF o imagen.',
    emailReadyIdleDesc: 'Explora correos sintéticos con 0 tokens IA o conecta Gmail / Outlook arriba.',
    emailNoAiSavedMsg: 'Guardado nativo completado (0 tokens IA):',
    emailAiDoneMsg: 'Procesamiento IA completado:',
    emailNoQuotaErr: 'Cuota mensual de IA agotada.',
    emailSyncNewBtn: 'Sincronizar Facturas y Recibos',
    emailSyncingBtn: 'Sincronizando...',
    emailAttachEmlBtn: 'Adjuntar Correo (.eml)',
    emailAlreadySyncedBadge: 'Ya sincronizado',
    emailSelectNewOnlyBtn: 'Seleccionar solo nuevos',
    emailSkipDuplicateHint: 'Los correos repetidos y duplicados se omiten antes de llamar a la IA.',
    emailAttachmentFetchErr: 'Error al descargar el adjunto del correo.',
    emailOutlookStateErr: 'Error de validación OAuth de Outlook (state). Vuelve a conectar.',
    emailApiAdminActive: 'Cuenta Admin · Clave API del Servidor activa',
    emailApiPlanActive: 'Plan activo · Clave API gestionada por EuroLedger',
    emailApiByokActive: 'Plan Gratuito · Tu clave Gemini (BYOK) activa',
    emailApiFreeNativeActive: 'Opción Gratuita (0 tokens IA) · Lectura nativa limitada por lote o configura tu clave BYOK',
    emailFreeBatchLimitNotice: 'Modo Gratuito limitado a 15 correos nuevos por lote (0 tokens IA).',
    emailAttachFromInvoicesBtn: 'Adjuntar / Sincronizar Correos',

    inventoryTitle: 'Control de Inventario Vinculado a Compras y Ventas',
    inventorySubtitle: 'Las facturas con SKU coincidente ajustan las cantidades automáticamente sin tokens IA.',
    newSkuBtn: 'Nuevo Artículo SKU',
    skuCodeLabel: 'Código SKU',
    productNameLabel: 'Nombre del producto',
    categoryLabel: 'Categoría',
    defaultInventoryCategory: 'Suministros',
    qtyAndMinLabel: 'Cantidad / Stock mín.',
    minStockAria: 'Stock mínimo',
    unitCostLabel: 'Coste unitario',
    itemCurrencyAria: 'Moneda del artículo',
    expiryDateOptionalLabel: 'Fecha de caducidad (opcional)',
    addToInventoryBtn: 'Añadir al inventario',
    colSku: 'SKU',
    colItem: 'Artículo',
    colStock: 'Stock',
    colMin: 'Mínimo',
    colValue: 'Valor',
    colAlerts: 'Alertas',
    decreaseStockAria: 'Disminuir stock',
    increaseStockAria: 'Aumentar stock',
    removeItemAria: 'Eliminar artículo',
    lowStockBadge: 'Stock bajo',
    expiredBadge: 'Caducado',
    expiresBadgePrefix: 'Caduca',
    normalBadge: 'Normal',
    simSectionTitle: 'Simulador de Stock Mínimo y Máximo (Vista Previa)',
    simSectionSubtitle: 'Prueba límites mínimo/máximo y entradas o salidas hipotéticas por artículo sin alterar el stock real.',
    simPreviewBadge: 'Solo Vista Previa · Stock Real Intacto',
    simSelectItemLabel: 'Artículo a simular',
    simMinLimitLabel: 'Límite Mínimo (Previa)',
    simMaxLimitLabel: 'Límite Máximo (Previa)',
    simInflowLabel: 'Entrada Hipotética (+)',
    simOutflowLabel: 'Salida Hipotética (-)',
    simCurrentStockLabel: 'Stock Actual (Real)',
    simProjectedStockLabel: 'Stock Proyectado',
    simStatusLabel: 'Estado del stock proyectado',
    simReplenishLabel: 'Reponer hasta Máximo',
    simExcessLabel: 'Exceso sobre Máximo',
    simStatusBelowMin: 'Por debajo del mínimo',
    simStatusWithinRange: 'Dentro del rango',
    simStatusAboveMax: 'Por encima del máximo',
    simScenariosLabel: 'Escenarios sintéticos',
    simScenarioBelowBtn: 'Escenario: Bajo mínimo',
    simScenarioWithinBtn: 'Escenario: En rango',
    simScenarioAboveBtn: 'Escenario: Sobre máximo',
    simScenarioResetBtn: 'Restablecer',
    simErrNegative: 'Cantidades y límites deben ser no negativos (>= 0).',
    simErrMinGtMax: 'El stock mínimo debe ser menor o igual que el máximo.',
    simErrInvalidNumber: 'Introduce valores numéricos válidos.',
    simUnfulfilledOutflowNote: 'La salida hipotética supera lo disponible (actual + entrada); proyección limitada a 0 con déficit de',
    simFormulaTitle: 'Cálculo y Comportamiento en el Límite',
    simFormulaDesc: 'Proyectado = máx(0, Actual + Entrada − Salida). Límites inclusivos: cuando Proyectado = Mínimo o Proyectado = Máximo, permanece Dentro del rango (sin alerta y reposición = 0). Si Proyectado < Mínimo: Reponer = Máximo − Proyectado. Si Proyectado > Máximo: Exceso = Proyectado − Máximo.',
    inventoryEmptyTitle: 'No hay artículos SKU registrados en el inventario',
    inventoryEmptyDesc: 'Añade un artículo SKU arriba o extrae una factura con SKU coincidente para ajustar stock automáticamente.',
    inventoryOriginNote: 'Las cantidades proceden de altas SKU y facturas vinculadas; valoraciones convertidas nativamente vía',

    // SKU Demo Localization
    skuSalmonName: 'Salmón Fresco del Atlántico (Filete)',
    skuSalmonCategory: 'Pescado Fresco',
    skuRiceName: 'Arroz Shari Japonés Koshihikari',
    skuRiceCategory: 'Abarrotes Japoneses',
    skuNoriName: 'Algas Nori Tostadas (Paq 50 hojas)',
    skuNoriCategory: 'Abarrotes Japoneses',
    skuPackName: 'Envases Bento y Palillos Kraft',
    skuPackCategory: 'Envases',

    demoPremiseTitle: 'Premisa Demo · Sakura Sushi Lyon SAS (Francia, EUR)',
    demoPremiseBadge: 'Mes ref.: 2026-11 · Meta 40.000,00 € TTC · 0 IA',
    demoPremiseBody: 'Restaurante japonés ficticio en Lyon que cierra el mes de referencia en 40.000,00 € TTC netos: Salón + Para llevar + Entrega (40.850,00 € brutos) menos la nota de crédito AV-2026-110 (-850,00 €).',
    demoPremiseNoDupNote: 'Sin doble contabilidad: los apuntes SEPA solo aportan fecha de cobro a las facturas conciliadas y nunca se suman encima de lo facturado. Facturado, cobrado y pendiente se muestran por separado.',
    demoPremiseVatNote: 'Aviso: tipos de TVA (10%, 5,5%, 20%) meramente ilustrativos para la simulación; no declara validez fiscal ni legal.',
    demoResetBtn: 'Restablecer Escenario Demo',
    demoResetDoneMsg: 'Escenario demo restablecido a 40.000,00 € TTC y lotes iniciales.',
    channelDineInLabel: 'Salón (Sur place)',
    channelTakeawayLabel: 'Para llevar (Retirada)',
    channelDeliveryLabel: 'Entrega (Livraison)',
    channelCreditNotesLabel: 'Notas de crédito / Devol.',
    channelGrossSalesLabel: 'Ventas brutas del mes',
    channelNetMonthlyTotalLabel: 'Total neto mensual TTC',
    channelInvoicedTotalLabel: 'Facturado (neto mes)',
    channelCollectedTotalLabel: 'Efectivamente cobrado',
    channelOpenTotalLabel: 'Pendiente de cobro',

    lotShortLabel: 'Lote',
    supplierShortLabel: 'Prov.',
    opsSimTitle: 'Simulador Operativo: Compras & Ventas por Receta',
    opsSimSubtitle: 'Prueba reposición de ingredientes o salida por recetas del restaurante con saldo proyectado y sin escribir en Firebase.',
    opsSimDemoBadge: 'Sesión Demo (sin Firebase)',
    opsSimProdBadge: 'Previa solo lectura',
    opsTabPurchase: 'Simular Compra',
    opsTabSale: 'Simular Venta (Receta)',
    opsPurchaseItemLabel: 'Ingrediente / Artículo',
    opsPurchaseQtyLabel: 'Cantidad comprada',
    opsPurchaseCostLabel: 'Coste unitario HT',
    opsPurchaseVatLabel: 'TVA ilustrativa (%)',
    opsMarkPaidLabel: 'Marcar como pagado/conciliado en demo',
    opsApplyPurchaseBtn: 'Registrar Compra en Demo',
    opsSaleRecipeLabel: 'Receta / Bandeja vendida',
    opsSaleChannelLabel: 'Canal de venta',
    opsSaleQtyLabel: 'Cantidad vendida (unidades)',
    opsApplySaleBtn: 'Registrar Venta en Demo',
    opsIngredientsNeededTitle: 'Salida proyectada de ingredientes por receta',
    opsColIngredient: 'Ingrediente (SKU)',
    opsColRequired: 'Necesario',
    opsColAvailable: 'Disponible',
    opsColProjected: 'Saldo tras venta',
    opsColState: 'Estado',
    opsInsufficientBadge: 'Insuficiente',
    opsOkBadge: 'Disponible',
    opsBelowMinWarnBadge: 'Bajo mínimo',
    opsInsufficientError: 'Stock insuficiente para completar esta venta. Reduce la cantidad o simula primero una compra.',
    opsProjectedImpactTitle: 'Impacto financiero y saldo proyectado (0 tokens IA)',
    opsProjectedDocTotal: 'Total del movimiento (TTC)',
    opsProjectedCashBalance: 'Saldo neto facturado proyectado',
    opsAppliedPurchaseMsg: 'Compra aplicada solo a la sesión demo (sin envío a Firebase).',
    opsAppliedSaleMsg: 'Venta y consumo de ingredientes aplicados solo a la sesión demo.',
    opsInvalidInputErr: 'Introduce una cantidad positiva e importes no negativos válidos.',
    opsProdPreviewNote: 'En cuenta real autenticada, usa Facturas & IA para registrar documentos persistentes en Firestore.',
    demoAnnualSectionTitle: 'Resumen Anual (12 meses · dic 2025–nov 2026)',
    demoMonthlyRefSectionTitle: 'Mes de Referencia (nov 2026 · Meta 40.000,00 € TTC)',
    annualInvoiced12mLabel: 'Facturado (12 meses)',
    annualCollected12mLabel: 'Cobrado (12m)',
    annualOpen12mLabel: 'Pendiente (12m)',
    annualExpenses12mLabel: 'Gastos + Nómina (12m)',
    costStructureTitle: 'Estructura de Costes (Período Activo)',
    fixedCostsLabel: 'Costes fijos (alquiler + nómina)',
    variableCostsLabel: 'Costes variables (insumos, energía, com.)',
    payrollCostsLabel: 'Asientos de nómina (0% IVA)',
    supplierInvoicesLabel: 'Facturas de proveedores',
    payrollBadge: 'Nómina · OD',
    invLedgerTitle: 'Libro Mensual de Stock y Lotes (12 Meses)',
    invLedgerSubtitle: 'Saldo inicial + compras − consumo recetas − mermas/devol. = saldo final trasladado al mes siguiente (siempre >= 0).',
    invLedgerMonthFilterLabel: 'Mes',
    invLedgerSkuFilterLabel: 'SKU',
    allMonthsOpt: 'Los 12 meses',
    allSkusOpt: 'Todos los SKU',
    colOpeningStock: 'Inicial',
    colPurchasesIn: '+ Compras',
    colRecipeOut: '− Recetas',
    colWasteReturn: '− Mermas/Dev.',
    colClosingStock: 'Final',
    invLedgerContinuityOk: 'Continuidad 12 meses verificada (0 stock negativo)',
    invLedgerContinuityErr: 'Discrepancia en continuidad de stock',

    reconcileTitle: 'Conciliación Bancaria Nativa (CSV & OFX)',
    reconcileSubtitle: 'Importa extractos bancarios europeos CSV u OFX y cruza automáticamente con facturas sin tokens IA.',
    importCsvOfxBtn: 'Importar Extracto CSV / OFX',
    testSepaCsvBtn: 'Probar CSV SEPA',
    reconcileNowBtn: 'Conciliar Ahora',
    reconcileParseErr: 'No se pudieron extraer transacciones válidas de este archivo CSV/OFX.',
    reconcileImportedSummary: 'movimiento(s) importado(s)',
    reconcileAutoUpdatedMsg: 'movimiento(s) conciliado(s) automáticamente.',
    reconcileNoNewMatchMsg: 'No se encontraron nuevas coincidencias automáticas.',
    colBankDescription: 'Descripción bancaria',
    colMatchedInvoice: 'Factura asociada',
    matchInvoiceAriaPrefix: 'Asociar factura al movimiento',
    noMatchOpt: 'Sin coincidencia',
    unreconciledLabel: 'Por conciliar',

    subDemoTestStripe: 'Modo Demo · Stripe Test',
    subConfirmedStatusPrefix: 'Estado confirmado:',
    regionLabel: 'Región europe-west1',
    planWord: 'Plan',
    vipInvitePrefix: 'Pase VIP',
    monthlyAiUsagePrefix: 'Uso mensual IA:',
    invoicesUnit: 'facturas',
    estimatedOveragePrefix: 'Excedente estimado:',
    stripeTechnicalNote: 'Nota técnica: los webhooks firmados determinan los derechos de uso. La emisión fiscal y validaciones legales Stripe Tax/VAT dependen de la cuenta Stripe configurada.',
    stripeCustomerPortalBtn: 'Portal de Cliente Stripe',
    perMonthSuffix: '/ mes',
    freeNativeUnlimitedBullet: 'Funciones nativas ilimitadas',
    aiInvoicesPerMonthSuffix: 'facturas IA / mes',
    freeByokBullet: 'IA con clave propia (BYOK en sesión)',
    hardBlockBullet: 'Bloqueo estricto al alcanzar el límite',
    goldOverageBullet: '0,03 € / factura adicional sobre 2.500',
    exportsBullet: 'Exportación CSV, PDF & FEC Francés',
    basePlanActive: 'Plan Base Activo',
    basePlanLabel: 'Plan Base',
    activePlanBtn: 'Plan Activo',
    subscribePlanPrefix: 'Suscribir',
    planUpdatedPrefix: 'Plan actualizado:',
    byokSavedMsg: 'Clave Gemini BYOK cifrada en la sesión local (AES-GCM).',
    byokTitle: 'Clave Gemini BYOK (Plan Gratuito)',
    byokDesc: 'En el plan Gratuito, usa tu propia clave Gemini API para OCR. Cifrada con AES-GCM solo en sesión del navegador.',
    byokAria: 'Clave Gemini BYOK',
    byokPlaceholderSaved: 'Clave activa en sesión (reemplazar)',
    byokSaveBtn: 'Guardar Cifrado en Sesión',
    vipTitle: 'Canjear Clave Demo / VIP',
    vipDesc: 'Activa un código promocional (ej: VIP-30DIAS) para probar la IA del sistema sin tarjeta Stripe.',
    vipAria: 'Código Demo o VIP',
    vipActivateBtn: 'Validar y Activar',
    vipActivatedPrefix: 'Clave Demo/VIP activada:',
    vipInvalidErr: 'Código VIP inválido o expirado.',
    goldCapTitle: 'Tope Opcional Gold',
    goldCapDesc: 'Define el tope mensual máximo (€) para facturas adicionales a 0,03 € sobre las 2.500 incluidas.',
    goldCapAria: 'Tope máximo mensual en Euros',
    eurPerMonth: '€ / mes',
    goldCapSaveBtn: 'Guardar Tope Gold',
    goldCapUpdatedMsg: 'Tope opcional Gold actualizado.',

    accountantTitle: 'Modo Contador / Asesor (Solo Lectura)',
    accountantDesc: 'Genera un enlace seguro para que tu asesor consulte informes, facturas y exporte CSV/Excel y FEC Francés sin permisos de edición ni borrado.',
    accountantEmailAria: 'Correo del asesor (opcional)',
    accountantEmailPlaceholder: 'asesor@despacho.eu (opcional)',
    inviteValidityAria: 'Validez de la invitación',
    expiresInDaysPrefix: 'Expira en',
    daysSuffix: 'días',
    generateReadOnlyLinkBtn: 'Generar Enlace Solo Lectura',
    linkCreatedMsg: 'Enlace solo lectura creado',
    linkCopiedMsg: 'Enlace copiado al portapapeles.',
    copyBtn: 'Copiar',
    openAccountantPortalBtn: 'Abrir Portal Asesor',
    activeInvitesTitle: 'Invitaciones Activas',
    directLinkLabel: 'Enlace directo',
    expiresPrefix: 'Expira',
    revokeAccessBtn: 'Revocar Acceso',
    langAndPortabilityTitle: 'Idioma & Portabilidad RGPD (Art. 20)',
    langInterfaceLabel: 'Idioma de la Interfaz y Correos de Recuperación',
    downloadGdprJsonBtn: 'Descargar Todos Mis Datos (JSON RGPD)',
    rightToErasureTitle: 'Derecho de Supresión (RGPD Art. 17)',
    rightToErasureDesc: 'Alojamiento europeo en europe-west1. Confirmar abajo elimina permanentemente facturas, stock, extractos, invitaciones y cuenta.',
    deleteAccountBtn: 'Eliminar mi cuenta y todos mis datos',
    confirmDeleteTitle: 'Confirmar Eliminación Permanente RGPD',
    confirmDeleteDescPrefix: 'Acción irreversible. Escribe',
    confirmDeleteDescSuffix: 'para confirmar el borrado definitivo en la región europe-west1.',
    deleteConfirmWord: 'ELIMINAR',
    confirmDeleteBtn: 'Borrar Todo Permanentemente',

    accountantPortalTitle: 'EuroLedger · Modo Asesor (Solo Lectura)',
    accountantPortalEntityPrefix: 'Entidad auditada:',
    exportCsvExcelBtn: 'Exportar CSV / Excel',
    exportFecBtn: 'Exportar FEC Francés',
    printPdfBtn: 'Imprimir PDF',
    backBtn: 'Volver',
    totalIncomeEurLabel: 'Total Ingresos (EUR)',
    totalExpensesEurLabel: 'Total Gastos (EUR)',
    vatDeductibleVsCollectedLabel: 'IVA Soportado vs. Repercutido',
    pieceNumberCol: 'Documento Nº',

    adminBannerTitle: 'Consola Administrativa RGPD-Compliant (/admin)',
    adminBannerDescPrefix: 'Acceso restringido a',
    adminBannerDescSuffix: 'Las reglas de Firestore bloquean la lectura del contenido privado de las facturas; solo se muestran metadatos operativos.',
    vipGeneratorTitle: 'Generador de Claves Demo / VIP',
    vipGeneratorDesc: 'Habilita uso IA sin tarjeta Stripe, con revocación automática por fecha o cuota.',
    vipCodeLabel: 'Código Personalizado',
    vipDaysLabel: 'Validez (días)',
    vipQuotaLabel: 'Cuota Facturas',
    vipMaxUsesLabel: 'Máx. Usos',
    generateVipBtn: 'Crear Clave VIP',
    vipCreatedPrefix: 'Clave Demo/VIP creada:',
    issuedVipKeysTitle: 'Claves Demo / VIP Emitidas',
    colCode: 'Código',
    colDays: 'Días',
    colAiQuota: 'Cuota IA',
    colUses: 'Usos',
    vipActiveRevoke: 'Activa (Revocar)',
    vipRevokedReactivate: 'Revocada (Reactivar)',
    usersMetadataTitle: 'Usuarios & Metadatos de Facturación (Sin Contenido Privado)',
    colUser: 'Usuario',
    colPlan: 'Plan',
    colStripeStatus: 'Estado Stripe',
    colAiInvoicesMonth: 'Facturas IA (Mes)',
    auditLogsTitle: 'Registros de Auditoría RGPD',

    colCostCenter: 'Centro de Coste / Actividad',
    costCenterFilterLabel: 'Filtrar por Centro de Coste',
    allCostCentersOpt: 'Todos los Centros de Coste',
    costCenterBreakdownTitle: 'Margen por Centro de Coste / Actividad',
    costCenterMarginLabel: 'Margen Neto',

    csvImportBtn: 'Importar Facturas por CSV',
    csvImportModalTitle: 'Asistente de Importación CSV Multisectorial',
    csvOriginLabel: 'Origen del Archivo / Mapeo Guardado',
    csvOriginPresetEuroledger: 'Estándar EuroLedger (Fecha, Proveedor, Importe, IVA, Categoría)',
    csvOriginPresetBnp: 'Extracto Empresa BNP Paribas',
    csvOriginPresetCreditAgricole: 'Extracto Empresa Crédit Agricole',
    csvOriginPresetShopify: 'Informe de Pedidos Shopify E-commerce',
    csvDelimiterLabel: 'Separador de Columnas',
    csvDateColLabel: 'Columna de Fecha',
    csvDateFormatLabel: 'Formato de Fecha',
    csvVendorColLabel: 'Columna de Proveedor / Tercero',
    csvAmountColLabel: 'Columna de Importe Total',
    csvCategoryColLabel: 'Columna de Categoría (Opcional)',
    csvCostCenterColLabel: 'Columna de Centro de Coste (Opcional)',
    csvPreviewTitle: 'Previsualización y Detección de Duplicados',
    csvPreviewValidRows: 'Apuntes Válidos Listos para Importar',
    csvPreviewDuplicates: 'Duplicados Detectados (Serán Ignorados)',
    csvImportConfirmBtn: 'Confirmar e Importar Apuntes',
    csvImportSuccessMsg: 'Apuntes importados con éxito sin duplicidades.',

    byokRequiredWarning: 'El Plan Gratuito requiere tu clave Gemini API (BYOK) o actualizar a Pro/Business/Gold.',
    byokSetupPrompt: 'Introduce tu clave Gemini API en Ajustes para activar el OCR sin suscripción.',
    ownerQuotaBadge: 'Acceso Propietario Administrador · Cuota Dedicada Activa',

    docCreditNoteCategory: 'Nota de Crédito / Devolución',
    docPayrollCategory: 'Nómina & Sueldos',
    catFixedRent: 'Alquiler Comercial',
    catFixedPayroll: 'Personal & Cargas Sociales',
    catVariableIngredients: 'Ingredientes & Materias Primas',
    catVariablePackaging: 'Envases & Suministros',
    catVariableEnergy: 'Energía & Suministros',
    catVariableCommissions: 'Comisiones de Plataformas',
    catVariableMaintenance: 'Mantenimiento & Higiene',
    catDineIn: 'Salón (Sur place)',
    catTakeaway: 'Para llevar (À emporter)',
    catDelivery: 'Entrega a domicilio (Livraison)',
    catSimulatedPurchase: 'Compra de Insumos (Simulación)',
    vendorDineInSim: 'TPV Salón Sakura Lyon (Simulación)',
    vendorTakeawaySim: 'Click & Collect Lyon (Simulación)',
    vendorDeliverySim: 'Entrega Catering Lyon (Simulación)',
    vendorDemoSupplier: 'Proveedor Demo Lyon',
    demoSimBadge: 'Simulación Demo',
    simulatedSaleSummaryPrefix: 'Venta de Sushi Simulada',
    demoCreditNoteSummary: 'Nota de Crédito / Abono Simulado',
    sepaDebitSim: 'PRLV SEPA SIM',
    sepaCreditSim: 'VIR SEPA SIM',
    unitPieces: 'unidades',
    unitPack: 'paq',
    unitKg: 'kg',
    unitHours: 'horas',
    unitDays: 'días',

    footerFeedbackBtn: 'Enviar comentarios',
    footerSupportBtn: 'Contactar soporte',
    footerAboutBtn: 'Acerca de EuroLedger',
    footerTermsBtn: 'Términos de uso',
    adminPlanName: 'Plan Administrador',
    adminPlanDesc: 'Acceso ilimitado en producción con clave de servidor y diagnóstico.',
    stripePortalModalTitle: 'Portal de Cliente Stripe',
    stripePortalNoCustomerDesc: 'Aún no hay una suscripción Stripe vinculada. Elige Pro, Business o Gold abajo o canjea un código VIP.',
    stripePortalActiveDesc: 'Gestiona tu suscripción, facturas y método de pago de forma segura con Stripe.',
    byokProviderLabel: 'Proveedor de IA',
    byokModelLabel: 'Modelo (opcional)',
    byokEndpointLabel: 'Endpoint HTTPS compatible con OpenAI',
    emailSendBtn: 'Enviar por Correo',
    emailAutoSyncLockedTitle: 'La sincronización automática requiere un plan de pago o código VIP',
    emailAutoSyncLockedDesc: 'En el Plan Gratuito puedes adjuntar archivos .eml/.pdf locales y enviar facturas por correo. Activa un plan o código VIP para sincronizar Gmail o Outlook automáticamente.',
    originalDocViewBtn: 'Ver documento original',
    originalDocModalTitle: 'Documento Original Adjunto',
    originalDocDownloadBtn: 'Descargar original',
    cameraFreeNotice: 'Modo nativo gratuito: borrador rellenado para revisar sin gastar tokens IA (o añade tu clave BYOK para OCR completo).',
    periodWeek: 'Semana',
    periodMonth: 'Mes',
    periodMonthRange: 'Rango de meses',
    periodYear: 'Año',
    vendorFilterAll: 'Todos los proveedores',
    vendorBreakdownTitle: 'Gastos e Ingresos por Proveedor',
    chartViewGeneral: 'General',
    chartViewVendor: 'Por Proveedor',
    chartViewCategory: 'Por Categoría',
    momDeltaLabel: 'var. mensual',
    quickTakePhotoBtn: 'Hacer Foto',
    quickImportInvoiceBtn: 'Importar Factura',
    quickSyncEmailBtn: 'Sincronizar Correos',
    footerStatusBtn: 'Estado de servicios',
    footerRights: 'EuroLedger SAS · Plataforma Contable Europea · Conforme a RGPD y FEC',
    feedbackModalTitle: 'Enviar Comentario o Propuesta de Mejora',
    feedbackCategoryProblem: 'Incidencia o Fallo Técnico',
    feedbackCategorySuggestion: 'Sugerencia de Mejora',
    feedbackModuleLabel: 'Módulo Afectado',
    feedbackDescLabel: 'Descripción Detallada',
    feedbackSubmitBtn: 'Enviar Comentario',
    feedbackSuccessMsg: 'Gracias por su comentario. Nuestro equipo lo revisará con rigor.',

    supportModalTitle: 'Centro de Soporte Técnico y Ayuda',
    mySupportTab: 'Mis Incidencias',
    newTicketTab: 'Abrir Nueva Incidencia',
    helpCenterTab: 'Base de Ayuda y Preguntas Frecuentes',
    ticketProtocolLabel: 'Protocolo Oficial',
    ticketTitleLabel: 'Asunto de la Incidencia',
    ticketCategoryLabel: 'Categoría',
    ticketPriorityLabel: 'Prioridad',
    ticketDiagnosticLabel: 'Incluir diagnóstico técnico seguro del navegador (versión, módulo, sin contraseñas ni facturas)',
    ticketDiagnosticNote: 'Transmite únicamente el navegador y versión del sistema para acelerar la resolución.',
    ticketSubmitBtn: 'Registrar Incidencia',
    ticketSubmitSuccess: 'Incidencia registrada con éxito. Protocolo asignado:',
    ticketStatusOpen: 'Abierta',
    ticketStatusInProgress: 'En Curso',
    ticketStatusWaitingUser: 'Esperando Usuario',
    ticketStatusResolved: 'Resuelta',
    ticketStatusClosed: 'Cerrada',
    ticketReopenBtn: 'Reabrir Incidencia (El problema persiste)',
    ticketReopenReasonPrompt: 'Describe por qué el problema persiste para reabrir el caso:',
    ticketSurveyPrompt: '¿Ha resuelto esta respuesta satisfactoriamente tu problema?',
    ticketSurveyYes: 'Sí, resuelto',
    ticketSurveyNo: 'No resuelto',
    ticketSurveyThanks: '¡Gracias por su valoración!',
    ticketSendReplyBtn: 'Enviar Respuesta',
    ticketReplyPlaceholder: 'Escribe tu mensaje...',
    ticketInternalNoteBadge: 'Nota Interna (Solo visible para el equipo de soporte)',
    ticketResolutionVersionLabel: 'Versión del Parche:',
    statusPageTitle: 'Estado en Directo de los Servicios EuroLedger',
    statusAllOperational: 'Todos los servicios operando normalmente (100% disponibilidad europe-west1).',
    aboutModalTitle: 'Acerca de EuroLedger',
    termsModalTitle: 'Términos y Condiciones de Uso',
    termsVersionBadge: 'Versión 2026.11 · Vigencia desde 01/11/2026',
    termsOwnerReviewNotice: 'Documento controlado bajo revisión y aprobación del propietario antes de publicación.',

    adminTabUsers: 'Usuarios & Planes',
    adminTabAiAccess: 'IA y Acceso del Propietario',
    adminTabSupport: 'Soporte e Incidencias',
    adminTabAudit: 'Auditoría RGPD',
    adminAiStatusTitle: 'Estado de la Integración Gemini API',
    adminAiKeyStatus: 'Clave Gemini en el Servidor (Secret Manager)',
    adminAiKeyActive: 'Conectada y Lista para OCR',
    adminAiKeyPaused: 'Pausada por el Administrador',
    adminAiPauseBtn: 'Pausar Llamadas IA (Bloqueo de Seguridad)',
    adminAiResumeBtn: 'Reanudar Llamadas IA',
    adminAiTestConnectionBtn: 'Probar Conexión con Datos Sintéticos',
    adminAiTestSuccess: '¡Conexión Gemini correcta! El modelo devolvió el esquema JSON esperado.',
    adminAiMetricsTitle: 'Consumo Medido y Previsión Presupuestaria',
    adminAiExtractionsCount: 'Total Facturas Procesadas',
    adminAiTokensEstimated: 'Tokens Estimados Consumidos',
    adminAiCostEstimated: 'Coste Estimado Acumulado',
    adminAiGlobalCapLabel: 'Límite Presupuestario Global (€)',
    adminDevPermsTitle: 'Permisos de Desarrolladores Delegados (Menor Privilegio)',
    adminDevAddBtn: 'Autorizar Cuenta de Desarrollador',
    adminDevEmailLabel: 'Correo Verificado del Desarrollador',
    adminDevCanMetadata: 'Consultar Metadados',
    adminDevCanAudit: 'Consultar Auditoría',
    adminDevCanVip: 'Gestionar Claves VIP',
    adminDevCanAi: 'Usar Cuota IA',
    adminDevCanTickets: 'Atender Incidencias',
    adminDevSaveBtn: 'Guardar Permisos',
    adminDevRevokeBtn: 'Revocar Inmediatamente',
    adminCoverageKeysTitle: 'Credenciales Secundarias Opacas (Claves de Cobertura)',
    adminCoverageKeyEmitBtn: 'Emitir Nueva Clave de Cobertura',
    adminCoverageKeyRevealTitle: 'Clave Emitida con Éxito (Guárdela Ahora)',
    adminCoverageKeyRevealWarning: 'Por seguridad máxima, este secreto NO volverá a mostrarse. Solo se conserva el hash SHA-256.',
    adminAnalyzeFeedbackBtn: 'Analizar Feedback con IA (Minimización RGPD)',
    adminAnalyzeFeedbackTitle: 'Síntesis de Tendencias e Hipótesis IA',
    adminAnalyzeFeedbackResults: 'Patrones Identificados por el Modelo:',

    companySegmentTitle: 'Sector de Actividad y Modelo Operativo',
    companySegmentDesc: 'Adapte las categorías, unidades y módulos de gestión a su modelo de negocio sin alterar registros anteriores.',
    segmentChangePreviewBtn: 'Ver Previa del Modelo',
    segmentPreviewTitle: 'Previa de Configuración Sectorial',
    segmentPreviewDesc: 'Consulte el catálogo de categorías y unidades recomendadas. Sus facturas, asientos y saldos existentes permanecerán intactos.',
    segmentApplyBtn: 'Aplicar Modelo Sectorial',
    segmentSuggestedIncome: 'Categorías de Ingreso Recomendadas',
    segmentSuggestedExpense: 'Categorías de Gasto Recomendadas',
    segmentSuggestedUnits: 'Unidades Típicas del Sector',
    segmentKeyModules: 'Módulos Operativos Clave',
    segmentSuggestedCostCenters: 'Centros de Coste Recomendados',
  },
};

export function isValidLanguageCode(val: unknown): val is LanguageCode {
  return val === 'pt' || val === 'fr' || val === 'en' || val === 'es';
}

export function getTranslations(lang: LanguageCode = 'pt'): Translations {
  return DICT[lang] || DICT.pt;
}

export function localizeFirebaseAuthError(
  err: unknown,
  t: Translations,
  fallback: string,
): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code || '')
      : '';
  const msg = err instanceof Error ? err.message : '';
  const combined = `${code} ${msg}`.toLowerCase();

  if (combined.includes('auth/email-already-in-use')) return t.errEmailAlreadyInUse;
  if (combined.includes('auth/invalid-email')) return t.errInvalidEmailFormat;
  if (combined.includes('auth/weak-password')) return t.errWeakPassword;
  if (
    combined.includes('auth/invalid-credential') ||
    combined.includes('auth/wrong-password') ||
    combined.includes('auth/invalid-login-credentials')
  ) {
    return t.errWrongCredentials;
  }
  if (combined.includes('auth/user-not-found')) return t.errUserNotFound;
  if (combined.includes('auth/too-many-requests')) return t.errTooManyRequests;
  if (combined.includes('auth/popup-closed-by-user') || combined.includes('auth/cancelled-popup-request')) {
    return t.errPopupClosed;
  }
  return fallback;
}

export function getLocalizedItemName(
  item: { sku?: string; name?: string } | undefined | null,
  t: Translations,
): string {
  if (!item) return '';
  switch (item.sku) {
    case 'SKU-SALMON-01':
      return t.skuSalmonName || item.name || '';
    case 'SKU-RICE-02':
      return t.skuRiceName || item.name || '';
    case 'SKU-NORI-03':
      return t.skuNoriName || item.name || '';
    case 'SKU-PACK-04':
      return t.skuPackName || item.name || '';
    default:
      return item.name || item.sku || '';
  }
}

export function getLocalizedItemCategory(
  item: { sku?: string; category?: string } | undefined | null,
  t: Translations,
): string {
  if (!item) return '';
  switch (item.sku) {
    case 'SKU-SALMON-01':
      return t.skuSalmonCategory || item.category || '';
    case 'SKU-RICE-02':
      return t.skuRiceCategory || item.category || '';
    case 'SKU-NORI-03':
      return t.skuNoriCategory || item.category || '';
    case 'SKU-PACK-04':
      return t.skuPackCategory || item.category || '';
    default:
      return item.category || '';
  }
}

export function getLocalizedInvoiceCategory(inv: {
  category?: string;
  documentKind?: string;
  expenseCategoryGroup?: string;
  salesChannel?: string;
  id?: string;
}, t: Translations): string {
  if (!inv) return '';
  if (inv.documentKind === 'credit_note') {
    return t.docCreditNoteCategory;
  }
  if (inv.documentKind === 'payroll_entry') {
    return t.docPayrollCategory;
  }
  if (inv.expenseCategoryGroup) {
    switch (inv.expenseCategoryGroup) {
      case 'fixed_rent': return t.catFixedRent;
      case 'fixed_payroll': return t.catFixedPayroll;
      case 'variable_ingredients': return t.catVariableIngredients;
      case 'variable_packaging': return t.catVariablePackaging;
      case 'variable_energy': return t.catVariableEnergy;
      case 'variable_commissions': return t.catVariableCommissions;
      case 'variable_maintenance': return t.catVariableMaintenance;
    }
  }
  if (inv.salesChannel) {
    switch (inv.salesChannel) {
      case 'dine_in': return t.catDineIn;
      case 'takeaway': return t.catTakeaway;
      case 'delivery': return t.catDelivery;
    }
  }
  if (inv.id && inv.id.startsWith('inv-sim-buy-')) {
    return t.catVariableIngredients;
  }
  return inv.category || '';
}

export function getLocalizedInvoiceVendor(inv: {
  vendor?: string;
  salesChannel?: string;
  id?: string;
}, t: Translations): string {
  if (!inv) return '';
  if (inv.id && inv.id.startsWith('inv-sim-sale-')) {
    if (inv.salesChannel === 'dine_in') return t.vendorDineInSim;
    if (inv.salesChannel === 'takeaway') return t.vendorTakeawaySim;
    if (inv.salesChannel === 'delivery') return t.vendorDeliverySim;
    return t.vendorDineInSim;
  }
  if (inv.id && inv.id.startsWith('inv-sim-buy-')) {
    return inv.vendor || t.vendorDemoSupplier;
  }
  return inv.vendor || '';
}

export function getLocalizedInvoiceSummary(inv: {
  id?: string;
  documentKind?: string;
  totalAmount?: number;
  salesChannel?: string;
  itemsSummary?: string;
  lineItems?: Array<{ sku?: string; quantity?: number }>;
}, t: Translations): string {
  if (!inv) return '';
  if (inv.id && inv.id.startsWith('inv-sim-buy-')) {
    const itemSku = inv.lineItems?.[0]?.sku;
    const itemName = getLocalizedItemName({ sku: itemSku }, t);
    const qty = inv.lineItems?.[0]?.quantity ?? 0;
    const unit = getLocalizedUnit(itemSku, t);
    return `${itemName} (+${qty} ${unit}) · ${t.demoSimBadge}`;
  }
  if (inv.id && inv.id.startsWith('inv-sim-sale-')) {
    const chLabel =
      inv.salesChannel === 'dine_in'
        ? t.channelDineInLabel
        : inv.salesChannel === 'takeaway'
          ? t.channelTakeawayLabel
          : t.channelDeliveryLabel;
    const tot = inv.totalAmount ?? 0;
    return `${t.simulatedSaleSummaryPrefix} · ${chLabel} (${tot.toFixed(2)} € TTC)`;
  }
  if (inv.documentKind === 'credit_note') {
    const tot = Math.abs(inv.totalAmount ?? 0);
    return `${t.demoCreditNoteSummary} (${tot.toFixed(2)} € TTC)`;
  }
  return inv.itemsSummary || '';
}

export function getLocalizedBankDescription(tx: {
  id?: string;
  description?: string;
}, t: Translations): string {
  if (!tx || !tx.description) return '';
  if (tx.id && tx.id.startsWith('tx-sim-buy')) {
    const rest = tx.description.replace(/^PRLV SEPA SIM\s*/i, '');
    return `${t.sepaDebitSim} ${rest}`;
  }
  if (tx.id && tx.id.startsWith('tx-sim-sale')) {
    const rest = tx.description.replace(/^VIR SEPA SIM\s*/i, '');
    return `${t.sepaCreditSim} ${rest}`;
  }
  return tx.description;
}

export function getLocalizedUnit(skuOrUnit: string | undefined, t: Translations): string {
  if (!skuOrUnit) return 'un';
  const norm = skuOrUnit.trim().toLowerCase();
  if (
    norm === 'sku-pack-04' ||
    norm === 'un' ||
    norm === 'un.' ||
    norm === 'unit' ||
    norm === 'units' ||
    norm === 'pcs' ||
    norm === 'pzs' ||
    norm === 'pièces' ||
    norm === 'unidades'
  ) {
    return t.unitPieces;
  }
  if (norm === 'sku-nori-03' || norm === 'pct' || norm === 'pack' || norm === 'paquet' || norm === 'paq') {
    return t.unitPack;
  }
  if (norm === 'sku-salmon-01' || norm === 'sku-rice-02' || norm === 'kg') {
    return t.unitKg;
  }
  if (norm === 'horas' || norm === 'hours' || norm === 'heures') {
    return t.unitHours;
  }
  if (norm === 'dias' || norm === 'days' || norm === 'jours') {
    return t.unitDays;
  }
  return skuOrUnit;
}

export function getLocalizedCostCenter(costCenter: string | undefined, t: Translations): string {
  if (!costCenter) return '';
  const norm = costCenter.toLowerCase();
  if (norm.includes('salão') || norm.includes('salle')) return t.catDineIn;
  if (norm.includes('retirada') || norm.includes('emporter')) return t.catTakeaway;
  if (norm.includes('entrega') || norm.includes('livraison')) return t.catDelivery;
  return costCenter;
}

