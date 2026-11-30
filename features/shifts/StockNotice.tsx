import { PackageOpen, TriangleAlert } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { colors, radius, spacing } from '@/constants/theme';
import type { Availability } from '@/lib/availability';

interface StockNoticeProps {
  availability: Availability;
  /** Texto del botón, p. ej. "Abrir 1 caja (+20 sueltos)". Solo aparece si se puede abrir una caja. */
  openBoxLabel?: string;
  /** La caja SOLO se abre cuando la persona toca el botón; nunca por sí sola. */
  onOpenBox?: () => Promise<void>;
}

/** Aviso de stock insuficiente con la opción (manual) de abrir una caja. */
export function StockNotice({ availability, openBoxLabel, onOpenBox }: StockNoticeProps) {
  const [busy, setBusy] = useState(false);
  if (availability.ok) return null;

  const showButton = availability.canOpenBox && openBoxLabel !== undefined && onOpenBox;

  return (
    <View style={styles.box} accessibilityRole="alert">
      <View style={styles.row}>
        <TriangleAlert size={20} color={colors.warning} strokeWidth={2.2} />
        <AppText style={styles.message} tone="warning">
          {availability.message}
        </AppText>
      </View>
      {showButton ? (
        <Button
          label={openBoxLabel}
          icon={PackageOpen}
          variant="secondary"
          loading={busy}
          onPress={async () => {
            setBusy(true);
            try {
              await onOpenBox();
            } finally {
              setBusy(false);
            }
          }}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  box: {
    gap: spacing.md,
    padding: spacing.lg,
    borderRadius: radius.lg,
    backgroundColor: colors.warningSoft,
  },
  row: { flexDirection: 'row', alignItems: 'flex-start', gap: spacing.sm },
  message: { flex: 1, fontWeight: '600' },
});