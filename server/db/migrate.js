import { createHash } from "node:crypto";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import pg from "pg";

const migrationsDirectory = path.join(path.dirname(fileURLToPath(import.meta.url)), "migrations");

function checksumOf(sql) {
  return createHash("sha256").update(sql).digest("hex");
}

async function ensureMigrationTable(client) {
  await client.query(`
    CREATE TABLE IF NOT EXISTS schema_migrations (
      name       text        PRIMARY KEY,
      checksum   text        NOT NULL,
      applied_at timestamptz NOT NULL DEFAULT now()
    )
  `);
}

async function loadMigrations() {
  const files = (await readdir(migrationsDirectory)).filter((file) => file.endsWith(".sql")).sort();
  return Promise.all(
    files.map(async (name) => {
      const sql = await readFile(path.join(migrationsDirectory, name), "utf8");
      return { name, sql, checksum: checksumOf(sql) };
    }),
  );
}

/**
 * Applies pending migrations in filename order. Each migration runs in its own transaction.
 * An already-applied migration whose file has changed is a fatal error: applied history
 * must never be rewritten silently.
 */
export async function migrate(connectionString, { log = console.log } = {}) {
  if (!connectionString) {
    throw new Error("DATABASE_URL is required to run migrations.");
  }
  const client = new pg.Client({ connectionString });
  await client.connect();
  try {
    await ensureMigrationTable(client);
    const applied = new Map(
      (await client.query("SELECT name, checksum FROM schema_migrations")).rows.map((row) => [
        row.name,
        row.checksum,
      ]),
    );

    for (const migration of await loadMigrations()) {
      if (applied.has(migration.name)) {
        if (applied.get(migration.name) !== migration.checksum) {
          throw new Error(`Migration ${migration.name} was modified after it was applied.`);
        }
        continue;
      }
      await client.query("BEGIN");
      try {
        await client.query(migration.sql);
        await client.query("INSERT INTO schema_migrations (name, checksum) VALUES ($1, $2)", [
          migration.name,
          migration.checksum,
        ]);
        await client.query("COMMIT");
        log(`Applied migration ${migration.name}`);
      } catch (error) {
        await client.query("ROLLBACK");
        throw new Error(`Migration ${migration.name} failed and was rolled back: ${error.message}`, { cause: error });
      }
    }
  } finally {
    await client.end();
  }
}

if (process.argv[1] && fileURLToPath(import.meta.url) === path.resolve(process.argv[1])) {
  migrate(process.env.DATABASE_URL).catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
