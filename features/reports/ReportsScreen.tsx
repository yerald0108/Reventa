import { useRouter } from 'expo-router';
import { ChartColumn } from 'lucide-react-native';
import { FlatList, StyleSheet } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { ProfileButton } from '@/features/users/ProfileButton';
import { useHistoryStore } from '@/stores/history-store';
import { ShiftHistoryCard } from './ShiftHistoryCard';

export function ReportsScreen() {
  const router = useRouter();
  const { status, error, entries, load } = useHistoryStore();
  const header = <ScreenHeader title="Reportes" right={<ProfileButton />} />;

  if (status === 'error') {
    return (
      <Screen scroll={false} header={header}>
        <ErrorState message={error ?? ''} onRetry={() => void load()} />
      </Screen>
    );
  }

  if (status !== 'ready') {
    return (
      <Screen scroll={false} header={header}>
        <LoadingState label="Cargando historial..." />
      </Screen>
    );
  }

  if (entries.length === 0) {
    return (
      <Screen scroll={false} header={header}>
        <EmptyState
          icon={ChartColumn}
          title="Aún no hay turnos cerrados"
          description="Cuando cierres un turno verás aquí sus ventas, la mercancía a reponer, la ganancia y el reparto entre dueños."
        />
      </Screen>
    );
  }

  return (
    <Screen scroll={false} header={header}>
      <FlatList
        data={entries}
        keyExtractor={(entry) => entry.shift.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={<AppText variant="heading">Turnos cerrados</AppText>}
        renderItem={({ item }) => (
          <ShiftHistoryCard
            entry={item}
            onPress={() => router.push({ pathname: '/history/[id]', params: { id: item.shift.id } })}
          />
        )}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md },
});