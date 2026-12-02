import { FileDown, FileUp, Send } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { spacing } from '@/constants/theme';
import type { MergeReport } from '@/db/repositories/sync';
import { formatDate, formatTime } from '@/lib/date';
import { toUserMessage } from '@/lib/errors';
import { plural } from '@/lib/format';
import type { SyncFile } from '@/lib/schemas';
import { confirmAsync } from './confirm';
import { ImportReportCard } from './ImportReportCard';
import { MergeShiftsCard } from './MergeShiftsCard';
import {
  exportSyncFile,
  getLastManualExport,
  importSyncFile,
  pickSyncFile,
} from './manual-sync';

type Busy = 'changes' | 'full' | 'import' | null;

function describeFile(file: SyncFile): string {
  const exporter = file.data.users.find((user) => user.id === file.exportedBy.userId)?.name;
  const { users, products, shifts, movements } = file.data;
  return [
    `Archivo de ${exporter ?? 'otro teléfono'}, exportado el ${formatDate(file.exportedAt)} a las ${formatTime(file.exportedAt)}.`,
    `Contiene ${plural(movements.length, 'movimiento', 'movimientos')}, ${plural(products.length, 'producto', 'productos')}, ${plural(shifts.length, 'turno', 'turnos')} y ${plural(users.length, 'perfil', 'perfiles')}.`,
    'Se fusionará con lo que ya tienes, sin duplicar nada.',
  ].join('\n\n');
}

/** Sincronización por archivo: funciona sin internet y por cualquier app (WhatsApp, Bluetooth...). */
export function ManualSyncSection() {
  const [busy, setBusy] = useState<Busy>(null);
  const [report, setReport] = useState<MergeReport | null>(null);
  const [lastExport, setLastExport] = useState<string | null>(null);

  useEffect(() => {
    void getLastManualExport().then(setLastExport);
  }, [busy]);

  const exportFile = async (mode: 'changes' | 'full') => {
    setBusy(mode);
    try {
      await exportSyncFile(mode);
    } catch (error) {
      Alert.alert('No se pudo exportar', toUserMessage(error));
    } finally {
      setBusy(null);
    }
  };

  const importFile = async () => {
    setBusy('import');
    try {
      const file = await pickSyncFile();
      if (!file) return;
      if (!(await confirmAsync('Importar cambios', describeFile(file), 'Fusionar'))) return;
      setReport(await importSyncFile(file));
    } catch (error) {
      setReport(null);
      Alert.alert('No se pudo importar', toUserMessage(error));
    } finally {
      setBusy(null);
    }
  };

  return (
    <View style={styles.section}>
      <Card>
        <View style={styles.body}>
          <AppText variant="heading">Por archivo (sin internet)</AppText>
          <AppText tone="muted">
            Exporta un archivo y envíalo por WhatsApp, Bluetooth u otra app. En el otro teléfono
            elige Importar archivo. Si lo importas dos veces no pasa nada: no se duplica.
          </AppText>
          <Button
            label="Exportar cambios nuevos"
            icon={Send}
            onPress={() => void exportFile('changes')}
            loading={busy === 'changes'}
            disabled={busy !== null}
          />
          <AppText variant="caption" tone="muted">
            {lastExport
              ? `Último envío: ${formatDate(lastExport)} a las ${formatTime(lastExport)}.`
              : 'Aún no has exportado cambios desde este teléfono.'}
          </AppText>
          <Button
            label="Exportar todo"
            icon={FileUp}
            variant="secondary"
            onPress={() => void exportFile('full')}
            loading={busy === 'full'}
            disabled={busy !== null}
          />
          <Button
            label="Importar archivo"
            icon={FileDown}
            variant="secondary"
            onPress={() => void importFile()}
            loading={busy === 'import'}
            disabled={busy !== null}
          />
        </View>
      </Card>

      {report ? <ImportReportCard report={report} /> : null}
      <MergeShiftsCard />
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.lg },
  body: { gap: spacing.md },
});