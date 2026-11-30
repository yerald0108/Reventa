import { View } from 'react-native';
import {
  useController,
  type Control,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { AppText } from '@/components/ui/AppText';
import { ChipGroup } from '@/components/ui/ChipGroup';
import { SegmentedControl } from '@/components/ui/SegmentedControl';
import { spacing } from '@/constants/theme';
import type { ProductWithStock } from '@/types';
import { ProductPicker } from './ProductPicker';

/** Adaptadores de react-hook-form para los campos de elección. */
interface BindingProps<TIn extends FieldValues, TOut> {
  control: Control<TIn, unknown, TOut>;
  name: Path<TIn>;
}

export function FormSegmentedControl<TIn extends FieldValues, TOut, T extends string>({
  control,
  name,
  label,
  options,
}: BindingProps<TIn, TOut> & {
  label?: string;
  options: readonly { value: T; label: string }[];
}) {
  const { field } = useController({ control, name });
  return (
    <View style={{ gap: spacing.sm }}>
      {label ? <AppText variant="label">{label}</AppText> : null}
      <SegmentedControl options={options} value={field.value as T} onChange={field.onChange} />
    </View>
  );
}

export function FormChipGroup<TIn extends FieldValues, TOut, T extends string>({
  control,
  name,
  label,
  options,
}: BindingProps<TIn, TOut> & {
  label?: string;
  options: readonly { value: T; label: string }[];
}) {
  const { field, fieldState } = useController({ control, name });
  return (
    <ChipGroup
      label={label}
      options={options}
      value={field.value as T | undefined}
      onChange={field.onChange}
      error={fieldState.error?.message}
    />
  );
}

export function FormProductPicker<TIn extends FieldValues, TOut>({
  control,
  name,
  label,
  items,
}: BindingProps<TIn, TOut> & { label: string; items: ProductWithStock[] }) {
  const { field, fieldState } = useController({ control, name });
  return (
    <ProductPicker
      label={label}
      items={items}
      value={field.value as string | undefined}
      onChange={field.onChange}
      error={fieldState.error?.message}
    />
  );
}