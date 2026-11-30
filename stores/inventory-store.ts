import { create } from 'zustand';
import {
  createProduct,
  listProducts,
  updateProduct,
} from '@/db/repositories/products';
import { getStockByProduct } from '@/db/repositories/stock';
import { toUserMessage } from '@/lib/errors';
import type { Product, ProductDraft } from '@/lib/schemas';
import type { LoadStatus, ProductWithStock, StockLevel } from '@/types';
import { requireActor } from './session-store';

interface InventoryState {
  status: LoadStatus;
  error: string | null;
  items: ProductWithStock[];

  load: () => Promise<void>;
  addProduct: (draft: ProductDraft, initialStock: StockLevel) => Promise<Product>;
  editProduct: (id: string, draft: ProductDraft) => Promise<Product>;
}

export const useInventoryStore = create<InventoryState>((set, get) => ({
  status: 'idle',
  error: null,
  items: [],

  load: async () => {
    set({ status: 'loading', error: null });
    try {
      const [products, stockByProduct] = await Promise.all([
        listProducts(),
        getStockByProduct(),
      ]);
      set({
        status: 'ready',
        items: products.map((product) => ({
          product,
          stock: stockByProduct.get(product.id) ?? { boxes: 0, loose: 0 },
        })),
      });
    } catch (error) {
      set({ status: 'error', error: toUserMessage(error) });
    }
  },

  addProduct: async (draft, initialStock) => {
    const product = await createProduct(draft, initialStock, requireActor());
    await get().load();
    return product;
  },

  editProduct: async (id, draft) => {
    const product = await updateProduct(id, draft, requireActor());
    await get().load();
    return product;
  },
}));