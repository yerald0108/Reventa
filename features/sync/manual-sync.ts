import * as DocumentPicker from 'expo-document-picker';
import { File, Paths } from 'expo-file-system';
import * as Sharing from 'expo-sharing';
import { SETTINGS_KEYS } from '@/constants/config';
import { SCHEMA_VERSION } from '@/db/migrations';
import { getSetting, setSetting } from '@/db/repositories/settings';
import { applyChanges, exportChanges, type MergeReport } from '@/db/repositories/sync';
import { AppError } from '@/lib/errors';
import { nowIso } from '@/lib/ids';
import { payloadSize, type SyncFile } from '@/lib/schemas';
import {
  buildSyncFile,
  MAX_SYNC_FILE_BYTES,
  parseSyncFile,
  serializeSyncFile,
} from '@/lib/sync/file';
import { refreshAllStores, toUserRemap } from '@/stores/refresh';
import { getSyncContext } from '@/stores/session-store';

const pad = (value: number): string => String(value).padStart(2, '0');

function fileName(iso: string): string {
  const d = new Date(iso);
  return `reventa-${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}-${pad(
    d.getHours(),
  )}${pad(d.getMinutes())}.json`;
}

export async function getLastManualExport(): Promise<string | null> {
  return getSetting(SETTINGS_KEYS.manualExportCursor);
}

/**
 * Crea el archivo de cambios y abre el menú de compartir (WhatsApp, Bluetooth...).
 * 'changes' incluye solo lo nuevo desde la última exportación; 'full' incluye todo.
 * Devuelve cuántos registros lleva el archivo.
 */
export async function exportSyncFile(mode: 'changes' | 'full'): Promise<number> {
  const { deviceId, userId } = getSyncContext();
  const exportedAt = nowIso();
  const since = mode === 'changes' ? await getLastManualExport() : null;
  const payload = await exportChanges(since);
  const count = payloadSize(payload);
  if (count === 0) throw new AppError('No hay cambios nuevos que exportar desde la última vez.');

  if (!(await Sharing.isAvailableAsync())) {
    throw new AppError('Este teléfono no permite compartir archivos.');
  }

  const content = serializeSyncFile(
    buildSyncFile({ payload, mode, schemaVersion: SCHEMA_VERSION, exportedAt, deviceId, userId }),
  );
  const file = new File(Paths.cache, fileName(exportedAt));
  file.create({ overwrite: true });
  file.write(content);

  await Sharing.shareAsync(file.uri, {
    mimeType: 'application/json',
    dialogTitle: 'Enviar cambios de Reventa',
  });
  // Solo si se llegó a compartir se avanza el punto de partida de "cambios nuevos".
  await setSetting(SETTINGS_KEYS.manualExportCursor, exportedAt);
  return count;
}

/** Abre el selector de archivos y valida el elegido. null si la persona cancela. */
export async function pickSyncFile(): Promise<SyncFile | null> {
  const result = await DocumentPicker.getDocumentAsync({
    type: '*/*',
    copyToCacheDirectory: true,
    multiple: false,
  });
  if (result.canceled) return null;
  const asset = result.assets[0];
  if (!asset) return null;
  if (typeof asset.size === 'number' && asset.size > MAX_SYNC_FILE_BYTES) {
    throw new AppError('El archivo es demasiado grande para ser de Reventa.');
  }
  const text = await new File(asset.uri).text();
  return parseSyncFile(text, SCHEMA_VERSION);
}

/** Fusiona un archivo ya validado y refresca la app. Importarlo dos veces no cambia nada. */
export async function importSyncFile(file: SyncFile): Promise<MergeReport> {
  const report = await applyChanges(file.data, getSyncContext());
  await refreshAllStores(toUserRemap(report.userMerges));
  return report;
}