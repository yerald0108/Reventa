import { StyleSheet, View } from 'react-native';
import { AppText, type TextTone } from '@/components/ui/AppText';
import { spacing } from '@/constants/theme';

interface SummaryLineProps {
  label: string;
  value: string;
  tone?: TextTone;
  /** Resalta la línea (totales). */
  strong?: boolean;
}

/** "Concepto ........ valor": la fila básica de todas las tarjetas del resumen. */
export function SummaryLine({ label, value, tone = 'default', strong = false }: SummaryLineProps) {
  return (
    <View style={styles.line}>
      <AppText tone={strong ? 'default' : 'muted'} variant={strong ? 'heading' : 'body'} style={styles.label}>
        {label}
      </AppText>
      <AppText variant={strong ? 'heading' : 'numeric'} tone={tone} style={styles.value}>
        {value}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  line: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.md,
  },
  label: { flex: 1 },
  value: { textAlign: 'right' },
});