import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet } from 'react-native';
import { colors, motion, radius, sizes } from '@/constants/theme';

interface IconButtonProps {
  icon: LucideIcon;
  onPress: () => void;
  accessibilityLabel: string;
  disabled?: boolean;
  tone?: 'neutral' | 'primary';
}

export function IconButton({
  icon: Icon,
  onPress,
  accessibilityLabel,
  disabled = false,
  tone = 'neutral',
}: IconButtonProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled }}
      disabled={disabled}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => [
        styles.base,
        {
          backgroundColor: pressed ? colors.borderStrong : colors.surfaceMuted,
          opacity: disabled ? 0.4 : 1,
          transform: [{ scale: pressed ? motion.pressScale : 1 }],
        },
      ]}
    >
      <Icon
        size={sizes.icon}
        color={tone === 'primary' ? colors.primary : colors.text}
        strokeWidth={2.2}
      />
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    width: sizes.minTouch,
    height: sizes.minTouch,
    borderRadius: radius.pill,
    alignItems: 'center',
    justifyContent: 'center',
  },
});