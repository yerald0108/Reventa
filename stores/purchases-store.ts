import { create } from 'zustand';
import { listPurchases, recordPurchase } from '@/db/repositories/purchases';
import { toUserMessage } from '@/lib/errors';
import type { Purchase, PurchaseDraft } from '@/lib/schemas';
import type { LoadStatus } from '@/types';
import { useInventoryStore } from './inventory-store';
import { requireActor } from './session-store';

interface PurchasesState {
  status: LoadStatus;
  error: string | null;
  purchases: Purchase[];

  load: () => Promise<void>;
  addPurchase: (draft: PurchaseDraft) => Promise<Purchase>;
}

export const usePurchasesStore = create<PurchasesState>((set, get) => ({
  status: 'idle',
  error: null,
  purchases: [],

  load: async () => {
    set({ status: 'loading', error: null });
    try {
      set({ status: 'ready', purchases: await listPurchases() });
    } catch (error) {
      set({ status: 'error', error: toUserMessage(error) });
    }
  },

  addPurchase: async (draft) => {
    const { purchase } = await recordPurchase(draft, requireActor());
    // La compra cambia el stock y el costo promedio: se refrescan ambos.
    await Promise.all([get().load(), useInventoryStore.getState().load()]);
    return purchase;
  },
}));