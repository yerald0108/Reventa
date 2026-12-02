import { SETTINGS_KEYS } from '@/constants/config';
import { AppError } from '@/lib/errors';
import { nowIso } from '@/lib/ids';
import { payloadSize } from '@/lib/schemas';
import { chunk, parseRemoteRows, toRemoteRecords } from '@/lib/sync/remote-rows';
import { getSetting, setSetting } from '../repositories/settings';
import {
  applyChanges,
  combineReports,
  exportChanges,
  type MergeReport,
  type SyncContext,
} from '../repositories/sync';
import type { SyncRemote } from './remote';

const PULL_PAGE = 500;
const PUSH_BATCH = 200;

export interface CloudSyncResult {
  /** Resumen de lo que llegó del servidor (null si no llegó nada). */
  report: MergeReport | null;
  /** Registros enviados al servidor. */
  pushed: number;
  /** Filas del servidor descartadas por no cumplir el esquema. */
  invalid: number;
}

/**
 * Una pasada de sincronización con el servidor:
 *  1. Baja lo nuevo por tandas, valida cada fila con Zod y lo fusiona (misma regla que el archivo).
 *  2. Sube lo que cambió aquí desde la última vez.
 * Offline-first: si no hay conexión lanza error y no se pierde nada; los cambios
 * locales siguen pendientes y se envían en la próxima pasada.
 */
export async function runCloudSync(
  remote: SyncRemote,
  context: SyncContext,
): Promise<CloudSyncResult> {
  const workspaceId = await getSetting(SETTINGS_KEYS.syncWorkspaceId);
  if (!workspaceId) throw new AppError('Este teléfono no está en un grupo de sincronización.');

  const reports: MergeReport[] = [];
  let invalid = 0;

  // 1. Bajar
  let cursor = Number(await getSetting(SETTINGS_KEYS.syncPullCursor)) || 0;
  for (;;) {
    const rows = await remote.pull(workspaceId, cursor, PULL_PAGE);
    const parsed = parseRemoteRows(rows, cursor);
    invalid += parsed.invalid;
    if (payloadSize(parsed.payload) > 0) {
      reports.push(await applyChanges(parsed.payload, context));
    }
    // El cursor avanza solo después de aplicar la tanda.
    const advanced = parsed.lastSeq > cursor;
    cursor = parsed.lastSeq;
    await setSetting(SETTINGS_KEYS.syncPullCursor, String(cursor));
    // Si la tanda vino llena pero el cursor no avanzó, no se puede seguir: se corta para no dar vueltas.
    if (rows.length < PULL_PAGE || !advanced) break;
  }

  // 2. Subir
  const startedAt = nowIso();
  const since = await getSetting(SETTINGS_KEYS.syncPushCursor);
  const records = toRemoteRecords(await exportChanges(since));
  for (const batch of chunk(records, PUSH_BATCH)) {
    await remote.push(workspaceId, batch);
  }
  await setSetting(SETTINGS_KEYS.syncPushCursor, startedAt);
  await setSetting(SETTINGS_KEYS.syncLastAt, startedAt);

  return {
    report: reports.length > 0 ? combineReports(reports) : null,
    pushed: records.length,
    invalid,
  };
}