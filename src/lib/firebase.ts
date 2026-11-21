import { initializeApp } from 'firebase/app';
import {
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  onAuthStateChanged,
  reauthenticateWithPopup,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { deleteObject, getStorage, listAll, ref } from 'firebase/storage';
import firebaseConfig from '../../firebase-applet-config.json';
import type {
  AccountantShare,
  AuditLog,
  BankTransaction,
  InventoryItem,
  Invoice,
  LanguageCode,
  PlanId,
  UserProfile,
  VipKey,
} from '../types';
import { getCurrentYearMonth, normalizeEmailDateToIso } from '../utils/finance';
import {
  createConfiguredGoogleProvider,
  executeAppLogout,
  executeGoogleSignInWithFallback,
  GMAIL_READONLY_SCOPE,
  processPendingGoogleRedirectResult,
  type GoogleSignInWithFallbackOutcome,
} from './googleAuth';
import { clearEncryptedByokKey } from './cryptoLocal';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const storage = getStorage(app);

// In-memory Email OAuth access token caches (never stored in localStorage/sessionStorage)
let cachedGmailAccessToken: string | null = null;
let cachedGmailExpiresAt: number | null = null;
let cachedOutlookAccessToken: string | null = null;

const GMAIL_TOKEN_TTL_MS = 50 * 60 * 1000;

export function getCachedGmailAccessToken(): string | null {
  return cachedGmailAccessToken;
}

export function isGmailTokenExpired(): boolean {
  if (!cachedGmailAccessToken) return true;
  if (cachedGmailExpiresAt === null) return false;
  return Date.now() >= cachedGmailExpiresAt;
}

export function clearCachedGmailAccessToken(): void {
  cachedGmailAccessToken = null;
  cachedGmailExpiresAt = null;
}

export function getCachedOutlookAccessToken(): string | null {
  return cachedOutlookAccessToken;
}

export function setCachedOutlookAccessToken(token: string | null): void {
  cachedOutlookAccessToken = token;
}

export function clearCachedOutlookAccessToken(): void {
  cachedOutlookAccessToken = null;
}

// Required startup Firestore connectivity check
export async function testFirestoreConnection(): Promise<void> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// --- Auth Helpers ---
export function subscribeAuth(cb: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, (u) => {
    if (!u) {
      cachedGmailAccessToken = null;
      cachedGmailExpiresAt = null;
      cachedOutlookAccessToken = null;
    }
    cb(u);
  });
}

export async function signInWithGoogleAccount(): Promise<
  GoogleSignInWithFallbackOutcome<GoogleAuthProvider, User>
> {
  cachedGmailAccessToken = null;
  cachedGmailExpiresAt = null;
  cachedOutlookAccessToken = null;
  return executeGoogleSignInWithFallback({
    auth,
    createProvider: () =>
      createConfiguredGoogleProvider(GoogleAuthProvider, {
        scopes: [],
        prompt: 'select_account',
      }),
    signInWithPopup,
    signInWithRedirect,
    extractUser: (res) => res.user,
    extractAccessToken: (res) => GoogleAuthProvider.credentialFromResult(res)?.accessToken || null,
  });
}

export async function signInWithGoogleWorkspace(
  loginHint?: string,
): Promise<GoogleSignInWithFallbackOutcome<GoogleAuthProvider, User>> {
  const resolvedHint = loginHint?.trim() || auth.currentUser?.email || undefined;
  const outcome = await executeGoogleSignInWithFallback({
    auth,
    createProvider: () =>
      createConfiguredGoogleProvider(GoogleAuthProvider, {
        scopes: [GMAIL_READONLY_SCOPE],
        prompt: resolvedHint ? 'consent select_account' : 'select_account',
        loginHint: resolvedHint,
      }),
    signInWithPopup,
    signInWithRedirect,
    extractUser: (res) => res.user,
    extractAccessToken: (res) => GoogleAuthProvider.credentialFromResult(res)?.accessToken || null,
  });
  if (outcome.status === 'authenticated') {
    cachedGmailAccessToken = outcome.accessToken;
    cachedGmailExpiresAt = outcome.accessToken ? Date.now() + GMAIL_TOKEN_TTL_MS : null;
  }
  return outcome;
}

