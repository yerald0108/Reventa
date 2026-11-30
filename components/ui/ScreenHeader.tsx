import { ChevronLeft, X } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { spacing } from '@/constants/theme';
import { AppText } from './AppText';
import { IconButton } from './IconButton';

interface ScreenHeaderProps {
  title: string;
  subtitle?: string;
  /** Muestra un botón de volver o de cerrar a la izquierda. */
  leading?: { kind: 'back' | 'close'; onPress: () => void };
  /** Acción a la derecha (p. ej. el avatar del perfil). */
  right?: ReactNode;
}

export function ScreenHeader({ title, subtitle, leading, right }: ScreenHeaderProps) {
  return (
    <View style={styles.row}>
      {leading ? (
        <IconButton
          icon={leading.kind === 'back' ? ChevronLeft : X}
          onPress={leading.onPress}
          accessibilityLabel={leading.kind === 'back' ? 'Volver' : 'Cerrar'}
        />
      ) : null}
      <View style={styles.titles}>
        <AppText variant="title" numberOfLines={1}>
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="body" tone="muted" numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    paddingHorizontal: spacing.lg,
    paddingTop: spacing.md,
    paddingBottom: spacing.sm,
  },
  titles: { flex: 1 },
});