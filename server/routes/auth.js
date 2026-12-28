import { fail, v, hashPassword, verifyPassword, newToken, tokenHash, rateLimit } from '../lib.js';

const SESSION_DAYS = 14;

async function startSession(q, ctx, userId) {
  const token = newToken();
  await q('delete from zestrun.sessions where expires_at < now()');
  await q('insert into zestrun.sessions (token_hash, user_id, expires_at) values ($1,$2, now() + make_interval(days => $3))',
    [tokenHash(token), userId, SESSION_DAYS]);
  ctx.setCookie(token, SESSION_DAYS * 86400);
}

const profile = async (q, id) => {
  const [u] = await q('select id, name, email, role, phone, created_at from zestrun.users where id = $1', [id]);
  return { user: { id: u.id, name: u.name, email: u.email, role: u.role, phone: u.phone, createdAt: u.created_at, isAdmin: u.role === 'admin' } };
};

export default [
  ['POST', '/signup', async (ctx) => {
    const { db, body } = ctx;
    await rateLimit(db, `signup:${ctx.ip}`, 10, 3600);
    const name = v.str(body.name, 'Your name', { min: 2, max: 60 });
    const email = v.email(body.email);
    const role = v.oneOf(body.role || 'customer', ['customer', 'partner'], 'Account type');
    const hash = await hashPassword(v.password(body.password));
    const [user] = await db.query(
      'insert into zestrun.users (name, email, password_hash, role) values ($1,$2,$3,$4) on conflict (email) do nothing returning id',
      [name, email, hash, role]);
    if (!user) fail(409, 'An account with this email already exists. Sign in instead.');
    await startSession(db.query, ctx, user.id);
    return profile(db.query, user.id);
  }, { public: true }],

  ['POST', '/signin', async (ctx) => {
    const { db, body } = ctx;
    const email = v.email(body.email);
    await rateLimit(db, `signin:${ctx.ip}:${email}`, 8, 900);
    await rateLimit(db, `signin-ip:${ctx.ip}`, 60, 900);
    const [user] = await db.query('select id, password_hash from zestrun.users where email = $1', [email]);
    // Verify against a throwaway hash when the account is unknown, so timing does not reveal it.
    const ok = await verifyPassword(String(body.password || ''), user?.password_hash || 'scrypt$AAAA$AAAA');
    if (!user || !ok) fail(401, 'Email or password is not correct.');
    await startSession(db.query, ctx, user.id);
    return profile(db.query, user.id);
  }, { public: true }],

  ['POST', '/signout', async (ctx) => {
    if (ctx.token) await ctx.db.query('delete from zestrun.sessions where token_hash = $1', [tokenHash(ctx.token)]);
    ctx.setCookie('', 0);
    return { ok: true };
  }, { public: true }],

  ['GET', '/me', async (ctx) => (ctx.me ? profile(ctx.db.query, ctx.me.id) : { user: null }), { public: true }],

  ['PATCH', '/me', async ({ db, me, body }) => {
    const name = v.str(body.name, 'Your name', { min: 2, max: 60 });
    const phone = body.phone ? v.phone(body.phone) : '';
    await db.query('update zestrun.users set name = $2, phone = $3 where id = $1', [me.id, name, phone]);
    return profile(db.query, me.id);
  }],

  ['POST', '/me/password', async (ctx) => {
    const { db, me, body, token } = ctx;
    await rateLimit(db, `password:${me.id}`, 8, 900);
    if (!(await verifyPassword(String(body.current || ''), me.password_hash))) fail(400, 'Your current password is not correct.');
    const hash = await hashPassword(v.password(body.next));
    await db.query('update zestrun.users set password_hash = $2 where id = $1', [me.id, hash]);
    await db.query('delete from zestrun.sessions where user_id = $1 and token_hash <> $2', [me.id, tokenHash(token)]);
    return { ok: true };
  }],
];
