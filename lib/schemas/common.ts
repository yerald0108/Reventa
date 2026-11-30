import { z } from 'zod';

export const idSchema = z.uuid({ error: 'Identificador inválido' });

/** Fecha y hora en ISO 8601 UTC (ordenable como texto, ideal para sincronizar). */
export const isoDateTimeSchema = z.iso.datetime({ error: 'Fecha inválida' });

export const noteSchema = z
  .string()
  .trim()
  .max(200, 'Máximo 200 caracteres')
  .nullable();

/** Monto en pesos (CUP), puede ser 0. */
export const moneySchema = z
  .number({ error: 'Escribe un monto' })
  .min(0, 'No puede ser negativo')
  .max(1_000_000_000, 'Monto demasiado grande');

/** Monto en pesos (CUP), mayor que 0. */
export const positiveMoneySchema = z
  .number({ error: 'Escribe un monto' })
  .gt(0, 'Debe ser mayor que 0')
  .max(1_000_000_000, 'Monto demasiado grande');

/** Entero >= 0 (cajas, sueltos). */
export const wholeNumberSchema = z
  .number({ error: 'Escribe un número' })
  .int('Debe ser un número entero')
  .min(0, 'No puede ser negativo')
  .max(1_000_000, 'Cantidad demasiado grande');

/** Entero >= 1 (cantidades de un movimiento). */
export const positiveIntSchema = z
  .number({ error: 'Escribe una cantidad' })
  .int('Debe ser un número entero')
  .min(1, 'Debe ser al menos 1')
  .max(1_000_000, 'Cantidad demasiado grande');

/**
 * Metadatos de sincronización presentes en TODA entidad persistida:
 * ID único, timestamps, borrado lógico, autor y teléfono de origen.
 */
export const syncMetaShape = {
  id: idSchema,
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema,
  /** null = activo. Eliminar = rellenar este campo para que el cambio se sincronice. */
  deletedAt: isoDateTimeSchema.nullable(),
  createdBy: idSchema,
  updatedBy: idSchema,
  /** Teléfono que hizo el último cambio. */
  deviceId: idSchema,
};

export const presentationSchema = z.enum(['box', 'loose']);
export type Presentation = z.infer<typeof presentationSchema>;

export const paymentMethodSchema = z.enum(['cash', 'transfer']);
export type PaymentMethod = z.infer<typeof paymentMethodSchema>;