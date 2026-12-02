/**
 * Migraciones versionadas (PRAGMA user_version). Para cambiar el esquema en
 * una fase futura se AÑADE una migración nueva; las anteriores no se editan.
 *
 * Todas las tablas sincronizables comparten las mismas columnas de metadatos:
 *   id (UUID), created_at, updated_at, deleted_at (borrado lógico),
 *   created_by, updated_by (autor) y device_id (teléfono).
 * `app_settings` es local: no se sincroniza.
 */
const SYNC_COLUMNS = `
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  deleted_at TEXT,
  created_by TEXT NOT NULL,
  updated_by TEXT NOT NULL,
  device_id  TEXT NOT NULL`;

export interface Migration {
  version: number;
  statements: string[];
}

export const MIGRATIONS: Migration[] = [
  {
    version: 1,
    statements: [
      `CREATE TABLE app_settings (
        key   TEXT PRIMARY KEY NOT NULL,
        value TEXT NOT NULL
      )`,

      `CREATE TABLE users (
        id   TEXT PRIMARY KEY NOT NULL,
        name TEXT NOT NULL,
        ${SYNC_COLUMNS}
      )`,

      `CREATE TABLE products (
        id               TEXT PRIMARY KEY NOT NULL,
        name             TEXT NOT NULL,
        units_per_box    INTEGER NOT NULL CHECK (units_per_box >= 2),
        box_cost         REAL NOT NULL CHECK (box_cost > 0),
        box_price        REAL NOT NULL CHECK (box_price > 0),
        last_loose_price REAL,
        min_stock_boxes  REAL NOT NULL DEFAULT 0,
        ${SYNC_COLUMNS}
      )`,

      `CREATE TABLE shifts (
        id                  TEXT PRIMARY KEY NOT NULL,
        opened_at           TEXT NOT NULL,
        closed_at           TEXT,
        opening_cash        REAL NOT NULL DEFAULT 0,
        counted_cash        REAL,
        edited_after_close  INTEGER NOT NULL DEFAULT 0,
        ${SYNC_COLUMNS}
      )`,

      // Libro mayor: una fila por compra, venta, apertura de caja, merma,
      // gasto o ajuste. Las columnas específicas de cada tipo son opcionales.
      `CREATE TABLE movements (
        id             TEXT PRIMARY KEY NOT NULL,
        type           TEXT NOT NULL CHECK (type IN
                         ('purchase','sale','box_open','waste','expense','adjustment')),
        shift_id       TEXT,
        product_id     TEXT,
        occurred_at    TEXT NOT NULL,
        note           TEXT,
        boxes_delta    INTEGER NOT NULL DEFAULT 0,
        loose_delta    INTEGER NOT NULL DEFAULT 0,
        quantity       INTEGER,
        total_cost     REAL,
        presentation   TEXT CHECK (presentation IN ('box','loose')),
        unit_price     REAL,
        unit_cost      REAL,
        payment_method TEXT CHECK (payment_method IN ('cash','transfer')),
        units_per_box  INTEGER,
        reason         TEXT,
        description    TEXT,
        amount         REAL,
        boxes_change   INTEGER,
        loose_change   INTEGER,
        ${SYNC_COLUMNS}
      )`,

      `CREATE INDEX idx_movements_product ON movements (product_id)`,
      `CREATE INDEX idx_movements_shift ON movements (shift_id)`,
      `CREATE INDEX idx_movements_type_date ON movements (type, occurred_at)`,

      // Para exportar/sincronizar solo lo cambiado desde la última vez.
      `CREATE INDEX idx_users_updated ON users (updated_at)`,
      `CREATE INDEX idx_products_updated ON products (updated_at)`,
      `CREATE INDEX idx_shifts_updated ON shifts (updated_at)`,
      `CREATE INDEX idx_movements_updated ON movements (updated_at)`,
    ],
  },
  {
    // Fase 3: reparto de la ganancia guardado al cerrar el turno.
    version: 2,
    statements: [
      `ALTER TABLE shifts ADD COLUMN split_owner_id TEXT`,
      `ALTER TABLE shifts ADD COLUMN split_owner_percent REAL NOT NULL DEFAULT 50`,
    ],
  },
];

/** Versión actual del esquema; viaja en los archivos de sincronización. */
export const SCHEMA_VERSION = MIGRATIONS[MIGRATIONS.length - 1].version;