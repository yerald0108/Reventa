import { z } from 'zod';
import {
  moneySchema,
  positiveMoneySchema,
  syncMetaShape,
  wholeNumberSchema,
} from './common';

/**
 * Producto de reventa. Se vende por caja y por suelto (unidad base).
 * El stock NO vive aquí: se calcula sumando los movimientos.
 */
export const productDraftSchema = z.object({
  name: z
    .string({ error: 'Escribe el nombre del producto' })
    .trim()
    .min(2, 'Escribe al menos 2 letras')
    .max(60, 'Máximo 60 caracteres'),
  /** Equivalencia: cuántos sueltos trae una caja. Configurable por producto. */
  unitsPerBox: z
    .number({ error: 'Escribe cuántos sueltos trae la caja' })
    .int('Debe ser un número entero')
    .min(2, 'Una caja trae al menos 2 sueltos')
    .max(10_000, 'Cantidad demasiado grande'),
  /** Costo actual (promedio ponderado) de una caja. */
  boxCost: positiveMoneySchema,
  /** Precio de venta de la caja (editable al vender). */
  boxPrice: positiveMoneySchema,
  /** Último precio de suelto escrito en una venta; sirve de sugerencia y para estimar ganancia. */
  lastLoosePrice: moneySchema.nullable(),
  /** Alerta de stock bajo, expresada en cajas. */
  minStockBoxes: z
    .number({ error: 'Escribe el stock mínimo' })
    .min(0, 'No puede ser negativo')
    .max(100_000, 'Cantidad demasiado grande'),
});

export const productSchema = productDraftSchema.extend(syncMetaShape);

/** Formulario de producto: el draft más el stock inicial (solo al crear). */
export const productFormSchema = productDraftSchema.extend({
  initialBoxes: wholeNumberSchema,
  initialLoose: wholeNumberSchema,
});

export type ProductDraft = z.infer<typeof productDraftSchema>;
export type Product = z.infer<typeof productSchema>;
export type ProductFormInput = z.input<typeof productFormSchema>;
export type ProductFormValues = z.output<typeof productFormSchema>;