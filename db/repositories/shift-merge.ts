import { AppError } from '@/lib/errors';
import type { Shift } from '@/lib/schemas';
import type { Actor } from '@/types';
import { getDb } from '../client';
import { listActive, softDelete, stampUpdate, updateRecord } from '../repository';
import { MOVEMENTS, SHIFTS } from '../tables';

/** Turnos abiertos y activos, del más antiguo al más reciente. */
export async function listOpenShifts(): Promise<Shift[]> {
  const db = await getDb();
  return listActive(db, SHIFTS, 'opened_at ASC, id ASC', 'AND closed_at IS NULL');
}

export interface ShiftMergePreview {
  /** Turno que se conserva: el que se abrió primero. */
  survivor: Shift;
  /** Turnos que se unen al anterior y desaparecen. */
  others: Shift[];
  movementCounts: Record<string, number>;
  /** Efectivo inicial resultante (suma de los turnos que se unen). */
  openingCash: number;
}

/** null si no hay nada que fusionar (menos de dos turnos abiertos). */
export async function previewShiftMerge(): Promise<ShiftMergePreview | null> {
  const open = await listOpenShifts();
  if (open.length < 2) return null;
  const db = await getDb();
  const movementCounts: Record<string, number> = {};
  for (const shift of open) {
    const row = await db.getFirstAsync<{ c: number }>(
      'SELECT COUNT(*) AS c FROM movements WHERE shift_id = ? AND deleted_at IS NULL',
      [shift.id],
    );
    movementCounts[shift.id] = row?.c ?? 0;
  }
  return {
    survivor: open[0],
    others: open.slice(1),
    movementCounts,
    openingCash: open.reduce((sum, shift) => sum + shift.openingCash, 0),
  };
}

/**
 * Junta todos los turnos abiertos en el más antiguo: sus movimientos pasan a ese
 * turno, el efectivo inicial se suma y los demás turnos se marcan como eliminados.
 * Todo se firma como cambio nuevo para que el otro teléfono reciba la fusión.
 */
export async function mergeOpenShifts(actor: Actor): Promise<{ survivorId: string; merged: number; moved: number }> {
  const db = await getDb();
  let result: { survivorId: string; merged: number; moved: number } | undefined;

  await db.withTransactionAsync(async () => {
    const open = await listActive(db, SHIFTS, 'opened_at ASC, id ASC', 'AND closed_at IS NULL');
    if (open.length < 2) throw new AppError('No hay turnos abiertos que fusionar.');
    const [survivor, ...others] = open;
    let moved = 0;

    for (const other of others) {
      const movements = await listActive(db, MOVEMENTS, 'occurred_at ASC', 'AND shift_id = ?', [other.id]);
      for (const movement of movements) {
        await updateRecord(db, MOVEMENTS, { ...movement, shiftId: survivor.id, ...stampUpdate(actor) });
        moved += 1;
      }
      await softDelete(db, SHIFTS, other.id, actor);
    }

    await updateRecord(db, SHIFTS, {
      ...survivor,
      openingCash: open.reduce((sum, shift) => sum + shift.openingCash, 0),
      ...stampUpdate(actor),
    });
    result = { survivorId: survivor.id, merged: others.length, moved };
  });

  if (!result) throw new AppError('No se pudieron fusionar los turnos.');
  return result;
}