import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Badge } from '@/components/ui/Badge';
import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';
import { formatMoney } from '@/lib/format';
import type { CashReconciliation } from '@/lib/shift-summary';
import { SummaryLine } from './SummaryLine';

/** Cuadre del efectivo: lo que debería haber contra lo que se contó. */
export function CashCard({ cash }: { cash: CashReconciliation }) {
  return (
    <Card>
      <View style={styles.body}>
        <AppText variant="heading">Caja (efectivo)</AppText>
        {cash.opening > 0 ? (
          <SummaryLine label="Efectivo inicial" value={formatMoney(cash.opening)} />
        ) : null}
        <SummaryLine label="Ventas en efectivo" value={`+${formatMoney(cash.cashSales)}`} />
        <SummaryLine label="Gastos en efectivo" value={`−${formatMoney(cash.cashExpenses)}`} />
        <View style={styles.divider} />
        <SummaryLine label="Debería haber" value={formatMoney(cash.expected)} strong />

        {cash.counted === null || cash.difference === null ? (
          <AppText tone="muted">No se contó el efectivo.</AppText>
        ) : (
          <>
            <SummaryLine label="Contado" value={formatMoney(cash.counted)} strong />
            {cash.difference === 0 ? (
              <Badge label="La caja cuadra" tone="success" icon={CircleCheck} />
            ) : (
              <Badge
                label={
                  cash.difference > 0
                    ? `Sobran ${formatMoney(cash.difference)}`
                    : `Faltan ${formatMoney(Math.abs(cash.difference))}`
                }
                tone="warning"
                icon={TriangleAlert}
              />
            )}
          </>
        )}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
  divider: { height: 1, backgroundColor: colors.border, marginVertical: spacing.xs },
});