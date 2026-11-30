 import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { colors, radius, spacing } from '@/constants/theme';
import { formatMoney, plural } from '@/lib/format';
import type { ShiftTotals } from '@/lib/shift-totals';

interface ShiftTotalsCardProps {
  totals: ShiftTotals;
  openingCash: number;
}

/** Totales del turno en tiempo real (se recalculan desde los movimientos). */
export function ShiftTotalsCard({ totals, openingCash }: ShiftTotalsCardProps) {
  return (
    <Card tone="primary">
      <View style={styles.body}>
        <View>
          <AppText variant="caption" tone="muted">
            Vendido en el turno
          </AppText>
          <AppText variant="display" tone="primary" style={styles.total}>
            {formatMoney(totals.salesTotal)}
          </AppText>
          <AppText variant="caption" tone="muted">
            {plural(totals.salesCount, 'venta', 'ventas')}
          </AppText>
        </View>

        <View style={styles.split}>
          <SplitBlock label="Efectivo" value={formatMoney(totals.salesCash)} />
          <SplitBlock label="Transferencia" value={formatMoney(totals.salesTransfer)} />
        </View>

        <View style={styles.divider} />

        <Line label="Mermas (a costo)" value={formatMoney(totals.wasteValue)} />
        <Line label="Otras salidas" value={formatMoney(totals.expensesTotal)} />
        {openingCash > 0 ? (
          <Line label="Efectivo inicial" value={formatMoney(openingCash)} />
        ) : null}
      </View>
    </Card>
  );
}

function SplitBlock({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.splitBlock}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="numeric">{value}</AppText>
    </View>
  );
}

function Line({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.line}>
      <AppText tone="muted">{label}</AppText>
      <AppText variant="numeric">{value}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  total: { marginVertical: spacing.xxs },
  split: { flexDirection: 'row', gap: spacing.md },
  splitBlock: {
    flex: 1,
    gap: spacing.xxs,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    padding: spacing.md,
  },
  divider: { height: 1, backgroundColor: colors.borderStrong, opacity: 0.5 },
  line: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});