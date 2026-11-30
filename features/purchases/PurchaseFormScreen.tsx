import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Package } from 'lucide-react-native';
import { Controller, useForm, useWatch } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import {
  FormDateStepper,
  FormNumberField,
  FormQuantityStepper,
} from '@/components/form/FormFields';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState } from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { costPerLoose, totalUnits, weightedAverageBoxCost } from '@/lib/calculations';
import { toUserMessage } from '@/lib/errors';
import { formatMoney, formatStock } from '@/lib/format';
import { nowIso } from '@/lib/ids';
import { purchaseFormSchema } from '@/lib/schemas';
import { useInventoryStore } from '@/stores/inventory-store';
import { usePurchasesStore } from '@/stores/purchases-store';
import { ProductPicker } from '@/components/form/ProductPicker';

export function PurchaseFormScreen() {
  const router = useRouter();
  const items = useInventoryStore((state) => state.items);
  const addPurchase = usePurchasesStore((state) => state.addPurchase);

  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(purchaseFormSchema),
    defaultValues: {
      productId: undefined,
      quantity: 1,
      totalCost: undefined,
      occurredAt: nowIso(),
    },
  });

  const watched = useWatch({ control });
  const selected = items.find((item) => item.product.id === watched.productId);

  const submit = handleSubmit(async (values) => {
    try {
      await addPurchase({ type: 'purchase', shiftId: null, note: null, ...values });
      router.back();
    } catch (error) {
      Alert.alert('No se pudo registrar', toUserMessage(error));
    }
  });

  const header = (
    <ScreenHeader
      title="Nueva compra"
      leading={{ kind: 'back', onPress: () => router.back() }}
    />
  );

  if (items.length === 0) {
    return (
      <Screen edges={['top', 'bottom']} header={header}>
        <EmptyState
          icon={Package}
          title="Primero añade un producto"
          description="Para registrar una compra necesitas al menos un producto en el inventario."
          action={{ label: 'Añadir producto', onPress: () => router.replace('/product/new') }}
        />
      </Screen>
    );
  }

  // Vista previa de cómo quedará el producto tras la compra.
  const quantity = watched.quantity ?? 0;
  const totalCost = watched.totalCost ?? 0;
  const canPreview = selected !== undefined && quantity > 0 && totalCost > 0;
  let preview: { boxCost: number; looseCost: number; newBoxCost: number; stockAfter: string } | null =
    null;
  if (canPreview) {
    const { product, stock } = selected;
    const boxCost = totalCost / quantity;
    const newBoxCost = weightedAverageBoxCost({
      currentUnits: totalUnits(stock, product.unitsPerBox),
      currentBoxCost: product.boxCost,
      unitsPerBox: product.unitsPerBox,
      purchasedBoxes: quantity,
      purchaseBoxCost: boxCost,
    });
    preview = {
      boxCost,
      looseCost: costPerLoose(boxCost, product.unitsPerBox),
      newBoxCost,
      stockAfter: formatStock({ boxes: stock.boxes + quantity, loose: stock.loose }),
    };
  }

  return (
    <Screen
      edges={['top', 'bottom']}
      header={header}
      footer={
        <Button label="Registrar compra" onPress={submit} loading={formState.isSubmitting} />
      }
    >
      <Controller
        control={control}
        name="productId"
        render={({ field, fieldState }) => (
          <ProductPicker
            label="Producto"
            items={items}
            value={field.value}
            onChange={field.onChange}
            error={fieldState.error?.message}
          />
        )}
      />

      <FormQuantityStepper
        control={control}
        name="quantity"
        label="Cajas compradas"
        unitLabel={quantity === 1 ? 'caja' : 'cajas'}
        min={1}
      />

      <FormNumberField
        control={control}
        name="totalCost"
        label="Total pagado"
        suffix="CUP"
        decimal
        hint="Lo que pagaste por todas las cajas."
      />

      <FormDateStepper control={control} name="occurredAt" label="Fecha de la compra" />

      {preview && selected ? (
        <Card tone="primary">
          <View style={styles.preview}>
            <AppText variant="heading">Así quedará</AppText>
            <PreviewRow label="Costo de esta compra por caja" value={formatMoney(preview.boxCost)} />
            <PreviewRow label="Costo de esta compra por suelto" value={formatMoney(preview.looseCost)} />
            <PreviewRow
              label="Costo promedio por caja"
              value={formatMoney(preview.newBoxCost)}
            />
            <PreviewRow label="Stock después" value={preview.stockAfter} />
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

function PreviewRow({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.previewRow}>
      <AppText tone="muted" style={styles.previewLabel}>
        {label}
      </AppText>
      <AppText variant="numeric" style={styles.previewValue}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  preview: { gap: spacing.sm },
  previewRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  previewLabel: { flex: 1 },
  previewValue: { textAlign: 'right', flexShrink: 1 },
});