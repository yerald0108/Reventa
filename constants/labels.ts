import type {
  PaymentMethod,
  Presentation,
  WasteReason,
} from '@/lib/schemas';

/** Textos en español de los valores internos (en inglés) de los esquemas. */

export const PAYMENT_LABELS: Record<PaymentMethod, string> = {
  cash: 'Efectivo',
  transfer: 'Transferencia',
};

export const PRESENTATION_LABELS: Record<Presentation, string> = {
  box: 'Caja',
  loose: 'Suelto',
};

export const WASTE_REASON_LABELS: Record<WasteReason, string> = {
  damaged: 'Dañado',
  lost: 'Perdido',
  humidity: 'Humedad',
  own_use: 'Consumo propio',
  other: 'Otro',
};

export const PAYMENT_OPTIONS = (Object.keys(PAYMENT_LABELS) as PaymentMethod[]).map(
  (value) => ({ value, label: PAYMENT_LABELS[value] }),
);

export const PRESENTATION_OPTIONS = (Object.keys(PRESENTATION_LABELS) as Presentation[]).map(
  (value) => ({ value, label: PRESENTATION_LABELS[value] }),
);

export const WASTE_REASON_OPTIONS = (Object.keys(WASTE_REASON_LABELS) as WasteReason[]).map(
  (value) => ({ value, label: WASTE_REASON_LABELS[value] }),
);