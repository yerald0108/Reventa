import * as Crypto from 'expo-crypto';

export const newId = (): string => Crypto.randomUUID();

/** Timestamp ISO 8601 UTC. Se compara como texto al resolver conflictos (gana el más reciente). */
export const nowIso = (): string => new Date().toISOString();