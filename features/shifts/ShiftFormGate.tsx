import { useRouter } from 'expo-router';
import { Clock, Package } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState } from '@/components/ui/States';
import { useInventoryStore } from '@/stores/inventory-store';
import { useShiftStore } from '@/stores/shift-store';

interface ShiftFormGateProps {
  title: string;
  /** El formulario necesita al menos un producto en el inventario. */
  needsProducts?: boolean;
  children: ReactNode;
}

/**
 * Antes de mostrar un formulario del turno comprueba que haya un turno
 * abierto (y productos, si hacen falta); si no, explica qué falta.
 */
export function ShiftFormGate({ title, needsProducts = false, children }: ShiftFormGateProps) {
  const router = useRouter();
  const shift = useShiftStore((state) => state.shift);
  const hasProducts = useInventoryStore((state) => state.items.length > 0);

  const header = (
    <ScreenHeader title={title} leading={{ kind: 'back', onPress: () => router.back() }} />
  );

  if (!shift) {
    return (
      <Screen edges={['top', 'bottom']} header={header}>
        <EmptyState
          icon={Clock}
          title="No hay un turno abierto"
          description="Abre un turno para registrar movimientos."
          action={{ label: 'Abrir turno', onPress: () => router.replace('/shift/open') }}
        />
      </Screen>
    );
  }

  if (needsProducts && !hasProducts) {
    return (
      <Screen edges={['top', 'bottom']} header={header}>
        <EmptyState
          icon={Package}
          title="Primero añade un producto"
          description="Necesitas al menos un producto en el inventario."
          action={{ label: 'Añadir producto', onPress: () => router.replace('/product/new') }}
        />
      </Screen>
    );
  }

  return <>{children}</>;
}