export async function refreshGmailWorkspaceToken(loginHint?: string): Promise<string | null> {
  const currentUser = auth.currentUser;
  const resolvedHint = loginHint?.trim() || currentUser?.email || undefined;
  const provider = createConfiguredGoogleProvider(GoogleAuthProvider, {
    scopes: [GMAIL_READONLY_SCOPE],
    prompt: resolvedHint ? 'consent' : 'select_account',
    loginHint: resolvedHint,
  });

  if (currentUser && currentUser.providerData?.some((p) => p.providerId === 'google.com')) {
    try {
      const res = await reauthenticateWithPopup(currentUser, provider);
      const token = GoogleAuthProvider.credentialFromResult(res)?.accessToken || null;
      cachedGmailAccessToken = token;
      cachedGmailExpiresAt = token ? Date.now() + GMAIL_TOKEN_TTL_MS : null;
      return token;
    } catch {
      // Fall back to standard signInWithGoogleWorkspace flow if reauth fails
    }
  }

  const outcome = await signInWithGoogleWorkspace(resolvedHint);
  return outcome.status === 'authenticated' ? outcome.accessToken : null;
}

export async function consumeGoogleRedirectResult(): Promise<{
  user: User;
  accessToken: string | null;
} | null> {
  const outcome = await processPendingGoogleRedirectResult({
    auth,
    getRedirectResult,
    extractUser: (res) => res.user,
    extractAccessToken: (res) => GoogleAuthProvider.credentialFromResult(res)?.accessToken || null,
  });
  if (outcome?.accessToken) {
    cachedGmailAccessToken = outcome.accessToken;
    cachedGmailExpiresAt = Date.now() + GMAIL_TOKEN_TTL_MS;
  }
  return outcome;
}

export async function registerWithEmail(
  email: string,
  password: string,
  displayName: string,
  lang?: LanguageCode,
): Promise<User> {
  if (lang) {
    auth.languageCode = lang;
  }
  const cred = await createUserWithEmailAndPassword(auth, email, password);
  if (displayName.trim()) {
    await updateProfile(cred.user, { displayName: displayName.trim() });
  }
  await sendEmailVerification(cred.user);
  return cred.user;
}

export async function resendVerificationEmail(user: User, lang: LanguageCode): Promise<void> {
  auth.languageCode = lang;
  await sendEmailVerification(user);
}

export async function loginWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email, password);
  return cred.user;
}

export async function requestPasswordReset(email: string, lang: LanguageCode): Promise<void> {
  auth.languageCode = lang;
  await sendPasswordResetEmail(auth, email);
}

export async function logoutAccount(): Promise<void> {
  await executeAppLogout({
    clearGmailToken: () => {
      cachedGmailAccessToken = null;
      cachedGmailExpiresAt = null;
    },
    clearOutlookToken: () => {
      cachedOutlookAccessToken = null;
    },
    clearByokKey: () => {
      clearEncryptedByokKey();
    },
    clearAppSessionStorage: () => {
      try {
        if (typeof sessionStorage !== 'undefined') {
          const keysToRemove: string[] = [];
          for (let i = 0; i < sessionStorage.length; i++) {
            const key = sessionStorage.key(i);
            if (key && key.startsWith('euroledger')) {
              keysToRemove.push(key);
            }
          }
          keysToRemove.forEach((k) => sessionStorage.removeItem(k));
        }
      } catch {
        // Ignore sessionStorage unavailability
      }
    },
    signOutFirebase: () => signOut(auth),
  });
}

// --- Firestore User Profile & Audit ---
export async function ensureUserProfile(
  user: User,
  language: LanguageCode = 'pt',
): Promise<UserProfile> {
  const ref = doc(db, 'users', user.uid);
  try {
    const snap = await getDoc(ref);
    if (snap.exists()) {
      return snap.data() as UserProfile;
    }
    const newProfile: UserProfile = {
      uid: user.uid,
      email: user.email || `${user.uid}@euroledger.eu`,
      displayName: user.displayName || user.email?.split('@')[0] || 'Utilizador EuroLedger',
      plan: 'free',
      stripeStatus: 'none',
      monthlyInvoicesUsed: 0,
      usageMonth: getCurrentYearMonth(),
      gdprConsent: true,
      gdprConsentAt: new Date().toISOString(),
      preferredCurrency: 'EUR',
      preferredLanguage: language,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(ref, newProfile);
    await writeAuditLog(user.uid, 'user_registered', 'free', 'RGPD eu-west1 consent recorded');
    return newProfile;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `users/${user.uid}`);
  }
}

