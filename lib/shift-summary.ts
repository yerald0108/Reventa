import { roundMoney } from '@/lib/calculations';
import type { Movement, Product, Shift, User } from '@/lib/schemas';
import type { StockLevel } from '@/types';

/**
 * Resumen de un turno. SIEMPRE se calcula desde los movimientos (libro mayor):
 * no se guarda ninguna copia de totales que pueda desactualizarse.
 */

// --- Finanzas ---------------------------------------------------------------

export interface FinanceParts {
  salesTotal: number;
  salesCash: number;
  salesTransfer: number;
  salesCount: number;
  /** Costo de lo vendido (costo unitario del momento de cada venta). */
  costSold: number;
  /** Mermas a costo (incluye faltantes de conteo físico). */
  wasteValue: number;
  /** Otras salidas de dinero (transporte, etc.). */
  expensesTotal: number;
  expensesCash: number;
  /** Compras hechas durante el turno: inversión, NO se resta de la ganancia. */
  purchasesTotal: number;
}

export interface ShiftFinance extends FinanceParts {
  /** Dinero que debe quedar para reponer: costo vendido + mermas + otros gastos. */
  restockMoney: number;
  /** Ganancia real = ventas − costo vendido − mermas − otros gastos. */
  profit: number;
}

/**
 * Deriva el dinero a reponer y la ganancia. Se cumple siempre:
 * ventas = dinero a reponer + ganancia.
 */
export function buildFinance(parts: FinanceParts): ShiftFinance {
  const restockMoney = roundMoney(parts.costSold + parts.wasteValue + parts.expensesTotal);
  return {
    ...parts,
    restockMoney,
    profit: roundMoney(parts.salesTotal - restockMoney),
  };
}

/** Suma una merma extra (p. ej. faltantes de un conteo aún sin guardar). */
export const addExtraWaste = (finance: ShiftFinance, extra: number): ShiftFinance =>
  buildFinance({ ...finance, wasteValue: finance.wasteValue + extra });

// --- Reparto ----------------------------------------------------------------

export interface OwnerRef {
  userId: string | null;
  name: string;
}

export interface OwnerPair {
  first: OwnerRef;
  second: OwnerRef;
}

/**
 * Primer dueño = el guardado en el turno, o el perfil más antiguo.
 * Segundo dueño = el otro perfil. Si aún no existe, se muestra un nombre genérico.
 */
export function resolveOwners(users: readonly User[], splitOwnerId: string | null): OwnerPair {
  const sorted = [...users].sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  const first = sorted.find((user) => user.id === splitOwnerId) ?? sorted[0];
  const second = sorted.find((user) => user.id !== first?.id);
  return {
    first: first ? { userId: first.id, name: first.name } : { userId: null, name: 'Dueño 1' },
    second: second
      ? { userId: second.id, name: second.name }
      : { userId: null, name: 'Otro dueño' },
  };
}

export interface ProfitSplit {
  /** Lo único que se puede repartir: la ganancia real (0 si no hay ganancia). */
  distributable: number;
  firstPercent: number;
  secondPercent: number;
  firstAmount: number;
  secondAmount: number;
}

const toCents = (value: number): number => Math.round(value * 100) / 100;

/**
 * Reparte SOLO la ganancia. El dinero de la mercancía nunca entra aquí.
 * Si no hubo ganancia (o hubo pérdida) no hay nada que repartir.
 * El segundo dueño recibe el resto exacto, así las dos partes suman la ganancia.
 */
export function computeProfitSplit(profit: number, firstPercent: number): ProfitSplit {
  const percent = Math.min(100, Math.max(0, Number.isFinite(firstPercent) ? firstPercent : 50));
  const distributable = Math.max(0, toCents(profit));
  const firstAmount = toCents((distributable * percent) / 100);
  return {
    distributable,
    firstPercent: percent,
    secondPercent: toCents(100 - percent),
    firstAmount,
    secondAmount: toCents(distributable - firstAmount),
  };
}

// --- Caja (efectivo) ---------------------------------------------------------

export interface CashReconciliation {
  opening: number;
  cashSales: number;
  cashExpenses: number;
  /** Efectivo que debería haber: inicial + ventas en efectivo − gastos en efectivo. */
  expected: number;
  /** Lo que la persona contó (null si no lo escribió). */
  counted: number | null;
  /** Contado − esperado (negativo = falta dinero). null sin conteo. */
  difference: number | null;
}

