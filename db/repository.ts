import type { z } from 'zod';
import { newId, nowIso } from '@/lib/ids';
import type { Actor } from '@/types';
import { notifyLocalChange } from './change-events';
import type { Db } from './client';
import { recordToValues, rowToRecord, type Row } from './mappers';
import type { TableDef } from './tables';

/**
 * Helpers genéricos de acceso a datos. Regla central: NADA se escribe en
 * SQLite sin pasar antes por el esquema Zod de la entidad, y nada que se lee
 * sale de la capa de datos sin validarse.
 */

/** Metadatos para un registro nuevo. */
export function stampCreate(actor: Actor) {
  const now = nowIso();
  return {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    createdBy: actor.userId,
    updatedBy: actor.userId,
    deviceId: actor.deviceId,
  };
}

/** Metadatos al modificar un registro existente (gana el cambio más reciente). */
export function stampUpdate(actor: Actor) {
  return {
    updatedAt: nowIso(),
    updatedBy: actor.userId,
    deviceId: actor.deviceId,
  };
}

export function parseRows<S extends z.ZodType>(def: TableDef<S>, rows: Row[]): z.output<S>[] {
  return rows.map((row) =>
    def.schema.parse(rowToRecord(row, def.booleanColumns)),
  ) as z.output<S>[];
}

export async function insertRecord<S extends z.ZodType>(
  db: Db,
  def: TableDef<S>,
  record: unknown,
): Promise<z.output<S>> {
  const parsed = def.schema.parse(record) as z.output<S>;
  const values = recordToValues(parsed as Row, def.columns, def.booleanColumns);
  const placeholders = def.columns.map(() => '?').join(', ');
  await db.runAsync(
    `INSERT INTO ${def.name} (${def.columns.join(', ')}) VALUES (${placeholders})`,
    values,
  );
  notifyLocalChange();
  return parsed;
}

/** Reemplaza todas las columnas del registro (id incluido como condición). */
export async function updateRecord<S extends z.ZodType>(
  db: Db,
  def: TableDef<S>,
  record: unknown,
): Promise<z.output<S>> {
  const parsed = def.schema.parse(record) as z.output<S>;
  const columns = def.columns.filter((column) => column !== 'id');
  const values = recordToValues(parsed as Row, columns, def.booleanColumns);
  const id = (parsed as { id: string }).id;
  await db.runAsync(
    `UPDATE ${def.name} SET ${columns.map((c) => `${c} = ?`).join(', ')} WHERE id = ?`,
    [...values, id],
  );
  notifyLocalChange();
  return parsed;
}

export async function findById<S extends z.ZodType>(
  db: Db,
  def: TableDef<S>,
  id: string,
): Promise<z.output<S> | null> {
  const row = await db.getFirstAsync<Row>(
    `SELECT * FROM ${def.name} WHERE id = ? AND deleted_at IS NULL`,
    [id],
  );
  return row ? parseRows(def, [row])[0] : null;
}

export async function listActive<S extends z.ZodType>(
  db: Db,
  def: TableDef<S>,
  orderBy: string,
  extraWhere = '',
  params: (string | number)[] = [],
): Promise<z.output<S>[]> {
  const rows = await db.getAllAsync<Row>(
    `SELECT * FROM ${def.name} WHERE deleted_at IS NULL ${extraWhere} ORDER BY ${orderBy}`,
    params,
  );
  return parseRows(def, rows);
}

/** Eliminar = marcar como eliminado, para que el cambio también se sincronice. */
export async function softDelete<S extends z.ZodType>(
  db: Db,
  def: TableDef<S>,
  id: string,
  actor: Actor,
): Promise<void> {
  const row = await db.getFirstAsync<Row>(`SELECT * FROM ${def.name} WHERE id = ?`, [id]);
  if (!row) return;
  const current = rowToRecord(row, def.booleanColumns);
  const stamp = stampUpdate(actor);
  await updateRecord(db, def, { ...current, ...stamp, deletedAt: stamp.updatedAt });
}