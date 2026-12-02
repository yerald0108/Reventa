import { zodResolver } from '@hookform/resolvers/zod';
import { Cloud, CloudOff, LogOut, Plus, RefreshCw, Share2 } from 'lucide-react-native';
import { useForm } from 'react-hook-form';
import { Alert, Share, StyleSheet, View } from 'react-native';
import { FormTextField } from '@/components/form/FormFields';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';
import { formatDate, formatTime } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { plural } from '@/lib/format';
import { joinCodeSchema } from '@/lib/schemas';
import { useSyncStore } from '@/stores/sync-store';
import { confirmAsync } from './confirm';
import { ImportReportCard } from './ImportReportCard';

function JoinForm() {
  const joinGroup = useSyncStore((state) => state.joinGroup);
  const { control, handleSubmit, formState } = useForm({
    resolver: zodResolver(joinCodeSchema),
    defaultValues: { code: '' },
  });

  const submit = handleSubmit(async (values) => {
    try {
      await joinGroup(values.code);
    } catch (error) {
      Alert.alert('No se pudo unir', toUserMessage(error));
    }
  });

  return (
    <View style={styles.body}>
      <FormTextField
        control={control}
        name="code"
        label="Código del grupo"
        autoCapitalize="none"
      />
      <Button
        label="Unirme con el código"
        variant="secondary"
        onPress={submit}
        loading={formState.isSubmitting}
      />
    </View>
  );
}

/** Sincronización automática con el servidor: se hace sola cuando hay internet. */
export function CloudSyncSection() {
  const configured = useSyncStore((state) => state.configured);
  const workspaceId = useSyncStore((state) => state.workspaceId);
  const workspaceCode = useSyncStore((state) => state.workspaceCode);
  const status = useSyncStore((state) => state.status);
  const error = useSyncStore((state) => state.error);
  const lastSyncAt = useSyncStore((state) => state.lastSyncAt);
  const lastReport = useSyncStore((state) => state.lastReport);
  const lastInvalid = useSyncStore((state) => state.lastInvalid);
  const createGroup = useSyncStore((state) => state.createGroup);
  const syncNow = useSyncStore((state) => state.syncNow);
  const leaveGroup = useSyncStore((state) => state.leaveGroup);

  const syncing = status === 'syncing';

  if (!configured) {
    return (
      <Card>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <CloudOff size={22} color={colors.textMuted} />
            <AppText variant="heading">Sincronización automática</AppText>
          </View>
          <AppText tone="muted">
            Esta versión de la app no tiene servidor configurado. Puedes sincronizar por archivo
            sin problema.
          </AppText>
        </View>
      </Card>
    );
  }

  const create = async () => {
    try {
      await createGroup();
    } catch (err) {
      Alert.alert('No se pudo crear el grupo', toUserMessage(err));
    }
  };

  const shareCode = async () => {
    if (!workspaceCode) return;
    try {
      await Share.share({
        message: `Código para sincronizar Reventa: ${workspaceCode}`,
      });
    } catch (err) {
      Alert.alert('No se pudo compartir', toUserMessage(err));
    }
  };

  const leave = async () => {
    const accepted = await confirmAsync(
      'Salir del grupo',
      'Este teléfono dejará de sincronizarse con el servidor. Tus datos se quedan aquí y puedes volver a unirte con el código.',
      'Salir',
    );
    if (accepted) await leaveGroup();
  };

  if (!workspaceId) {
    return (
      <Card>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Cloud size={22} color={colors.primary} />
            <AppText variant="heading">Sincronización automática</AppText>
          </View>
          <AppText tone="muted">
            Con internet, los dos teléfonos se mantienen al día solos. Sin internet la app
            funciona igual y se pone al día después.
          </AppText>
          <AppText variant="label">Soy el primero en configurarlo</AppText>
          <Button label="Crear grupo" icon={Plus} onPress={() => void create()} loading={syncing} />
          <AppText variant="label">Mi socio ya creó el grupo</AppText>
          <JoinForm />
          {error ? (
            <AppText variant="caption" tone="danger">
              {error}
            </AppText>
          ) : null}
        </View>
      </Card>
    );
  }

  return (
    <View style={styles.section}>
      <Card>
        <View style={styles.body}>
          <View style={styles.titleRow}>
            <Cloud size={22} color={colors.primary} />
            <AppText variant="heading">Sincronización automática</AppText>
          </View>

          <AppText tone={status === 'error' ? 'warning' : 'muted'}>
            {syncing
              ? 'Sincronizando...'
              : status === 'error'
                ? `Pendiente: se reintentará cuando haya conexión. ${error ?? ''}`
                : lastSyncAt
                  ? `Al día. Última sincronización: ${formatDate(lastSyncAt)} a las ${formatTime(lastSyncAt)}.`
                  : 'Todavía no se ha sincronizado.'}
          </AppText>

          {lastInvalid > 0 ? (
            <AppText variant="caption" tone="warning">
              {plural(lastInvalid, 'registro del servidor se ignoró', 'registros del servidor se ignoraron')}{' '}
              por estar dañados. El resto se aplicó normal.
            </AppText>
          ) : null}

          <Button
            label="Sincronizar ahora"
            icon={RefreshCw}
            onPress={() => void syncNow()}
            loading={syncing}
          />

          <AppText variant="label">Código del grupo</AppText>
          <AppText variant="heading" selectable>
            {workspaceCode ?? ''}
          </AppText>
          <AppText variant="caption" tone="muted">
            Tu socio lo escribe en su teléfono para unirse. Compártelo solo con él.
          </AppText>
          <Button label="Compartir código" icon={Share2} variant="secondary" onPress={() => void shareCode()} />
          <Button label="Salir del grupo" icon={LogOut} variant="ghost" onPress={() => void leave()} />
        </View>
      </Card>

      {lastReport && lastReport.inserted + lastReport.replaced > 0 ? (
        <ImportReportCard report={lastReport} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.lg },
  body: { gap: spacing.md },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});