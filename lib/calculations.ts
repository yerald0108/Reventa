import type { Product } from '@/lib/schemas';
import type { StockLevel, StockStatus } from '@/types';

/** Redondeo a 4 decimales para evitar ruido de coma flotante al guardar costos. */
export const roundMoney = (value: number): number =>
  Math.round(value * 10_000) / 10_000;

/** Costo por suelto = costo de la caja ÷ sueltos por caja. */
export const costPerLoose = (boxCost: number, unitsPerBox: number): number =>
  boxCost / unitsPerBox;

export const profitPerBox = (boxPrice: number, boxCost: number): number =>
  boxPrice - boxCost;

export const profitPerLoose = (
  loosePrice: number,
  boxCost: number,
  unitsPerBox: number,
): number => loosePrice - costPerLoose(boxCost, unitsPerBox);

/** Total de unidades base (sueltos) que hay entre cajas cerradas y sueltos. */
export const totalUnits = (stock: StockLevel, unitsPerBox: number): number =>
  stock.boxes * unitsPerBox + stock.loose;

/**
 * Nuevo costo por caja tras una compra, por promedio ponderado.
 * Si no hay existencias, el costo pasa a ser el de la compra.
 */
export function weightedAverageBoxCost(args: {
  currentUnits: number;
  currentBoxCost: number;
  unitsPerBox: number;
  purchasedBoxes: number;
  purchaseBoxCost: number;
}): number {
  const { currentUnits, currentBoxCost, unitsPerBox, purchasedBoxes, purchaseBoxCost } =
    args;
  const currentBoxesEquivalent = currentUnits / unitsPerBox;
  if (currentBoxesEquivalent <= 0) return roundMoney(purchaseBoxCost);
  const totalBoxes = currentBoxesEquivalent + purchasedBoxes;
  return roundMoney(
    (currentBoxesEquivalent * currentBoxCost + purchasedBoxes * purchaseBoxCost) /
      totalBoxes,
  );
}

/** 'out' sin existencias, 'low' al llegar (o bajar de) el stock mínimo. */
export function getStockStatus(product: Product, stock: StockLevel): StockStatus {
  const units = totalUnits(stock, product.unitsPerBox);
  if (units <= 0) return 'out';
  if (units <= product.minStockBoxes * product.unitsPerBox) return 'low';
  return 'ok';
}

export interface ProductMetrics {
  costPerLoose: number;
  profitPerBox: number;
  /** null mientras no se haya escrito un precio de suelto. */
  profitPerLoose: number | null;
  status: StockStatus;
}

export function getProductMetrics(product: Product, stock: StockLevel): ProductMetrics {
  return {
    costPerLoose: costPerLoose(product.boxCost, product.unitsPerBox),
    profitPerBox: profitPerBox(product.boxPrice, product.boxCost),
    profitPerLoose:
      product.lastLoosePrice === null
        ? null
        : profitPerLoose(product.lastLoosePrice, product.boxCost, product.unitsPerBox),
    status: getStockStatus(product, stock),
  };
}