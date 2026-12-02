import { GitMerge } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';
import { mergeOpenShifts, previewShiftMerge } from '@/db/repositories/shift-merge';
import { formatDate, formatTime } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { formatMoney, plural } from '@/lib/format';
import { refreshAllStores } from '@/stores/refresh';
import { requireActor } from '@/stores/session-store';
import { useShiftStore } from '@/stores/shift-store';
import { confirmAsync } from './confirm';

/**
 * Aparece cuando, tras sincronizar, hay más de un turno abierto (cada dueño abrió
 * el suyo sin conexión). Ofrece juntarlos en uno solo.
 */
export function MergeShiftsCard() {
  const openCount = useShiftStore((state) => state.openCount);
  const [busy, setBusy] = useState(false);

  if (openCount < 2) return null;

  const merge = async () => {
    setBusy(true);
    try {
      const preview = await previewShiftMerge();
      if (!preview) return;
      const moved = preview.others.reduce(
        (sum, shift) => sum + (preview.movementCounts[shift.id] ?? 0),
        0,
      );
      const cashParts = [preview.survivor, ...preview.others]
        .map((shift) => formatMoney(shift.openingCash))
        .join(' + ');
      const accepted = await confirmAsync(
        'Fusionar turnos',
        `Se conserva el turno abierto el ${formatDate(preview.survivor.openedAt)} a las ${formatTime(
          preview.survivor.openedAt,
        )}.\n\nSus ventas y movimientos se juntan con ${plural(moved, 'movimiento', 'movimientos')} del otro turno.\n\nEfectivo inicial: ${cashParts} = ${formatMoney(
          preview.openingCash,
        )}.`,
        'Fusionar',
      );
      if (!accepted) return;
      await mergeOpenShifts(requireActor());
      await refreshAllStores();
    } catch (error) {
      Alert.alert('No se pudieron fusionar los turnos', toUserMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card style={styles.card}>
      <View style={styles.body}>
        <AppText variant="heading" tone="warning">
          Hay {openCount} turnos abiertos
        </AppText>
        <AppText tone="muted">
          Cada dueño abrió su turno por separado. Fusiónalos en uno solo para que las ventas y el
          cierre queden juntos.
        </AppText>
        <Button label="Fusionar turnos" icon={GitMerge} onPress={() => void merge()} loading={busy} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { backgroundColor: colors.warningSoft, borderColor: colors.warning },
  body: { gap: spacing.md },
});