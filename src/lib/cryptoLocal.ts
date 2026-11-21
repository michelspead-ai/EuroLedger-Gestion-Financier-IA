import type { ByokAiProvider, ByokConfig } from '../types';

const STORAGE_KEY = 'euroledger_byok_enc_v1';
const CONFIG_STORAGE_KEY = 'euroledger_byok_cfg_enc_v1';
const SECRET_SALT = 'euroledger-eu-west1-session-salt';

const VALID_PROVIDERS: ByokAiProvider[] = ['gemini', 'openai', 'anthropic', 'custom'];

async function deriveSessionKey(): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await crypto.subtle.importKey(
    'raw',
    enc.encode(`${window.location.origin}:${SECRET_SALT}`),
    { name: 'PBKDF2' },
    false,
    ['deriveKey'],
  );
  return crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: enc.encode(SECRET_SALT),
      iterations: 10000,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    ['encrypt', 'decrypt'],
  );
}

async function encryptString(plain: string): Promise<string> {
  const key = await deriveSessionKey();
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const encoded = new TextEncoder().encode(plain);
  const cipher = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, key, encoded);
  return JSON.stringify({
    iv: Array.from(iv),
    data: Array.from(new Uint8Array(cipher)),
  });
}

async function decryptString(raw: string): Promise<string> {
  const parsed = JSON.parse(raw) as { iv: number[]; data: number[] };
  const key = await deriveSessionKey();
  const decrypted = await crypto.subtle.decrypt(
    { name: 'AES-GCM', iv: new Uint8Array(parsed.iv) },
    key,
    new Uint8Array(parsed.data),
  );
  return new TextDecoder().decode(decrypted);
}

export async function saveEncryptedByokKey(apiKey: string): Promise<void> {
  const trimmed = apiKey.trim();
  if (!trimmed) {
    sessionStorage.removeItem(STORAGE_KEY);
    return;
  }
  const encrypted = await encryptString(trimmed);
  sessionStorage.setItem(STORAGE_KEY, encrypted);
}

export async function loadEncryptedByokKey(): Promise<string> {
  const cfg = await loadEncryptedByokConfig();
  if (cfg.apiKey) return cfg.apiKey;
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return '';
  try {
    return await decryptString(raw);
  } catch {
    return '';
  }
}

export async function saveEncryptedByokConfig(config: ByokConfig): Promise<void> {
  const trimmedKey = config.apiKey.trim();
  if (!trimmedKey) {
    clearEncryptedByokKey();
    return;
  }
  const normalized: ByokConfig = {
    provider: VALID_PROVIDERS.includes(config.provider) ? config.provider : 'gemini',
    apiKey: trimmedKey,
    ...(config.model?.trim() ? { model: config.model.trim().slice(0, 120) } : {}),
    ...(config.endpoint?.trim() ? { endpoint: config.endpoint.trim().slice(0, 260) } : {}),
  };
  const encryptedConfig = await encryptString(JSON.stringify(normalized));
  const encryptedKey = await encryptString(trimmedKey);
  sessionStorage.setItem(CONFIG_STORAGE_KEY, encryptedConfig);
  sessionStorage.setItem(STORAGE_KEY, encryptedKey);
}

export async function loadEncryptedByokConfig(): Promise<ByokConfig> {
  const rawCfg = sessionStorage.getItem(CONFIG_STORAGE_KEY);
  if (rawCfg) {
    try {
      const parsed = JSON.parse(await decryptString(rawCfg)) as Partial<ByokConfig>;
      if (parsed && typeof parsed.apiKey === 'string' && parsed.apiKey.trim()) {
        return {
          provider: VALID_PROVIDERS.includes(parsed.provider as ByokAiProvider)
            ? (parsed.provider as ByokAiProvider)
            : 'gemini',
          apiKey: parsed.apiKey.trim(),
          model: typeof parsed.model === 'string' ? parsed.model.trim() : undefined,
          endpoint: typeof parsed.endpoint === 'string' ? parsed.endpoint.trim() : undefined,
        };
      }
    } catch {
      // fallback to legacy single-key storage
    }
  }
  const rawKey = sessionStorage.getItem(STORAGE_KEY);
  if (!rawKey) {
    return { provider: 'gemini', apiKey: '' };
  }
  try {
    const apiKey = (await decryptString(rawKey)).trim();
    return { provider: 'gemini', apiKey };
  } catch {
    return { provider: 'gemini', apiKey: '' };
  }
}

export function clearEncryptedByokKey(): void {
  sessionStorage.removeItem(STORAGE_KEY);
  sessionStorage.removeItem(CONFIG_STORAGE_KEY);
}

export async function computeSha256Hex(input: ArrayBuffer | string): Promise<string> {
  const buffer =
    typeof input === 'string' ? new TextEncoder().encode(input).buffer : input;
  const hashBuffer = await crypto.subtle.digest('SHA-256', buffer);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}
