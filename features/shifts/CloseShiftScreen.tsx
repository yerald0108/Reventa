import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { Clock, Lock } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Alert, StyleSheet, View } from 'react-native';
import { FormNumberField } from '@/components/form/FormFields';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { Screen } from '@/components/ui/Screen';
import { ScreenHeader } from '@/components/ui/ScreenHeader';
import { EmptyState, ErrorState, LoadingState } from '@/components/ui/States';
import { SwitchRow } from '@/components/ui/SwitchRow';
import { spacing } from '@/constants/theme';
import { loadShiftSummary } from '@/db/repositories/shift-summary';
import { toUserMessage } from '@/lib/errors';
import { formatMoney } from '@/lib/format';
import { totalShortageValue } from '@/lib/physical-count';
import {
  closeShiftFormSchema,
  type CloseShiftFormInput,
  type CloseShiftFormValues,
} from '@/lib/schemas';
import {
  addExtraWaste,
  computeCashReconciliation,
  computeProfitSplit,
  type ShiftSummary,
} from '@/lib/shift-summary';
import { useInventoryStore } from '@/stores/inventory-store';
import { useShiftStore } from '@/stores/shift-store';
import { PhysicalCountSection } from './PhysicalCountSection';
import { CashCard } from './summary/CashCard';
import { FinanceCard } from './summary/FinanceCard';
import { MerchandiseSection } from './summary/MerchandiseSection';
import { PeopleSection } from './summary/PeopleSection';
import { SeparationCard } from './summary/SeparationCard';

type SummaryState =
  | { status: 'loading' }
  | { status: 'error'; message: string }
  | { status: 'ready'; summary: ShiftSummary };

export function CloseShiftScreen() {
  const router = useRouter();
  // Se toma el turno una sola vez al entrar: al cerrar, el estado global ya no
  // tiene turno abierto y esta pantalla no debe cambiar mientras navega.
  const [shiftId] = useState(() => useShiftStore.getState().shift?.id ?? null);
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<SummaryState>({ status: 'loading' });

  useEffect(() => {
    if (!shiftId) return;
    let cancelled = false;
    loadShiftSummary(shiftId)
      .then((summary) => {
        if (!cancelled) setState({ status: 'ready', summary });
      })
      .catch((error: unknown) => {
        if (!cancelled) setState({ status: 'error', message: toUserMessage(error) });
      });
    return () => {
      cancelled = true;
    };
  }, [shiftId, attempt]);

  const header = (
    <ScreenHeader title="Cerrar turno" leading={{ kind: 'back', onPress: () => router.back() }} />
  );

  if (!shiftId) {
    return (
      <Screen edges={['top', 'bottom']} header={header}>
        <EmptyState
          icon={Clock}
          title="No hay un turno abierto"
          description="Abre un turno para poder cerrarlo."
          action={{ label: 'Abrir turno', onPress: () => router.replace('/shift/open') }}
        />
      </Screen>
    );
  }

  if (state.status === 'loading') {
    return (
      <Screen scroll={false} edges={['top', 'bottom']} header={header}>
        <LoadingState label="Calculando el resumen..." />
      </Screen>
    );
  }

  if (state.status === 'error') {
    return (
      <Screen scroll={false} edges={['top', 'bottom']} header={header}>
        <ErrorState
          message={state.message}
          onRetry={() => {
            setState({ status: 'loading' });
            setAttempt((value) => value + 1);
          }}
        />
      </Screen>
    );
  }

  return <CloseShiftForm summary={state.summary} />;
}

