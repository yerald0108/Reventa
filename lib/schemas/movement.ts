import { z } from 'zod';
import {
  idSchema,
  isoDateTimeSchema,
  moneySchema,
  noteSchema,
  paymentMethodSchema,
  positiveIntSchema,
  positiveMoneySchema,
  presentationSchema,
  syncMetaShape,
} from './common';

/**
 * Todo lo que cambia el stock o el dinero es un MOVIMIENTO (libro mayor).
 * El stock y los totales se calculan sumando movimientos; nunca se sobrescriben.
 *
 * Cada tipo tiene su "draft" (lo que aporta la persona) y su registro completo
 * (draft + deltas de stock + metadatos de sincronización).
 */

const baseFields = {
  /** Turno al que pertenece (null para compras/ajustes fuera de turno). */
  shiftId: idSchema.nullable(),
  /** Momento real del movimiento (editable); distinto de createdAt. */
  occurredAt: isoDateTimeSchema,
  note: noteSchema,
};

/** Cambios de stock que produce el movimiento, calculados desde el draft. */
const ledgerShape = {
  boxesDelta: z.number().int(),
  looseDelta: z.number().int(),
};

const recordShape = { ...ledgerShape, ...syncMetaShape };

export const wasteReasonSchema = z.enum([
  'damaged',
  'lost',
  'humidity',
  'own_use',
  'other',
]);
export type WasteReason = z.infer<typeof wasteReasonSchema>;

export const adjustmentReasonSchema = z.enum(['initial_stock', 'physical_count']);
export type AdjustmentReason = z.infer<typeof adjustmentReasonSchema>;

// --- Drafts -----------------------------------------------------------------

/** Compra: suma cajas cerradas. `totalCost` es lo pagado por TODAS las cajas. */
export const purchaseDraftSchema = z.object({
  type: z.literal('purchase'),
  ...baseFields,
  productId: z.uuid({ error: 'Elige un producto' }),
  quantity: positiveIntSchema,
  totalCost: positiveMoneySchema,
});

/** Venta de cajas o sueltos. Guarda el costo unitario de ese momento. */
export const saleDraftSchema = z.object({
  type: z.literal('sale'),
  ...baseFields,
  productId: idSchema,
  presentation: presentationSchema,
  quantity: positiveIntSchema,
  unitPrice: moneySchema,
  /** Costo de una caja o de un suelto (según presentation) al momento de vender. */
  unitCost: moneySchema,
  paymentMethod: paymentMethodSchema,
});

/** Apertura manual de caja: resta cajas cerradas y suma sus sueltos. */
export const boxOpenDraftSchema = z.object({
  type: z.literal('box_open'),
  ...baseFields,
  productId: idSchema,
  quantity: positiveIntSchema,
  /** Equivalencia vigente al abrir (instantánea). */
  unitsPerBox: positiveIntSchema,
});

/** Merma valorada a costo. */
export const wasteDraftSchema = z.object({
  type: z.literal('waste'),
  ...baseFields,
  productId: idSchema,
  presentation: presentationSchema,
  quantity: positiveIntSchema,
  unitCost: moneySchema,
  reason: wasteReasonSchema,
});

/** Otras salidas de dinero (transporte, etc.). */
export const expenseDraftSchema = z.object({
  type: z.literal('expense'),
  ...baseFields,
  description: z
    .string({ error: 'Describe el gasto' })
    .trim()
    .min(2, 'Describe el gasto')
    .max(80, 'Máximo 80 caracteres'),
  amount: positiveMoneySchema,
  paymentMethod: paymentMethodSchema,
});

/** Ajuste de stock (stock inicial o conteo físico). Los cambios pueden ser negativos. */
export const adjustmentDraftSchema = z.object({
  type: z.literal('adjustment'),
  ...baseFields,
  productId: idSchema,
  reason: adjustmentReasonSchema,
  boxesChange: z.number().int(),
  looseChange: z.number().int(),
  /** Costo por suelto, para valorar diferencias de conteo. */
  unitCost: moneySchema,
});

export const movementDraftSchema = z.discriminatedUnion('type', [
  purchaseDraftSchema,
  saleDraftSchema,
  boxOpenDraftSchema,
  wasteDraftSchema,
  expenseDraftSchema,
  adjustmentDraftSchema,
]);

// --- Registros completos ----------------------------------------------------

export const purchaseSchema = purchaseDraftSchema.extend(recordShape);
export const saleSchema = saleDraftSchema.extend(recordShape);
export const boxOpenSchema = boxOpenDraftSchema.extend(recordShape);
export const wasteSchema = wasteDraftSchema.extend(recordShape);
export const expenseSchema = expenseDraftSchema.extend(recordShape);
export const adjustmentSchema = adjustmentDraftSchema.extend(recordShape);

export const movementSchema = z.discriminatedUnion('type', [
  purchaseSchema,
  saleSchema,
  boxOpenSchema,
  wasteSchema,
  expenseSchema,
  adjustmentSchema,
]);

/** Formulario de compra: solo lo que escribe la persona. */
export const purchaseFormSchema = purchaseDraftSchema.pick({
  productId: true,
  quantity: true,
  totalCost: true,
  occurredAt: true,
});

export type MovementType = z.infer<typeof movementSchema>['type'];
export type MovementDraft = z.infer<typeof movementDraftSchema>;
export type PurchaseDraft = z.infer<typeof purchaseDraftSchema>;
export type Movement = z.infer<typeof movementSchema>;
export type Purchase = z.infer<typeof purchaseSchema>;
export type Sale = z.infer<typeof saleSchema>;
export type BoxOpen = z.infer<typeof boxOpenSchema>;
export type Waste = z.infer<typeof wasteSchema>;
export type Expense = z.infer<typeof expenseSchema>;
export type Adjustment = z.infer<typeof adjustmentSchema>;
export type PurchaseFormInput = z.input<typeof purchaseFormSchema>;
export type PurchaseFormValues = z.output<typeof purchaseFormSchema>;