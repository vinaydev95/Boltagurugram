import mysql from 'mysql2/promise';
import type { ResultSetHeader, RowDataPacket } from 'mysql2/promise';
import { queryDatabase } from '@/lib/database-query';

// Singleton pool to prevent multiple pool instances during Next.js hot reloads
declare global {
  // eslint-disable-next-line no-var
  var _mysqlPool: mysql.Pool | undefined;
}

const isBuildPhase = process.env.NEXT_PHASE === 'phase-production-build';

const pool =
  global._mysqlPool ??
  mysql.createPool({
    host: process.env.DB_HOST,
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    port: Number(process.env.DB_PORT) || 3306,
    waitForConnections: true,
    connectionLimit: isBuildPhase ? 2 : 5, // RDS max_connections is 60 shared across apps/instances
    queueLimit: 0,
    connectTimeout: 10000,
    idleTimeout: isBuildPhase ? 5000 : 10000,
    enableKeepAlive: true,
    keepAliveInitialDelay: 0,
  });

// Cache on the global object to survive hot reloads and prevent multiple pool instances
if (!global._mysqlPool) {
  global._mysqlPool = pool;
}

// Bound both pool waiting and query execution for public page requests.
export async function queryRows(sql: string, values: unknown[] = []): Promise<RowDataPacket[]> {
  return queryDatabase(pool, sql, values);
}

export async function executeStatement(sql: string, values: unknown[] = []): Promise<ResultSetHeader> {
  return queryDatabase<ResultSetHeader>(pool, sql, values);
}

export default pool;
