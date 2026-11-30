import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm, useWatch } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import { FormQuantityStepper } from '@/components/form/FormFields';
import { FormProductPicker } from '@/components/form/FormChoices';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { spacing } from '@/constants/theme';
import { checkBoxesToOpen } from '@/lib/availability';
import { toUserMessage } from '@/lib/errors';
import { formatStock, plural } from '@/lib/format';
import {
  boxOpenFormSchema,
  type BoxOpenFormInput,
  type BoxOpenFormValues,
} from '@/lib/schemas';
import { useInventoryStore } from '@/stores/inventory-store';
import { useShiftStore } from '@/stores/shift-store';
import { ShiftFormGate } from './ShiftFormGate';
import { StockNotice } from './StockNotice';

export function BoxOpenFormScreen() {
  return (
    <ShiftFormGate title="Abrir caja" needsProducts>
      <BoxOpenForm />
    </ShiftFormGate>
  );
}

function BoxOpenForm() {
  const router = useRouter();
  const items = useInventoryStore((state) => state.items);
  const addBoxOpen = useShiftStore((state) => state.addBoxOpen);

  const { control, handleSubmit, formState } = useForm<
    BoxOpenFormInput,
    unknown,
    BoxOpenFormValues
  >({
    resolver: zodResolver(boxOpenFormSchema),
    defaultValues: {
      productId: items.length === 1 ? items[0].product.id : undefined,
      quantity: 1,
    },
  });

  const { productId, quantity = 0 } = useWatch({ control });
  const selected = items.find((item) => item.product.id === productId);
  const availability = selected ? checkBoxesToOpen(selected.stock, quantity) : null;

  const submit = handleSubmit(async (values) => {
    try {
      await addBoxOpen(values);
      router.back();
    } catch (error) {
      Alert.alert('No se pudo abrir la caja', toUserMessage(error));
    }
  });

  const showPreview = selected && quantity > 0 && (availability?.ok ?? true);

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader title="Abrir caja" leading={{ kind: 'back', onPress: () => router.back() }} />
      }
      footer={
        <Button
          label="Abrir caja"
          onPress={submit}
          loading={formState.isSubmitting}
          disabled={availability !== null && !availability.ok}
        />
      }
    >
      <AppText tone="muted">
        Abrir una caja la resta de las cerradas y suma sus sueltos al stock. Nunca se abre sola.
      </AppText>

      <FormProductPicker control={control} name="productId" label="Producto" items={items} />

      <FormQuantityStepper
        control={control}
        name="quantity"
        label="Cajas a abrir"
        min={1}
        unitLabel={quantity === 1 ? 'caja' : 'cajas'}
      />

      {availability ? <StockNotice availability={availability} /> : null}

      {showPreview ? (
        <Card tone="primary">
          <View style={styles.preview}>
            <AppText variant="heading">Así quedará</AppText>
            <AppText>
              {formatStock({
                boxes: selected.stock.boxes - quantity,
                loose: selected.stock.loose + quantity * selected.product.unitsPerBox,
              })}
            </AppText>
            <AppText variant="caption" tone="muted">
              Sumas {plural(quantity * selected.product.unitsPerBox, 'suelto', 'sueltos')}.
            </AppText>
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

const styles = StyleSheet.create({
  preview: { gap: spacing.xs },
});