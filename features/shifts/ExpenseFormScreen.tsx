import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Alert } from 'react-native';
import { FormNumberField, FormTextField } from '@/components/form/FormFields';
import { FormSegmentedControl } from '@/components/form/FormChoices';
import { Button } from '@/components/ui/Button';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { PAYMENT_OPTIONS } from '@/constants/labels';
import { toUserMessage } from '@/lib/errors';
import {
  expenseFormSchema,
  type ExpenseFormInput,
  type ExpenseFormValues,
} from '@/lib/schemas';
import { useShiftStore } from '@/stores/shift-store';
import { ShiftFormGate } from './ShiftFormGate';

export function ExpenseFormScreen() {
  return (
    <ShiftFormGate title="Otra salida de dinero">
      <ExpenseForm />
    </ShiftFormGate>
  );
}

function ExpenseForm() {
  const router = useRouter();
  const addExpense = useShiftStore((state) => state.addExpense);

  const { control, handleSubmit, formState } = useForm<
    ExpenseFormInput,
    unknown,
    ExpenseFormValues
  >({
    resolver: zodResolver(expenseFormSchema),
    defaultValues: { description: '', amount: undefined, paymentMethod: 'cash' },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await addExpense(values);
      router.back();
    } catch (error) {
      Alert.alert('No se pudo registrar el gasto', toUserMessage(error));
    }
  });

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title="Otra salida de dinero"
          leading={{ kind: 'back', onPress: () => router.back() }}
        />
      }
      footer={<Button label="Registrar salida" onPress={submit} loading={formState.isSubmitting} />}
    >
      <FormTextField
        control={control}
        name="description"
        label="¿En qué fue?"
        autoCapitalize="sentences"
      />
      <FormNumberField control={control} name="amount" label="Monto" suffix="CUP" decimal />
      <FormSegmentedControl
        control={control}
        name="paymentMethod"
        label="Se pagó con"
        options={PAYMENT_OPTIONS}
      />
    </Screen>
  );
}