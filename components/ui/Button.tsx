import type { LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { colors, motion, radius, sizes, spacing, typography } from '@/constants/theme';
import { AppText } from './AppText';

type Variant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps {
  label: string;
  onPress: () => void;
  variant?: Variant;
  size?: 'md' | 'sm';
  icon?: LucideIcon;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
}

const palette: Record<Variant, { bg: string; bgPressed: string; fg: string; border: string }> = {
  primary: {
    bg: colors.primary,
    bgPressed: colors.primaryPressed,
    fg: colors.onPrimary,
    border: colors.primary,
  },
  secondary: {
    bg: colors.surface,
    bgPressed: colors.surfaceMuted,
    fg: colors.text,
    border: colors.borderStrong,
  },
  ghost: {
    bg: 'transparent',
    bgPressed: colors.surfaceMuted,
    fg: colors.primary,
    border: 'transparent',
  },
  danger: {
    bg: colors.danger,
    bgPressed: '#8F1D17',
    fg: colors.onPrimary,
    border: colors.danger,
  },
};

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon: Icon,
  loading = false,
  disabled = false,
  fullWidth = true,
}: ButtonProps) {
  const colorSet = palette[variant];
  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        styles.base,
        {
          height: size === 'md' ? sizes.control : sizes.controlSmall,
          backgroundColor: pressed ? colorSet.bgPressed : colorSet.bg,
          borderColor: colorSet.border,
          opacity: inactive && !loading ? 0.45 : 1,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          transform: [{ scale: pressed ? motion.pressScale : 1 }],
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colorSet.fg} />
      ) : (
        <View style={styles.content}>
          {Icon ? <Icon size={sizes.icon} color={colorSet.fg} strokeWidth={2.2} /> : null}
          <AppText style={[typography.heading, { color: colorSet.fg }]}>{label}</AppText>
        </View>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    borderRadius: radius.md,
    borderWidth: 1,
    paddingHorizontal: spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
});