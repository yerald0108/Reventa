import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import { FormQuantityStepper } from '@/components/form/FormFields';
import {
  FormChipGroup,
  FormProductPicker,
  FormSegmentedControl,
} from '@/components/form/FormChoices';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { PRESENTATION_OPTIONS, WASTE_REASON_OPTIONS } from '@/constants/labels';
import { spacing } from '@/constants/theme';
import { checkAvailability } from '@/lib/availability';
import { costPerLoose } from '@/lib/calculations';
import { toUserMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import {
  wasteFormSchema,
  type WasteFormInput,
  type WasteFormValues,
} from '@/lib/schemas';
import { useInventoryStore } from '@/stores/inventory-store';
import { useShiftStore } from '@/stores/shift-store';
import { ShiftFormGate } from './ShiftFormGate';
import { StockNotice } from './StockNotice';

export function WasteFormScreen() {
  return (
    <ShiftFormGate title="Registrar merma" needsProducts>
      <WasteForm />
    </ShiftFormGate>
  );
}

function WasteForm() {
  const router = useRouter();
  const items = useInventoryStore((state) => state.items);
  const addWaste = useShiftStore((state) => state.addWaste);
  const addBoxOpen = useShiftStore((state) => state.addBoxOpen);

  const { control, handleSubmit, formState } = useForm<
    WasteFormInput,
    unknown,
    WasteFormValues
  >({
    resolver: zodResolver(wasteFormSchema),
    defaultValues: {
      productId: items.length === 1 ? items[0].product.id : undefined,
      presentation: 'loose',
      quantity: 1,
      reason: 'damaged',
    },
  });

  const { productId, presentation = 'loose', quantity = 0 } = useWatch({ control });
  const selected = items.find((item) => item.product.id === productId);
  const product = selected?.product;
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
      await addWaste(values);
      router.back();
    } catch (error) {
      Alert.alert('No se pudo registrar la merma', toUserMessage(error));
    }
  });

  // La merma se valora al costo vigente del producto.
  const unitCost = product
    ? presentation === 'box'
      ? product.boxCost
      : costPerLoose(product.boxCost, product.unitsPerBox)
    : 0;

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title="Registrar merma"
          leading={{ kind: 'back', onPress: () => router.back() }}
        />
      }
      footer={
        <Button
          label="Registrar merma"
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
        label="Se perdió"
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

      <FormChipGroup control={control} name="reason" label="Motivo" options={WASTE_REASON_OPTIONS} />

      {product && quantity > 0 ? (
        <Card tone="primary">
          <View style={styles.row}>
            <AppText variant="heading">Valor a costo</AppText>
            <AppText variant="numericLarge" tone="warning">
              {formatMoney(quantity * unitCost)}
            </AppText>
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
});