import { MAX_OWNERS } from '@/constants/config';
import {
  emptyPayload,
  SYNC_ENTITIES,
  type SyncEntity,
  type SyncPayload,
  type User,
} from '@/lib/schemas';
import { decideMerge } from '@/lib/sync/merge';
import type { z } from 'zod';
import { withoutChangeEvents } from '../change-events';
import { getDb, type Db } from '../client';
import {
  insertRecord,
  listActive,
  parseRows,
  softDelete,
  stampUpdate,
  updateRecord,
} from '../repository';
import { MOVEMENTS, PRODUCTS, SHIFTS, USERS, type TableDef } from '../tables';
import type { Row } from '../mappers';

/** Tabla de cada entidad sincronizable. */
const DEFS = {
  users: USERS,
  products: PRODUCTS,
  shifts: SHIFTS,
  movements: MOVEMENTS,
} as const;

/** Movimientos que pertenecen a un turno y cambian su resumen. */
const SHIFT_BOUND_TYPES = new Set(['sale', 'box_open', 'waste', 'expense']);

// --- Exportar ----------------------------------------------------------------

/**
 * Registros cambiados desde `sinceIso` (o todos si es null), incluidos los
 * eliminados (el borrado también se sincroniza). Usa `>=` para no perder
 * cambios que ocurrieron en el mismo milisegundo; repetir un registro es inofensivo.
 */
export async function exportChanges(sinceIso: string | null): Promise<SyncPayload> {
  const db = await getDb();
  const payload = emptyPayload();
  for (const entity of SYNC_ENTITIES) {
    const def = DEFS[entity] as TableDef<z.ZodType>;
    const rows =
      sinceIso === null
        ? await db.getAllAsync<Row>(`SELECT * FROM ${def.name} ORDER BY updated_at ASC`)
        : await db.getAllAsync<Row>(
            `SELECT * FROM ${def.name} WHERE updated_at >= ? ORDER BY updated_at ASC`,
            [sinceIso],
          );
    (payload[entity] as unknown[]) = parseRows(def, rows);
  }
  return payload;
}

// --- Fusionar ----------------------------------------------------------------

export interface ChangeNote {
  entity: SyncEntity;
  id: string;
  /** Quién hizo el cambio que se aplicó. */
  updatedBy: string;
  deleted: boolean;
}

export interface MergeReport {
  inserted: number;
  replaced: number;
  unchanged: number;
  byEntity: Record<SyncEntity, { inserted: number; replaced: number; unchanged: number }>;
  /** Cambios de otra persona que sustituyeron a lo que había aquí. */
  notes: ChangeNote[];
  /** Turnos ya cerrados a los que llegaron movimientos: ahora figuran como editados. */
  editedShiftIds: string[];
  /** Perfiles duplicados (mismo nombre) unificados: el duplicado → el original. */
  userMerges: { loserId: string; winnerId: string; name: string }[];
  /** Turnos abiertos que hay ahora; con 2 o más se ofrece fusionarlos. */
  openShiftCount: number;
}

const emptyEntityCounts = () => ({ inserted: 0, replaced: 0, unchanged: 0 });

function emptyReport(): MergeReport {
  return {
    inserted: 0,
    replaced: 0,
    unchanged: 0,
    byEntity: {
      users: emptyEntityCounts(),
      products: emptyEntityCounts(),
      shifts: emptyEntityCounts(),
      movements: emptyEntityCounts(),
    },
    notes: [],
    editedShiftIds: [],
    userMerges: [],
    openShiftCount: 0,
  };
}

export interface SyncContext {
  deviceId: string;
  /** Perfil activo en este teléfono (null si aún no eligió ninguno). */
  userId: string | null;
}

const normalizeName = (name: string): string => name.trim().toLocaleLowerCase();

/**
 * Fusiona registros que llegan de fuera (archivo o servidor). Ya deben venir
 * validados con Zod. Es una sola transacción: o entra todo o no entra nada.
 * Es idempotente: aplicar dos veces lo mismo no cambia nada la segunda vez.
 */
