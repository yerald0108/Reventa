import { TriangleAlert, type LucideIcon } from 'lucide-react-native';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { colors, radius, spacing } from '@/constants/theme';
import { AppText } from './AppText';
import { Button } from './Button';

interface EmptyStateProps {
  icon: LucideIcon;
  title: string;
  description?: string;
  action?: { label: string; onPress: () => void };
}

export function EmptyState({ icon: Icon, title, description, action }: EmptyStateProps) {
  return (
    <View style={styles.container}>
      <View style={styles.iconCircle}>
        <Icon size={32} color={colors.primary} strokeWidth={1.8} />
      </View>
      <AppText variant="heading" style={styles.centerText}>
        {title}
      </AppText>
      {description ? (
        <AppText tone="muted" style={styles.centerText}>
          {description}
        </AppText>
      ) : null}
      {action ? (
        <View style={styles.action}>
          <Button label={action.label} onPress={action.onPress} fullWidth={false} />
        </View>
      ) : null}
    </View>
  );
}

export function LoadingState({ label = 'Cargando...' }: { label?: string }) {
  return (
    <View style={styles.container} accessibilityRole="progressbar" accessibilityLabel={label}>
      <ActivityIndicator size="large" color={colors.primary} />
      <AppText tone="muted">{label}</AppText>
    </View>
  );
}

interface ErrorStateProps {
  message: string;
  onRetry?: () => void;
}

export function ErrorState({ message, onRetry }: ErrorStateProps) {
  return (
    <View style={styles.container}>
      <View style={[styles.iconCircle, { backgroundColor: colors.dangerSoft }]}>
        <TriangleAlert size={32} color={colors.danger} strokeWidth={1.8} />
      </View>
      <AppText variant="heading" style={styles.centerText}>
        Algo salió mal
      </AppText>
      <AppText tone="muted" style={styles.centerText}>
        {message}
      </AppText>
      {onRetry ? (
        <View style={styles.action}>
          <Button label="Reintentar" onPress={onRetry} variant="secondary" fullWidth={false} />
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.md,
    padding: spacing.xl,
  },
  iconCircle: {
    width: 72,
    height: 72,
    borderRadius: radius.pill,
    backgroundColor: colors.primarySoft,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  centerText: { textAlign: 'center' },
  action: { marginTop: spacing.sm },
});