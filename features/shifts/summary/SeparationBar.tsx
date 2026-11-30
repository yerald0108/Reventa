import { StyleSheet, View } from 'react-native';
import { colors, radius } from '@/constants/theme';

interface SeparationBarProps {
  /** Dinero que se queda para reponer mercancía. */
  restock: number;
  /** Ganancia a repartir (0 si no hay). */
  profit: number;
}

/** Barra proporcional: una parte es de la mercancía (se reserva), la otra es ganancia. */
export function SeparationBar({ restock, profit }: SeparationBarProps) {
  const restockPart = Math.max(0, restock);
  const profitPart = Math.max(0, profit);
  const total = restockPart + profitPart;

  if (total <= 0) return <View style={[styles.bar, styles.empty]} />;

  return (
    <View
      style={styles.bar}
      accessible
      accessibilityLabel={`${Math.round((restockPart / total) * 100)} por ciento para reponer y ${Math.round(
        (profitPart / total) * 100,
      )} por ciento de ganancia`}
    >
      {restockPart > 0 ? (
        <View style={{ flex: restockPart, backgroundColor: colors.warning }} />
      ) : null}
      {profitPart > 0 ? (
        <View style={{ flex: profitPart, backgroundColor: colors.success }} />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  bar: {
    flexDirection: 'row',
    height: 14,
    borderRadius: radius.pill,
    overflow: 'hidden',
    gap: 2,
  },
  empty: { backgroundColor: colors.surfaceMuted },
});