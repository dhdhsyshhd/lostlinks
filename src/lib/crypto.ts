import type { QrTokenPayload, SignedQrToken } from './types.ts';

/**
 * DEMO ONLY: Client-side HMAC-SHA256 secret constant.
 * In production, QR token signing and verification MUST move server-side
 * (reading LOSTLINK_QR_SECRET from environment variables) so clients cannot forge tokens.
 */
const DEMO_HMAC_SECRET = 'lostlink-hackathon-demo-hmac-secret-v1-move-server-side';

function toBase64Url(bytes: Uint8Array): string {
  let binary = '';
  for (let i = 0; i < bytes.length; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function fromBase64Url(str: string): Uint8Array {
  const padded = str.replace(/-/g, '+').replace(/_/g, '/') + '==='.slice((str.length + 3) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

async function getHmacKey(): Promise<CryptoKey> {
  const encoder = new TextEncoder();
  return globalThis.crypto.subtle.importKey(
    'raw',
    encoder.encode(DEMO_HMAC_SECRET),
    { name: 'HMAC', hash: 'SHA-256' },
    false,
    ['sign', 'verify']
  );
}

export function generateNonce(): string {
  const bytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  return Array.from(bytes, (b) => b.toString(16).padStart(2, '0')).join('');
}

export async function signQrPayload(payload: QrTokenPayload): Promise<SignedQrToken> {
  const encoder = new TextEncoder();
  const payloadJson = JSON.stringify(payload);
  const payloadB64 = toBase64Url(encoder.encode(payloadJson));
  const key = await getHmacKey();
  const signatureBuffer = await globalThis.crypto.subtle.sign('HMAC', key, encoder.encode(payloadB64));
  const signature = toBase64Url(new Uint8Array(signatureBuffer));
  const serialized = `LL1.${payloadB64}.${signature}`;
  return { payload, signature, serialized };
}

export async function verifyQrSerialized(
  serialized: string
): Promise<{ valid: true; payload: QrTokenPayload } | { valid: false; reason: string }> {
  const trimmed = serialized.trim();
  const parts = trimmed.split('.');
  if (parts.length !== 3 || parts[0] !== 'LL1') {
    return { valid: false, reason: 'Invalid token format. Expected LostLink LL1 signed token.' };
  }

  const [, payloadB64, sigB64] = parts;
  try {
    const encoder = new TextEncoder();
    const key = await getHmacKey();
    const sigBytes = fromBase64Url(sigB64);
    const sigCopy = new Uint8Array(sigBytes.length);
    sigCopy.set(sigBytes);
    const isAuthentic = await globalThis.crypto.subtle.verify(
      'HMAC',
      key,
      sigCopy,
      encoder.encode(payloadB64)
    );
    if (!isAuthentic) {
      return { valid: false, reason: 'Invalid HMAC-SHA256 signature. Token may have been tampered with.' };
    }

    const decodedBytes = fromBase64Url(payloadB64);
    const payload = JSON.parse(new TextDecoder().decode(decodedBytes)) as QrTokenPayload;
    if (!payload.itemId || !payload.claimId || !payload.nonce || !payload.expiresAt) {
      return { valid: false, reason: 'Token payload is missing required fields.' };
    }
    return { valid: true, payload };
  } catch {
    return { valid: false, reason: 'Malformed token payload or signature.' };
  }
}
