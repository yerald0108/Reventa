import { z } from 'zod';
import {
  idSchema,
  isoDateTimeSchema,
  moneySchema,
  syncMetaShape,
} from './common';

/** Porcentaje entre 0 y 100 (reparto de la ganancia). */
export const percentSchema = z
  .number({ error: 'Escribe un porcentaje' })
  .min(0, 'No puede ser negativo')
  .max(100, 'No puede pasar de 100');

/**
 * Turno de trabajo. Está abierto mientras `closedAt` sea null.
 * Los campos de cierre se completan al cerrar el turno.
 */
export const shiftDraftSchema = z.object({
  openedAt: isoDateTimeSchema,
  closedAt: isoDateTimeSchema.nullable(),
  openingCash: moneySchema,
  /** Efectivo contado al cerrar (para el cuadre). */
  countedCash: moneySchema.nullable(),
  /** true si llegaron cambios después del cierre y se recalculó el resumen. */
  editedAfterClose: z.boolean(),
  /** Dueño al que corresponde `splitOwnerPercent` (null hasta cerrar el turno). */
  splitOwnerId: idSchema.nullable(),
  /** Porcentaje de la ganancia de ese dueño; el otro recibe el resto. */
  splitOwnerPercent: percentSchema,
});

export const shiftSchema = shiftDraftSchema.extend(syncMetaShape);

export type ShiftDraft = z.infer<typeof shiftDraftSchema>;
export type Shift = z.infer<typeof shiftSchema>;