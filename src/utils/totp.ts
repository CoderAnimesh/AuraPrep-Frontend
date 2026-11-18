/**
 * RFC 6238 / RFC 4226 Time-Based One-Time Password (TOTP) utility.
 * Pure TypeScript implementation compatible with Google Authenticator,
 * Microsoft Authenticator, Authy, and standard 2FA authenticator apps.
 */

const BASE32_ALPHABET: string =
  (typeof import.meta !== 'undefined' && (import.meta as any).env?.VITE_BASE32_ALPHABET) ||
  'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567';

/**
 * Generate a random Base32 TOTP secret key
 */
export function generateTOTPSecret(length = 20): string {
  const bytes = new Uint8Array(length);
  if (typeof window !== 'undefined' && window.crypto && window.crypto.getRandomValues) {
    window.crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < length; i++) {
      bytes[i] = Math.floor(Math.random() * 256);
    }
  }

  let bits = '';
  for (let i = 0; i < bytes.length; i++) {
    bits += bytes[i].toString(2).padStart(8, '0');
  }

  let secret = '';
  for (let i = 0; i + 5 <= bits.length; i += 5) {
    const chunk = bits.substr(i, 5);
    secret += BASE32_ALPHABET[parseInt(chunk, 2)];
  }
  return secret;
}

/**
 * Decode Base32 string to Uint8Array
 */
export function base32ToUint8Array(base32: string): Uint8Array {
  let bits = '';
  const clean = base32.replace(/=+$/, '').toUpperCase().replace(/[^A-Z2-7]/g, '');
  for (let i = 0; i < clean.length; i++) {
    const val = BASE32_ALPHABET.indexOf(clean[i]);
    if (val === -1) continue;
    bits += val.toString(2).padStart(5, '0');
  }
  const bytes: number[] = [];
  for (let i = 0; i + 8 <= bits.length; i += 8) {
    bytes.push(parseInt(bits.substr(i, 8), 2));
  }
  return new Uint8Array(bytes);
}

/**
 * Pure SHA-1 implementation
 */
function sha1(message: Uint8Array): Uint8Array {
  function rotl(n: number, s: number) {
    return (n << s) | (n >>> (32 - s));
  }

  const msgLen = message.length;
  const bitLen = msgLen * 8;
  const words: number[] = [];
  for (let i = 0; i < msgLen; i++) {
    words[i >>> 2] |= (message[i] & 0xff) << (24 - (i % 4) * 8);
  }
  words[msgLen >>> 2] |= 0x80 << (24 - (msgLen % 4) * 8);
  const wordCount = (((msgLen + 8) >>> 6) + 1) * 16;
  for (let i = words.length; i < wordCount; i++) words[i] = 0;
  words[wordCount - 2] = Math.floor(bitLen / 0x100000000);
  words[wordCount - 1] = bitLen & 0xffffffff;

  let h0 = 0x67452301,
    h1 = 0xefcdab89,
    h2 = 0x98badcfe,
    h3 = 0x10325476,
    h4 = 0xc3d2e1f0;
  const w = new Uint32Array(80);

  for (let i = 0; i < wordCount; i += 16) {
    for (let t = 0; t < 16; t++) w[t] = words[i + t] >>> 0;
    for (let t = 16; t < 80; t++) w[t] = rotl(w[t - 3] ^ w[t - 8] ^ w[t - 14] ^ w[t - 16], 1) >>> 0;

    let a = h0,
      b = h1,
      c = h2,
      d = h3,
      e = h4;
    for (let t = 0; t < 80; t++) {
      let f = 0,
        k = 0;
      if (t < 20) {
        f = (b & c) | (~b & d);
        k = 0x5a827999;
      } else if (t < 40) {
        f = b ^ c ^ d;
        k = 0x6ed9eba1;
      } else if (t < 60) {
        f = (b & c) | (b & d) | (c & d);
        k = 0x8f1bbcdc;
      } else {
        f = b ^ c ^ d;
        k = 0xca62c1d6;
      }
      const temp = (rotl(a, 5) + f + e + k + w[t]) >>> 0;
      e = d;
      d = c;
      c = rotl(b, 30) >>> 0;
      b = a;
      a = temp;
    }
    h0 = (h0 + a) >>> 0;
    h1 = (h1 + b) >>> 0;
    h2 = (h2 + c) >>> 0;
    h3 = (h3 + d) >>> 0;
    h4 = (h4 + e) >>> 0;
  }

  const out = new Uint8Array(20);
  const hs = [h0, h1, h2, h3, h4];
  for (let i = 0; i < 5; i++) {
    out[i * 4] = (hs[i] >>> 24) & 0xff;
    out[i * 4 + 1] = (hs[i] >>> 16) & 0xff;
    out[i * 4 + 2] = (hs[i] >>> 8) & 0xff;
    out[i * 4 + 3] = hs[i] & 0xff;
  }
  return out;
}

