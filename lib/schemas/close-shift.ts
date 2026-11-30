import { z } from 'zod';
import { idSchema, moneySchema, wholeNumberSchema } from './common';
import { percentSchema } from './shift';

/** Lo que la persona cuenta físicamente de un producto al cerrar. */
export const physicalCountEntrySchema = z.object({
  productId: idSchema,
  /** Cajas cerradas que realmente quedan. */
  boxes: wholeNumberSchema,
  /** Sueltos que realmente quedan. */
  loose: wholeNumberSchema,
});

/**
 * Formulario de cierre de turno: solo lo que escribe la persona.
 * `counts` vacío significa que no se hizo conteo físico.
 */
export const closeShiftFormSchema = z.object({
  /** Efectivo contado en la caja (opcional). */
  countedCash: moneySchema.nullable(),
  /** Porcentaje de la ganancia del primer dueño; el segundo recibe el resto. */
  firstOwnerPercent: percentSchema,
  counts: z.array(physicalCountEntrySchema),
});

export type PhysicalCountEntry = z.infer<typeof physicalCountEntrySchema>;
export type CloseShiftFormInput = z.input<typeof closeShiftFormSchema>;
export type CloseShiftFormValues = z.output<typeof closeShiftFormSchema>;