import { useLocalSearchParams, useRouter } from 'expo-router';
import { ClipboardCheck, Share2 } from 'lucide-react-native';
import { Alert } from 'react-native';
import { Badge } from '@/components/ui/Badge';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState, LoadingState } from '@/components/ui/States';
import { formatDate, formatTime } from '@/lib/date';
import { shareShiftSummary } from '@/features/shifts/share-summary';
import { ShiftSummaryView } from '@/features/shifts/summary/ShiftSummaryView';
import { useHistoryStore } from '@/stores/history-store';

/** Detalle de un turno cerrado (se abre desde el historial o justo al cerrar). */
export function ShiftDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const status = useHistoryStore((state) => state.status);
  const entry = useHistoryStore((state) => state.entries.find((item) => item.shift.id === id));

  const back = { kind: 'back' as const, onPress: () => router.back() };

  if (!entry) {
    return (
      <Screen scroll={false} edges={['top', 'bottom']} header={<ScreenHeader title="Turno" leading={back} />}>
        {status === 'ready' || status === 'error' ? (
          <EmptyState
            icon={ClipboardCheck}
            title="No se encontró el turno"
            description="Puede que ya no exista en este teléfono."
          />
        ) : (
          <LoadingState label="Cargando turno..." />
        )}
      </Screen>
    );
  }

  const { summary } = entry;
  const closedAt = summary.closedAt ?? summary.openedAt;

  const share = async () => {
    try {
      await shareShiftSummary(summary);
    } catch {
      Alert.alert('No se pudo compartir', 'Intenta de nuevo.');
    }
  };

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title={formatDate(closedAt)}
          subtitle={`${formatTime(summary.openedAt)} a ${formatTime(closedAt)}`}
          leading={back}
        />
      }
      footer={<Button label="Compartir resumen" icon={Share2} onPress={() => void share()} />}
    >
      <Badge label="Turno cerrado" tone="primary" icon={ClipboardCheck} />
      <ShiftSummaryView summary={summary} />
    </Screen>
  );
}