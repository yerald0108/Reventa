import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { spacing } from '@/constants/theme';
import { costPerLoose } from '@/lib/calculations';
import { formatDate, formatRelativeDay } from '@/lib/date';
import { formatMoney, plural } from '@/lib/format';
import type { Purchase } from '@/lib/schemas';

interface PurchaseRowProps {
  purchase: Purchase;
  productName: string;
  /** Sueltos por caja del producto, para mostrar el costo por suelto. */
  unitsPerBox: number | null;
  authorName: string;
}

export function PurchaseRow({ purchase, productName, unitsPerBox, authorName }: PurchaseRowProps) {
  const boxCost = purchase.totalCost / purchase.quantity;
  const day = formatRelativeDay(purchase.occurredAt);

  return (
    <Card>
      <View style={styles.body}>
        <View style={styles.top}>
          <View style={styles.flex}>
            <AppText variant="heading" numberOfLines={1}>
              {productName}
            </AppText>
            <AppText variant="caption" tone="muted">
              {day === 'Hoy' || day === 'Ayer' ? `${day} · ${formatDate(purchase.occurredAt)}` : day}
              {' · '}
              {authorName}
            </AppText>
          </View>
          <AppText variant="numeric">{formatMoney(purchase.totalCost)}</AppText>
        </View>
        <AppText variant="caption" tone="muted">
          {plural(purchase.quantity, 'caja', 'cajas')} · {formatMoney(boxCost)} por caja
          {unitsPerBox ? ` · ${formatMoney(costPerLoose(boxCost, unitsPerBox))} por suelto` : ''}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.md },
  flex: { flex: 1 },
});