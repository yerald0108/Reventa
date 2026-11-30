import { z } from 'zod';
import type { StockLevel } from '@/types';
import { getDb, type Db } from '../client';

const stockRowSchema = z.object({
  product_id: z.string(),
  boxes: z.number().int(),
  loose: z.number().int(),
});

const STOCK_SELECT = `
  SELECT product_id,
         COALESCE(SUM(boxes_delta), 0) AS boxes,
         COALESCE(SUM(loose_delta), 0) AS loose
  FROM movements
  WHERE deleted_at IS NULL AND product_id IS NOT NULL`;

/** Stock de todos los productos: suma de los deltas de sus movimientos activos. */
export async function getStockByProduct(): Promise<Map<string, StockLevel>> {
  const db = await getDb();
  const rows = await db.getAllAsync<unknown>(`${STOCK_SELECT} GROUP BY product_id`);
  const map = new Map<string, StockLevel>();
  for (const row of rows) {
    const parsed = stockRowSchema.parse(row);
    map.set(parsed.product_id, { boxes: parsed.boxes, loose: parsed.loose });
  }
  return map;
}

/** Stock de un producto, usando la conexión de una transacción en curso. */
export async function getStockForProduct(db: Db, productId: string): Promise<StockLevel> {
  const row = await db.getFirstAsync<unknown>(
    `${STOCK_SELECT} AND product_id = ? GROUP BY product_id`,
    [productId],
  );
  if (!row) return { boxes: 0, loose: 0 };
  const parsed = stockRowSchema.parse(row);
  return { boxes: parsed.boxes, loose: parsed.loose };
}

/**
 * Stock de todos los productos hasta un instante (por fecha del movimiento).
 * Con `untilIso` null equivale al stock actual. Sirve para saber con qué stock
 * abrió y con cuál cerró un turno, sin guardar copias que se desactualicen.
 */
export async function getStockByProductAt(
  db: Db,
  untilIso: string | null,
): Promise<Map<string, StockLevel>> {
  const rows =
    untilIso === null
      ? await db.getAllAsync<unknown>(`${STOCK_SELECT} GROUP BY product_id`)
      : await db.getAllAsync<unknown>(
          `${STOCK_SELECT} AND occurred_at <= ? GROUP BY product_id`,
          [untilIso],
        );
  const map = new Map<string, StockLevel>();
  for (const row of rows) {
    const parsed = stockRowSchema.parse(row);
    map.set(parsed.product_id, { boxes: parsed.boxes, loose: parsed.loose });
  }
  return map;
}