import * as SQLite from 'expo-sqlite';
import { DB_NAME } from '@/constants/config';
import { MIGRATIONS } from './migrations';

export type Db = SQLite.SQLiteDatabase;

let dbPromise: Promise<Db> | null = null;

/** Conexión única y perezosa; abre la base y aplica migraciones pendientes. */
export function getDb(): Promise<Db> {
  dbPromise ??= openAndMigrate().catch((error) => {
    dbPromise = null; // permite reintentar tras un fallo
    throw error;
  });
  return dbPromise;
}

async function openAndMigrate(): Promise<Db> {
  const db = await SQLite.openDatabaseAsync(DB_NAME);
  await db.execAsync('PRAGMA journal_mode = WAL;');
  await runMigrations(db);
  return db;
}

async function runMigrations(db: Db): Promise<void> {
  const row = await db.getFirstAsync<{ user_version: number }>('PRAGMA user_version');
  const current = row?.user_version ?? 0;

  for (const migration of MIGRATIONS) {
    if (migration.version <= current) continue;
    await db.withTransactionAsync(async () => {
      for (const statement of migration.statements) {
        await db.execAsync(statement);
      }
      // PRAGMA no admite parámetros; la versión es un entero propio, no una entrada externa.
      await db.execAsync(`PRAGMA user_version = ${migration.version}`);
    });
  }
}