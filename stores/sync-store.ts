import { create } from 'zustand';
import { SETTINGS_KEYS } from '@/constants/config';
import { runCloudSync } from '@/db/remote/cloud-sync';
import type { SyncRemote } from '@/db/remote/remote';
import { isCloudConfigured } from '@/db/remote/supabase-client';
import { supabaseRemote } from '@/db/remote/supabase-remote';
import { deleteSetting, getSetting, setSetting } from '@/db/repositories/settings';
import type { MergeReport } from '@/db/repositories/sync';
import { toUserMessage } from '@/lib/errors';
import { joinCodeSchema } from '@/lib/schemas';
import { refreshAllStores, toUserRemap } from './refresh';
import { getSyncContext } from './session-store';

export type CloudStatus = 'idle' | 'syncing' | 'error';

interface SyncState {
  /** Hay servidor configurado (variables de entorno) en esta compilación. */
  configured: boolean;
  workspaceId: string | null;
  workspaceCode: string | null;
  status: CloudStatus;
  /** Último error de red o del servidor. Los cambios locales siguen guardados y pendientes. */
  error: string | null;
  lastSyncAt: string | null;
  /** Qué llegó del servidor en la última pasada (null si nada). */
  lastReport: MergeReport | null;
  /** Filas del servidor descartadas por no cumplir el esquema. */
  lastInvalid: number;

  init: () => Promise<void>;
  createGroup: () => Promise<void>;
  joinGroup: (code: string) => Promise<void>;
  /** Sincroniza ya. Si ya hay una en curso, pide otra al terminar (no se pierde ningún cambio). */
  syncNow: () => Promise<void>;
  leaveGroup: () => Promise<void>;
}

let remote: SyncRemote = supabaseRemote;
let running: Promise<void> | null = null;
let again = false;

/** Cambia el servidor (las pruebas usan uno en memoria). */
export function setSyncRemote(next: SyncRemote): void {
  remote = next;
}

const CURSOR_KEYS = [
  SETTINGS_KEYS.syncPullCursor,
  SETTINGS_KEYS.syncPushCursor,
  SETTINGS_KEYS.syncLastAt,
] as const;

async function resetCursors(): Promise<void> {
  for (const key of CURSOR_KEYS) await deleteSetting(key);
}

export const useSyncStore = create<SyncState>((set, get) => ({
  configured: false,
  workspaceId: null,
  workspaceCode: null,
  status: 'idle',
  error: null,
  lastSyncAt: null,
  lastReport: null,
  lastInvalid: 0,

  init: async () => {
    const [workspaceId, workspaceCode, lastSyncAt] = await Promise.all([
      getSetting(SETTINGS_KEYS.syncWorkspaceId),
      getSetting(SETTINGS_KEYS.syncWorkspaceCode),
      getSetting(SETTINGS_KEYS.syncLastAt),
    ]);
    set({ configured: isCloudConfigured(), workspaceId, workspaceCode, lastSyncAt });
  },

  createGroup: async () => {
    set({ status: 'syncing', error: null });
    try {
      const group = await remote.createWorkspace();
      await resetCursors();
      await setSetting(SETTINGS_KEYS.syncWorkspaceId, group.id);
      await setSetting(SETTINGS_KEYS.syncWorkspaceCode, group.code);
      set({ workspaceId: group.id, workspaceCode: group.code, status: 'idle' });
    } catch (error) {
      set({ status: 'error', error: toUserMessage(error) });
      throw error;
    }
    await get().syncNow();
  },

  joinGroup: async (rawCode) => {
    const parsed = joinCodeSchema.parse({ code: rawCode });
    // Igual que el servidor: sin espacios ni guiones, en mayúsculas.
    const code = parsed.code.replace(/[^A-Za-z0-9]/g, '').toUpperCase();
    set({ status: 'syncing', error: null });
    try {
      const id = await remote.joinWorkspace(code);
      await resetCursors();
      await setSetting(SETTINGS_KEYS.syncWorkspaceId, id);
      await setSetting(SETTINGS_KEYS.syncWorkspaceCode, code);
      set({ workspaceId: id, workspaceCode: code, status: 'idle' });
    } catch (error) {
      set({ status: 'error', error: toUserMessage(error) });
      throw error;
    }
    await get().syncNow();
  },

  syncNow: async () => {
    if (!get().workspaceId) return;
    if (running) {
      again = true;
      return running;
    }
    running = (async () => {
      do {
        again = false;
        set({ status: 'syncing', error: null });
        try {
          const result = await runCloudSync(remote, getSyncContext());
          set({
            status: 'idle',
            error: null,
            lastSyncAt: await getSetting(SETTINGS_KEYS.syncLastAt),
            lastReport: result.report,
            lastInvalid: result.invalid,
          });
          if (result.report && result.report.inserted + result.report.replaced > 0) {
            await refreshAllStores(toUserRemap(result.report.userMerges));
          }
        } catch (error) {
          // Sin internet o servidor caído: no pasa nada, se reintenta más tarde.
          set({ status: 'error', error: toUserMessage(error) });
          again = false;
        }
      } while (again);
    })().finally(() => {
      running = null;
    });
    return running;
  },

  leaveGroup: async () => {
    await deleteSetting(SETTINGS_KEYS.syncWorkspaceId);
    await deleteSetting(SETTINGS_KEYS.syncWorkspaceCode);
    await resetCursors();
    set({
      workspaceId: null,
      workspaceCode: null,
      status: 'idle',
      error: null,
      lastSyncAt: null,
      lastReport: null,
      lastInvalid: 0,
    });
  },
}));