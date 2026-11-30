import { Minus, Plus } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, motion, radius, sizes, spacing, typography } from '@/constants/theme';
import { AppText } from './AppText';

interface QuantityStepperProps {
  label?: string;
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  /** Texto bajo el número, p. ej. "cajas". */
  unitLabel?: string;
  error?: string;
}

/** Contador grande con botones + y − para usar con una sola mano. */
export function QuantityStepper({
  label,
  value,
  onChange,
  min = 0,
  max = 1_000_000,
  unitLabel,
  error,
}: QuantityStepperProps) {
  const canDecrease = value > min;
  const canIncrease = value < max;

  return (
    <View style={styles.wrapper}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <View style={[styles.row, error ? styles.rowError : null]}>
        <StepButton
          icon={Minus}
          label="Quitar uno"
          disabled={!canDecrease}
          onPress={() => onChange(Math.max(min, value - 1))}
        />
        <View style={styles.center}>
          <AppText style={styles.value}>{value}</AppText>
          {unitLabel ? (
            <AppText variant="caption" tone="muted">
              {unitLabel}
            </AppText>
          ) : null}
        </View>
        <StepButton
          icon={Plus}
          label="Añadir uno"
          disabled={!canIncrease}
          onPress={() => onChange(Math.min(max, value + 1))}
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

interface StepButtonProps {
  icon: typeof Plus;
  label: string;
  disabled: boolean;
  onPress: () => void;
}

function StepButton({ icon: Icon, label, disabled, onPress }: StepButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.stepButton,
        {
          backgroundColor: pressed ? colors.primaryPressed : colors.primary,
          opacity: disabled ? 0.35 : 1,
          transform: [{ scale: pressed ? motion.pressScale : 1 }],
        },
      ]}
    >
      <Icon size={26} color={colors.onPrimary} strokeWidth={2.6} />
    </Pressable>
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
  value: { ...typography.numericLarge, color: colors.text },
  stepButton: {
    width: sizes.control + 8,
    height: sizes.control + 8,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
});