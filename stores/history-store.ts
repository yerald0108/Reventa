import { create } from 'zustand';
import {
  listClosedShiftEntries,
  type ClosedShiftEntry,
} from '@/db/repositories/shift-summary';
import { toUserMessage } from '@/lib/errors';
import type { LoadStatus } from '@/types';

interface HistoryState {
  status: LoadStatus;
  error: string | null;
  /** Turnos cerrados con su resumen, del más reciente al más antiguo. */
  entries: ClosedShiftEntry[];

  load: () => Promise<void>;
}

export const useHistoryStore = create<HistoryState>((set, get) => ({
  status: 'idle',
  error: null,
  entries: [],

  load: async () => {
    // Solo muestra "cargando" la primera vez; los refrescos son silenciosos.
    if (get().status !== 'ready') set({ status: 'loading', error: null });
    try {
      set({ status: 'ready', error: null, entries: await listClosedShiftEntries() });
    } catch (error) {
      set({ status: 'error', error: toUserMessage(error) });
    }
  },
}));