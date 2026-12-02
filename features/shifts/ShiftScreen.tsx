import { useRouter } from 'expo-router';
import { Banknote, Clock, Lock, PackageOpen, PackageX, Plus } from 'lucide-react-native';
import { FlatList, StyleSheet, View } from 'react-native';
import { ActionTile } from '@/components/ui/ActionTile';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { formatRelativeDay, formatTime } from '@/lib/date';
import { computeShiftTotals } from '@/lib/shift-totals';
import { ProfileButton } from '@/features/users/ProfileButton';
import { useInventoryStore } from '@/stores/inventory-store';
import { useSessionStore } from '@/stores/session-store';
import { useShiftStore } from '@/stores/shift-store';
import { MergeShiftsCard } from '@/features/sync/MergeShiftsCard';
import { MovementRow } from './MovementRow';
import { ShiftTotalsCard } from './ShiftTotalsCard';

export function ShiftScreen() {
  const router = useRouter();
  const { shift, movements, status, error, load } = useShiftStore();
  const items = useInventoryStore((state) => state.items);
  const users = useSessionStore((state) => state.allUsers);

  if (status === 'error') {
    return (
      <Screen scroll={false} header={<ScreenHeader title="Turno" right={<ProfileButton />} />}>
        <ErrorState message={error ?? ''} onRetry={() => void load()} />
      </Screen>
    );
  }

  if (status !== 'ready') {
    return (
      <Screen scroll={false} header={<ScreenHeader title="Turno" right={<ProfileButton />} />}>
        <LoadingState label="Cargando turno..." />
      </Screen>
    );
  }

  if (!shift) {
    return (
      <Screen scroll={false} header={<ScreenHeader title="Turno" right={<ProfileButton />} />}>
        <EmptyState
          icon={Clock}
          title="Sin turno abierto"
          description="Abre el turno para registrar ventas, aperturas de caja, mermas y otras salidas de dinero."
          action={{ label: 'Abrir turno', onPress: () => router.push('/shift/open') }}
        />
      </Screen>
    );
  }

  const day = formatRelativeDay(shift.openedAt);
  const when = day === 'Hoy' || day === 'Ayer' ? day.toLowerCase() : `el ${day}`;
  const subtitle = `Abierto ${when} a las ${formatTime(shift.openedAt)}`;
  const totals = computeShiftTotals(movements);

  return (
    <Screen
      scroll={false}
      header={<ScreenHeader title="Turno" subtitle={subtitle} right={<ProfileButton />} />}
      footer={
        <Button label="Nueva venta" icon={Plus} onPress={() => router.push('/shift/sale')} />
      }
    >
      <FlatList
        data={movements}
        keyExtractor={(movement) => movement.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.header}>
            <MergeShiftsCard />
            <ShiftTotalsCard totals={totals} openingCash={shift.openingCash} />
            <View style={styles.tiles}>
              <ActionTile
                icon={PackageOpen}
                label="Abrir caja"
                onPress={() => router.push('/shift/open-box')}
              />
              <ActionTile
                icon={PackageX}
                label="Merma"
                onPress={() => router.push('/shift/waste')}
              />
              <ActionTile
                icon={Banknote}
                label="Gasto"
                onPress={() => router.push('/shift/expense')}
              />
            </View>
            <Button
              label="Cerrar turno"
              icon={Lock}
              variant="secondary"
              onPress={() => router.push('/shift/close')}
            />
            <AppText variant="heading">Movimientos</AppText>
          </View>
        }
        ListEmptyComponent={
          <AppText tone="muted" style={styles.empty}>
            Aún no hay movimientos. Registra la primera venta con el botón de abajo.
          </AppText>
        }
        renderItem={({ item: movement }) => {
          const product = items.find(
            (entry) => 'productId' in movement && entry.product.id === movement.productId,
          )?.product;
          const author = users.find((user) => user.id === movement.createdBy);
          return (
            <MovementRow
              movement={movement}
              productName={product?.name ?? 'Producto eliminado'}
              authorName={author?.name ?? 'Desconocido'}
            />
          );
        }}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md },
  header: { gap: spacing.lg, marginBottom: spacing.xs },
  tiles: { flexDirection: 'row', gap: spacing.md },
  empty: { textAlign: 'center', paddingVertical: spacing.xl },
});