export async function updateUserPreferences(
  uid: string,
  updates: Partial<Pick<UserProfile, 'displayName' | 'preferredCurrency' | 'preferredLanguage' | 'goldOverageCapEur' | 'companySegment'>>,
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      ...updates,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}


export async function redeemVipKeyInFirestore(
  _uid: string,
  codeRaw: string,
  _currentPlan: PlanId,
): Promise<{ vipCode: string; vipExpiresAt: string; vipQuotaLimit: number }> {
  const code = codeRaw.trim().toUpperCase();
  if (!code) {
    throw new Error('Código VIP/Demo obrigatório.');
  }
  const token = await auth.currentUser?.getIdToken();
  if (!token) {
    throw new Error('Sessão expirada. Inicie sessão novamente.');
  }

  try {
    const resp = await fetch('/api/billing/redeem-vip', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify({ code }),
    });

    const data = (await resp.json()) as {
      success?: boolean;
      code?: string;
      expiresAt?: string;
      maxQuota?: number;
      error?: string;
    };

    if (!resp.ok || !data.success || !data.code || !data.expiresAt || typeof data.maxQuota !== 'number') {
      throw new Error(data.error || 'Erro ao resgatar chave VIP.');
    }

    return {
      vipCode: data.code,
      vipExpiresAt: data.expiresAt,
      vipQuotaLimit: data.maxQuota,
    };
  } catch (err) {
    if (err instanceof Error) throw err;
    throw new Error('Erro ao resgatar chave VIP.');
  }
}

