import type { Presentation } from '@/lib/schemas';
import type { StockLevel } from '@/types';
import { plural } from './format';

export interface Availability {
  ok: boolean;
  /** Mensaje listo para mostrar cuando `ok` es false. */
  message: string;
  /** Faltan sueltos pero hay cajas cerradas: se puede ofrecer "Abrir caja". */
  canOpenBox: boolean;
}

const AVAILABLE: Availability = { ok: true, message: '', canOpenBox: false };

/**
 * ¿Alcanza el stock para sacar `quantity` de esta presentación?
 * Nunca abre cajas por su cuenta: solo informa si hace falta y si se puede.
 */
export function checkAvailability(
  stock: StockLevel,
  presentation: Presentation,
  quantity: number,
): Availability {
  if (!Number.isFinite(quantity) || quantity <= 0) return AVAILABLE;

  if (presentation === 'box') {
    if (quantity <= stock.boxes) return AVAILABLE;
    return {
      ok: false,
      canOpenBox: false,
      message:
        stock.boxes === 0
          ? 'No hay cajas cerradas en stock.'
          : `Solo hay ${plural(stock.boxes, 'caja cerrada', 'cajas cerradas')}.`,
    };
  }

  if (quantity <= stock.loose) return AVAILABLE;
  const canOpenBox = stock.boxes > 0;
  const have = plural(stock.loose, 'suelto', 'sueltos');
  return {
    ok: false,
    canOpenBox,
    message: canOpenBox
      ? `Solo hay ${have}. Puedes abrir una caja cerrada para tener más.`
      : `Solo hay ${have} y no quedan cajas cerradas.`,
  };
}

/** ¿Hay suficientes cajas cerradas para abrir `quantity`? */
export function checkBoxesToOpen(stock: StockLevel, quantity: number): Availability {
  if (!Number.isFinite(quantity) || quantity <= 0 || quantity <= stock.boxes) return AVAILABLE;
  return {
    ok: false,
    canOpenBox: false,
    message:
      stock.boxes === 0
        ? 'No hay cajas cerradas para abrir.'
        : `Solo hay ${plural(stock.boxes, 'caja cerrada', 'cajas cerradas')}.`,
  };
}