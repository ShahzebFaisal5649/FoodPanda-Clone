// Postgres access. DATABASE_URL in production; an embedded PGlite for local work and tests.
// The database is shared with other apps, so every query names the "zestrun" schema: a pooled
// connection cannot rely on a session search_path.
import { SCHEMA, SCHEMA_VERSION } from './schema.js';
import { seedCatalogue } from './seed.js';
import { bootstrapAdmin } from './lib.js';

async function connectPg(url) {
  const pg = (await import('pg')).default;
  const local = /@(localhost|127\.0\.0\.1)/.test(url);
  const pool = new pg.Pool({ connectionString: url, max: 3, ssl: local || /sslmode=/.test(url) ? undefined : { rejectUnauthorized: true } });
  const wrap = (c) => async (sql, params = []) => (await c.query(sql, params)).rows;
  return {
    query: wrap(pool),
    async tx(fn) {
      const client = await pool.connect();
      try {
        await client.query('begin');
        const out = await fn(wrap(client));
        await client.query('commit');
        return out;
      } catch (e) {
        await client.query('rollback');
        throw e;
      } finally {
        client.release();
      }
    },
    close: () => pool.end(),
  };
}

export async function connectPglite(dir) {
  // The name is built at run time so the production bundle never includes PGlite.
  const name = ['@electric-sql', 'pglite'].join('/');
  const { PGlite } = await import(name);
  const db = new PGlite(dir ? { dataDir: dir } : {});
  const wrap = (c) => async (sql, params = []) => (await c.query(sql, params)).rows;
  return { query: wrap(db), tx: (fn) => db.transaction((t) => fn(wrap(t))), close: () => db.close() };
}

// Safe to run on every cold start: the version check makes the usual case one query, and an
// advisory lock stops two instances creating tables at once.
export async function migrate(db) {
  const [found] = await db.query("select to_regclass('zestrun.meta') is not null as ok");
  let current = 0;
  if (found.ok) current = (await db.query('select version from zestrun.meta'))[0]?.version ?? 0;
  if (current < SCHEMA_VERSION) {
    await db.tx(async (q) => {
      await q('select pg_advisory_xact_lock(72700233)');
      await q('create schema if not exists zestrun');
      for (const statement of SCHEMA) await q(statement);
      await seedCatalogue(q);
      await q('insert into zestrun.meta (id, version) values (1, $1) on conflict (id) do update set version = excluded.version', [SCHEMA_VERSION]);
    });
  }
  await bootstrapAdmin(db);
  return db;
}

let shared;
export function getDb() {
  shared ??= (async () => {
    const url = process.env.DATABASE_URL || process.env.POSTGRES_URL;
    if (url) return migrate(await connectPg(url));
    if (process.env.VERCEL || process.env.NODE_ENV === 'production') return null;
    return migrate(await connectPglite(process.env.PGLITE_DIR));
  })().catch((e) => { shared = undefined; throw e; });
  return shared;
}