/**
 * Pure HMAC-SHA1 calculation
 */
function hmacSha1(key: Uint8Array, message: Uint8Array): Uint8Array {
  const blockSize = 64;
  let keyBytes = key;
  if (keyBytes.length > blockSize) {
    keyBytes = sha1(keyBytes);
  }
  if (keyBytes.length < blockSize) {
    const padded = new Uint8Array(blockSize);
    padded.set(keyBytes);
    keyBytes = padded;
  }

  const oKeyPad = new Uint8Array(blockSize);
  const iKeyPad = new Uint8Array(blockSize);
  for (let i = 0; i < blockSize; i++) {
    oKeyPad[i] = keyBytes[i] ^ 0x5c;
    iKeyPad[i] = keyBytes[i] ^ 0x36;
  }

  const innerMsg = new Uint8Array(blockSize + message.length);
  innerMsg.set(iKeyPad, 0);
  innerMsg.set(message, blockSize);
  const innerHash = sha1(innerMsg);

  const outerMsg = new Uint8Array(blockSize + innerHash.length);
  outerMsg.set(oKeyPad, 0);
  outerMsg.set(innerHash, blockSize);
  return sha1(outerMsg);
}

/**
 * Generate a 6-digit TOTP code for a secret at a given timestamp
 */
export function generateTOTP(secret: string, timeStep = 30, digits = 6, time = Date.now()): string {
  const keyBytes = base32ToUint8Array(secret);
  const counter = Math.floor(time / 1000 / timeStep);
  const counterBytes = new Uint8Array(8);
  let c = BigInt(counter);
  for (let i = 7; i >= 0; i--) {
    counterBytes[i] = Number(c & 0xffn);
    c >>= 8n;
  }

  const hmac = hmacSha1(keyBytes, counterBytes);
  const offset = hmac[hmac.length - 1] & 0x0f;
  const binary =
    ((hmac[offset] & 0x7f) << 24) |
    ((hmac[offset + 1] & 0xff) << 16) |
    ((hmac[offset + 2] & 0xff) << 8) |
    (hmac[offset + 3] & 0xff);

  const otp = binary % Math.pow(10, digits);
  return otp.toString().padStart(digits, '0');
}

/**
 * Verify a 6-digit TOTP code with time drift window (default ±30s)
 */
export function verifyTOTP(token: string, secret: string, window = 1): boolean {
  if (!token || !secret) return false;
  const cleanToken = token.replace(/\s+/g, '');
  if (!/^\d{6}$/.test(cleanToken)) return false;

  const now = Date.now();
  for (let i = -window; i <= window; i++) {
    const expected = generateTOTP(secret, 30, 6, now + i * 30000);
    if (expected === cleanToken) return true;
  }
  return false;
}

/**
 * Get standard otpauth:// URL for authenticator apps
 */
export function getOtpAuthUrl(email: string, secret: string, issuer = 'AuraPrep'): string {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(email)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=6&period=30`;
}

/**
 * Local helper storage for TOTP metadata
 */
export function saveLocalTOTP(email: string, secret: string, enabled = true) {
  try {
    const key = `auraprep_totp_${email.toLowerCase().trim()}`;
    localStorage.setItem(key, JSON.stringify({ secret, enabled }));
  } catch (e) {
    console.error('Failed to save local TOTP:', e);
  }
}

export function getLocalTOTP(email: string): { secret: string; enabled: boolean } | null {
  try {
    const key = `auraprep_totp_${email.toLowerCase().trim()}`;
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}
