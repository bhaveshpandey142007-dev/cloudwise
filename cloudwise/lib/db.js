import pg from 'pg';
import { randomBytes } from 'node:crypto';

let pool;
let ready;

async function db() {
  if (!process.env.DATABASE_URL) throw new Error('DATABASE_URL is not set');
  pool ??= new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 3 });
  ready ??= pool.query(`CREATE TABLE IF NOT EXISTS scenarios (
    id text PRIMARY KEY, name text NOT NULL, workload jsonb NOT NULL,
    created_at timestamptz NOT NULL DEFAULT now())`).catch((e) => { ready = null; throw e; });
  await ready;
  return pool;
}

export async function saveScenario(name, workload) {
  const id = randomBytes(6).toString('hex');
  await (await db()).query('INSERT INTO scenarios (id, name, workload) VALUES ($1, $2, $3)', [id, name, JSON.stringify(workload)]);
  return id;
}

export async function getScenario(id) {
  const res = await (await db()).query('SELECT id, name, workload FROM scenarios WHERE id = $1', [id]);
  return res.rows[0] ?? null;
}

export async function listScenarios() {
  const res = await (await db()).query('SELECT id, name FROM scenarios ORDER BY created_at DESC LIMIT 100');
  return res.rows;
}
