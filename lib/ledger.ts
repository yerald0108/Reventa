import type { MovementDraft } from '@/lib/schemas';

/**
 * Convierte un movimiento en cambios de stock (cajas cerradas y sueltos).
 * Es la ÚNICA fuente de los deltas: la capa de datos los calcula aquí y
 * nunca confía en valores que vengan de fuera.
 */
export function computeLedgerDeltas(draft: MovementDraft): {
  boxesDelta: number;
  looseDelta: number;
} {
  switch (draft.type) {
    case 'purchase':
      return { boxesDelta: draft.quantity, looseDelta: 0 };
    case 'sale':
    case 'waste':
      return draft.presentation === 'box'
        ? { boxesDelta: -draft.quantity, looseDelta: 0 }
        : { boxesDelta: 0, looseDelta: -draft.quantity };
    case 'box_open':
      // Abrir caja no cambia el total de unidades: pasa de cerradas a sueltos.
      return {
        boxesDelta: -draft.quantity,
        looseDelta: draft.quantity * draft.unitsPerBox,
      };
    case 'adjustment':
      return { boxesDelta: draft.boxesChange, looseDelta: draft.looseChange };
    case 'expense':
      return { boxesDelta: 0, looseDelta: 0 };
  }
}