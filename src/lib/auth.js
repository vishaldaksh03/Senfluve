'use strict';

const crypto = require('node:crypto');
const { get, run } = require('./db');
const { nowIso } = require('./util');
const { parseCookies, serializeCookie, appendCookies } = require('./http');

const SESSION_COOKIE = 'senfluve_session';
const SESSION_DAYS = 7;

function hashPassword(password) {
  const salt = crypto.randomBytes(16).toString('hex');
  const hash = crypto.scryptSync(String(password), salt, 64).toString('hex');
  return `scrypt$${salt}$${hash}`;
}

function verifyPassword(password, stored) {
  if (!stored || typeof stored !== 'string') return false;
  const parts = stored.split('$');
  if (parts.length !== 3 || parts[0] !== 'scrypt') return false;
  const [, salt, hashHex] = parts;
  const expected = Buffer.from(hashHex, 'hex');
  const actual = crypto.scryptSync(String(password), salt, 64);
  return expected.length === actual.length && crypto.timingSafeEqual(expected, actual);
}

function createSession(userId) {
  const token = crypto.randomBytes(32).toString('hex');
  const expiresAt = Date.now() + SESSION_DAYS * 24 * 60 * 60 * 1000;
  run('INSERT INTO sessions (token, user_id, expires_at, created_at) VALUES (?, ?, ?, ?)', [
    token,
    userId,
    expiresAt,
    nowIso(),
  ]);
  return { token, expiresAt };
}

function getSessionUser(req) {
  const cookies = parseCookies(req);
  const token = cookies[SESSION_COOKIE];
  if (!token) return null;
  const row = get(
    `SELECT u.id, u.name, u.email, u.phone, u.role, u.created_at, s.expires_at
       FROM sessions s JOIN users u ON u.id = s.user_id
      WHERE s.token = ?`,
    [token]
  );
  if (!row) return null;
  if (row.expires_at < Date.now()) {
    run('DELETE FROM sessions WHERE token = ?', [token]);
    return null;
  }
  return row;
}

function setSessionCookie(res, token, expiresAt) {
  const maxAge = Math.max(0, Math.floor((expiresAt - Date.now()) / 1000));
  appendCookies(res, [
    serializeCookie(SESSION_COOKIE, token, {
      httpOnly: true,
      maxAge,
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    }),
  ]);
}

function clearSessionCookie(res) {
  appendCookies(res, [
    serializeCookie(SESSION_COOKIE, '', {
      httpOnly: true,
      maxAge: 0,
      sameSite: 'Lax',
      secure: process.env.NODE_ENV === 'production',
    }),
  ]);
}

function login(req, res, email, password) {
  const user = get('SELECT * FROM users WHERE email = ? COLLATE NOCASE', [String(email || '').trim()]);
  if (!user || !verifyPassword(password, user.password_hash)) return null;
  const { token, expiresAt } = createSession(user.id);
  setSessionCookie(res, token, expiresAt);
  return publicUser(user);
}

function logout(req, res) {
  const cookies = parseCookies(req);
  if (cookies[SESSION_COOKIE]) run('DELETE FROM sessions WHERE token = ?', [cookies[SESSION_COOKIE]]);
  clearSessionCookie(res);
}

function publicUser(user) {
  if (!user) return null;
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    phone: user.phone || '',
    role: user.role,
    created_at: user.created_at,
  };
}

function requireAdmin(req, res) {
  const user = getSessionUser(req);
  if (!user || user.role !== 'admin') {
    return null;
  }
  return user;
}

module.exports = {
  hashPassword,
  verifyPassword,
  createSession,
  getSessionUser,
  setSessionCookie,
  clearSessionCookie,
  login,
  logout,
  publicUser,
  requireAdmin,
  SESSION_COOKIE,
};