// --- Invoices ---
export async function listUserInvoices(userId: string): Promise<Invoice[]> {
  const path = `users/${userId}/invoices`;
  try {
    const q = query(
      collection(db, 'users', userId, 'invoices'),
      where('userId', '==', userId),
      orderBy('issueDate', 'desc'),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as Invoice);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserInvoice(userId: string, invoice: Invoice): Promise<void> {
  const path = `users/${userId}/invoices/${invoice.id}`;
  try {
    const safeIssueDate = normalizeEmailDateToIso(invoice.issueDate);
    const cleanInvoice = {
      id: invoice.id,
      userId,
      vendor: (invoice.vendor || 'Fornecedor').slice(0, 180),
      invoiceNumber: (invoice.invoiceNumber || invoice.id).slice(0, 80),
      issueDate: safeIssueDate,
      ...(invoice.dueDate ? { dueDate: normalizeEmailDateToIso(invoice.dueDate) } : {}),
      type: invoice.type,
      category: (invoice.category || 'Geral').slice(0, 80),
      currency: invoice.currency,
      subtotal: Number(invoice.subtotal) || 0,
      taxRate: Number(invoice.taxRate) || 0,
      taxAmount: Number(invoice.taxAmount) || 0,
      totalAmount: Number(invoice.totalAmount) || 0,
      eurEquivalent: Number(invoice.eurEquivalent) || 0,
      sha256Hash: invoice.sha256Hash,
      status: invoice.status,
      source: invoice.source,
      ...(invoice.itemsSummary ? { itemsSummary: invoice.itemsSummary.slice(0, 2000) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    await setDoc(doc(db, 'users', userId, 'invoices', invoice.id), cleanInvoice);
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserInvoiceStatus(
  userId: string,
  invoiceId: string,
  status: Invoice['status'],
): Promise<void> {
  const path = `users/${userId}/invoices/${invoiceId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'invoices', invoiceId), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserInvoice(userId: string, invoiceId: string): Promise<void> {
  const path = `users/${userId}/invoices/${invoiceId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'invoices', invoiceId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Inventory ---
export async function listUserInventory(userId: string): Promise<InventoryItem[]> {
  const path = `users/${userId}/inventory`;
  try {
    const q = query(collection(db, 'users', userId, 'inventory'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as InventoryItem);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserInventoryItem(userId: string, item: InventoryItem): Promise<void> {
  const path = `users/${userId}/inventory/${item.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'inventory', item.id), {
      id: item.id,
      userId,
      sku: item.sku.slice(0, 64),
      name: item.name.slice(0, 160),
      category: item.category.slice(0, 80),
      quantity: Number(item.quantity),
      minStock: Number(item.minStock),
      unitCost: Number(item.unitCost),
      currency: item.currency,
      ...(item.expiryDate ? { expiryDate: item.expiryDate.slice(0, 10) } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateUserInventoryQuantity(
  userId: string,
  itemId: string,
  quantity: number,
): Promise<void> {
  const path = `users/${userId}/inventory/${itemId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'inventory', itemId), {
      quantity: Math.max(0, Number(quantity)),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteUserInventoryItem(userId: string, itemId: string): Promise<void> {
  const path = `users/${userId}/inventory/${itemId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'inventory', itemId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Bank Transactions ---
export async function listUserBankTransactions(userId: string): Promise<BankTransaction[]> {
  const path = `users/${userId}/bankTransactions`;
  try {
    const q = query(collection(db, 'users', userId, 'bankTransactions'), where('userId', '==', userId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as BankTransaction);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveUserBankTransaction(userId: string, tx: BankTransaction): Promise<void> {
  const path = `users/${userId}/bankTransactions/${tx.id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'bankTransactions', tx.id), {
      id: tx.id,
      userId,
      date: tx.date,
      description: tx.description.slice(0, 240),
      amount: Number(tx.amount),
      currency: tx.currency,
      reconciled: Boolean(tx.reconciled),
      ...(tx.matchedInvoiceId ? { matchedInvoiceId: tx.matchedInvoiceId } : {}),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateBankTransactionMatch(
  userId: string,
  txId: string,
  reconciled: boolean,
  matchedInvoiceId?: string,
): Promise<void> {
  const path = `users/${userId}/bankTransactions/${txId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'bankTransactions', txId), {
      reconciled,
      matchedInvoiceId: matchedInvoiceId || '',
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Accountant Read-Only Shares ---
export async function createAccountantShare(share: AccountantShare): Promise<void> {
  const path = `accountantShares/${share.id}`;
  const expiresAtIso =
    share.expiresAt || new Date(Date.now() + 30 * 86400000).toISOString();
  const expiresAtTs = Timestamp.fromDate(new Date(expiresAtIso));
  try {
    await setDoc(doc(db, 'accountantShares', share.id), {
      id: share.id,
      ownerId: share.ownerId,
      ownerLabel: share.ownerLabel.slice(0, 120),
      ...(share.accountantEmail ? { accountantEmail: share.accountantEmail.slice(0, 254) } : {}),
      active: share.active,
      expiresAt: expiresAtIso,
      expiresAtTs,
      ledgerJson: share.ledgerJson,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listOwnerAccountantShares(ownerId: string): Promise<AccountantShare[]> {
  const path = 'accountantShares';
  try {
    const q = query(collection(db, 'accountantShares'), where('ownerId', '==', ownerId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AccountantShare);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function getAccountantShareByToken(shareToken: string): Promise<AccountantShare | null> {
  const path = `accountantShares/${shareToken}`;
  try {
    const snap = await getDoc(doc(db, 'accountantShares', shareToken));
    return snap.exists() ? (snap.data() as AccountantShare) : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function revokeAccountantShare(shareToken: string): Promise<void> {
  const path = `accountantShares/${shareToken}`;
  try {
    await deleteDoc(doc(db, 'accountantShares', shareToken));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Admin Metadata & VIP Keys ---
export async function listAllUsersMetadata(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const snap = await getDocs(collection(db, 'users'));
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function adminUpdateUserPlan(
  uid: string,
  plan: PlanId,
  stripeStatus: UserProfile['stripeStatus'],
): Promise<void> {
  const path = `users/${uid}`;
  try {
    await updateDoc(doc(db, 'users', uid), {
      plan,
      stripeStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function listAllVipKeys(): Promise<VipKey[]> {
  const path = 'vipKeys';
  try {
    const snap = await getDocs(collection(db, 'vipKeys'));
    return snap.docs.map((d) => d.data() as VipKey);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createVipKeyDoc(vipKey: VipKey): Promise<void> {
  const path = `vipKeys/${vipKey.code}`;
  try {
    await setDoc(doc(db, 'vipKeys', vipKey.code), {
      ...vipKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function toggleVipKeyDoc(code: string, active: boolean): Promise<void> {
  const path = `vipKeys/${code}`;
  try {
    await updateDoc(doc(db, 'vipKeys', code), {
      active,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function writeAuditLog(
  userId: string,
  action: string,
  plan: PlanId,
  metadataSummary: string,
): Promise<void> {
  const id = `log-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
  const path = `auditLogs/${id}`;
  try {
    await setDoc(doc(db, 'auditLogs', id), {
      id,
      userId,
      action: action.slice(0, 80),
      plan,
      metadataSummary: metadataSummary.slice(0, 240),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function listAuditLogsAdmin(): Promise<AuditLog[]> {
  const path = 'auditLogs';
  try {
    const q = query(collection(db, 'auditLogs'), orderBy('createdAt', 'desc'));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as AuditLog);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export interface AccountDeletionDeps {
  deleteCollectionDocs: (collectionPath: string) => Promise<number>;
  deleteOwnedQueryDocs: (collectionName: 'accountantShares' | 'auditLogs', field: string, uid: string) => Promise<number>;
  deleteStoragePrefix: (prefix: string) => Promise<number>;
  revokeAndClearOAuth: () => Promise<void>;
  clearLocalSession: () => void;
  deleteUserProfileDoc: (uid: string) => Promise<void>;
  deleteAuthUser: () => Promise<void>;
}

export interface AccountDeletionSummary {
  deletedSubcollectionDocs: number;
  deletedShares: number;
  deletedAuditLogs: number;
  deletedStorageFiles: number;
  oauthCleared: boolean;
  localSessionCleared: boolean;
  profileDeleted: boolean;
  authUserDeleted: boolean;
}

export async function executeFullUserDataDeletion(
  uid: string,
  deps: AccountDeletionDeps,
): Promise<AccountDeletionSummary> {
  let deletedSubcollectionDocs = 0;
  for (const sub of ['invoices', 'inventory', 'bankTransactions'] as const) {
    deletedSubcollectionDocs += await deps.deleteCollectionDocs(`users/${uid}/${sub}`);
  }
  const deletedShares = await deps.deleteOwnedQueryDocs('accountantShares', 'ownerId', uid);
  const deletedAuditLogs = await deps.deleteOwnedQueryDocs('auditLogs', 'userId', uid);
  const deletedStorageFiles = await deps.deleteStoragePrefix(`users/${uid}/invoices`);

  await deps.revokeAndClearOAuth();
  deps.clearLocalSession();
  await deps.deleteUserProfileDoc(uid);
  await deps.deleteAuthUser();

  return {
    deletedSubcollectionDocs,
    deletedShares,
    deletedAuditLogs,
    deletedStorageFiles,
    oauthCleared: true,
    localSessionCleared: true,
    profileDeleted: true,
    authUserDeleted: true,
  };
}

// --- GDPR Permanent Account & Data Deletion ---
export async function permanentlyDeleteUserAccountAndData(
  user: User,
): Promise<AccountDeletionSummary> {
  const uid = user.uid;
  return executeFullUserDataDeletion(uid, {
    async deleteCollectionDocs(colPath) {
      const segments = colPath.split('/') as [string, string, string];
      const snap = await getDocs(collection(db, segments[0], segments[1], segments[2]));
      if (snap.empty) return 0;
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      return snap.size;
    },
    async deleteOwnedQueryDocs(collectionName, field, ownerUid) {
      const snap = await getDocs(query(collection(db, collectionName), where(field, '==', ownerUid)));
      if (snap.empty) return 0;
      const batch = writeBatch(db);
      snap.docs.forEach((d) => batch.delete(d.ref));
      await batch.commit();
      return snap.size;
    },
    async deleteStoragePrefix(prefix) {
      try {
        const folderRef = ref(storage, prefix);
        const list = await listAll(folderRef);
        await Promise.all(list.items.map((itemRef) => deleteObject(itemRef)));
        return list.items.length;
      } catch {
        // Bucket might not be provisioned or prefix may be empty
        return 0;
      }
    },
    async revokeAndClearOAuth() {
      const gmailToken = cachedGmailAccessToken;
      clearCachedGmailAccessToken();
      clearCachedOutlookAccessToken();
      if (gmailToken) {
        try {
          await fetch(`https://oauth2.googleapis.com/revoke?token=${encodeURIComponent(gmailToken)}`, {
            method: 'POST',
          });
        } catch {
          // Best-effort revocation
        }
      }
    },
    clearLocalSession() {
      try {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.clear();
        }
      } catch {
        // Ignore storage unavailable
      }
    },
    async deleteUserProfileDoc(ownerUid) {
      await deleteDoc(doc(db, 'users', ownerUid));
    },
    async deleteAuthUser() {
      await deleteUser(user);
    },
  });
}
