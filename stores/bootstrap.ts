import { startAutoSync } from './auto-sync';
import { useHistoryStore } from './history-store';
import { useInventoryStore } from './inventory-store';
import { usePurchasesStore } from './purchases-store';
import { useSessionStore } from './session-store';
import { useShiftStore } from './shift-store';
import { useSyncStore } from './sync-store';

/** Arranque de la app: sesión primero, luego los datos de cada dominio. */
export async function bootstrapApp(): Promise<void> {
  await useSessionStore.getState().init();
  if (useSessionStore.getState().status !== 'ready') return;
  await Promise.all([
    useInventoryStore.getState().load(),
    usePurchasesStore.getState().load(),
    useShiftStore.getState().load(),
    useHistoryStore.getState().load(),
  ]);

  // Sincronización con el servidor: no bloquea el arranque y no falla sin internet.
  await useSyncStore.getState().init();
  startAutoSync();
}