function CloseShiftForm({ summary }: { summary: ShiftSummary }) {
  const router = useRouter();
  const closeShift = useShiftStore((state) => state.close);
  const items = useInventoryStore((state) => state.items);
  const [closing, setClosing] = useState(false);

  const { control, handleSubmit, setValue } = useForm<
    CloseShiftFormInput,
    unknown,
    CloseShiftFormValues
  >({
    resolver: zodResolver(closeShiftFormSchema),
    mode: 'onChange',
    defaultValues: { countedCash: null, firstOwnerPercent: 50, counts: [] },
  });

  const percent = useWatch({ control, name: 'firstOwnerPercent' });
  const countedCash = useWatch({ control, name: 'countedCash' });
  const counts = useWatch({ control, name: 'counts' });

  // Todo lo de abajo se recalcula en vivo mientras la persona escribe.
  const validPercent =
    typeof percent === 'number' && percent >= 0 && percent <= 100 ? percent : 50;
  const finance = addExtraWaste(summary.finance, totalShortageValue(counts, items));
  const split = computeProfitSplit(finance.profit, validPercent);
  const cash = computeCashReconciliation(
    finance,
    summary.openingCash,
    typeof countedCash === 'number' && countedCash >= 0 ? countedCash : null,
  );
  const countEnabled = counts.length > 0;

  const toggleCount = (enabled: boolean) => {
    setValue(
      'counts',
      enabled
        ? items.map(({ product, stock }) => ({
            productId: product.id,
            boxes: stock.boxes,
            loose: stock.loose,
          }))
        : [],
      { shouldValidate: true },
    );
  };

  const doClose = async (values: CloseShiftFormValues) => {
    setClosing(true);
    try {
      const closed = await closeShift(values);
      router.replace({ pathname: '/history/[id]', params: { id: closed.id } });
    } catch (error) {
      setClosing(false);
      Alert.alert('No se pudo cerrar el turno', toUserMessage(error));
    }
  };

  const submit = handleSubmit((values) => {
    Alert.alert(
      '¿Cerrar el turno?',
      `Para reponer mercancía: ${formatMoney(finance.restockMoney)}\nGanancia para repartir: ${formatMoney(
        split.distributable,
      )}\n\nDespués de cerrar no podrás añadir movimientos a este turno.`,
      [
        { text: 'Revisar', style: 'cancel' },
        { text: 'Cerrar turno', onPress: () => void doClose(values) },
      ],
    );
  });

  return (
    <Screen
      edges={['top', 'bottom']}
      header={
        <ScreenHeader
          title="Cerrar turno"
          leading={{ kind: 'back', onPress: () => router.back() }}
        />
      }
      footer={<Button label="Cerrar turno" icon={Lock} onPress={submit} loading={closing} />}
    >
      <AppText tone="muted">
        Revisa el resumen. El dinero de la mercancía se separa de la ganancia: solo la ganancia se
        reparte.
      </AppText>

      <SeparationCard finance={finance} split={split} owners={summary.owners} />

      <Card>
        <View style={styles.cardBody}>
          <AppText variant="heading">Reparto de la ganancia</AppText>
          <FormNumberField
            control={control}
            name="firstOwnerPercent"
            label={`Porcentaje de ${summary.owners.first.name}`}
            suffix="%"
            decimal
          />
          <AppText tone="muted">
            {summary.owners.second.name} recibe el {split.secondPercent}% restante. Por defecto es
            50 y 50.
          </AppText>
        </View>
      </Card>

      <FinanceCard finance={finance} />

      <CashCard cash={cash} />
      <FormNumberField
        control={control}
        name="countedCash"
        label="Efectivo contado en la caja (opcional)"
        suffix="CUP"
        decimal
        emptyValue={null}
        hint="Cuenta el dinero en efectivo que hay ahora y verás la diferencia."
      />

      {items.length > 0 ? (
        <>
          <SwitchRow
            label="Conteo físico de la mercancía"
            description="Opcional. Escribe lo que realmente queda de cada producto."
            value={countEnabled}
            onValueChange={toggleCount}
          />
          {countEnabled ? <PhysicalCountSection control={control} items={items} /> : null}
        </>
      ) : null}

      <MerchandiseSection
        products={summary.products}
        finalStockLabel="Stock final (según el sistema)"
      />
      <PeopleSection people={summary.people} />
    </Screen>
  );
}

const styles = StyleSheet.create({
  cardBody: { gap: spacing.md },
});