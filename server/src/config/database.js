import pg from "pg";

/**
 * Creates the shared connection pool. Neon requires TLS; that is set in the
 * DATABASE_URL itself (for example ?sslmode=require), so this module does not
 * hard-code SSL settings that would break local development.
 */
export function createPool(connectionString, { max = 5 } = {}) {
  const pool = new pg.Pool({
    connectionString,
    max,
    idleTimeoutMillis: 10_000,
    connectionTimeoutMillis: 5_000,
  });
  pool.on("error", () => {
    // An idle client error must not crash the process. Individual queries still
    // surface real failures to the request that made them.
  });
  return pool;
}
