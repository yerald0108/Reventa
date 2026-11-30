import { TriangleAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText, type TextTone } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { colors, radius, spacing } from '@/constants/theme';
import { getProductMetrics } from '@/lib/calculations';
import { formatMoney, formatNumber } from '@/lib/format';
import type { ProductWithStock } from '@/types';

interface ProductCardProps {
  item: ProductWithStock;
  onPress: () => void;
}

export function ProductCard({ item, onPress }: ProductCardProps) {
  const { product, stock } = item;
  const metrics = getProductMetrics(product, stock);

  return (
    <Card onPress={onPress} accessibilityLabel={`Editar ${product.name}`}>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <AppText variant="heading" style={styles.flex} numberOfLines={2}>
            {product.name}
          </AppText>
          {metrics.status === 'low' ? (
            <Badge label="Stock bajo" tone="warning" icon={TriangleAlert} />
          ) : null}
          {metrics.status === 'out' ? (
            <Badge label="Sin stock" tone="danger" icon={TriangleAlert} />
          ) : null}
        </View>

        <View style={styles.stockRow}>
          <StockBlock value={stock.boxes} label={stock.boxes === 1 ? 'caja cerrada' : 'cajas cerradas'} />
          <StockBlock value={stock.loose} label={stock.loose === 1 ? 'suelto' : 'sueltos'} />
        </View>

        <View style={styles.divider} />

        <View style={styles.metrics}>
          <Metric label="Costo por caja" value={formatMoney(product.boxCost)} />
          <Metric label="Costo por suelto" value={formatMoney(metrics.costPerLoose)} />
          <Metric label="Precio de caja" value={formatMoney(product.boxPrice)} />
          <Metric
            label="Ganancia por caja"
            value={formatMoney(metrics.profitPerBox)}
            tone={metrics.profitPerBox < 0 ? 'danger' : 'success'}
          />
          <Metric
            label="Ganancia por suelto"
            value={metrics.profitPerLoose === null ? 'Sin precio aún' : formatMoney(metrics.profitPerLoose)}
            tone={
              metrics.profitPerLoose === null
                ? 'subtle'
                : metrics.profitPerLoose < 0
                  ? 'danger'
                  : 'success'
            }
          />
          <Metric
            label="Stock mínimo"
            value={`${formatNumber(product.minStockBoxes)} ${product.minStockBoxes === 1 ? 'caja' : 'cajas'}`}
          />
        </View>
      </View>
    </Card>
  );
}

function StockBlock({ value, label }: { value: number; label: string }) {
  return (
    <View style={styles.stockBlock}>
      <AppText variant="numericLarge">{formatNumber(value)}</AppText>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
    </View>
  );
}

function Metric({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: TextTone;
}) {
  return (
    <View style={styles.metric}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="numeric" tone={tone} style={styles.metricValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.lg },
  flex: { flex: 1 },
  titleRow: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  stockRow: { flexDirection: 'row', gap: spacing.md },
  stockBlock: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: radius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.lg,
  },
  divider: { height: 1, backgroundColor: colors.border },
  metrics: { flexDirection: 'row', flexWrap: 'wrap', rowGap: spacing.md },
  metric: { width: '50%', gap: spacing.xxs, paddingRight: spacing.sm },
  metricValue: { fontSize: 15 },
});