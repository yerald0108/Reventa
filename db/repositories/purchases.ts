import { weightedAverageBoxCost, totalUnits } from '@/lib/calculations';
import { AppError } from '@/lib/errors';
import {
  purchaseDraftSchema,
  purchaseSchema,
  type Product,
  type PurchaseDraft,
  type Purchase,
} from '@/lib/schemas';
import type { Actor } from '@/types';
import { getDb } from '../client';
import { findById, stampUpdate, updateRecord } from '../repository';
import { PRODUCTS } from '../tables';
import { insertMovement } from './movements';
import { getStockForProduct } from './stock';

export { listPurchases } from './movements';

/**
 * Registra una compra: suma cajas al stock (vía movimiento) y recalcula el
 * costo de la caja por promedio ponderado. Todo en una sola transacción.
 */
export async function recordPurchase(
  input: PurchaseDraft,
  actor: Actor,
): Promise<{ purchase: Purchase; product: Product }> {
  const draft = purchaseDraftSchema.parse(input);
  const db = await getDb();
  let result: { purchase: Purchase; product: Product } | undefined;

  await db.withTransactionAsync(async () => {
    const product = await findById(db, PRODUCTS, draft.productId);
    if (!product) throw new AppError('El producto ya no existe.');

    // El costo se promedia con el stock ANTES de sumar esta compra.
    const stock = await getStockForProduct(db, product.id);
    const boxCost = weightedAverageBoxCost({
      currentUnits: totalUnits(stock, product.unitsPerBox),
      currentBoxCost: product.boxCost,
      unitsPerBox: product.unitsPerBox,
      purchasedBoxes: draft.quantity,
      purchaseBoxCost: draft.totalCost / draft.quantity,
    });

    const movement = await insertMovement(db, draft, actor);
    const updated = await updateRecord(db, PRODUCTS, {
      ...product,
      boxCost,
      ...stampUpdate(actor),
    });
    result = { purchase: purchaseSchema.parse(movement), product: updated };
  });

  if (!result) throw new AppError('No se pudo registrar la compra.');
  return result;
}