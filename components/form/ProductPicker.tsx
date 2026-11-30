import { Check, ChevronDown } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { AppText } from '@/components/ui/AppText';
import { Card } from '@/components/ui/Card';
import { Sheet } from '@/components/ui/Sheet';
import { colors, radius, sizes, spacing } from '@/constants/theme';
import { formatStock } from '@/lib/format';
import type { ProductWithStock } from '@/types';

interface ProductPickerProps {
  label: string;
  items: ProductWithStock[];
  value: string | undefined;
  onChange: (productId: string) => void;
  error?: string;
}

export function ProductPicker({ label, items, value, onChange, error }: ProductPickerProps) {
  const [open, setOpen] = useState(false);
  const selected = items.find((item) => item.product.id === value);

  return (
    <View style={styles.wrapper}>
      <AppText variant="label">{label}</AppText>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={label}
        onPress={() => setOpen(true)}
        style={[styles.field, error ? styles.fieldError : null]}
      >
        <View style={styles.flex}>
          {selected ? (
            <>
              <AppText variant="heading" numberOfLines={1}>
                {selected.product.name}
              </AppText>
              <AppText variant="caption" tone="muted">
                En stock: {formatStock(selected.stock)}
              </AppText>
            </>
          ) : (
            <AppText tone="subtle">Elige un producto</AppText>
          )}
        </View>
        <ChevronDown size={sizes.icon} color={colors.textMuted} />
      </Pressable>
      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : null}

      <Sheet visible={open} title="Elige un producto" onClose={() => setOpen(false)}>
        {items.map((item) => {
          const isSelected = item.product.id === value;
          return (
            <Card
              key={item.product.id}
              tone={isSelected ? 'primary' : 'default'}
              accessibilityLabel={item.product.name}
              onPress={() => {
                onChange(item.product.id);
                setOpen(false);
              }}
            >
              <View style={styles.optionRow}>
                <View style={styles.flex}>
                  <AppText variant="heading">{item.product.name}</AppText>
                  <AppText variant="caption" tone="muted">
                    {formatStock(item.stock)}
                  </AppText>
                </View>
                {isSelected ? <Check size={sizes.icon} color={colors.primary} strokeWidth={2.6} /> : null}
              </View>
            </Card>
          );
        })}
      </Sheet>
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  flex: { flex: 1 },
  field: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
    minHeight: sizes.control + 8,
    paddingHorizontal: spacing.lg,
    paddingVertical: spacing.sm,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fieldError: { borderColor: colors.danger },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: spacing.md },
});