import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Package } from 'lucide-react-native';
import { useForm, useWatch } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import { FormNumberField, FormTextField } from '@/components/form/FormFields';
import { AppText, type TextTone } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState } from '@/components/ui/States';
import { spacing } from '@/constants/theme';
import { costPerLoose, profitPerBox, profitPerLoose } from '@/lib/calculations';
import { toUserMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import {
  productFormSchema,
  type ProductFormInput,
  type ProductFormValues,
} from '@/lib/schemas';
import { useInventoryStore } from '@/stores/inventory-store';

interface ProductFormScreenProps {
  /** Sin id = crear producto; con id = editarlo. */
  productId?: string;
}

export function ProductFormScreen({ productId }: ProductFormScreenProps) {
  const router = useRouter();
  const { items, addProduct, editProduct } = useInventoryStore();
  const existing = productId
    ? items.find((item) => item.product.id === productId)?.product
    : undefined;
  const isEditing = productId !== undefined;

  const { control, handleSubmit, formState } = useForm<ProductFormInput, unknown, ProductFormValues>({
    resolver: zodResolver(productFormSchema),
    defaultValues: {
      name: existing?.name ?? '',
      unitsPerBox: existing?.unitsPerBox,
      boxCost: existing?.boxCost,
      boxPrice: existing?.boxPrice,
      lastLoosePrice: existing?.lastLoosePrice ?? null,
      minStockBoxes: existing?.minStockBoxes ?? 1,
      initialBoxes: 0,
      initialLoose: 0,
    },
  });

  const preview = useWatch({ control });

  if (isEditing && !existing) {
    return (
      <Screen
        edges={['top', 'bottom']}
        header={
          <ScreenHeader
            title="Editar producto"
            leading={{ kind: 'back', onPress: () => router.back() }}
          />
        }
      >
        <EmptyState icon={Package} title="Producto no encontrado" />
      </Screen>
    );
  }

  const submit = handleSubmit(async ({ initialBoxes, initialLoose, ...draft }) => {
    try {
      if (isEditing) {
        await editProduct(productId, draft);
      } else {
        await addProduct(draft, { boxes: initialBoxes, loose: initialLoose });
      }
      router.back();
    } catch (error) {
      Alert.alert('No se pudo guardar', toUserMessage(error));
    }
  });

  const hasCosts =
    typeof preview.unitsPerBox === 'number' &&
    preview.unitsPerBox >= 2 &&
    typeof preview.boxCost === 'number' &&
    preview.boxCost > 0;

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title={isEditing ? 'Editar producto' : 'Nuevo producto'}
          leading={{ kind: 'back', onPress: () => router.back() }}
        />
      }
      footer={
        <Button
          label="Guardar producto"
          onPress={submit}
          loading={formState.isSubmitting}
        />
      }
    >
      <FormTextField control={control} name="name" label="Nombre del producto" autoCapitalize="words" />

      <FormNumberField
        control={control}
        name="unitsPerBox"
        label="Sueltos por caja"
        hint="Cuántos sueltos trae una caja cerrada."
      />

      <FormNumberField
        control={control}
        name="boxCost"
        label="Costo de la caja"
        suffix="CUP"
        decimal
        hint={isEditing ? 'Se actualiza solo con cada compra (promedio ponderado).' : undefined}
      />

      <FormNumberField
        control={control}
        name="boxPrice"
        label="Precio de venta de la caja"
        suffix="CUP"
        decimal
      />

      <FormNumberField
        control={control}
        name="lastLoosePrice"
        label="Precio de suelto de referencia (opcional)"
        suffix="CUP"
        decimal
        emptyValue={null}
        hint="El precio real del suelto lo escribes en cada venta. Este valor solo sirve para estimar la ganancia."
      />

      <FormNumberField
        control={control}
        name="minStockBoxes"
        label="Stock mínimo"
        suffix="cajas"
        decimal
        hint="Recibirás una alerta al llegar a esta cantidad."
      />

      {isEditing ? null : (
        <View style={styles.section}>
          <AppText variant="heading">Stock inicial</AppText>
          <FormNumberField control={control} name="initialBoxes" label="Cajas cerradas" />
          <FormNumberField control={control} name="initialLoose" label="Sueltos" />
        </View>
      )}

      {hasCosts ? (
        <Card tone="primary">
          <View style={styles.preview}>
            <AppText variant="heading">Resumen</AppText>
            <PreviewRow
              label="Costo por suelto"
              value={formatMoney(costPerLoose(preview.boxCost!, preview.unitsPerBox!))}
            />
            {typeof preview.boxPrice === 'number' ? (
              <PreviewRow
                label="Ganancia por caja"
                value={formatMoney(profitPerBox(preview.boxPrice, preview.boxCost!))}
                tone={preview.boxPrice < preview.boxCost! ? 'danger' : 'success'}
              />
            ) : null}
            {typeof preview.lastLoosePrice === 'number' ? (
              <PreviewRow
                label="Ganancia por suelto"
                value={formatMoney(
                  profitPerLoose(preview.lastLoosePrice, preview.boxCost!, preview.unitsPerBox!),
                )}
                tone={
                  profitPerLoose(preview.lastLoosePrice, preview.boxCost!, preview.unitsPerBox!) < 0
                    ? 'danger'
                    : 'success'
                }
              />
            ) : null}
          </View>
        </Card>
      ) : null}
    </Screen>
  );
}

function PreviewRow({
  label,
  value,
  tone = 'default',
}: {
  label: string;
  value: string;
  tone?: TextTone;
}) {
  return (
    <View style={styles.previewRow}>
      <AppText tone="muted">{label}</AppText>
      <AppText variant="numeric" tone={tone}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.lg },
  preview: { gap: spacing.sm },
  previewRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
});