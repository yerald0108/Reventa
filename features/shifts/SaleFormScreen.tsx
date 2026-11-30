import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useEffect } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import {
  FormNumberField,
  FormQuantityStepper,
} from '@/components/form/FormFields';
import { FormProductPicker, FormSegmentedControl } from '@/components/form/FormChoices';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { PAYMENT_OPTIONS, PRESENTATION_OPTIONS } from '@/constants/labels';
import { spacing } from '@/constants/theme';
import { checkAvailability } from '@/lib/availability';
import { costPerLoose } from '@/lib/calculations';
import { toUserMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import {
  saleFormSchema,
  type Presentation,
  type Product,
  type SaleFormInput,
  type SaleFormValues,
} from '@/lib/schemas';
import { useInventoryStore } from '@/stores/inventory-store';
import { useShiftStore } from '@/stores/shift-store';
import { ShiftFormGate } from './ShiftFormGate';
import { StockNotice } from './StockNotice';

export function SaleFormScreen() {
  return (
    <ShiftFormGate title="Nueva venta" needsProducts>
      <SaleForm />
    </ShiftFormGate>
  );
}

/** Precio sugerido: el de la caja, o el último precio de suelto escrito. */
function suggestedPrice(product: Product, presentation: Presentation): number | undefined {
  return presentation === 'box' ? product.boxPrice : (product.lastLoosePrice ?? undefined);
}

function SaleForm() {
  const router = useRouter();
  const items = useInventoryStore((state) => state.items);
  const addSale = useShiftStore((state) => state.addSale);
  const addBoxOpen = useShiftStore((state) => state.addBoxOpen);

  const { control, handleSubmit, setValue, formState } = useForm<
    SaleFormInput,
    unknown,
    SaleFormValues
  >({
    resolver: zodResolver(saleFormSchema),
    defaultValues: {
      // Con un solo producto no hace falta elegirlo: la venta queda en 2 o 3 toques.
      productId: items.length === 1 ? items[0].product.id : undefined,
      presentation: 'loose',
      quantity: 1,
      unitPrice: undefined,
      paymentMethod: 'cash',
    },
  });

  const { productId, presentation = 'loose', quantity = 0, unitPrice } = useWatch({ control });
  const selected = items.find((item) => item.product.id === productId);
  const product = selected?.product;

  // Al cambiar de producto o de presentación se sugiere el precio correspondiente;
  // la persona puede cambiarlo libremente.
  useEffect(() => {
    if (!product) return;
    // `undefined` deja el campo vacío (el formulario lo trata como "sin escribir").
    setValue('unitPrice', suggestedPrice(product, presentation) as number, {
      shouldValidate: false,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId, presentation]);

  const availability = selected ? checkAvailability(selected.stock, presentation, quantity) : null;

  const openOneBox = async () => {
    if (!productId) return;
    try {
      await addBoxOpen({ productId, quantity: 1 });
    } catch (error) {
      Alert.alert('No se pudo abrir la caja', toUserMessage(error));
    }
  };

  const submit = handleSubmit(async (values) => {
    try {
      await addSale(values);
      router.back();
    } catch (error) {
      Alert.alert('No se pudo registrar la venta', toUserMessage(error));
    }
  });

  let priceHint: string | undefined;
  if (product) {
    priceHint =
      presentation === 'box'
        ? `Precio de la caja: ${formatMoney(product.boxPrice)}. Puedes cambiarlo.`
        : product.lastLoosePrice !== null
          ? `Último precio de suelto: ${formatMoney(product.lastLoosePrice)}. Puedes cambiarlo.`
          : 'Escribe el precio del suelto.';
  }

  const price = typeof unitPrice === 'number' ? unitPrice : 0;
  const total = quantity * price;
  const unitCost = product
    ? presentation === 'box'
      ? product.boxCost
      : costPerLoose(product.boxCost, product.unitsPerBox)
    : 0;
  const profit = total - quantity * unitCost;

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader title="Nueva venta" leading={{ kind: 'back', onPress: () => router.back() }} />
      }
      footer={
        <Button
          label="Registrar venta"
          onPress={submit}
          loading={formState.isSubmitting}
          disabled={availability !== null && !availability.ok}
        />
      }
    >
      <FormProductPicker control={control} name="productId" label="Producto" items={items} />

      <FormSegmentedControl
        control={control}
        name="presentation"
        label="Se vende por"
        options={PRESENTATION_OPTIONS}
      />

      <FormQuantityStepper
        control={control}
        name="quantity"
        label="Cantidad"
        min={1}
        unitLabel={
          presentation === 'box'
            ? quantity === 1
              ? 'caja'
              : 'cajas'
            : quantity === 1
              ? 'suelto'
              : 'sueltos'
        }
      />

      {availability ? (
        <StockNotice
          availability={availability}
          openBoxLabel={
            product ? `Abrir 1 caja (+${product.unitsPerBox} sueltos)` : undefined
          }
          onOpenBox={openOneBox}
        />
      ) : null}

      <FormNumberField
        control={control}
        name="unitPrice"
        label={presentation === 'box' ? 'Precio por caja' : 'Precio por suelto'}
        suffix="CUP"
        decimal
        hint={priceHint}
      />

      <FormSegmentedControl
        control={control}
        name="paymentMethod"
        label="Forma de pago"
        options={PAYMENT_OPTIONS}
      />

      {product && price > 0 && quantity > 0 ? (
        <Card tone="primary">
          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <AppText variant="heading">Total a cobrar</AppText>
              <AppText variant="numericLarge" tone="primary">
                {formatMoney(total)}
              </AppText>
            </View>
            <View style={styles.summaryRow}>
              <AppText tone="muted">Ganancia de esta venta</AppText>
              <AppText variant="numeric" tone={profit < 0 ? 'danger' : 'success'}>
                {formatMoney(profit)}
              </AppText>
            </View>
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  summary: { gap: spacing.sm },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});