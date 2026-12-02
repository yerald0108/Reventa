import { create } from 'zustand';
import {
  listShiftMovements,
  recordBoxOpen,
  recordExpense,
  recordSale,
  recordWaste,
} from '@/db/repositories/shift-movements';
import { listOpenShifts } from '@/db/repositories/shift-merge';
import { closeShift, getOpenShift, openShift } from '@/db/repositories/shifts';
import { AppError, toUserMessage } from '@/lib/errors';
import type {
  BoxOpenFormValues,
  CloseShiftFormValues,
  ExpenseFormValues,
  Movement,
  OpenShiftFormValues,
  SaleFormValues,
  Shift,
  WasteFormValues,
} from '@/lib/schemas';
import type { LoadStatus } from '@/types';
import { useHistoryStore } from './history-store';
import { useInventoryStore } from './inventory-store';
import { requireActor } from './session-store';

interface ShiftState {
  status: LoadStatus;
  error: string | null;
  /** Turno abierto, o null si no hay ninguno. */
  shift: Shift | null;
  /** Movimientos del turno abierto, del más reciente al más antiguo. */
  movements: Movement[];
  /** Turnos abiertos que hay ahora; más de uno (tras sincronizar) se puede fusionar. */
  openCount: number;

  load: () => Promise<void>;
  open: (values: OpenShiftFormValues) => Promise<Shift>;
  addSale: (values: SaleFormValues) => Promise<void>;
  addBoxOpen: (values: BoxOpenFormValues) => Promise<void>;
  addWaste: (values: WasteFormValues) => Promise<void>;
  addExpense: (values: ExpenseFormValues) => Promise<void>;
  /** Cierra el turno abierto y devuelve el turno ya cerrado. */
  close: (values: CloseShiftFormValues) => Promise<Shift>;
}

export const useShiftStore = create<ShiftState>((set, get) => {
  const requireShift = (): Shift => {
    const { shift } = get();
    if (!shift) throw new AppError('Abre un turno primero.');
    return shift;
  };

  /** Tras cada movimiento se refrescan el turno y el stock del inventario. */
  const refresh = () => Promise.all([get().load(), useInventoryStore.getState().load()]);

  return {
    status: 'idle',
    error: null,
    shift: null,
    movements: [],
    openCount: 0,

    load: async () => {
      // Solo muestra "cargando" la primera vez; los refrescos son silenciosos.
      if (get().status !== 'ready') set({ status: 'loading', error: null });
      try {
        const [shift, openShifts] = await Promise.all([getOpenShift(), listOpenShifts()]);
        const movements = shift ? await listShiftMovements(shift.id) : [];
        set({ status: 'ready', error: null, shift, movements, openCount: openShifts.length });
      } catch (error) {
        set({ status: 'error', error: toUserMessage(error) });
      }
    },

    open: async (values) => {
      const shift = await openShift(values, requireActor());
      await get().load();
      return shift;
    },

    addSale: async (values) => {
      await recordSale(requireShift().id, values, requireActor());
      await refresh();
    },

    addBoxOpen: async (values) => {
      await recordBoxOpen(requireShift().id, values, requireActor());
      await refresh();
    },

    addWaste: async (values) => {
      await recordWaste(requireShift().id, values, requireActor());
      await refresh();
    },

    addExpense: async (values) => {
      await recordExpense(requireShift().id, values, requireActor());
      await refresh();
    },

    close: async (values) => {
      const closed = await closeShift(requireShift().id, values, requireActor());
      // El cierre puede crear mermas/ajustes: se refrescan turno, stock e historial.
      await Promise.all([refresh(), useHistoryStore.getState().load()]);
      return closed;
    },
  };
});