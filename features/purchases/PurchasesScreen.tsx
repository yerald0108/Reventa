import { useRouter } from 'expo-router';
import { Plus, ShoppingCart } from 'lucide-react-native';
import { useState } from 'react';
import { FlatList, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { periodStartIso, type Period } from '@/lib/date';
import { formatMoney, plural } from '@/lib/format';
import { ProfileButton } from '@/features/users/ProfileButton';
import { useInventoryStore } from '@/stores/inventory-store';
import { usePurchasesStore } from '@/stores/purchases-store';
import { useSessionStore } from '@/stores/session-store';
import { PurchaseRow } from './PurchaseRow';

const PERIODS: { value: Period; label: string }[] = [
  { value: 'today', label: 'Hoy' },
  { value: 'week', label: 'Semana' },
  { value: 'month', label: 'Mes' },
  { value: 'all', label: 'Todo' },
];

export function PurchasesScreen() {
  const router = useRouter();
  const [period, setPeriod] = useState<Period>('month');
  const { purchases, status, error, load } = usePurchasesStore();
  const items = useInventoryStore((state) => state.items);
  const users = useSessionStore((state) => state.allUsers);

  const start = periodStartIso(period);
  // Las fechas ISO UTC se comparan como texto.
  const visible = start ? purchases.filter((purchase) => purchase.occurredAt >= start) : purchases;
  const invested = visible.reduce((sum, purchase) => sum + purchase.totalCost, 0);
  const boxes = visible.reduce((sum, purchase) => sum + purchase.quantity, 0);

  const openNew = () => router.push('/purchase/new');

  const footer = <Button label="Nueva compra" icon={Plus} onPress={openNew} />;

  if (status === 'error') {
    return (
      <Screen scroll={false} header={<ScreenHeader title="Compras" right={<ProfileButton />} />}>
        <ErrorState message={error ?? ''} onRetry={() => void load()} />
      </Screen>
    );
  }

  if (status !== 'ready' && purchases.length === 0) {
    return (
      <Screen scroll={false} header={<ScreenHeader title="Compras" right={<ProfileButton />} />}>
        <LoadingState label="Cargando compras..." />
      </Screen>
    );
  }

  if (purchases.length === 0) {
    return (
      <Screen scroll={false} header={<ScreenHeader title="Compras" right={<ProfileButton />} />}>
        <EmptyState
          icon={ShoppingCart}
          title="Aún no hay compras"
          description="Registra cada compra de cajas para llevar el control de lo que inviertes."
          action={{ label: 'Registrar compra', onPress: openNew }}
        />
      </Screen>
    );
  }

  return (
    <Screen
      scroll={false}
      header={
        <ScreenHeader title="Compras" subtitle="Inversión en mercancía" right={<ProfileButton />} />
      }
      footer={footer}
    >
      <FlatList
        data={visible}
        keyExtractor={(purchase) => purchase.id}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
        ListHeaderComponent={
          <View style={styles.summary}>
            <SegmentedControl options={PERIODS} value={period} onChange={setPeriod} />
            <Card tone="primary">
              <AppText variant="caption" tone="muted">
                Invertido
              </AppText>
              <AppText variant="numericLarge" tone="primary">
                {formatMoney(invested)}
              </AppText>
              <AppText variant="caption" tone="muted">
                {plural(visible.length, 'compra', 'compras')} · {plural(boxes, 'caja', 'cajas')}
              </AppText>
            </Card>
          </View>
        }
        ListEmptyComponent={
          <AppText tone="muted" style={styles.emptyPeriod}>
            No hay compras en este período.
          </AppText>
        }
        renderItem={({ item: purchase }) => {
          const product = items.find((entry) => entry.product.id === purchase.productId)?.product;
          const author = users.find((user) => user.id === purchase.createdBy);
          return (
            <PurchaseRow
              purchase={purchase}
              productName={product?.name ?? 'Producto eliminado'}
              unitsPerBox={product?.unitsPerBox ?? null}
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
  summary: { gap: spacing.md, marginBottom: spacing.xs },
  emptyPeriod: { textAlign: 'center', paddingVertical: spacing.xl },
});