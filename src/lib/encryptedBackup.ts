export interface EncryptedBackupEnvelope {
  app: 'keepmoving.co.in';
  encrypted: true;
  schemaVersion: 1;
  alg: 'AES-GCM';
  kdf: 'PBKDF2-SHA256';
  iterations: number;
  salt: string; // base64
  iv: string; // base64
  ciphertext: string; // base64
  exportedAt: string;
}

const DEFAULT_ITERATIONS = 120_000;

function bytesToBase64(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

function base64ToBytes(b64: string): Uint8Array {
  const binary = atob(b64);
  const out = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    out[i] = binary.charCodeAt(i);
  }
  return out;
}

async function deriveAesKey(
  passphrase: string,
  salt: Uint8Array,
  iterations: number,
  usage: KeyUsage[],
): Promise<CryptoKey> {
  const enc = new TextEncoder();
  const baseKey = await globalThis.crypto.subtle.importKey(
    'raw',
    enc.encode(passphrase),
    'PBKDF2',
    false,
    ['deriveKey'],
  );
  return globalThis.crypto.subtle.deriveKey(
    {
      name: 'PBKDF2',
      salt: salt as BufferSource,
      iterations,
      hash: 'SHA-256',
    },
    baseKey,
    { name: 'AES-GCM', length: 256 },
    false,
    usage,
  );
}

export function isEncryptedBackup(rawJson: string): boolean {
  try {
    const parsed = JSON.parse(rawJson) as Record<string, unknown>;
    return Boolean(
      parsed &&
        typeof parsed === 'object' &&
        parsed.encrypted === true &&
        parsed.alg === 'AES-GCM' &&
        typeof parsed.ciphertext === 'string' &&
        typeof parsed.salt === 'string' &&
        typeof parsed.iv === 'string',
    );
  } catch {
    return false;
  }
}

export async function encryptBackup(
  plainJson: string,
  passphrase: string,
): Promise<{ ok: true; data: string } | { ok: false; error: string }> {
  if (!globalThis.crypto?.subtle) {
    return { ok: false, error: 'Browser WebCrypto API is unavailable in this context.' };
  }
  if (!passphrase || passphrase.length < 6) {
    return { ok: false, error: 'Passphrase must be at least 6 characters.' };
  }
  try {
    const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
    const iv = globalThis.crypto.getRandomValues(new Uint8Array(12));
    const key = await deriveAesKey(passphrase, salt, DEFAULT_ITERATIONS, ['encrypt']);
    const encoded = new TextEncoder().encode(plainJson);
    const cipherBuf = await globalThis.crypto.subtle.encrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      encoded,
    );
    const envelope: EncryptedBackupEnvelope = {
      app: 'keepmoving.co.in',
      encrypted: true,
      schemaVersion: 1,
      alg: 'AES-GCM',
      kdf: 'PBKDF2-SHA256',
      iterations: DEFAULT_ITERATIONS,
      salt: bytesToBase64(salt),
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(cipherBuf)),
      exportedAt: new Date().toISOString(),
    };
    return { ok: true, data: JSON.stringify(envelope, null, 2) };
  } catch {
    return { ok: false, error: 'Failed to encrypt backup locally.' };
  }
}

export async function decryptBackup(
  rawJson: string,
  passphrase: string,
): Promise<{ ok: true; plainJson: string } | { ok: false; error: string }> {
  if (!globalThis.crypto?.subtle) {
    return { ok: false, error: 'Browser WebCrypto API is unavailable in this context.' };
  }
  if (!passphrase) {
    return { ok: false, error: 'Enter the passphrase to unlock this backup.' };
  }
  let parsed: EncryptedBackupEnvelope;
  try {
    parsed = JSON.parse(rawJson) as EncryptedBackupEnvelope;
  } catch {
    return { ok: false, error: 'Encrypted backup file is not valid JSON.' };
  }
  if (!isEncryptedBackup(rawJson)) {
    return { ok: false, error: 'File is not a recognized KeepMoving encrypted backup.' };
  }
  try {
    const salt = base64ToBytes(parsed.salt);
    const iv = base64ToBytes(parsed.iv);
    const ciphertext = base64ToBytes(parsed.ciphertext);
    const iterations =
      typeof parsed.iterations === 'number' && parsed.iterations >= 10_000 && parsed.iterations <= 500_000
        ? parsed.iterations
        : DEFAULT_ITERATIONS;
    const key = await deriveAesKey(passphrase, salt, iterations, ['decrypt']);
    const plainBuf = await globalThis.crypto.subtle.decrypt(
      { name: 'AES-GCM', iv: iv as BufferSource },
      key,
      ciphertext as BufferSource,
    );
    return { ok: true, plainJson: new TextDecoder().decode(plainBuf) };
  } catch {
    return { ok: false, error: 'Incorrect passphrase or corrupted encrypted backup.' };
  }
}
