import { costPerLoose } from '@/lib/calculations';
import { AppError } from '@/lib/errors';
import { nowIso } from '@/lib/ids';
import {
  productDraftSchema,
  type Product,
  type ProductDraft,
} from '@/lib/schemas';
import type { Actor, StockLevel } from '@/types';
import { getDb } from '../client';
import {
  findById,
  insertRecord,
  listActive,
  stampCreate,
  stampUpdate,
  updateRecord,
} from '../repository';
import { PRODUCTS } from '../tables';
import { insertMovement } from './movements';

export async function listProducts(): Promise<Product[]> {
  const db = await getDb();
  return listActive(db, PRODUCTS, 'name COLLATE NOCASE ASC');
}

/**
 * Crea un producto. Si ya hay existencias, se registran como un movimiento
 * de ajuste "stock inicial" (el stock siempre sale de movimientos).
 */
export async function createProduct(
  input: ProductDraft,
  initialStock: StockLevel,
  actor: Actor,
): Promise<Product> {
  const draft = productDraftSchema.parse(input);
  const db = await getDb();
  let created: Product | undefined;

  await db.withTransactionAsync(async () => {
    created = await insertRecord(db, PRODUCTS, { ...draft, ...stampCreate(actor) });

    if (initialStock.boxes > 0 || initialStock.loose > 0) {
      await insertMovement(
        db,
        {
          type: 'adjustment',
          shiftId: null,
          occurredAt: nowIso(),
          note: null,
          productId: created.id,
          reason: 'initial_stock',
          boxesChange: initialStock.boxes,
          looseChange: initialStock.loose,
          unitCost: costPerLoose(draft.boxCost, draft.unitsPerBox),
        },
        actor,
      );
    }
  });

  if (!created) throw new AppError('No se pudo crear el producto.');
  return created;
}

export async function updateProduct(
  id: string,
  input: ProductDraft,
  actor: Actor,
): Promise<Product> {
  const draft = productDraftSchema.parse(input);
  const db = await getDb();
  const current = await findById(db, PRODUCTS, id);
  if (!current) throw new AppError('El producto ya no existe.');
  return updateRecord(db, PRODUCTS, { ...current, ...draft, ...stampUpdate(actor) });
}