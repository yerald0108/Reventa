import { useRouter } from 'expo-router';
import { Package, Plus } from 'lucide-react-native';
import { FlatList, StyleSheet } from 'react-native';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { getStockStatus } from '@/lib/calculations';
import { ProfileButton } from '@/features/users/ProfileButton';
import { useInventoryStore } from '@/stores/inventory-store';
import { ProductCard } from './ProductCard';

export function InventoryScreen() {
  const router = useRouter();
  const { items, status, error, load } = useInventoryStore();

  const lowCount = items.filter(
    ({ product, stock }) => getStockStatus(product, stock) !== 'ok',
  ).length;

  const subtitle =
    items.length === 0
      ? 'Tus productos de reventa'
      : lowCount > 0
        ? `${items.length} productos · ${lowCount} con alerta`
        : `${items.length} ${items.length === 1 ? 'producto' : 'productos'}`;

  const openNew = () => router.push('/product/new');

  let body;
  if (status === 'error') {
    body = <ErrorState message={error ?? ''} onRetry={() => void load()} />;
  } else if (status !== 'ready' && items.length === 0) {
    body = <LoadingState label="Cargando inventario..." />;
  } else if (items.length === 0) {
    body = (
      <EmptyState
        icon={Package}
        title="Aún no hay productos"
        description="Añade tu primer producto con su equivalencia de caja y su costo."
        action={{ label: 'Añadir producto', onPress: openNew }}
      />
    );
  } else {
    body = (
      <FlatList
        data={items}
        keyExtractor={(item) => item.product.id}
        renderItem={({ item }) => (
          <ProductCard
            item={item}
            onPress={() => router.push({ pathname: '/product/[id]', params: { id: item.product.id } })}
          />
        )}
        contentContainerStyle={styles.list}
        showsVerticalScrollIndicator={false}
      />
    );
  }

  return (
    <Screen
      scroll={false}
      header={<ScreenHeader title="Inventario" subtitle={subtitle} right={<ProfileButton />} />}
      footer={
        items.length > 0 ? (
          <Button label="Nuevo producto" icon={Plus} onPress={openNew} />
        ) : undefined
      }
    >
      {body}
    </Screen>
  );
}

const styles = StyleSheet.create({
  list: { padding: spacing.lg, gap: spacing.md },
});