import { CircleCheck } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { colors, spacing } from '@/constants/theme';
import type { MergeReport } from '@/db/repositories/sync';
import { plural } from '@/lib/format';
import { useInventoryStore } from '@/stores/inventory-store';
import { useSessionStore } from '@/stores/session-store';

const ENTITY_LABEL = {
  users: 'un perfil',
  products: 'un producto',
  shifts: 'un turno',
  movements: 'un movimiento',
} as const;

/** Resultado de una fusión (archivo o servidor), en lenguaje sencillo. */
export function ImportReportCard({ report }: { report: MergeReport }) {
  const allUsers = useSessionStore((state) => state.allUsers);
  const items = useInventoryStore((state) => state.items);
  const nameOf = (id: string) => allUsers.find((user) => user.id === id)?.name ?? 'Alguien';

  const nothingNew = report.inserted === 0 && report.replaced === 0;

  return (
    <Card tone="primary">
      <View style={styles.body}>
        <View style={styles.titleRow}>
          <CircleCheck size={22} color={colors.primary} strokeWidth={2.4} />
          <AppText variant="heading" tone="primary">
            {nothingNew ? 'Ya estabas al día' : 'Cambios fusionados'}
          </AppText>
        </View>

        <AppText>
          {plural(report.inserted, 'registro nuevo', 'registros nuevos')},{' '}
          {plural(report.replaced, 'actualizado', 'actualizados')} y{' '}
          {plural(report.unchanged, 'que ya tenías', 'que ya tenías')}.
        </AppText>
        <AppText variant="caption" tone="muted">
          Movimientos nuevos: {report.byEntity.movements.inserted} · Productos:{' '}
          {report.byEntity.products.inserted + report.byEntity.products.replaced} · Turnos:{' '}
          {report.byEntity.shifts.inserted + report.byEntity.shifts.replaced} · Perfiles:{' '}
          {report.byEntity.users.inserted + report.byEntity.users.replaced}
        </AppText>

        {report.notes.map((note) => {
          const product =
            note.entity === 'products' ? items.find((item) => item.product.id === note.id) : null;
          const subject = product ? `el producto ${product.product.name}` : ENTITY_LABEL[note.entity];
          return (
            <AppText key={`${note.entity}-${note.id}`} variant="caption">
              {nameOf(note.updatedBy)} {note.deleted ? 'eliminó' : 'modificó'} {subject}: se aplicó
              su cambio porque es el más reciente.
            </AppText>
          );
        })}

        {report.editedShiftIds.length > 0 ? (
          <AppText variant="caption" tone="warning">
            {plural(report.editedShiftIds.length, 'turno cerrado recibió', 'turnos cerrados recibieron')}{' '}
            movimientos nuevos: se recalculó su resumen y quedó marcado como editado.
          </AppText>
        ) : null}

        {report.userMerges.length > 0 ? (
          <AppText variant="caption">
            Se unificaron perfiles repetidos: {report.userMerges.map((m) => m.name).join(', ')}.
          </AppText>
        ) : null}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  body: { gap: spacing.sm },
  titleRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.sm },
});