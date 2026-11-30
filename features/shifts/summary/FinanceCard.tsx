import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';
import { formatMoney, plural } from '@/lib/format';
import type { ShiftFinance } from '@/lib/shift-summary';
import { SummaryLine } from './SummaryLine';

/** Dinero que entró, dinero que sale y ganancia real del turno. */
export function FinanceCard({ finance }: { finance: ShiftFinance }) {
  return (
    <Card>
      <View style={styles.body}>
        <AppText variant="heading">Dinero del turno</AppText>

        <View style={styles.group}>
          <AppText variant="label">Entró</AppText>
          <SummaryLine
            label={`Total vendido (${plural(finance.salesCount, 'venta', 'ventas')})`}
            value={formatMoney(finance.salesTotal)}
            strong
          />
          <SummaryLine label="En efectivo" value={formatMoney(finance.salesCash)} />
          <SummaryLine label="Por transferencia" value={formatMoney(finance.salesTransfer)} />
        </View>

        <View style={styles.divider} />

        <View style={styles.group}>
          <AppText variant="label">Salió</AppText>
          <SummaryLine label="Costo de lo vendido" value={formatMoney(finance.costSold)} />
          <SummaryLine label="Mermas (a costo)" value={formatMoney(finance.wasteValue)} />
          <SummaryLine label="Otros gastos" value={formatMoney(finance.expensesTotal)} />
        </View>

        <View style={styles.divider} />

        <SummaryLine
          label="Ganancia real"
          value={formatMoney(finance.profit)}
          tone={finance.profit < 0 ? 'danger' : 'success'}
          strong
        />

        {finance.purchasesTotal > 0 ? (
          <View style={styles.note}>
            <SummaryLine label="Compras del turno (inversión)" value={formatMoney(finance.purchasesTotal)} />
            <AppText variant="caption" tone="muted">
              Es dinero que pasó a mercancía. No se resta otra vez de la ganancia: la mercancía
              comprada se descuenta cuando se vende.
            </AppText>
          </View>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  group: { gap: spacing.sm },
  divider: { height: 1, backgroundColor: colors.border },
  note: { gap: spacing.xs, paddingTop: spacing.xs },
});