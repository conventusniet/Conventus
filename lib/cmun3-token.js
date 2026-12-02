// Signed, expiring tokens for CMUN 3.0 email verification (server only). A token is
// base64url(JSON payload with `exp`) + "." + HMAC-SHA256 of that, keyed from REGISTRATION_SECRET.
// Built on Node's crypto rather than jsonwebtoken, whose dependency chain
// (jws > jwa > buffer-equal-constant-time) crashes on load in Node 26, where SlowBuffer was removed.
import crypto from 'crypto';

// A key of its own, so these tokens can never be confused with other uses of the secret.
const keyFor = (secret) => crypto.createHmac('sha256', secret).update('cmun3-token-v1').digest();
const mac = (body, secret) => crypto.createHmac('sha256', keyFor(secret)).update(body).digest('base64url');

export function signToken(payload, secret, ttlSeconds) {
  const body = Buffer.from(JSON.stringify({ ...payload, exp: Math.floor(Date.now() / 1000) + ttlSeconds })).toString('base64url');
  return `${body}.${mac(body, secret)}`;
}

// Returns the payload, or null if the token is malformed, altered or expired.
export function readToken(token, secret) {
  if (typeof token !== 'string' || token.length > 2048) return null;
  const parts = token.split('.');
  if (parts.length !== 2 || !parts[0] || !parts[1]) return null;
  const expected = Buffer.from(mac(parts[0], secret));
  const given = Buffer.from(parts[1]);
  if (expected.length !== given.length || !crypto.timingSafeEqual(expected, given)) return null;
  try {
    const payload = JSON.parse(Buffer.from(parts[0], 'base64url').toString('utf8'));
    if (!payload || typeof payload !== 'object' || typeof payload.exp !== 'number') return null;
    return payload.exp > Date.now() / 1000 ? payload : null;
  } catch {
    return null;
  }
}
