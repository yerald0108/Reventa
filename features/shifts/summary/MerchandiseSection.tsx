import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';
import { formatMoney, formatNumber, formatStock, plural } from '@/lib/format';
import type { ProductSummaryLine } from '@/lib/shift-summary';
import { SummaryLine } from './SummaryLine';

interface MerchandiseSectionProps {
  products: readonly ProductSummaryLine[];
  /** En la vista previa el stock final aún no incluye el conteo físico. */
  finalStockLabel?: string;
}

function quantity(boxes: number, loose: number): string {
  const parts: string[] = [];
  if (boxes > 0) parts.push(plural(boxes, 'caja', 'cajas'));
  if (loose > 0) parts.push(plural(loose, 'suelto', 'sueltos'));
  return parts.length > 0 ? parts.join(' + ') : '0';
}

/** Por producto: entradas, salidas, merma, stock final y ganancia. */
export function MerchandiseSection({
  products,
  finalStockLabel = 'Stock final',
}: MerchandiseSectionProps) {
  return (
    <View style={styles.section}>
      <AppText variant="heading">Mercancía</AppText>
      {products.length === 0 ? (
        <Card>
          <AppText tone="muted">No hubo movimiento de mercancía en este turno.</AppText>
        </Card>
      ) : (
        products.map((line) => <ProductBlock key={line.productId} line={line} label={finalStockLabel} />)
      )}
    </View>
  );
}

function ProductBlock({ line, label }: { line: ProductSummaryLine; label: string }) {
  const hasSold = line.soldBoxes > 0 || line.soldLoose > 0;
  const hasWaste = line.wasteBoxes > 0 || line.wasteLoose > 0;
  const hasAdjust = line.adjustedBoxes !== 0 || line.adjustedLoose !== 0;

  return (
    <Card>
      <View style={styles.block}>
        <AppText variant="heading" numberOfLines={2}>
          {line.name}
        </AppText>
        <SummaryLine label="Al abrir el turno" value={formatStock(line.initialStock)} />
        {line.purchasedBoxes > 0 ? (
          <SummaryLine
            label="Entradas (compras)"
            value={`+${plural(line.purchasedBoxes, 'caja', 'cajas')}`}
          />
        ) : null}
        {line.openedBoxes > 0 ? (
          <SummaryLine label="Cajas abiertas" value={formatNumber(line.openedBoxes)} />
        ) : null}
        {hasSold ? (
          <SummaryLine label="Vendido" value={quantity(line.soldBoxes, line.soldLoose)} />
        ) : null}
        {hasWaste ? (
          <SummaryLine
            label="Merma"
            tone="warning"
            value={`${quantity(line.wasteBoxes, line.wasteLoose)} (${formatMoney(line.wasteValue)})`}
          />
        ) : null}
        {hasAdjust ? (
          <SummaryLine
            label="Ajustes de stock"
            value={[
              line.adjustedBoxes !== 0 ? `${line.adjustedBoxes > 0 ? '+' : ''}${formatNumber(line.adjustedBoxes)} cajas` : '',
              line.adjustedLoose !== 0 ? `${line.adjustedLoose > 0 ? '+' : ''}${formatNumber(line.adjustedLoose)} sueltos` : '',
            ]
              .filter(Boolean)
              .join(' · ')}
          />
        ) : null}
        <SummaryLine label={label} value={formatStock(line.finalStock)} strong />

        <View style={styles.divider} />
        <SummaryLine label="Vendido en dinero" value={formatMoney(line.salesTotal)} />
        <SummaryLine
          label="Ganancia del producto"
          value={formatMoney(line.profit)}
          tone={line.profit < 0 ? 'danger' : 'success'}
          strong
        />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  block: { gap: spacing.sm },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
});