export function computeCashReconciliation(
  finance: Pick<ShiftFinance, 'salesCash' | 'expensesCash'>,
  openingCash: number,
  countedCash: number | null,
): CashReconciliation {
  const expected = roundMoney(openingCash + finance.salesCash - finance.expensesCash);
  return {
    opening: openingCash,
    cashSales: finance.salesCash,
    cashExpenses: finance.expensesCash,
    expected,
    counted: countedCash,
    difference: countedCash === null ? null : roundMoney(countedCash - expected),
  };
}

// --- Mercancía por producto -------------------------------------------------

export interface ProductSummaryLine {
  productId: string;
  name: string;
  unitsPerBox: number;
  initialStock: StockLevel;
  finalStock: StockLevel;
  /** Cajas compradas durante el turno. */
  purchasedBoxes: number;
  openedBoxes: number;
  soldBoxes: number;
  soldLoose: number;
  wasteBoxes: number;
  wasteLoose: number;
  /** Ajustes de stock netos (conteo físico, stock inicial de un producto nuevo). */
  adjustedBoxes: number;
  adjustedLoose: number;
  salesTotal: number;
  costSold: number;
  wasteValue: number;
  /** Ventas − costo vendido − mermas de este producto. */
  profit: number;
}

export interface PersonSummaryLine {
  userId: string;
  name: string;
  salesCount: number;
  salesTotal: number;
}

export interface ShiftSummary {
  shiftId: string;
  openedAt: string;
  closedAt: string | null;
  openingCash: number;
  countedCash: number | null;
  finance: ShiftFinance;
  owners: OwnerPair;
  /** Reparto con el porcentaje guardado en el turno (50/50 mientras está abierto). */
  split: ProfitSplit;
  cash: CashReconciliation;
  products: ProductSummaryLine[];
  people: PersonSummaryLine[];
}

export interface SummaryInput {
  shift: Shift;
  /** Ventas, aperturas de caja, mermas y gastos del turno. */
  shiftMovements: readonly Movement[];
  /** Compras y ajustes con fecha dentro del turno (de cualquier turno o sin turno). */
  windowMovements: readonly Movement[];
  products: readonly Product[];
  /** Perfiles activos (para resolver a los dos dueños). */
  users: readonly User[];
  /** Todos los perfiles, también unificados, para poner nombre a quien hizo cada venta. */
  authors: readonly User[];
  stockAtOpen: ReadonlyMap<string, StockLevel>;
  stockAtEnd: ReadonlyMap<string, StockLevel>;
}

const ZERO_STOCK: StockLevel = { boxes: 0, loose: 0 };

function emptyLine(productId: string, product: Product | undefined): ProductSummaryLine {
  return {
    productId,
    name: product?.name ?? 'Producto eliminado',
    unitsPerBox: product?.unitsPerBox ?? 1,
    initialStock: ZERO_STOCK,
    finalStock: ZERO_STOCK,
    purchasedBoxes: 0,
    openedBoxes: 0,
    soldBoxes: 0,
    soldLoose: 0,
    wasteBoxes: 0,
    wasteLoose: 0,
    adjustedBoxes: 0,
    adjustedLoose: 0,
    salesTotal: 0,
    costSold: 0,
    wasteValue: 0,
    profit: 0,
  };
}

