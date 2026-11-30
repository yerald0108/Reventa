import { create } from 'zustand';
import { SETTINGS_KEYS } from '@/constants/config';
import { getSetting, setSetting } from '@/db/repositories/settings';
import { createUser, listUsers } from '@/db/repositories/users';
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
  /** Dueño que usa ESTE teléfono. */
  currentUserId: string | null;

  init: () => Promise<void>;
  createProfile: (draft: UserDraft, options?: { select?: boolean }) => Promise<User>;
  selectUser: (userId: string) => Promise<void>;
}

export const useSessionStore = create<SessionState>((set, get) => ({
  status: 'idle',
  error: null,
  deviceId: null,
  users: [],
  currentUserId: null,

  init: async () => {
    set({ status: 'loading', error: null });
    try {
      let deviceId = await getSetting(SETTINGS_KEYS.deviceId);
      if (!deviceId) {
        deviceId = newId();
        await setSetting(SETTINGS_KEYS.deviceId, deviceId);
      }

      const users = await listUsers();
      const savedUserId = await getSetting(SETTINGS_KEYS.currentUserId);
      const currentUserId = users.some((user) => user.id === savedUserId)
        ? savedUserId
        : null;

      set({ status: 'ready', deviceId, users, currentUserId });
    } catch (error) {
      set({ status: 'error', error: toUserMessage(error) });
    }
  },

  createProfile: async (draft, options) => {
    const { deviceId, currentUserId } = get();
    if (!deviceId) throw new AppError('La app todavía no está lista.');

    const user = await createUser(draft, {
      deviceId,
      actorId: currentUserId ?? undefined,
    });
    set((state) => ({ users: [...state.users, user] }));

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