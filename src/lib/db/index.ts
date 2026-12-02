import { Pool, type QueryResult, type QueryResultRow } from "pg";
import path from "path";

export interface DbClient {
  query<T extends QueryResultRow = QueryResultRow>(
    text: string,
    params?: unknown[]
  ): Promise<{ rows: T[]; rowCount: number }>;
}

const globalForDb = globalThis as unknown as {
  __siberkasifPool?: Pool;
  __siberkasifPglite?: unknown;
  __siberkasifInitPromise?: Promise<void>;
};

function getDatabaseUrl(): string | undefined {
  return process.env.DATABASE_URL || process.env.POSTGRES_URL;
}

async function getRawClient(): Promise<DbClient> {
  const dbUrl = getDatabaseUrl();

  if (dbUrl) {
    if (!globalForDb.__siberkasifPool) {
      const needsSsl =
        dbUrl.includes("neon.tech") ||
        dbUrl.includes("sslmode=require") ||
        process.env.NODE_ENV === "production";

      globalForDb.__siberkasifPool = new Pool({
        connectionString: dbUrl,
        ssl: needsSsl ? { rejectUnauthorized: false } : undefined,
        max: 10,
      });
    }
    const pool = globalForDb.__siberkasifPool;
    return {
      async query<T extends QueryResultRow = QueryResultRow>(
        text: string,
        params?: unknown[]
      ) {
        const res: QueryResult<T> = await pool.query<T>(text, params);
        return { rows: res.rows, rowCount: res.rowCount ?? res.rows.length };
      },
    };
  }

  // Yerel geliştirme/önizleme için DATABASE_URL tanımlı değilse yerleşik PostgreSQL (PGlite) kullanılır.
  if (!globalForDb.__siberkasifPglite) {
    const { PGlite } = await import("@electric-sql/pglite");
    const dataDir = path.join(process.cwd(), ".local-pgdata");
    globalForDb.__siberkasifPglite = new PGlite(dataDir);
  }
  const pglite = globalForDb.__siberkasifPglite as {
    query: <T>(
      text: string,
      params?: unknown[]
    ) => Promise<{ rows: T[]; affectedRows?: number }>;
  };

  return {
    async query<T extends QueryResultRow = QueryResultRow>(
      text: string,
      params?: unknown[]
    ) {
      const res = await pglite.query<T>(text, params);
      return {
        rows: res.rows,
        rowCount: res.affectedRows ?? res.rows.length,
      };
    },
  };
}

export async function ensureDbReady(): Promise<DbClient> {
  const client = await getRawClient();
  if (!globalForDb.__siberkasifInitPromise) {
    globalForDb.__siberkasifInitPromise = (async () => {
      const { initializeSchema } = await import("./schema");
      const { seedDatabase } = await import("./seed");
      await initializeSchema(client);
      await seedDatabase(client);
    })().catch((err) => {
      globalForDb.__siberkasifInitPromise = undefined;
      throw err;
    });
  }
  await globalForDb.__siberkasifInitPromise;
  return client;
}

export async function dbQuery<T extends QueryResultRow = QueryResultRow>(
  text: string,
  params?: unknown[]
): Promise<{ rows: T[]; rowCount: number }> {
  const client = await ensureDbReady();
  return client.query<T>(text, params);
}
