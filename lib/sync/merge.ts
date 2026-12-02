/**
 * Regla única de fusión (la usan el archivo manual y Supabase):
 * gana el cambio más reciente (`updatedAt`); si hay empate exacto gana el de
 * `deviceId` mayor, así los dos teléfonos eligen siempre al mismo ganador.
 * Si es idéntico, no se hace nada: importar dos veces no duplica ni cambia nada.
 */
export interface VersionStamp {
  updatedAt: string;
  deviceId: string;
}

export type MergeDecision = 'insert' | 'replace' | 'keep';

/** > 0 si `a` es más reciente que `b`. Las fechas ISO UTC se comparan como texto. */
export function compareVersions(a: VersionStamp, b: VersionStamp): number {
  if (a.updatedAt !== b.updatedAt) return a.updatedAt > b.updatedAt ? 1 : -1;
  if (a.deviceId !== b.deviceId) return a.deviceId > b.deviceId ? 1 : -1;
  return 0;
}

export function decideMerge(local: VersionStamp | null, incoming: VersionStamp): MergeDecision {
  if (!local) return 'insert';
  return compareVersions(incoming, local) > 0 ? 'replace' : 'keep';
}