import type { Product } from '@/lib/schemas';

/**
 * Tipos compartidos que NO son entidades persistidas.
 * Las entidades (User, Product, Shift, Movement...) se derivan de sus
 * esquemas Zod en lib/schemas con z.infer.
 */

/** Quién escribe un cambio: se estampa en createdBy/updatedBy/deviceId. */
export interface Actor {
  userId: string;
  deviceId: string;
}

/** Stock calculado a partir de los movimientos (suma de deltas). */
export interface StockLevel {
  /** Cajas cerradas. */
  boxes: number;
  /** Sueltos. */
  loose: number;
}

export type StockStatus = 'ok' | 'low' | 'out';

export interface ProductWithStock {
  product: Product;
  stock: StockLevel;
}

export type LoadStatus = 'idle' | 'loading' | 'ready' | 'error';