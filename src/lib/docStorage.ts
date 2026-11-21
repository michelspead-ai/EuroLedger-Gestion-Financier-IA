export interface StoredInvoiceAttachment {
  invoiceId: string;
  filename: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
  savedAt: string;
}

const DB_NAME = 'euroledger_docs_v1';
const DB_VERSION = 1;
const STORE_NAME = 'attachments';

const memoryFallbackStore = new Map<string, StoredInvoiceAttachment>();

function hasIndexedDb(): boolean {
  return typeof indexedDB !== 'undefined';
}

function openAttachmentsDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    if (!hasIndexedDb()) {
      reject(new Error('IndexedDB unavailable'));
      return;
    }
    const request = indexedDB.open(DB_NAME, DB_VERSION);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: 'invoiceId' });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error || new Error('Failed to open IndexedDB'));
  });
}

export async function saveInvoiceAttachment(attachment: StoredInvoiceAttachment): Promise<void> {
  if (!attachment.invoiceId || !attachment.dataUrl) return;
  memoryFallbackStore.set(attachment.invoiceId, attachment);
  if (!hasIndexedDb()) return;
  try {
    const db = await openAttachmentsDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.put(attachment);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        reject(tx.error || new Error('Failed to store attachment'));
      };
    });
  } catch {
    // Keep memory fallback silently if IndexedDB quota or private-mode restriction occurs
  }
}

export async function getInvoiceAttachment(
  invoiceId: string
): Promise<StoredInvoiceAttachment | null> {
  if (!invoiceId) return null;
  if (!hasIndexedDb()) {
    return memoryFallbackStore.get(invoiceId) || null;
  }
  try {
    const db = await openAttachmentsDb();
    return await new Promise<StoredInvoiceAttachment | null>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.get(invoiceId);
      req.onsuccess = () => {
        db.close();
        resolve((req.result as StoredInvoiceAttachment | undefined) || memoryFallbackStore.get(invoiceId) || null);
      };
      req.onerror = () => {
        db.close();
        resolve(memoryFallbackStore.get(invoiceId) || null);
      };
    });
  } catch {
    return memoryFallbackStore.get(invoiceId) || null;
  }
}

export async function deleteInvoiceAttachment(invoiceId: string): Promise<void> {
  if (!invoiceId) return;
  memoryFallbackStore.delete(invoiceId);
  if (!hasIndexedDb()) return;
  try {
    const db = await openAttachmentsDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.delete(invoiceId);
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore storage delete error
  }
}

export async function clearAllInvoiceAttachments(): Promise<void> {
  memoryFallbackStore.clear();
  if (!hasIndexedDb()) return;
  try {
    const db = await openAttachmentsDb();
    await new Promise<void>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readwrite');
      const store = tx.objectStore(STORE_NAME);
      store.clear();
      tx.oncomplete = () => {
        db.close();
        resolve();
      };
      tx.onerror = () => {
        db.close();
        resolve();
      };
    });
  } catch {
    // Ignore
  }
}

export async function listStoredAttachmentIds(): Promise<string[]> {
  if (!hasIndexedDb()) {
    return Array.from(memoryFallbackStore.keys());
  }
  try {
    const db = await openAttachmentsDb();
    return await new Promise<string[]>((resolve) => {
      const tx = db.transaction(STORE_NAME, 'readonly');
      const store = tx.objectStore(STORE_NAME);
      const req = store.getAllKeys();
      req.onsuccess = () => {
        db.close();
        const keys = Array.isArray(req.result) ? req.result.map((k) => String(k)) : [];
        const merged = new Set([...keys, ...memoryFallbackStore.keys()]);
        resolve(Array.from(merged));
      };
      req.onerror = () => {
        db.close();
        resolve(Array.from(memoryFallbackStore.keys()));
      };
    });
  } catch {
    return Array.from(memoryFallbackStore.keys());
  }
}
