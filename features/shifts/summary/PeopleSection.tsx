import { StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { spacing } from '@/constants/theme';
import { formatMoney, plural } from '@/lib/format';
import type { PersonSummaryLine } from '@/lib/shift-summary';
import { SummaryLine } from './SummaryLine';

/** Ventas registradas por cada dueño durante el turno. */
export function PeopleSection({ people }: { people: readonly PersonSummaryLine[] }) {
  if (people.length === 0) return null;
  return (
    <View style={styles.section}>
      <AppText variant="heading">Ventas por persona</AppText>
      <Card>
        <View style={styles.body}>
          {people.map((person) => (
            <SummaryLine
              key={person.userId}
              label={`${person.name} · ${plural(person.salesCount, 'venta', 'ventas')}`}
              value={formatMoney(person.salesTotal)}
            />
          ))}
        </View>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  section: { gap: spacing.md },
  body: { gap: spacing.sm },
});