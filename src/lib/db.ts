import { Pool } from 'pg';

declare global {
  // eslint-disable-next-line no-var
  var __pgPool: Pool | undefined;
}

export function getPool(): Pool {
  if (!process.env.DATABASE_URL) {
    throw new Error('DATABASE_URL environment variable is not set.');
  }

  if (!global.__pgPool) {
    global.__pgPool = new Pool({
      connectionString: process.env.DATABASE_URL,
    });
  }

  return global.__pgPool;
}

let cacheTableReady = false;

export async function ensureAnalysisCacheTable(): Promise<void> {
  if (cacheTableReady) return;
  const pool = getPool();
  await pool.query(`
    CREATE TABLE IF NOT EXISTS cv_analysis_cache (
      file_hash VARCHAR(64) PRIMARY KEY,
      analysis_json JSONB NOT NULL,
      created_at TIMESTAMP DEFAULT NOW()
    )
  `);
  await pool.query(`
    CREATE INDEX IF NOT EXISTS idx_cv_analysis_cache_created_at
    ON cv_analysis_cache (created_at DESC)
  `);
  cacheTableReady = true;
}
