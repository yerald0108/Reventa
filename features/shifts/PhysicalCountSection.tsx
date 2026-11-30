import { CircleCheck, TriangleAlert } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { useWatch, type Control } from 'react-hook-form';
import { FormNumberField } from '@/components/form/FormFields';
import { AppText, type TextTone } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { colors, radius, spacing } from '@/constants/theme';
import { computeCountDiff, type CountDiff } from '@/lib/physical-count';
import { formatMoney, formatStock, plural } from '@/lib/format';
import type { CloseShiftFormInput, CloseShiftFormValues } from '@/lib/schemas';
import type { ProductWithStock } from '@/types';

interface PhysicalCountSectionProps {
  control: Control<CloseShiftFormInput, unknown, CloseShiftFormValues>;
  items: readonly ProductWithStock[];
}

/**
 * Conteo físico opcional: la persona escribe lo que realmente queda y la app
 * muestra la diferencia con el sistema. Los faltantes se guardan como merma y
 * los sobrantes como ajuste de stock al cerrar.
 */
export function PhysicalCountSection({ control, items }: PhysicalCountSectionProps) {
  const counts = useWatch({ control, name: 'counts' });

  return (
    <View style={styles.section}>
      <AppText variant="caption" tone="muted">
        Escribe lo que realmente queda de cada producto. Lo que falte se guarda como merma y lo
        que sobre como ajuste de stock.
      </AppText>
      {counts.map((entry, index) => {
        const item = items.find((candidate) => candidate.product.id === entry.productId);
        if (!item) return null;
        const complete = Number.isFinite(entry.boxes) && Number.isFinite(entry.loose);
        const diff = complete
          ? computeCountDiff({
              expected: item.stock,
              counted: { boxes: entry.boxes as number, loose: entry.loose as number },
              unitsPerBox: item.product.unitsPerBox,
              boxCost: item.product.boxCost,
            })
          : null;

        return (
          <Card key={entry.productId}>
            <View style={styles.block}>
              <AppText variant="heading" numberOfLines={2}>
                {item.product.name}
              </AppText>
              <AppText variant="caption" tone="muted">
                El sistema dice: {formatStock(item.stock)}
              </AppText>
              <View style={styles.fields}>
                <View style={styles.field}>
                  <FormNumberField
                    control={control}
                    name={`counts.${index}.boxes`}
                    label="Cajas cerradas"
                  />
                </View>
                <View style={styles.field}>
                  <FormNumberField
                    control={control}
                    name={`counts.${index}.loose`}
                    label="Sueltos"
                  />
                </View>
              </View>
              {diff ? <DiffNotice diff={diff} /> : null}
            </View>
          </Card>
        );
      })}
    </View>
  );
}

function describe(boxes: number, loose: number): string {
  const parts: string[] = [];
  if (boxes > 0) parts.push(plural(boxes, 'caja', 'cajas'));
  if (loose > 0) parts.push(plural(loose, 'suelto', 'sueltos'));
  return parts.join(' + ');
}

function DiffNotice({ diff }: { diff: CountDiff }) {
  if (!diff.hasDifference) {
    return <Notice tone="success" text="Coincide con el sistema." />;
  }

  return (
    <View style={styles.notices}>
      {diff.shortageBoxes > 0 || diff.shortageLoose > 0 ? (
        <Notice
          tone="warning"
          text={`Faltan ${describe(diff.shortageBoxes, diff.shortageLoose)} (${formatMoney(
            diff.shortageValue,
          )} a costo). Se guardará como merma.`}
        />
      ) : null}
      {diff.surplusBoxes > 0 || diff.surplusLoose > 0 ? (
        <Notice
          tone="primary"
          text={`Sobran ${describe(diff.surplusBoxes, diff.surplusLoose)}. Se guardará como ajuste de stock.`}
        />
      ) : null}
      {diff.looksLikeUnloggedBoxOpening ? (
        <Notice
          tone="warning"
          text="Parece que abriste una caja sin registrarla. Vuelve atrás y usa Abrir caja antes de cerrar, así la merma y la ganancia salen correctas."
        />
      ) : null}
    </View>
  );
}

function Notice({ tone, text }: { tone: Extract<TextTone, 'success' | 'warning' | 'primary'>; text: string }) {
  const background =
    tone === 'success' ? colors.successSoft : tone === 'warning' ? colors.warningSoft : colors.primarySoft;
  const Icon = tone === 'success' ? CircleCheck : TriangleAlert;
  const iconColor = tone === 'success' ? colors.success : tone === 'warning' ? colors.warning : colors.primary;
  return (
    <View style={[styles.notice, { backgroundColor: background }]}>
      <Icon size={18} color={iconColor} strokeWidth={2.4} />
      <AppText variant="caption" tone={tone} style={styles.noticeText}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  block: { gap: spacing.md },
  fields: { flexDirection: 'row', gap: spacing.md },
  field: { flex: 1 },
  notices: { gap: spacing.sm },
  notice: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
    padding: spacing.md,
    borderRadius: radius.md,
  },
  noticeText: { flex: 1 },
});