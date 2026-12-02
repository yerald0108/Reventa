import { AppState, type AppStateStatus } from 'react-native';
import { onLocalChange } from '@/db/change-events';
import { useSyncStore } from './sync-store';

const DEBOUNCE_MS = 4000;
const INTERVAL_MS = 60000;

let stop: (() => void) | null = null;

/**
 * Sincronización automática en segundo plano. Nunca bloquea la app:
 *  - tras guardar algo, espera unos segundos y sincroniza;
 *  - al volver a la app y cada minuto, sincroniza (trae lo del otro dueño);
 *  - si no hay internet, el error se guarda en el estado y se reintenta solo.
 * Sin grupo configurado no hace nada.
 */
export function startAutoSync(): () => void {
  if (stop) return stop;

  const run = () => {
    if (useSyncStore.getState().workspaceId) void useSyncStore.getState().syncNow();
  };

  let timer: ReturnType<typeof setTimeout> | null = null;
  const unsubscribeChanges = onLocalChange(() => {
    if (!useSyncStore.getState().workspaceId) return;
    if (timer) clearTimeout(timer);
    timer = setTimeout(run, DEBOUNCE_MS);
  });

  const appStateSub = AppState.addEventListener('change', (state: AppStateStatus) => {
    if (state === 'active') run();
  });
  const interval = setInterval(run, INTERVAL_MS);

  run();

  stop = () => {
    unsubscribeChanges();
    appStateSub.remove();
    clearInterval(interval);
    if (timer) clearTimeout(timer);
    stop = null;
  };
  return stop;
}