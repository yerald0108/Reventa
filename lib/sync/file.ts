import { ZodError } from 'zod';
import { SYNC_FILE_FORMAT_VERSION } from '@/constants/config';
import { AppError } from '@/lib/errors';
import {
  payloadSize,
  syncFileSchema,
  type SyncFile,
  type SyncPayload,
} from '@/lib/schemas';

/** Archivos de sincronización de más de esto se rechazan antes de leerlos. */
export const MAX_SYNC_FILE_BYTES = 25 * 1024 * 1024;

export function buildSyncFile(args: {
  payload: SyncPayload;
  mode: 'changes' | 'full';
  schemaVersion: number;
  exportedAt: string;
  deviceId: string;
  userId: string | null;
}): SyncFile {
  return syncFileSchema.parse({
    app: 'reventa',
    formatVersion: SYNC_FILE_FORMAT_VERSION,
    schemaVersion: args.schemaVersion,
    exportedAt: args.exportedAt,
    exportedBy: { deviceId: args.deviceId, userId: args.userId },
    mode: args.mode,
    data: args.payload,
  });
}

export const serializeSyncFile = (file: SyncFile): string => JSON.stringify(file);

function describeIssue(error: ZodError): string {
  const issue = error.issues[0];
  if (!issue) return 'datos inválidos';
  const where = issue.path.length > 0 ? ` (${issue.path.join('.')})` : '';
  return `${issue.message}${where}`;
}

/**
 * Lee y valida un archivo de sincronización. Si algo no cuadra se lanza un
 * AppError en español y NO se fusiona nada (todo o nada).
 */
export function parseSyncFile(text: string, currentSchemaVersion: number): SyncFile {
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    throw new AppError('El archivo no se puede leer. ¿Es un archivo de sincronización de Reventa?');
  }

  if (typeof raw !== 'object' || raw === null || (raw as { app?: unknown }).app !== 'reventa') {
    throw new AppError('Este archivo no es de Reventa.');
  }

  const version = (raw as { schemaVersion?: unknown }).schemaVersion;
  if (typeof version === 'number' && version > currentSchemaVersion) {
    throw new AppError(
      'El archivo viene de una versión más nueva de la app. Actualiza Reventa en este teléfono e inténtalo de nuevo.',
    );
  }

  const parsed = syncFileSchema.safeParse(raw);
  if (!parsed.success) {
    throw new AppError(
      `El archivo está dañado o incompleto: ${describeIssue(parsed.error)}. No se importó nada.`,
    );
  }
  return parsed.data;
}

export { payloadSize };