export async function applyChanges(
  payload: SyncPayload,
  context: SyncContext,
): Promise<MergeReport> {
  const db = await getDb();
  const report = emptyReport();

  await withoutChangeEvents(() =>
    db.withTransactionAsync(async () => {
      const closedBefore = new Set(
        (
          await db.getAllAsync<{ id: string }>(
            'SELECT id FROM shifts WHERE closed_at IS NOT NULL AND deleted_at IS NULL',
          )
        ).map((row) => row.id),
      );
      const insertedShiftBound = new Set<string>();

      for (const entity of SYNC_ENTITIES) {
        const def = DEFS[entity] as TableDef<z.ZodType>;
        for (const incoming of payload[entity] as {
          id: string;
          updatedAt: string;
          updatedBy: string;
          deviceId: string;
          deletedAt: string | null;
          type?: string;
          shiftId?: string | null;
        }[]) {
          const existing = await db.getFirstAsync<Row>(
            `SELECT * FROM ${def.name} WHERE id = ?`,
            [incoming.id],
          );
          const local = existing
            ? (parseRows(def, [existing])[0] as { updatedAt: string; deviceId: string; updatedBy: string })
            : null;
          const decision = decideMerge(local, incoming);
          const counts = report.byEntity[entity];

          if (decision === 'insert') {
            await insertRecord(db, def, incoming);
            counts.inserted += 1;
            report.inserted += 1;
            if (
              entity === 'movements' &&
              incoming.shiftId &&
              incoming.type &&
              SHIFT_BOUND_TYPES.has(incoming.type)
            ) {
              insertedShiftBound.add(incoming.shiftId);
            }
          } else if (decision === 'replace') {
            await updateRecord(db, def, incoming);
            counts.replaced += 1;
            report.replaced += 1;
            if (entity !== 'movements' && local && local.updatedBy !== incoming.updatedBy) {
              report.notes.push({
                entity,
                id: incoming.id,
                updatedBy: incoming.updatedBy,
                deleted: incoming.deletedAt !== null,
              });
            }
          } else {
            counts.unchanged += 1;
            report.unchanged += 1;
          }
        }
      }

      // Movimientos que llegan a un turno que aquí ya estaba cerrado: el resumen
      // se recalcula solo (sale del libro mayor) y el turno queda marcado como editado.
      for (const shiftId of insertedShiftBound) {
        if (!closedBefore.has(shiftId)) continue;
        const row = await db.getFirstAsync<Row>(
          'SELECT * FROM shifts WHERE id = ? AND deleted_at IS NULL',
          [shiftId],
        );
        if (!row) continue;
        const shift = parseRows(SHIFTS, [row])[0];
        if (shift.closedAt === null) continue;
        report.editedShiftIds.push(shiftId);
        if (shift.editedAfterClose) continue;
        const actorId = context.userId ?? shift.updatedBy;
        await updateRecord(db, SHIFTS, {
          ...shift,
          editedAfterClose: true,
          ...stampUpdate({ userId: actorId, deviceId: context.deviceId }),
        });
      }

      report.userMerges = await mergeDuplicateUsers(db, context);

      const open = await db.getFirstAsync<{ c: number }>(
        'SELECT COUNT(*) AS c FROM shifts WHERE closed_at IS NULL AND deleted_at IS NULL',
      );
      report.openShiftCount = open?.c ?? 0;
    }),
  );

  return report;
}

/**
 * Cada teléfono puede haber creado sus propios perfiles. Si tras fusionar hay más
 * perfiles que dueños, los que tienen el mismo nombre son la misma persona: se
 * conserva el más antiguo y el otro se marca como eliminado (sus movimientos
 * siguen mostrando el nombre).
 */
async function mergeDuplicateUsers(
  db: Db,
  context: SyncContext,
): Promise<MergeReport['userMerges']> {
  const users: User[] = await listActive(db, USERS, 'created_at ASC, id ASC');
  if (users.length <= MAX_OWNERS) return [];

  const winners = new Map<string, User>();
  const merges: MergeReport['userMerges'] = [];
  for (const user of users) {
    const key = normalizeName(user.name);
    const winner = winners.get(key);
    if (!winner) {
      winners.set(key, user);
      continue;
    }
    await softDelete(db, USERS, user.id, {
      userId: context.userId ?? winner.id,
      deviceId: context.deviceId,
    });
    merges.push({ loserId: user.id, winnerId: winner.id, name: winner.name });
  }
  return merges;
}

/** Suma varios informes (la sincronización con el servidor aplica los cambios por tandas). */
export function combineReports(reports: readonly MergeReport[]): MergeReport {
  const total = emptyReport();
  for (const report of reports) {
    total.inserted += report.inserted;
    total.replaced += report.replaced;
    total.unchanged += report.unchanged;
    for (const entity of SYNC_ENTITIES) {
      total.byEntity[entity].inserted += report.byEntity[entity].inserted;
      total.byEntity[entity].replaced += report.byEntity[entity].replaced;
      total.byEntity[entity].unchanged += report.byEntity[entity].unchanged;
    }
    total.notes.push(...report.notes);
    total.editedShiftIds.push(...report.editedShiftIds);
    total.userMerges.push(...report.userMerges);
    total.openShiftCount = report.openShiftCount;
  }
  return total;
}