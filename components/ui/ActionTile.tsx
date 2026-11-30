import type { LucideIcon } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { colors, motion, radius, sizes, spacing } from '@/constants/theme';
import { AppText } from './AppText';

interface ActionTileProps {
  icon: LucideIcon;
  label: string;
  onPress: () => void;
}

/** Acceso rápido grande: icono arriba y nombre debajo. */
export function ActionTile({ icon: Icon, label, onPress }: ActionTileProps) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      style={({ pressed }) => [
        styles.tile,
        {
          backgroundColor: pressed ? colors.surfaceMuted : colors.surface,
          transform: [{ scale: pressed ? motion.pressScale : 1 }],
        },
      ]}
    >
      <View style={styles.iconCircle}>
        <Icon size={sizes.icon} color={colors.primary} strokeWidth={2.2} />
      </View>
      <AppText variant="label" numberOfLines={1}>
        {label}
      </AppText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  tile: {
    flex: 1,
    minHeight: 88,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
    paddingVertical: spacing.md,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: colors.border,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
});