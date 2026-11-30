import type { Movement } from '@/lib/schemas';

export interface ShiftTotals {
  /** Total vendido (cajas + sueltos). */
  salesTotal: number;
  salesCash: number;
  salesTransfer: number;
  salesCount: number;
  /** Mermas valoradas a costo. */
  wasteValue: number;
  /** Otras salidas de dinero (transporte, etc.). */
  expensesTotal: number;
  /** Cajas abiertas durante el turno. */
  boxesOpened: number;
}

/**
 * Totales del turno, recalculados siempre desde los movimientos
 * (nunca se guardan como un número que se sobrescribe).
 */
export function computeShiftTotals(movements: readonly Movement[]): ShiftTotals {
  const totals: ShiftTotals = {
    salesTotal: 0,
    salesCash: 0,
    salesTransfer: 0,
    salesCount: 0,
    wasteValue: 0,
    expensesTotal: 0,
    boxesOpened: 0,
  };

  for (const movement of movements) {
    switch (movement.type) {
      case 'sale': {
        const amount = movement.quantity * movement.unitPrice;
        totals.salesTotal += amount;
        totals.salesCount += 1;
        if (movement.paymentMethod === 'cash') totals.salesCash += amount;
        else totals.salesTransfer += amount;
        break;
      }
      case 'waste':
        totals.wasteValue += movement.quantity * movement.unitCost;
        break;
      case 'expense':
        totals.expensesTotal += movement.amount;
        break;
      case 'box_open':
        totals.boxesOpened += movement.quantity;
        break;
      case 'purchase':
      case 'adjustment':
        break;
    }
  }

  return totals;
}