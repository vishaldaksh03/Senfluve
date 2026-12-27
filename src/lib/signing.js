'use strict';

const crypto = require('node:crypto');
const { getSetting, setSetting } = require('./db');

let cachedSecret;

function getSecret() {
  if (process.env.APP_SECRET) return process.env.APP_SECRET;
  if (cachedSecret) return cachedSecret;
  let secret = getSetting('app_secret', '');
  if (!secret) {
    secret = crypto.randomBytes(32).toString('hex');
    setSetting('app_secret', secret);
  }
  cachedSecret = secret;
  return secret;
}

function sign(value) {
  const payload = Buffer.from(String(value), 'utf8').toString('base64url');
  const sig = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function unsign(signed) {
  if (!signed || typeof signed !== 'string') return null;
  const idx = signed.lastIndexOf('.');
  if (idx <= 0) return null;
  const payload = signed.slice(0, idx);
  const sig = signed.slice(idx + 1);
  const expected = crypto.createHmac('sha256', getSecret()).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    return Buffer.from(payload, 'base64url').toString('utf8');
  } catch {
    return null;
  }
}

function signJson(value) {
  return sign(JSON.stringify(value));
}

function unsignJson(signed) {
  const raw = unsign(signed);
  if (raw == null) return null;
  try {
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

module.exports = { sign, unsign, signJson, unsignJson };