export function computeShiftSummary(input: SummaryInput): ShiftSummary {
  const { shift, shiftMovements, windowMovements, products, users, authors } = input;
  const productById = new Map(products.map((product) => [product.id, product]));
  const lines = new Map<string, ProductSummaryLine>();
  const people = new Map<string, PersonSummaryLine>();

  const lineFor = (productId: string): ProductSummaryLine => {
    let line = lines.get(productId);
    if (!line) {
      line = emptyLine(productId, productById.get(productId));
      lines.set(productId, line);
    }
    return line;
  };

  const parts: FinanceParts = {
    salesTotal: 0,
    salesCash: 0,
    salesTransfer: 0,
    salesCount: 0,
    costSold: 0,
    wasteValue: 0,
    expensesTotal: 0,
    expensesCash: 0,
    purchasesTotal: 0,
  };

  for (const movement of shiftMovements) {
    switch (movement.type) {
      case 'sale': {
        const amount = movement.quantity * movement.unitPrice;
        const cost = movement.quantity * movement.unitCost;
        parts.salesTotal += amount;
        parts.costSold += cost;
        parts.salesCount += 1;
        if (movement.paymentMethod === 'cash') parts.salesCash += amount;
        else parts.salesTransfer += amount;

        const line = lineFor(movement.productId);
        if (movement.presentation === 'box') line.soldBoxes += movement.quantity;
        else line.soldLoose += movement.quantity;
        line.salesTotal += amount;
        line.costSold += cost;

        const person = people.get(movement.createdBy) ?? {
          userId: movement.createdBy,
          name: authors.find((user) => user.id === movement.createdBy)?.name ?? 'Desconocido',
          salesCount: 0,
          salesTotal: 0,
        };
        person.salesCount += 1;
        person.salesTotal += amount;
        people.set(movement.createdBy, person);
        break;
      }
      case 'waste': {
        const value = movement.quantity * movement.unitCost;
        parts.wasteValue += value;
        const line = lineFor(movement.productId);
        if (movement.presentation === 'box') line.wasteBoxes += movement.quantity;
        else line.wasteLoose += movement.quantity;
        line.wasteValue += value;
        break;
      }
      case 'expense':
        parts.expensesTotal += movement.amount;
        if (movement.paymentMethod === 'cash') parts.expensesCash += movement.amount;
        break;
      case 'box_open':
        lineFor(movement.productId).openedBoxes += movement.quantity;
        break;
      case 'purchase':
      case 'adjustment':
        break;
    }
  }

  for (const movement of windowMovements) {
    if (movement.type === 'purchase') {
      parts.purchasesTotal += movement.totalCost;
      lineFor(movement.productId).purchasedBoxes += movement.quantity;
    } else if (movement.type === 'adjustment') {
      const line = lineFor(movement.productId);
      line.adjustedBoxes += movement.boxesChange;
      line.adjustedLoose += movement.looseChange;
    }
  }

  // Productos con stock al abrir o al cerrar también aparecen, aunque no se hayan movido.
  for (const productId of new Set([...input.stockAtOpen.keys(), ...input.stockAtEnd.keys()])) {
    const stock = (map: ReadonlyMap<string, StockLevel>) => map.get(productId) ?? ZERO_STOCK;
    if (
      lines.has(productId) ||
      stock(input.stockAtOpen).boxes > 0 ||
      stock(input.stockAtOpen).loose > 0 ||
      stock(input.stockAtEnd).boxes > 0 ||
      stock(input.stockAtEnd).loose > 0
    ) {
      lineFor(productId);
    }
  }

  const productLines = [...lines.values()]
    .map((line) => ({
      ...line,
      initialStock: input.stockAtOpen.get(line.productId) ?? ZERO_STOCK,
      finalStock: input.stockAtEnd.get(line.productId) ?? ZERO_STOCK,
      salesTotal: roundMoney(line.salesTotal),
      costSold: roundMoney(line.costSold),
      wasteValue: roundMoney(line.wasteValue),
      profit: roundMoney(line.salesTotal - line.costSold - line.wasteValue),
    }))
    .sort((a, b) => b.salesTotal - a.salesTotal || a.name.localeCompare(b.name));

  const finance = buildFinance({
    salesTotal: roundMoney(parts.salesTotal),
    salesCash: roundMoney(parts.salesCash),
    salesTransfer: roundMoney(parts.salesTransfer),
    salesCount: parts.salesCount,
    costSold: roundMoney(parts.costSold),
    wasteValue: roundMoney(parts.wasteValue),
    expensesTotal: roundMoney(parts.expensesTotal),
    expensesCash: roundMoney(parts.expensesCash),
    purchasesTotal: roundMoney(parts.purchasesTotal),
  });

  return {
    shiftId: shift.id,
    openedAt: shift.openedAt,
    closedAt: shift.closedAt,
    openingCash: shift.openingCash,
    countedCash: shift.countedCash,
    finance,
    owners: resolveOwners(users, shift.splitOwnerId),
    split: computeProfitSplit(finance.profit, shift.splitOwnerPercent),
    cash: computeCashReconciliation(finance, shift.openingCash, shift.countedCash),
    products: productLines,
    people: [...people.values()].sort((a, b) => b.salesTotal - a.salesTotal),
  };
}