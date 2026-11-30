import { AppError } from '@/lib/errors';
import { nowIso } from '@/lib/ids';
import { COUNT_DIFFERENCE_NOTE, planCountAdjustments } from '@/lib/physical-count';
import {
  closeShiftFormSchema,
  openShiftFormSchema,
  shiftDraftSchema,
  type CloseShiftFormValues,
  type OpenShiftFormValues,
  type Shift,
} from '@/lib/schemas';
import type { Actor } from '@/types';
import { getDb } from '../client';
import {
  findById,
  insertRecord,
  listActive,
  stampCreate,
  stampUpdate,
  updateRecord,
} from '../repository';
import { PRODUCTS, SHIFTS, USERS } from '../tables';
import { insertMovement } from './movements';
import { getStockForProduct } from './stock';

/** Turno abierto actual (el más reciente sin cierre), o null. */
export async function getOpenShift(): Promise<Shift | null> {
  const db = await getDb();
  const open = await listActive(db, SHIFTS, 'opened_at DESC', 'AND closed_at IS NULL');
  return open[0] ?? null;
}

/**
 * Abre un turno con fecha y hora actuales. Solo puede haber un turno abierto
 * por teléfono; los dos dueños registran movimientos en ese mismo turno.
 */
export async function openShift(input: OpenShiftFormValues, actor: Actor): Promise<Shift> {
  const { openingCash } = openShiftFormSchema.parse(input);
  const db = await getDb();
  let created: Shift | undefined;

  await db.withTransactionAsync(async () => {
    const existing = await listActive(db, SHIFTS, 'opened_at DESC', 'AND closed_at IS NULL');
    if (existing.length > 0) throw new AppError('Ya hay un turno abierto.');

    const draft = shiftDraftSchema.parse({
      openedAt: nowIso(),
      closedAt: null,
      openingCash: openingCash ?? 0,
      countedCash: null,
      editedAfterClose: false,
      splitOwnerId: null,
      splitOwnerPercent: 50,
    });
    created = await insertRecord(db, SHIFTS, { ...draft, ...stampCreate(actor) });
  });

  if (!created) throw new AppError('No se pudo abrir el turno.');
  return created;
}

/**
 * Cierra el turno en una sola transacción:
 *  1. si hubo conteo físico, compara lo contado con el stock del sistema y
 *     registra los faltantes como mermas y los sobrantes como ajuste;
 *  2. guarda la hora de cierre, el efectivo contado y el reparto de la ganancia.
 * Si algo falla no se guarda nada y el turno sigue abierto.
 */
export async function closeShift(
  shiftId: string,
  input: CloseShiftFormValues,
  actor: Actor,
): Promise<Shift> {
  const values = closeShiftFormSchema.parse(input);
  const db = await getDb();
  let closed: Shift | undefined;

  await db.withTransactionAsync(async () => {
    const shift = await findById(db, SHIFTS, shiftId);
    if (!shift) throw new AppError('El turno ya no existe.');
    if (shift.closedAt !== null) throw new AppError('El turno ya está cerrado.');

    const closedAt = nowIso();
    const seen = new Set<string>();

    for (const entry of values.counts) {
      if (seen.has(entry.productId)) throw new AppError('Un producto está repetido en el conteo.');
      seen.add(entry.productId);

      const product = await findById(db, PRODUCTS, entry.productId);
      if (!product) throw new AppError('Un producto del conteo ya no existe.');
      const expected = await getStockForProduct(db, product.id);

      const plan = planCountAdjustments({
        expected,
        counted: { boxes: entry.boxes, loose: entry.loose },
        unitsPerBox: product.unitsPerBox,
        boxCost: product.boxCost,
      });

      for (const waste of plan.wastes) {
        await insertMovement(
          db,
          {
            type: 'waste',
            shiftId: shift.id,
            occurredAt: closedAt,
            note: COUNT_DIFFERENCE_NOTE,
            productId: product.id,
            presentation: waste.presentation,
            quantity: waste.quantity,
            unitCost: waste.unitCost,
            reason: 'other',
          },
          actor,
        );
      }

      if (plan.adjustment) {
        await insertMovement(
          db,
          {
            type: 'adjustment',
            shiftId: shift.id,
            occurredAt: closedAt,
            note: COUNT_DIFFERENCE_NOTE,
            productId: product.id,
            reason: 'physical_count',
            boxesChange: plan.adjustment.boxesChange,
            looseChange: plan.adjustment.looseChange,
            unitCost: plan.adjustment.unitCost,
          },
          actor,
        );
      }
    }

    // El porcentaje pertenece al primer dueño; se guarda quién es para que
    // el reparto del historial no cambie aunque cambien los perfiles.
    const users = await listActive(db, USERS, 'created_at ASC');
    const firstOwner = users.find((user) => user.id === shift.splitOwnerId) ?? users[0];

    closed = await updateRecord(db, SHIFTS, {
      ...shift,
      closedAt,
      countedCash: values.countedCash,
      splitOwnerId: firstOwner?.id ?? null,
      splitOwnerPercent: values.firstOwnerPercent,
      ...stampUpdate(actor),
    });
  });

  if (!closed) throw new AppError('No se pudo cerrar el turno.');
  return closed;
}