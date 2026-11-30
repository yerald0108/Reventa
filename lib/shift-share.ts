import { formatDate, formatTime } from '@/lib/date';
import { formatMoney, formatStock, plural } from '@/lib/format';
import type { ProductSummaryLine, ShiftSummary } from '@/lib/shift-summary';

const signed = (value: number): string =>
  value > 0 ? `+${formatMoney(value)}` : formatMoney(value);

function quantityText(boxes: number, loose: number): string {
  const parts: string[] = [];
  if (boxes > 0) parts.push(plural(boxes, 'caja', 'cajas'));
  if (loose > 0) parts.push(plural(loose, 'suelto', 'sueltos'));
  return parts.join(' + ');
}

function productLine(line: ProductSummaryLine): string {
  const parts: string[] = [];
  const sold = quantityText(line.soldBoxes, line.soldLoose);
  if (sold) parts.push(`vendió ${sold}`);
  const waste = quantityText(line.wasteBoxes, line.wasteLoose);
  if (waste) parts.push(`merma ${waste}`);
  const opened = line.openedBoxes > 0 ? plural(line.openedBoxes, 'caja abierta', 'cajas abiertas') : '';
  if (opened) parts.push(opened);
  parts.push(`quedan ${formatStock(line.finalStock)}`);
  parts.push(`ganancia ${formatMoney(line.profit)}`);
  return `- ${line.name}: ${parts.join('; ')}`;
}

/**
 * Texto plano del cierre para compartir (WhatsApp, etc.). Mantiene la misma
 * separación que la pantalla: primero lo que se queda para reponer y luego
 * la ganancia que sí se reparte.
 */
export function buildShiftShareText(summary: ShiftSummary): string {
  const { finance, split, owners, cash } = summary;
  const when = summary.closedAt ?? summary.openedAt;
  const hours = summary.closedAt
    ? `${formatTime(summary.openedAt)} a ${formatTime(summary.closedAt)}`
    : `desde las ${formatTime(summary.openedAt)}`;

  const lines: string[] = [
    `CIERRE DE TURNO - ${formatDate(when)}`,
    hours,
    '',
    'VENTAS',
    `Total vendido: ${formatMoney(finance.salesTotal)} (${plural(finance.salesCount, 'venta', 'ventas')})`,
    `Efectivo: ${formatMoney(finance.salesCash)}`,
    `Transferencia: ${formatMoney(finance.salesTransfer)}`,
    '',
    'DINERO PARA REPONER MERCANCIA (no se reparte)',
    `Costo de lo vendido: ${formatMoney(finance.costSold)}`,
    `Mermas: ${formatMoney(finance.wasteValue)}`,
    `Otros gastos: ${formatMoney(finance.expensesTotal)}`,
    `Total para reponer: ${formatMoney(finance.restockMoney)}`,
    '',
    'GANANCIA PARA REPARTIR',
    `Ganancia real: ${formatMoney(finance.profit)}`,
  ];

  if (finance.profit > 0) {
    lines.push(
      `${owners.first.name} (${split.firstPercent}%): ${formatMoney(split.firstAmount)}`,
      `${owners.second.name} (${split.secondPercent}%): ${formatMoney(split.secondAmount)}`,
    );
  } else {
    lines.push('No hubo ganancia para repartir.');
  }

  if (finance.purchasesTotal > 0) {
    lines.push('', `Compras del turno (inversión, ya no se resta de la ganancia): ${formatMoney(finance.purchasesTotal)}`);
  }

  lines.push(
    '',
    'CAJA (EFECTIVO)',
    `Esperado: ${formatMoney(cash.expected)}`,
  );
  if (cash.counted !== null && cash.difference !== null) {
    lines.push(
      `Contado: ${formatMoney(cash.counted)}`,
      cash.difference === 0 ? 'Cuadra exacto' : `Diferencia: ${signed(cash.difference)}`,
    );
  } else {
    lines.push('No se contó el efectivo.');
  }

  if (summary.products.length > 0) {
    lines.push('', 'MERCANCIA', ...summary.products.map(productLine));
  }

  if (summary.people.length > 0) {
    lines.push(
      '',
      'VENTAS POR PERSONA',
      ...summary.people.map(
        (person) =>
          `- ${person.name}: ${formatMoney(person.salesTotal)} (${plural(person.salesCount, 'venta', 'ventas')})`,
      ),
    );
  }

  return lines.join('\n');
}