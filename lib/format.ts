import { CURRENCY } from '@/constants/config';
import type { StockLevel } from '@/types';

/** Formato manual (sin Intl) para que sea idéntico en todos los teléfonos. */
export function formatNumber(value: number, maxDecimals = 2): string {
  const factor = 10 ** maxDecimals;
  const rounded = Math.round(Math.abs(value) * factor) / factor;
  const [intPart, decPart] = rounded.toFixed(maxDecimals).split('.');
  const grouped = intPart.replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
  const decimals = decPart?.replace(/0+$/, '') ?? '';
  const sign = value < 0 && rounded !== 0 ? '-' : '';
  return `${sign}${grouped}${decimals ? `,${decimals}` : ''}`;
}

export const formatMoney = (value: number): string =>
  `${formatNumber(value)} ${CURRENCY}`;

export const plural = (count: number, singular: string, pluralForm: string): string =>
  `${formatNumber(count)} ${Math.abs(count) === 1 ? singular : pluralForm}`;

/** "3 cajas cerradas + 7 sueltos" */
export function formatStock(stock: StockLevel): string {
  return `${plural(stock.boxes, 'caja cerrada', 'cajas cerradas')} + ${plural(
    stock.loose,
    'suelto',
    'sueltos',
  )}`;
}