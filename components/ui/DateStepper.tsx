import { ChevronLeft, ChevronRight } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { formatDate, formatRelativeDay, isSameDay, shiftDay } from '@/lib/date';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

interface DateStepperProps {
  label?: string;
  /** Fecha y hora en ISO. */
  value: string;
  onChange: (iso: string) => void;
  error?: string;
}

/** Selector de día con flechas: sin teclado ni calendarios, a una mano. No permite fechas futuras. */
export function DateStepper({ label, value, onChange, error }: DateStepperProps) {
  const isToday = isSameDay(new Date(value), new Date());
  const relative = formatRelativeDay(value);

  return (
    <View style={styles.wrapper}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <View style={[styles.row, error ? styles.rowError : null]}>
        <IconButton
          icon={ChevronLeft}
          accessibilityLabel="Día anterior"
          onPress={() => onChange(shiftDay(value, -1))}
        />
        <View style={styles.center}>
          <AppText variant="heading">{relative}</AppText>
          {relative === 'Hoy' || relative === 'Ayer' ? (
            <AppText variant="caption" tone="muted">
              {formatDate(value)}
            </AppText>
          ) : null}
        </View>
        <IconButton
          icon={ChevronRight}
          accessibilityLabel="Día siguiente"
          disabled={isToday}
          onPress={() => onChange(shiftDay(value, 1))}
        />
      </View>
      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    backgroundColor: colors.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.sm,
  },
  rowError: { borderColor: colors.danger },
  center: { flex: 1, alignItems: 'center' },
});