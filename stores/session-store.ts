import { create } from 'zustand';
import { SETTINGS_KEYS } from '@/constants/config';
import { getSetting, setSetting } from '@/db/repositories/settings';
import { createUser, listAllUsers, listUsers } from '@/db/repositories/users';
import { AppError, toUserMessage } from '@/lib/errors';
import { newId } from '@/lib/ids';
import type { User, UserDraft } from '@/lib/schemas';
import type { Actor, LoadStatus } from '@/types';

interface SessionState {
  status: LoadStatus;
  error: string | null;
  /** Identifica este teléfono; se genera una vez y se guarda localmente. */
  deviceId: string | null;
  users: User[];
  /** Incluye perfiles unificados: sirve para mostrar el nombre de quien hizo cada movimiento. */
  allUsers: User[];
  /** Dueño que usa ESTE teléfono. */
  currentUserId: string | null;

  init: () => Promise<void>;
  /** Relee los perfiles tras sincronizar; `remap` lleva los perfiles unificados a su original. */
  reload: (remap?: Record<string, string>) => Promise<void>;
  createProfile: (draft: UserDraft, options?: { select?: boolean }) => Promise<User>;
  selectUser: (userId: string) => Promise<void>;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  status: 'idle',
  error: null,
  deviceId: null,
  users: [],
  allUsers: [],
  currentUserId: null,

  init: async () => {
    set({ status: 'loading', error: null });
    try {
      let deviceId = await getSetting(SETTINGS_KEYS.deviceId);
      if (!deviceId) {
        deviceId = newId();
        await setSetting(SETTINGS_KEYS.deviceId, deviceId);
      }

      const [users, allUsers] = await Promise.all([listUsers(), listAllUsers()]);
      const savedUserId = await getSetting(SETTINGS_KEYS.currentUserId);
      const currentUserId = users.some((user) => user.id === savedUserId)
        ? savedUserId
        : null;

      set({ status: 'ready', deviceId, users, allUsers, currentUserId });
    } catch (error) {
      set({ status: 'error', error: toUserMessage(error) });
    }
  },

  reload: async (remap) => {
    const [users, allUsers] = await Promise.all([listUsers(), listAllUsers()]);
    let currentUserId = get().currentUserId;
    if (currentUserId && remap?.[currentUserId]) {
      currentUserId = remap[currentUserId];
      await setSetting(SETTINGS_KEYS.currentUserId, currentUserId);
    }
    if (currentUserId && !users.some((user) => user.id === currentUserId)) currentUserId = null;
    set({ users, allUsers, currentUserId });
  },

  createProfile: async (draft, options) => {
    const { deviceId, currentUserId } = get();
    if (!deviceId) throw new AppError('La app todavía no está lista.');

    const user = await createUser(draft, {
      deviceId,
      actorId: currentUserId ?? undefined,
    });
    set((state) => ({ users: [...state.users, user], allUsers: [...state.allUsers, user] }));

    // El primer perfil del teléfono queda seleccionado automáticamente.
    if (options?.select || !currentUserId) {
      await get().selectUser(user.id);
    }
    return user;
  },

  selectUser: async (userId) => {
    await setSetting(SETTINGS_KEYS.currentUserId, userId);
    set({ currentUserId: userId });
  },
}));

/** Autor y teléfono para estampar en cada escritura. */
export function requireActor(): Actor {
  const { deviceId, currentUserId } = useSessionStore.getState();
  if (!deviceId || !currentUserId) {
    throw new AppError('Elige tu perfil antes de registrar datos.');
  }
  return { userId: currentUserId, deviceId };
}

export const selectCurrentUser = (state: SessionState): User | null =>
  state.users.find((user) => user.id === state.currentUserId) ?? null;

/** Datos que necesita la fusión para firmar los cambios derivados (turno editado, perfiles unificados). */
export function getSyncContext(): { deviceId: string; userId: string | null } {
  const { deviceId, currentUserId } = useSessionStore.getState();
  if (!deviceId) throw new AppError('La app todavía no está lista.');
  return { deviceId, userId: currentUserId };
}