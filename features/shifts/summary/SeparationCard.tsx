import { HandCoins, Lock } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { colors, radius, spacing } from '@/constants/theme';
import { formatMoney } from '@/lib/format';
import type { OwnerPair, ProfitSplit, ShiftFinance } from '@/lib/shift-summary';
import { SeparationBar } from './SeparationBar';

interface SeparationCardProps {
  finance: ShiftFinance;
  split: ProfitSplit;
  owners: OwnerPair;
}

/**
 * Lo más importante del cierre: separa de forma visible el dinero que se queda
 * para reponer mercancía (no se reparte) de la ganancia que sí se reparte.
 */
export function SeparationCard({ finance, split, owners }: SeparationCardProps) {
  const hasProfit = split.distributable > 0;

  return (
    <Card>
      <View style={styles.body}>
        <AppText variant="heading">Así se separa el dinero del turno</AppText>
        <SeparationBar restock={finance.restockMoney} profit={split.distributable} />

        <View style={[styles.block, { backgroundColor: colors.warningSoft }]}>
          <View style={styles.blockHeader}>
            <Lock size={18} color={colors.warning} strokeWidth={2.4} />
            <AppText variant="label" tone="warning">
              Para reponer mercancía · NO se reparte
            </AppText>
          </View>
          <AppText variant="numericLarge" tone="warning">
            {formatMoney(finance.restockMoney)}
          </AppText>
          <AppText variant="caption" tone="muted">
            Costo de lo vendido + mermas + otros gastos. Guárdalo para comprar más.
          </AppText>
        </View>

        <View style={[styles.block, { backgroundColor: colors.successSoft }]}>
          <View style={styles.blockHeader}>
            <HandCoins size={18} color={colors.success} strokeWidth={2.4} />
            <AppText variant="label" tone="success">
              Ganancia para repartir
            </AppText>
          </View>
          <AppText variant="numericLarge" tone="success">
            {formatMoney(split.distributable)}
          </AppText>

          {hasProfit ? (
            <View style={styles.owners}>
              <OwnerLine name={owners.first.name} percent={split.firstPercent} amount={split.firstAmount} />
              <OwnerLine name={owners.second.name} percent={split.secondPercent} amount={split.secondAmount} />
            </View>
          ) : (
            <AppText tone={finance.profit < 0 ? 'danger' : 'muted'}>
              {finance.profit < 0
                ? `Este turno dio pérdida de ${formatMoney(Math.abs(finance.profit))}. No hay nada que repartir.`
                : 'No hubo ganancia que repartir en este turno.'}
            </AppText>
          )}
        </View>
      </View>
    </Card>
  );
}

function OwnerLine({ name, percent, amount }: { name: string; percent: number; amount: number }) {
  return (
    <View style={styles.ownerLine}>
      <AppText style={styles.ownerName} numberOfLines={1}>
        {name} ({percent}%)
      </AppText>
      <AppText variant="heading" tone="success">
        {formatMoney(amount)}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.md },
  block: { borderRadius: radius.md, padding: spacing.lg, gap: spacing.xs },
  blockHeader: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
  owners: {
    gap: spacing.sm,
    marginTop: spacing.sm,
    paddingTop: spacing.md,
    borderTopWidth: 1,
    borderTopColor: colors.success,
  },
  ownerLine: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: spacing.md },
  ownerName: { flex: 1 },
});