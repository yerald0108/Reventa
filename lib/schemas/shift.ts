import { z } from 'zod';
import {
  isoDateTimeSchema,
  moneySchema,
  syncMetaShape,
} from './common';

/**
 * Turno de trabajo. Está abierto mientras `closedAt` sea null.
 * Los campos de cierre se completan en la fase de cierre de turno.
 */
export const shiftDraftSchema = z.object({
  openedAt: isoDateTimeSchema,
  closedAt: isoDateTimeSchema.nullable(),
  openingCash: moneySchema,
  /** Efectivo contado al cerrar (para el cuadre). */
  countedCash: moneySchema.nullable(),
  /** true si llegaron cambios después del cierre y se recalculó el resumen. */
  editedAfterClose: z.boolean(),
});

export const shiftSchema = shiftDraftSchema.extend(syncMetaShape);

export type ShiftDraft = z.infer<typeof shiftDraftSchema>;
export type Shift = z.infer<typeof shiftSchema>;