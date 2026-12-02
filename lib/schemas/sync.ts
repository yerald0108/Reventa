import { z } from 'zod';
import { idSchema, isoDateTimeSchema } from './common';
import { movementSchema } from './movement';
import { productSchema } from './product';
import { shiftSchema } from './shift';
import { userSchema } from './user';

/** Tablas que se sincronizan. `app_settings` es local y nunca viaja. */
export const syncEntitySchema = z.enum(['users', 'products', 'shifts', 'movements']);
export type SyncEntity = z.infer<typeof syncEntitySchema>;

export const SYNC_ENTITIES = syncEntitySchema.options;

/** Un conjunto de registros completos (con sus metadatos de sincronización). */
export const syncPayloadSchema = z.object({
  users: z.array(userSchema),
  products: z.array(productSchema),
  shifts: z.array(shiftSchema),
  movements: z.array(movementSchema),
});

export type SyncPayload = z.infer<typeof syncPayloadSchema>;

/** Archivo de sincronización manual: se valida entero antes de fusionar nada. */
export const syncFileSchema = z.object({
  app: z.literal('reventa'),
  formatVersion: z.literal(1),
  /** Versión del esquema de base de datos de quien exporta. */
  schemaVersion: z.number().int().min(1),
  exportedAt: isoDateTimeSchema,
  exportedBy: z.object({
    deviceId: idSchema,
    userId: idSchema.nullable(),
  }),
  /** 'changes' = solo lo nuevo desde la última exportación; 'full' = todo. */
  mode: z.enum(['changes', 'full']),
  data: syncPayloadSchema,
});

export type SyncFile = z.infer<typeof syncFileSchema>;

export const emptyPayload = (): SyncPayload => ({
  users: [],
  products: [],
  shifts: [],
  movements: [],
});

export const payloadSize = (payload: SyncPayload): number =>
  payload.users.length +
  payload.products.length +
  payload.shifts.length +
  payload.movements.length;

/** Código que el primer teléfono comparte con el otro para unirse al grupo de sincronización. */
export const joinCodeSchema = z.object({
  code: z
    .string({ error: 'Escribe el código' })
    .trim()
    .regex(/^[A-Za-z0-9\- ]{8,24}$/, 'El código no es válido'),
});

export type JoinCodeFormInput = z.input<typeof joinCodeSchema>;
export type JoinCodeFormValues = z.output<typeof joinCodeSchema>;