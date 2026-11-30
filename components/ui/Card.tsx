import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, motion, radius, spacing } from '@/constants/theme';

interface CardProps {
  children: ReactNode;
  onPress?: () => void;
  accessibilityLabel?: string;
  tone?: 'default' | 'muted' | 'primary';
  style?: StyleProp<ViewStyle>;
}

const toneBackground = {
  default: colors.surface,
  muted: colors.surfaceMuted,
  primary: colors.primarySoft,
} as const;

export function Card({ children, onPress, accessibilityLabel, tone = 'default', style }: CardProps) {
  const base = [styles.card, { backgroundColor: toneBackground[tone] }, style];

  if (!onPress) return <View style={base}>{children}</View>;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        ...base,
        pressed && { transform: [{ scale: motion.pressScale + 0.02 }], opacity: 0.92 },
      ]}
    >
      {children}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
    padding: spacing.lg,
  },
});