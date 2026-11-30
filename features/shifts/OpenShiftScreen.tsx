import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import { FormNumberField } from '@/components/form/FormFields';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { spacing } from '@/constants/theme';
import { formatDate, formatTime } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import {
  openShiftFormSchema,
  type OpenShiftFormInput,
  type OpenShiftFormValues,
} from '@/lib/schemas';
import { selectCurrentUser, useSessionStore } from '@/stores/session-store';
import { useShiftStore } from '@/stores/shift-store';

export function OpenShiftScreen() {
  const router = useRouter();
  const openShift = useShiftStore((state) => state.open);
  const user = useSessionStore(selectCurrentUser);

  const { control, handleSubmit, formState } = useForm<
    OpenShiftFormInput,
    unknown,
    OpenShiftFormValues
  >({
    resolver: zodResolver(openShiftFormSchema),
    defaultValues: { openingCash: null },
  });

  // La fecha y hora del turno se toman del reloj al abrirlo; aquí solo se muestran.
  const now = new Date().toISOString();

  const submit = handleSubmit(async (values) => {
    try {
      await openShift(values);
      router.back();
    } catch (error) {
      Alert.alert('No se pudo abrir el turno', toUserMessage(error));
    }
  });

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader title="Abrir turno" leading={{ kind: 'back', onPress: () => router.back() }} />
      }
      footer={<Button label="Abrir turno" onPress={submit} loading={formState.isSubmitting} />}
    >
      <Card tone="primary">
        <View style={styles.info}>
          <AppText variant="caption" tone="muted">
            Fecha y hora de apertura
          </AppText>
          <AppText variant="heading">
            {formatDate(now)} · {formatTime(now)}
          </AppText>
          {user ? (
            <AppText variant="caption" tone="muted">
              Lo abre {user.name}
            </AppText>
          ) : null}
        </View>
      </Card>

      <FormNumberField
        control={control}
        name="openingCash"
        label="Efectivo inicial (opcional)"
        suffix="CUP"
        decimal
        emptyValue={null}
        hint="Dinero en efectivo con el que empiezas el turno. Déjalo vacío si no hay."
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  info: { gap: spacing.xs },
});