'use strict';

const crypto = require('node:crypto');

const JWT_SECRET =
  process.env.JWT_SECRET ||
  'IkcuTiyatroTopluluguSecretKeyForJwtSigningMustBeVeryLongAndSecure2026';

/**
 * Hashes a plaintext password using scrypt with a random 16-byte salt.
 * @param {string} password
 * @returns {string} Stored hash in "salt:derivedHex" format.
 */
function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

/**
 * Verifies a plaintext password against a stored "salt:derivedHex" string.
 * @param {string} password
 * @param {string} stored
 * @returns {boolean}
 */
function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  try {
    const derived = crypto.scryptSync(String(password), salt, 64);
    const expected = Buffer.from(expectedHex, 'hex');
    if (derived.length !== expected.length) return false;
    return crypto.timingSafeEqual(derived, expected);
  } catch {
    return false;
  }
}

function encodeBase64Url(input) {
  const buf = Buffer.isBuffer(input) ? input : Buffer.from(String(input), 'utf8');
  return buf.toString('base64url');
}

function decodeBase64Url(str) {
  return Buffer.from(str, 'base64url').toString('utf8');
}

/**
 * Signs a JWT payload using HMAC-SHA256.
 * @param {Record<string, unknown>} payload
 * @returns {string}
 */
function signJwt(payload) {
  const header = { alg: 'HS256', typ: 'JWT' };
  const nowSec = Math.floor(Date.now() / 1000);
  const fullPayload = {
    iat: nowSec,
    ...payload,
  };
  const headerB64 = encodeBase64Url(JSON.stringify(header));
  const payloadB64 = encodeBase64Url(JSON.stringify(fullPayload));
  const signingInput = `${headerB64}.${payloadB64}`;
  const signature = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(signingInput)
    .digest('base64url');
  return `${signingInput}.${signature}`;
}

/**
 * Verifies an HMAC-SHA256 JWT and checks `exp` (in unix seconds).
 * Throws an Error with `code` ('INVALID_TOKEN' | 'TOKEN_EXPIRED') if invalid or expired.
 * @param {string} token
 * @returns {Record<string, unknown>}
 */
function verifyJwt(token) {
  if (!token || typeof token !== 'string') {
    const err = new Error('Geçersiz veya eksik token.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  const segments = token.split('.');
  if (segments.length !== 3) {
    const err = new Error('Token biçimi geçersiz.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  const [headerB64, payloadB64, sigB64] = segments;
  const signingInput = `${headerB64}.${payloadB64}`;
  const expectedSigB64 = crypto
    .createHmac('sha256', JWT_SECRET)
    .update(signingInput)
    .digest('base64url');

  const actualBuf = Buffer.from(sigB64, 'utf8');
  const expectedBuf = Buffer.from(expectedSigB64, 'utf8');
  if (
    actualBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(actualBuf, expectedBuf)
  ) {
    const err = new Error('Token imzası doğrulanamadı.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  let header;
  let payload;
  try {
    header = JSON.parse(decodeBase64Url(headerB64));
    payload = JSON.parse(decodeBase64Url(payloadB64));
  } catch {
    const err = new Error('Token içeriği çözümlenemedi.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  if (!header || header.alg !== 'HS256' || !payload || typeof payload !== 'object') {
    const err = new Error('Token başlığı veya yükü geçersiz.');
    err.code = 'INVALID_TOKEN';
    throw err;
  }

  const nowSec = Math.floor(Date.now() / 1000);
  if (typeof payload.exp !== 'number' || nowSec >= payload.exp) {
    const err = new Error('Token süresi dolmuş.');
    err.code = 'TOKEN_EXPIRED';
    throw err;
  }

  return payload;
}

/**
 * Signs a 24-hour AUTH_SESSION JWT for an authenticated user.
 * @param {{ id: number, email: string, role: string }} user
 * @returns {string}
 */
function signSessionJwt(user) {
  const nowSec = Math.floor(Date.now() / 1000);
  return signJwt({
    type: 'AUTH_SESSION',
    sub: String(user.id),
    email: user.email,
    role: user.role,
    exp: nowSec + 24 * 60 * 60,
  });
}

/**
 * Signs a 90-second ATTENDANCE_QR JWT for a member & rehearsal check-in.
 * @param {{ userId: number, rehearsalId: number }} params
 * @returns {string}
 */
function signQrJwt({ userId, rehearsalId }) {
  const nowSec = Math.floor(Date.now() / 1000);
  return signJwt({
    type: 'ATTENDANCE_QR',
    sub: String(userId),
    rehearsalId: Number(rehearsalId),
    nonce: crypto.randomUUID(),
    exp: nowSec + 90,
  });
}

module.exports = {
  JWT_SECRET,
  hashPassword,
  verifyPassword,
  signJwt,
  verifyJwt,
  signSessionJwt,
  signQrJwt,
};
