import { useInventoryStore } from './inventory-store';
import { usePurchasesStore } from './purchases-store';
import { useSessionStore } from './session-store';

/** Arranque de la app: sesión primero, luego los datos de cada dominio. */
export async function bootstrapApp(): Promise<void> {
  await useSessionStore.getState().init();
  if (useSessionStore.getState().status !== 'ready') return;
  await Promise.all([
    useInventoryStore.getState().load(),
    usePurchasesStore.getState().load(),
  ]);
}