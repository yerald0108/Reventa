import { checkAvailability, checkBoxesToOpen } from '@/lib/availability';
import { costPerLoose } from '@/lib/calculations';
import { AppError } from '@/lib/errors';
import { nowIso } from '@/lib/ids';
import {
  boxOpenFormSchema,
  boxOpenSchema,
  expenseFormSchema,
  expenseSchema,
  saleFormSchema,
  saleSchema,
  wasteFormSchema,
  wasteSchema,
  type BoxOpen,
  type BoxOpenFormValues,
  type Expense,
  type ExpenseFormValues,
  type Movement,
  type Product,
  type Sale,
  type SaleFormValues,
  type Waste,
  type WasteFormValues,
} from '@/lib/schemas';
import type { Actor, StockLevel } from '@/types';
import { getDb, type Db } from '../client';
import { findById, listActive, stampUpdate, updateRecord } from '../repository';
import { MOVEMENTS, PRODUCTS, SHIFTS } from '../tables';
import { insertMovement } from './movements';
import { getStockForProduct } from './stock';

const SHIFT_TYPES = "('sale','box_open','waste','expense')";

/** Movimientos activos del turno, del más reciente al más antiguo. */
export async function listShiftMovements(shiftId: string): Promise<Movement[]> {
  const db = await getDb();
  return listActive(
    db,
    MOVEMENTS,
    'occurred_at DESC, created_at DESC',
    `AND shift_id = ? AND type IN ${SHIFT_TYPES}`,
    [shiftId],
  );
}

async function assertOpenShift(db: Db, shiftId: string): Promise<void> {
  const shift = await findById(db, SHIFTS, shiftId);
  if (!shift) throw new AppError('El turno ya no existe.');
  if (shift.closedAt !== null) throw new AppError('El turno ya está cerrado.');
}

async function loadProduct(
  db: Db,
  productId: string,
): Promise<{ product: Product; stock: StockLevel }> {
  const product = await findById(db, PRODUCTS, productId);
  if (!product) throw new AppError('El producto ya no existe.');
  return { product, stock: await getStockForProduct(db, productId) };
}

/** Costo de UNA unidad de la presentación, con el costo vigente del producto. */
function unitCostFor(product: Product, presentation: 'box' | 'loose'): number {
  return presentation === 'box'
    ? product.boxCost
    : costPerLoose(product.boxCost, product.unitsPerBox);
}

/**
 * Venta. Guarda el costo unitario del momento (los cambios futuros de costo
 * no alteran ganancias pasadas) y, si es de sueltos, recuerda el precio como
 * sugerencia para la próxima venta. Falla sin escribir nada si no hay stock.
 */
export async function recordSale(
  shiftId: string,
  input: SaleFormValues,
  actor: Actor,
): Promise<Sale> {
  const values = saleFormSchema.parse(input);
  const db = await getDb();
  let result: Sale | undefined;

  await db.withTransactionAsync(async () => {
    await assertOpenShift(db, shiftId);
    const { product, stock } = await loadProduct(db, values.productId);

    const availability = checkAvailability(stock, values.presentation, values.quantity);
    if (!availability.ok) throw new AppError(availability.message);

    const movement = await insertMovement(
      db,
      {
        type: 'sale',
        shiftId,
        occurredAt: nowIso(),
        note: null,
        ...values,
        unitCost: unitCostFor(product, values.presentation),
      },
      actor,
    );

    if (values.presentation === 'loose') {
      await updateRecord(db, PRODUCTS, {
        ...product,
        lastLoosePrice: values.unitPrice,
        ...stampUpdate(actor),
      });
    }
    result = saleSchema.parse(movement);
  });

  if (!result) throw new AppError('No se pudo registrar la venta.');
  return result;
}

/** Apertura manual de caja: solo ocurre cuando la persona la pide. */
export async function recordBoxOpen(
  shiftId: string,
  input: BoxOpenFormValues,
  actor: Actor,
): Promise<BoxOpen> {
  const values = boxOpenFormSchema.parse(input);
  const db = await getDb();
  let result: BoxOpen | undefined;

  await db.withTransactionAsync(async () => {
    await assertOpenShift(db, shiftId);
    const { product, stock } = await loadProduct(db, values.productId);

    const availability = checkBoxesToOpen(stock, values.quantity);
    if (!availability.ok) throw new AppError(availability.message);

    const movement = await insertMovement(
      db,
      {
        type: 'box_open',
        shiftId,
        occurredAt: nowIso(),
        note: null,
        productId: values.productId,
        quantity: values.quantity,
        unitsPerBox: product.unitsPerBox,
      },
      actor,
    );
    result = boxOpenSchema.parse(movement);
  });

  if (!result) throw new AppError('No se pudo abrir la caja.');
  return result;
}

/** Merma valorada al costo vigente. */
export async function recordWaste(
  shiftId: string,
  input: WasteFormValues,
  actor: Actor,
): Promise<Waste> {
  const values = wasteFormSchema.parse(input);
  const db = await getDb();
  let result: Waste | undefined;

  await db.withTransactionAsync(async () => {
    await assertOpenShift(db, shiftId);
    const { product, stock } = await loadProduct(db, values.productId);

    const availability = checkAvailability(stock, values.presentation, values.quantity);
    if (!availability.ok) throw new AppError(availability.message);

    const movement = await insertMovement(
      db,
      {
        type: 'waste',
        shiftId,
        occurredAt: nowIso(),
        note: null,
        ...values,
        unitCost: unitCostFor(product, values.presentation),
      },
      actor,
    );
    result = wasteSchema.parse(movement);
  });

  if (!result) throw new AppError('No se pudo registrar la merma.');
  return result;
}

/** Otras salidas de dinero (transporte, etc.). */
export async function recordExpense(
  shiftId: string,
  input: ExpenseFormValues,
  actor: Actor,
): Promise<Expense> {
  const values = expenseFormSchema.parse(input);
  const db = await getDb();
  let result: Expense | undefined;

  await db.withTransactionAsync(async () => {
    await assertOpenShift(db, shiftId);
    const movement = await insertMovement(
      db,
      { type: 'expense', shiftId, occurredAt: nowIso(), note: null, ...values },
      actor,
    );
    result = expenseSchema.parse(movement);
  });

  if (!result) throw new AppError('No se pudo registrar el gasto.');
  return result;
}