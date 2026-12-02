import { useHistoryStore } from './history-store';
import { useInventoryStore } from './inventory-store';
import { usePurchasesStore } from './purchases-store';
import { useSessionStore } from './session-store';
import { useShiftStore } from './shift-store';

/** Recarga todo lo que se ve en pantalla después de que llegaron datos de fuera. */
export async function refreshAllStores(remap?: Record<string, string>): Promise<void> {
  await useSessionStore.getState().reload(remap);
  await Promise.all([
    useInventoryStore.getState().load(),
    usePurchasesStore.getState().load(),
    useShiftStore.getState().load(),
    useHistoryStore.getState().load(),
  ]);
}

/** Convierte la lista de perfiles unificados en un mapa duplicado -> original. */
export const toUserRemap = (
  merges: readonly { loserId: string; winnerId: string }[],
): Record<string, string> => Object.fromEntries(merges.map((m) => [m.loserId, m.winnerId]));