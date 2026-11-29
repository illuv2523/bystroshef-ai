export type KeyPersistenceMode = 'session' | 'device_encrypted';

const SESSION_STORAGE_KEY = 'bystroshef_ak_session';
const LOCAL_STORAGE_ENC_KEY = 'bystroshef_ak_enc';
const IDB_NAME = 'bystroshef_vault_db';
const IDB_STORE = 'crypto_keys';
const IDB_MASTER_KEY_ID = 'master_aes_gcm';

interface EncryptedPayload {
  iv: string;
  ciphertext: string;
}

function isBrowser(): boolean {
  return typeof window !== 'undefined';
}

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

function openVaultDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = window.indexedDB.open(IDB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}

async function getOrCreateMasterKey(): Promise<CryptoKey> {
  const db = await openVaultDb();
  try {
    const existing = await new Promise<CryptoKey | undefined>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_MASTER_KEY_ID);
      req.onsuccess = () => resolve(req.result as CryptoKey | undefined);
      req.onerror = () => reject(req.error);
    });

    if (existing) {
      return existing;
    }

    const generated = await window.crypto.subtle.generateKey(
      { name: 'AES-GCM', length: 256 },
      false, // extractable: false — ключ нельзя извлечь из браузера в сыром виде
      ['encrypt', 'decrypt']
    );

    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      const store = tx.objectStore(IDB_STORE);
      const req = store.put(generated, IDB_MASTER_KEY_ID);
      req.onsuccess = () => resolve();
      req.onerror = () => reject(req.error);
    });

    return generated;
  } finally {
    db.close();
  }
}

async function getMasterKeyIfExists(): Promise<CryptoKey | null> {
  const db = await openVaultDb();
  try {
    const existing = await new Promise<CryptoKey | undefined>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const store = tx.objectStore(IDB_STORE);
      const req = store.get(IDB_MASTER_KEY_ID);
      req.onsuccess = () => resolve(req.result as CryptoKey | undefined);
      req.onerror = () => reject(req.error);
    });
    return existing ?? null;
  } finally {
    db.close();
  }
}

function deleteVaultDb(): Promise<void> {
  return new Promise((resolve) => {
    if (!isBrowser() || !window.indexedDB) {
      resolve();
      return;
    }
    const req = window.indexedDB.deleteDatabase(IDB_NAME);
    req.onsuccess = () => resolve();
    req.onerror = () => resolve();
    req.onblocked = () => resolve();
  });
}

export async function saveKeyToVault(
  apiKey: string,
  mode: KeyPersistenceMode
): Promise<void> {
  if (!isBrowser()) return;

  const trimmed = apiKey.trim();

  if (mode === 'session') {
    window.sessionStorage.setItem(SESSION_STORAGE_KEY, trimmed);
    window.localStorage.removeItem(LOCAL_STORAGE_ENC_KEY);
    await deleteVaultDb();
    return;
  }

  // device_encrypted: AES-GCM 256-bit (extractable: false in IndexedDB) + ciphertext in localStorage
  window.sessionStorage.setItem(SESSION_STORAGE_KEY, trimmed);

  if (window.crypto?.subtle && window.indexedDB) {
    const masterKey = await getOrCreateMasterKey();
    const iv = window.crypto.getRandomValues(new Uint8Array(12)); // 96-bit IV
    const encoded = new TextEncoder().encode(trimmed);
    const encrypted = await window.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv },
      masterKey,
      encoded
    );

    const payload: EncryptedPayload = {
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(encrypted)),
    };
    window.localStorage.setItem(LOCAL_STORAGE_ENC_KEY, JSON.stringify(payload));
  }
}

export async function loadKeyFromVault(): Promise<{
  key: string;
  persistence: KeyPersistenceMode;
} | null> {
  if (!isBrowser()) return null;

  const hasEncrypted = Boolean(window.localStorage.getItem(LOCAL_STORAGE_ENC_KEY));
  const sessionKey = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
  if (sessionKey) {
    return {
      key: sessionKey,
      persistence: hasEncrypted ? 'device_encrypted' : 'session',
    };
  }

  const rawEnc = window.localStorage.getItem(LOCAL_STORAGE_ENC_KEY);
  if (!rawEnc || !window.crypto?.subtle || !window.indexedDB) {
    return null;
  }

  try {
    const parsed = JSON.parse(rawEnc) as EncryptedPayload;
    const masterKey = await getMasterKeyIfExists();
    if (!masterKey) {
      window.localStorage.removeItem(LOCAL_STORAGE_ENC_KEY);
      return null;
    }

    const iv = base64ToBytes(parsed.iv);
    const ciphertext = base64ToBytes(parsed.ciphertext);
    const decryptedBuffer = await window.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      masterKey,
      ciphertext as BufferSource
    );
    const decryptedKey = new TextDecoder().decode(decryptedBuffer);
    if (decryptedKey) {
      window.sessionStorage.setItem(SESSION_STORAGE_KEY, decryptedKey);
      return { key: decryptedKey, persistence: 'device_encrypted' };
    }
  } catch {
    // Ключ повреждён или IndexedDB очищена — сбрасываем локальную запись
    window.localStorage.removeItem(LOCAL_STORAGE_ENC_KEY);
  }

  return null;
}

export async function forgetKeyFromVault(): Promise<void> {
  if (!isBrowser()) return;
  window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
  window.localStorage.removeItem(LOCAL_STORAGE_ENC_KEY);
  await deleteVaultDb();
}
