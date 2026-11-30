import { costPerLoose, roundMoney } from '@/lib/calculations';
import type { ProductWithStock, StockLevel } from '@/types';

/** Nota con la que se guardan las mermas que salen de un conteo físico. */
export const COUNT_DIFFERENCE_NOTE = 'Diferencia de conteo físico';

export interface CountInput {
  /** Stock que dice el sistema (suma de movimientos). */
  expected: StockLevel;
  /** Lo que la persona contó. */
  counted: StockLevel;
  unitsPerBox: number;
  boxCost: number;
}

export interface CountDiff {
  /** Contado − esperado (negativo = faltan). */
  boxes: number;
  loose: number;
  /** Lo que falta; se registra como merma a costo. */
  shortageBoxes: number;
  shortageLoose: number;
  /** Lo que sobra; se registra como ajuste de stock. */
  surplusBoxes: number;
  surplusLoose: number;
  /** Valor a costo de lo que falta. */
  shortageValue: number;
  hasDifference: boolean;
  /**
   * Faltan cajas cerradas pero sobran sueltos: casi seguro se abrió una caja
   * sin registrarla. Es mejor registrar "Abrir caja" antes de cerrar.
   */
  looksLikeUnloggedBoxOpening: boolean;
}

export function computeCountDiff(input: CountInput): CountDiff {
  const boxes = input.counted.boxes - input.expected.boxes;
  const loose = input.counted.loose - input.expected.loose;
  const shortageBoxes = Math.max(0, -boxes);
  const shortageLoose = Math.max(0, -loose);
  const surplusBoxes = Math.max(0, boxes);
  const surplusLoose = Math.max(0, loose);

  return {
    boxes,
    loose,
    shortageBoxes,
    shortageLoose,
    surplusBoxes,
    surplusLoose,
    shortageValue: roundMoney(
      shortageBoxes * input.boxCost +
        shortageLoose * costPerLoose(input.boxCost, input.unitsPerBox),
    ),
    hasDifference: boxes !== 0 || loose !== 0,
    looksLikeUnloggedBoxOpening: shortageBoxes > 0 && surplusLoose > 0,
  };
}

export interface CountWastePlan {
  presentation: 'box' | 'loose';
  quantity: number;
  unitCost: number;
}

export interface CountAdjustmentPlan {
  boxesChange: number;
  looseChange: number;
  /** Costo por suelto, para valorar el ajuste. */
  unitCost: number;
}

export interface CountPlan {
  /** Faltantes: se guardan como mermas (motivo "otro"). */
  wastes: CountWastePlan[];
  /** Sobrantes: se guardan como UN ajuste de stock por producto. */
  adjustment: CountAdjustmentPlan | null;
}

/** Qué movimientos hay que escribir para que el stock del sistema iguale lo contado. */
export function planCountAdjustments(input: CountInput): CountPlan {
  const diff = computeCountDiff(input);
  const wastes: CountWastePlan[] = [];

  if (diff.shortageBoxes > 0) {
    wastes.push({ presentation: 'box', quantity: diff.shortageBoxes, unitCost: input.boxCost });
  }
  if (diff.shortageLoose > 0) {
    wastes.push({
      presentation: 'loose',
      quantity: diff.shortageLoose,
      unitCost: costPerLoose(input.boxCost, input.unitsPerBox),
    });
  }

  const adjustment =
    diff.surplusBoxes > 0 || diff.surplusLoose > 0
      ? {
          boxesChange: diff.surplusBoxes,
          looseChange: diff.surplusLoose,
          unitCost: costPerLoose(input.boxCost, input.unitsPerBox),
        }
      : null;

  return { wastes, adjustment };
}

/** Un conteo a medio escribir: los campos vacíos llegan como undefined. */
export interface PartialCountEntry {
  productId: string;
  boxes?: number;
  loose?: number;
}

/**
 * Valor a costo de todos los faltantes de un conteo, para mostrar la ganancia
 * ya descontada ANTES de cerrar. Ignora entradas incompletas o de productos desconocidos.
 */
export function totalShortageValue(
  entries: readonly PartialCountEntry[],
  items: readonly ProductWithStock[],
): number {
  let total = 0;
  for (const entry of entries) {
    const item = items.find((candidate) => candidate.product.id === entry.productId);
    if (!item || !Number.isFinite(entry.boxes) || !Number.isFinite(entry.loose)) continue;
    total += computeCountDiff({
      expected: item.stock,
      counted: { boxes: entry.boxes as number, loose: entry.loose as number },
      unitsPerBox: item.product.unitsPerBox,
      boxCost: item.product.boxCost,
    }).shortageValue;
  }
  return roundMoney(total);
}