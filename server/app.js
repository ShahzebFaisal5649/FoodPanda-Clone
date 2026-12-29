// A small router over plain request and response objects, shared by Vercel, local servers and tests.
import { getDb } from './db.js';
import { HttpError, tokenHash } from './lib.js';
import auth from './routes/auth.js';
import catalog from './routes/catalog.js';
import account from './routes/account.js';
import orders from './routes/orders.js';
import manage, { insightRoutes } from './routes/manage.js';
import groups from './routes/groups.js';
import support from './routes/support.js';
import rewards from './routes/rewards.js';

const routes = [auth, catalog, account, orders, manage, groups, support, rewards, insightRoutes].flat().map(([method, path, handler, opts = {}]) => ({
  method, handler, public: !!opts.public,
  keys: [...path.matchAll(/:(\w+)/g)].map((m) => m[1]),
  regex: new RegExp(`^${path.replace(/:\w+/g, '([^/]+)')}$`),
}));

const COOKIE = 'zr_session';
const readCookie = (header = '') => header.split(/;\s*/).find((c) => c.startsWith(`${COOKIE}=`))?.slice(COOKIE.length + 1) || '';

const reply = (status, data, headers = {}) => ({
  status, body: JSON.stringify(data),
  headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...headers },
});

export async function handle({ method, path, headers = {}, body = {}, ip = 'local' }, db) {
  const cookies = [];
  const secure = headers['x-forwarded-proto'] === 'https' ? '; Secure' : '';
  try {
    let route, match;
    for (const r of routes) {
      if (r.method === method && (match = r.regex.exec(path))) { route = r; break; }
    }
    if (!route) return reply(404, { error: 'Not found.' });
    // Cross-site forms cannot set this header, which blocks request forgery.
    if (method !== 'GET' && headers['x-requested-with'] !== 'zestrun') return reply(403, { error: 'Request blocked.' });

    db ??= await getDb();
    if (!db) return reply(503, { error: 'Zestrun is not available right now because its database is not connected.', code: 'no_database' });

    const token = readCookie(headers.cookie);
    let me = null;
    if (token) {
      [me = null] = await db.query(
        'select u.* from zestrun.sessions s join zestrun.users u on u.id = s.user_id where s.token_hash = $1 and s.expires_at > now()', [tokenHash(token)]);
    }
    if (!route.public && !me) return reply(401, { error: 'Sign in to continue.' });

    const params = Object.fromEntries(route.keys.map((k, i) => [k, match[i + 1]]));
    const out = await route.handler({
      db, me, token, ip, params,
      body: body && typeof body === 'object' ? body : {},
      setCookie: (value, maxAge) => cookies.push(`${COOKIE}=${value}; Path=/; HttpOnly; SameSite=Lax; Max-Age=${maxAge}${secure}`),
    });
    return reply(200, out, cookies.length ? { 'Set-Cookie': cookies.at(-1) } : {});
  } catch (e) {
    if (e instanceof HttpError) return reply(e.status, { error: e.message });
    console.error('API error:', e.message);
    return reply(500, { error: 'Something went wrong on our side. Please try again.' });
  }
}

// Node's request and response, as used by Vercel and the local servers.
export async function nodeHandler(req, res) {
  const url = new URL(req.url, 'http://x');
  const path = `/${(url.searchParams.get('path') ?? url.pathname.replace(/^\/api\/?/, '')).replace(/^\/|\/$/g, '')}`;
  let body = req.body;
  if (body === undefined && req.method !== 'GET') {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 200_000) { res.statusCode = 413; return res.end('{"error":"That request is too large."}'); }
      chunks.push(chunk);
    }
    body = Buffer.concat(chunks).toString();
  }
  if (typeof body === 'string') {
    try { body = body ? JSON.parse(body) : {}; } catch { body = {}; }
  }
  const forwarded = String(req.headers['x-real-ip'] || req.headers['x-forwarded-for'] || '').split(',')[0].trim();
  const out = await handle({ method: req.method, path, headers: req.headers, body, ip: forwarded || req.socket?.remoteAddress || 'local' });
  res.statusCode = out.status;
  for (const [k, value] of Object.entries(out.headers)) res.setHeader(k, value);
  res.end(out.body);
}
