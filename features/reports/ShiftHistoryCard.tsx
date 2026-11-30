import { TriangleAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { colors, radius, spacing } from '@/constants/theme';
import type { ClosedShiftEntry } from '@/db/repositories/shift-summary';
import { formatDate, formatRelativeDay, formatTime } from '@/lib/date';
import { formatMoney, plural } from '@/lib/format';

interface ShiftHistoryCardProps {
  entry: ClosedShiftEntry;
  onPress: () => void;
}

/** Una fila del historial: lo vendido, lo que se queda para reponer y la ganancia repartida. */
export function ShiftHistoryCard({ entry, onPress }: ShiftHistoryCardProps) {
  const { summary } = entry;
  const closedAt = summary.closedAt ?? summary.openedAt;
  const { finance, split, owners, cash } = summary;
  const day = formatRelativeDay(closedAt);

  return (
    <Card onPress={onPress} accessibilityLabel={`Ver turno del ${formatDate(closedAt)}`}>
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <View style={styles.titles}>
            <AppText variant="heading">{day === 'Hoy' || day === 'Ayer' ? day : formatDate(closedAt)}</AppText>
            <AppText variant="caption" tone="muted">
              {formatTime(summary.openedAt)} a {formatTime(closedAt)} ·{' '}
              {plural(finance.salesCount, 'venta', 'ventas')}
            </AppText>
          </View>
          <AppText variant="numeric">{formatMoney(finance.salesTotal)}</AppText>
        </View>

        <View style={styles.split}>
          <View style={[styles.block, { backgroundColor: colors.warningSoft }]}>
            <AppText variant="caption" tone="warning">
              Para reponer
            </AppText>
            <AppText variant="numeric" tone="warning">
              {formatMoney(finance.restockMoney)}
            </AppText>
          </View>
          <View style={[styles.block, { backgroundColor: colors.successSoft }]}>
            <AppText variant="caption" tone="success">
              Ganancia
            </AppText>
            <AppText variant="numeric" tone={finance.profit < 0 ? 'danger' : 'success'}>
              {formatMoney(finance.profit)}
            </AppText>
          </View>
        </View>

        {split.distributable > 0 ? (
          <AppText variant="caption" tone="muted">
            {owners.first.name} {formatMoney(split.firstAmount)} · {owners.second.name}{' '}
            {formatMoney(split.secondAmount)}
          </AppText>
        ) : null}

        {cash.difference !== null && cash.difference !== 0 ? (
          <Badge
            label={`Caja: ${cash.difference > 0 ? 'sobran' : 'faltan'} ${formatMoney(Math.abs(cash.difference))}`}
            tone="warning"
            icon={TriangleAlert}
          />
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  titles: { flex: 1, gap: spacing.xxs },
  split: { flexDirection: 'row', gap: spacing.md },
  block: { flex: 1, borderRadius: radius.md, padding: spacing.md, gap: spacing.xxs },
});