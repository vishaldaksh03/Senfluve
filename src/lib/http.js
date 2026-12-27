'use strict';

const MAX_BODY_BYTES = 1024 * 1024;

function parseCookies(req) {
  const header = req.headers.cookie || '';
  const cookies = {};
  if (!header) return cookies;
  for (const part of header.split(';')) {
    const idx = part.indexOf('=');
    if (idx === -1) continue;
    const key = part.slice(0, idx).trim();
    const value = part.slice(idx + 1).trim();
    if (!key) continue;
    try {
      cookies[key] = decodeURIComponent(value);
    } catch {
      cookies[key] = value;
    }
  }
  return cookies;
}

function serializeCookie(name, value, options = {}) {
  let cookie = `${name}=${encodeURIComponent(value)}`;
  cookie += `; Path=${options.path || '/'}`;
  if (options.maxAge !== undefined) cookie += `; Max-Age=${Math.floor(options.maxAge)}`;
  if (options.httpOnly !== false) cookie += '; HttpOnly';
  cookie += `; SameSite=${options.sameSite || 'Lax'}`;
  if (options.secure) cookie += '; Secure';
  return cookie;
}

function readRawBody(req) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let total = 0;
    req.on('data', (chunk) => {
      total += chunk.length;
      if (total > MAX_BODY_BYTES) {
        reject(Object.assign(new Error('Request body is too large.'), { statusCode: 413 }));
        req.destroy();
        return;
      }
      chunks.push(chunk);
    });
    req.on('end', () => resolve(Buffer.concat(chunks).toString('utf8')));
    req.on('error', reject);
  });
}

async function parseBody(req) {
  const contentType = (req.headers['content-type'] || '').toLowerCase();
  const raw = await readRawBody(req);
  if (!raw) return { fields: {}, raw: '' };
  if (contentType.includes('application/json')) {
    try {
      const parsed = JSON.parse(raw);
      return { fields: parsed && typeof parsed === 'object' ? parsed : {}, raw };
    } catch {
      throw Object.assign(new Error('Invalid JSON body.'), { statusCode: 400 });
    }
  }
  const params = new URLSearchParams(raw);
  const fields = {};
  for (const [key, value] of params.entries()) {
    if (key in fields) {
      fields[key] = Array.isArray(fields[key]) ? fields[key].concat(value) : [fields[key], value];
    } else {
      fields[key] = value;
    }
  }
  return { fields, raw };
}

function wantsJson(req) {
  return (
    (req.headers.accept || '').includes('application/json') ||
    (req.headers['content-type'] || '').includes('application/json') ||
    req.headers['x-requested-with'] === 'fetch'
  );
}

function sendJson(res, status, payload, headers = {}) {
  const body = JSON.stringify(payload);
  res.writeHead(status, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(body),
    'Cache-Control': 'no-store',
    ...headers,
  });
  res.end(body);
}

function sendHtml(res, status, html, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/html; charset=utf-8',
    'Content-Length': Buffer.byteLength(html),
    ...headers,
  });
  res.end(html);
}

function sendText(res, status, text, headers = {}) {
  res.writeHead(status, {
    'Content-Type': 'text/plain; charset=utf-8',
    'Content-Length': Buffer.byteLength(text),
    ...headers,
  });
  res.end(text);
}

function redirect(res, location, status = 303) {
  res.writeHead(status, { Location: location });
  res.end();
}

function appendCookies(res, cookies) {
  if (!cookies || !cookies.length) return;
  const existing = res.getHeader('Set-Cookie');
  const list = existing ? (Array.isArray(existing) ? existing : [existing]) : [];
  res.setHeader('Set-Cookie', list.concat(cookies));
}

module.exports = {
  parseCookies,
  serializeCookie,
  parseBody,
  wantsJson,
  sendJson,
  sendHtml,
  sendText,
  redirect,
  appendCookies,
};
