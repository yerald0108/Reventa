import { Banknote, PackageOpen, PackageX, Receipt, type LucideIcon } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText, type TextTone } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { PAYMENT_LABELS, WASTE_REASON_LABELS } from '@/constants/labels';
import { colors, radius, spacing } from '@/constants/theme';
import { formatTime } from '@/lib/date';
import { formatMoney, plural } from '@/lib/format';
import type { Movement, Presentation } from '@/lib/schemas';

interface MovementRowProps {
  movement: Movement;
  productName: string;
  /** Dueño que registró el movimiento. */
  authorName: string;
}

interface Visual {
  icon: LucideIcon;
  soft: string;
  strong: string;
}

const VISUALS = {
  sale: { icon: Receipt, soft: colors.successSoft, strong: colors.success },
  box_open: { icon: PackageOpen, soft: colors.primarySoft, strong: colors.primary },
  waste: { icon: PackageX, soft: colors.warningSoft, strong: colors.warning },
  expense: { icon: Banknote, soft: colors.dangerSoft, strong: colors.danger },
} satisfies Record<string, Visual>;

const quantityText = (presentation: Presentation, quantity: number): string =>
  presentation === 'box'
    ? plural(quantity, 'caja', 'cajas')
    : plural(quantity, 'suelto', 'sueltos');

/** Una fila de la lista cronológica del turno. Las compras y ajustes no aparecen aquí. */
export function MovementRow({ movement, productName, authorName }: MovementRowProps) {
  const time = formatTime(movement.occurredAt);
  const meta = (...parts: string[]) => [time, authorName, ...parts].join(' · ');

  switch (movement.type) {
    case 'sale':
      return (
        <Row
          visual={VISUALS.sale}
          title={`${quantityText(movement.presentation, movement.quantity)} · ${productName}`}
          meta={meta(
            PAYMENT_LABELS[movement.paymentMethod],
            `${formatMoney(movement.unitPrice)} c/u`,
          )}
          amount={`+${formatMoney(movement.quantity * movement.unitPrice)}`}
          amountTone="success"
        />
      );
    case 'box_open':
      return (
        <Row
          visual={VISUALS.box_open}
          title={`Abrió ${plural(movement.quantity, 'caja', 'cajas')} · ${productName}`}
          meta={meta()}
          amount={`+${plural(movement.quantity * movement.unitsPerBox, 'suelto', 'sueltos')}`}
          amountTone="primary"
        />
      );
    case 'waste':
      return (
        <Row
          visual={VISUALS.waste}
          title={`Merma: ${quantityText(movement.presentation, movement.quantity)} · ${productName}`}
          meta={meta(WASTE_REASON_LABELS[movement.reason])}
          amount={`−${formatMoney(movement.quantity * movement.unitCost)}`}
          amountTone="warning"
        />
      );
    case 'expense':
      return (
        <Row
          visual={VISUALS.expense}
          title={movement.description}
          meta={meta(PAYMENT_LABELS[movement.paymentMethod])}
          amount={`−${formatMoney(movement.amount)}`}
          amountTone="danger"
        />
      );
    case 'purchase':
    case 'adjustment':
      return null;
  }
}

interface RowProps {
  visual: Visual;
  title: string;
  meta: string;
  amount: string;
  amountTone: TextTone;
}

function Row({ visual, title, meta, amount, amountTone }: RowProps) {
  const Icon = visual.icon;
  return (
    <Card>
      <View style={styles.row}>
        <View style={[styles.iconCircle, { backgroundColor: visual.soft }]}>
          <Icon size={20} color={visual.strong} strokeWidth={2.2} />
        </View>
        <View style={styles.texts}>
          <AppText variant="heading" numberOfLines={2}>
            {title}
          </AppText>
          <AppText variant="caption" tone="muted">
            {meta}
          </AppText>
        </View>
        <AppText variant="numeric" tone={amountTone} style={styles.amount}>
          {amount}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
  texts: { flex: 1, gap: spacing.xxs },
  amount: { textAlign: 'right', maxWidth: '38%' },
});