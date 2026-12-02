import { z } from 'zod';
import {
  emptyPayload,
  movementSchema,
  productSchema,
  shiftSchema,
  syncEntitySchema,
  SYNC_ENTITIES,
  userSchema,
  type SyncEntity,
  type SyncPayload,
} from '@/lib/schemas';

/** Esquema de cada tipo de registro, para validar lo que llega del servidor. */
const ENTITY_SCHEMAS = {
  users: userSchema,
  products: productSchema,
  shifts: shiftSchema,
  movements: movementSchema,
} as const satisfies Record<SyncEntity, z.ZodType>;

/** Una fila tal como la devuelve el servidor. `data` NO se confía hasta validarla. */
export const remoteRowSchema = z.object({
  entity: syncEntitySchema,
  id: z.string(),
  data: z.unknown(),
  server_seq: z.number().int().nonnegative(),
});

/** Solo el número de orden: sirve para saltar filas dañadas sin volver a pedirlas. */
const seqOnlySchema = z.object({ server_seq: z.number().int().nonnegative() });

export type RemoteRow = z.infer<typeof remoteRowSchema>;

/** Registro listo para enviar al servidor. */
export interface RemoteRecordInput {
  entity: SyncEntity;
  id: string;
  updated_at: string;
  device_id: string;
  data: unknown;
}

export interface ParsedRemoteRows {
  /** Solo registros que pasaron la validación de Zod. */
  payload: SyncPayload;
  /** Filas descartadas por no cumplir el esquema. */
  invalid: number;
  /** Mayor número de orden visto (también en filas inválidas, para no pedirlas otra vez). */
  lastSeq: number;
}

/** Valida cada fila remota con Zod; las inválidas se descartan y se cuentan. */
export function parseRemoteRows(rows: readonly unknown[], afterSeq: number): ParsedRemoteRows {
  const payload = emptyPayload();
  let invalid = 0;
  let lastSeq = afterSeq;

  for (const raw of rows) {
    const seq = seqOnlySchema.safeParse(raw);
    if (seq.success) lastSeq = Math.max(lastSeq, seq.data.server_seq);
    const row = remoteRowSchema.safeParse(raw);
    if (!row.success) {
      invalid += 1;
      continue;
    }
    const record = ENTITY_SCHEMAS[row.data.entity].safeParse(row.data.data);
    if (!record.success) {
      invalid += 1;
      continue;
    }
    (payload[row.data.entity] as unknown[]).push(record.data);
  }

  return { payload, invalid, lastSeq };
}

/** Convierte registros locales en filas para el servidor. */
export function toRemoteRecords(payload: SyncPayload): RemoteRecordInput[] {
  const out: RemoteRecordInput[] = [];
  for (const entity of SYNC_ENTITIES) {
    for (const record of payload[entity] as { id: string; updatedAt: string; deviceId: string }[]) {
      out.push({
        entity,
        id: record.id,
        updated_at: record.updatedAt,
        device_id: record.deviceId,
        data: record,
      });
    }
  }
  return out;
}

export function chunk<T>(items: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}