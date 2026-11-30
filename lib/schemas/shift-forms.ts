import { z } from 'zod';
import { moneySchema, positiveIntSchema, positiveMoneySchema } from './common';
import {
  expenseDraftSchema,
  saleDraftSchema,
  wasteDraftSchema,
} from './movement';

/**
 * Esquemas de los formularios del turno: solo lo que escribe la persona.
 * Se derivan de los esquemas de movimiento para que las reglas vivan en un
 * único sitio. El costo, el turno, la fecha y el autor los pone la capa de datos.
 */

const productIdField = z.uuid({ error: 'Elige un producto' });

/** Abrir turno: el efectivo inicial es opcional (vacío = 0). */
export const openShiftFormSchema = z.object({
  openingCash: moneySchema.nullable(),
});

export const saleFormSchema = saleDraftSchema
  .pick({ presentation: true, quantity: true, paymentMethod: true })
  .extend({
    productId: productIdField,
    // En una venta el precio debe ser mayor que 0.
    unitPrice: positiveMoneySchema,
  });

export const boxOpenFormSchema = z.object({
  productId: productIdField,
  quantity: positiveIntSchema,
});

export const wasteFormSchema = wasteDraftSchema
  .pick({ presentation: true, quantity: true, reason: true })
  .extend({ productId: productIdField });

export const expenseFormSchema = expenseDraftSchema.pick({
  description: true,
  amount: true,
  paymentMethod: true,
});

export type OpenShiftFormInput = z.input<typeof openShiftFormSchema>;
export type OpenShiftFormValues = z.output<typeof openShiftFormSchema>;
export type SaleFormInput = z.input<typeof saleFormSchema>;
export type SaleFormValues = z.output<typeof saleFormSchema>;
export type BoxOpenFormInput = z.input<typeof boxOpenFormSchema>;
export type BoxOpenFormValues = z.output<typeof boxOpenFormSchema>;
export type WasteFormInput = z.input<typeof wasteFormSchema>;
export type WasteFormValues = z.output<typeof wasteFormSchema>;
export type ExpenseFormInput = z.input<typeof expenseFormSchema>;
export type ExpenseFormValues = z.output<typeof expenseFormSchema>;