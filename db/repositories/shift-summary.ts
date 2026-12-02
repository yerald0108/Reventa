import { computeShiftSummary, type ShiftSummary } from '@/lib/shift-summary';
import type { Product, Shift, User } from '@/lib/schemas';
import { AppError } from '@/lib/errors';
import { getDb, type Db } from '../client';
import { findById, listActive, parseRows } from '../repository';
import { MOVEMENTS, PRODUCTS, SHIFTS, USERS } from '../tables';
import { getStockByProductAt } from './stock';

interface SharedContext {
  products: Product[];
  users: User[];
  authors: User[];
}

async function loadContext(db: Db): Promise<SharedContext> {
  // Incluye productos eliminados: un turno viejo debe poder mostrar su nombre.
  const productRows = await db.getAllAsync<Record<string, unknown>>('SELECT * FROM products');
  return {
    products: parseRows(PRODUCTS, productRows),
    users: await listActive(db, USERS, 'created_at ASC'),
    authors: parseRows(USERS, await db.getAllAsync<Record<string, unknown>>('SELECT * FROM users')),
  };
}

async function buildSummary(
  db: Db,
  shift: Shift,
  context: SharedContext,
): Promise<ShiftSummary> {
  const shiftMovements = await listActive(
    db,
    MOVEMENTS,
    'occurred_at ASC, created_at ASC',
    "AND shift_id = ? AND type IN ('sale','box_open','waste','expense')",
    [shift.id],
  );

  // Compras y ajustes se asignan al turno por fecha, no por turno (suelen no tener).
  const windowMovements = await listActive(
    db,
    MOVEMENTS,
    'occurred_at ASC, created_at ASC',
    shift.closedAt === null
      ? "AND type IN ('purchase','adjustment') AND occurred_at > ?"
      : "AND type IN ('purchase','adjustment') AND occurred_at > ? AND occurred_at <= ?",
    shift.closedAt === null ? [shift.openedAt] : [shift.openedAt, shift.closedAt],
  );

  const [stockAtOpen, stockAtEnd] = await Promise.all([
    getStockByProductAt(db, shift.openedAt),
    getStockByProductAt(db, shift.closedAt),
  ]);

  // Movimientos del turno que llegaron (sincronización) con fecha posterior al cierre:
  // siguen siendo del turno, así que también cuentan en su stock final.
  if (shift.closedAt !== null) {
    for (const movement of shiftMovements) {
      if (movement.occurredAt <= shift.closedAt || !('productId' in movement)) continue;
      const current = stockAtEnd.get(movement.productId) ?? { boxes: 0, loose: 0 };
      stockAtEnd.set(movement.productId, {
        boxes: current.boxes + movement.boxesDelta,
        loose: current.loose + movement.looseDelta,
      });
    }
  }

  return computeShiftSummary({
    shift,
    shiftMovements,
    windowMovements,
    products: context.products,
    users: context.users,
    authors: context.authors,
    stockAtOpen,
    stockAtEnd,
  });
}

/** Resumen de un turno (abierto o cerrado), recalculado desde los movimientos. */
export async function loadShiftSummary(shiftId: string): Promise<ShiftSummary> {
  const db = await getDb();
  const shift = await findById(db, SHIFTS, shiftId);
  if (!shift) throw new AppError('El turno ya no existe.');
  return buildSummary(db, shift, await loadContext(db));
}

export interface ClosedShiftEntry {
  shift: Shift;
  summary: ShiftSummary;
}

/** Historial: turnos cerrados, del más reciente al más antiguo, con su resumen. */
export async function listClosedShiftEntries(): Promise<ClosedShiftEntry[]> {
  const db = await getDb();
  const shifts = await listActive(db, SHIFTS, 'closed_at DESC', 'AND closed_at IS NOT NULL');
  const context = await loadContext(db);
  const entries: ClosedShiftEntry[] = [];
  for (const shift of shifts) {
    entries.push({ shift, summary: await buildSummary(db, shift, context) });
  }
  return entries;
}