import {
  useController,
  type Control,
  type FieldValues,
  type Path,
} from 'react-hook-form';
import { NumberField } from '@/components/ui/NumberField';
import { TextField, type FieldChromeProps } from '@/components/ui/TextField';
import { QuantityStepper } from '@/components/ui/QuantityStepper';
import { DateStepper } from '@/components/ui/DateStepper';

/**
 * Adaptadores de react-hook-form para los campos de UI. Los errores que
 * muestran vienen del esquema Zod (zodResolver), no de reglas locales.
 */
interface BindingProps<TIn extends FieldValues, TOut> {
  control: Control<TIn, unknown, TOut>;
  name: Path<TIn>;
}

export function FormTextField<TIn extends FieldValues, TOut>({
  control,
  name,
  autoCapitalize = 'sentences',
  ...chrome
}: BindingProps<TIn, TOut> & FieldChromeProps & { autoCapitalize?: 'none' | 'sentences' | 'words' }) {
  const { field, fieldState } = useController({ control, name });
  return (
    <TextField
      {...chrome}
      value={(field.value as string | undefined) ?? ''}
      onChangeText={field.onChange}
      onBlur={field.onBlur}
      autoCapitalize={autoCapitalize}
      error={fieldState.error?.message}
    />
  );
}

export function FormNumberField<TIn extends FieldValues, TOut>({
  control,
  name,
  decimal,
  emptyValue,
  ...chrome
}: BindingProps<TIn, TOut> &
  Omit<FieldChromeProps, 'error'> & {
    decimal?: boolean;
    emptyValue?: null | undefined;
  }) {
  const { field, fieldState } = useController({ control, name });
  return (
    <NumberField
      {...chrome}
      value={field.value as number | null | undefined}
      onChange={field.onChange}
      decimal={decimal}
      emptyValue={emptyValue}
      error={fieldState.error?.message}
    />
  );
}

export function FormQuantityStepper<TIn extends FieldValues, TOut>({
  control,
  name,
  ...rest
}: BindingProps<TIn, TOut> & {
  label?: string;
  min?: number;
  max?: number;
  unitLabel?: string;
}) {
  const { field, fieldState } = useController({ control, name });
  return (
    <QuantityStepper
      {...rest}
      value={(field.value as number | undefined) ?? rest.min ?? 0}
      onChange={field.onChange}
      error={fieldState.error?.message}
    />
  );
}

export function FormDateStepper<TIn extends FieldValues, TOut>({
  control,
  name,
  label,
}: BindingProps<TIn, TOut> & { label?: string }) {
  const { field, fieldState } = useController({ control, name });
  return (
    <DateStepper
      label={label}
      value={field.value as string}
      onChange={field.onChange}
      error={fieldState.error?.message}
    />
  );
}