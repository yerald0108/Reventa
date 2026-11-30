import { useState, type ReactNode } from 'react';
import { StyleSheet, TextInput, View, type TextInputProps } from 'react-native';
import { colors, radius, sizes, spacing, typography } from '@/constants/theme';
import { AppText } from './AppText';

export interface FieldChromeProps {
  label: string;
  error?: string;
  hint?: string;
  /** Texto fijo a la derecha del input, p. ej. "CUP". */
  suffix?: string;
}

interface TextFieldProps extends FieldChromeProps, Omit<TextInputProps, 'style'> {
  /** Contenido propio a la derecha (reemplaza al sufijo). */
  right?: ReactNode;
}

export function TextField({
  label,
  error,
  hint,
  suffix,
  right,
  onFocus,
  onBlur,
  ...inputProps
}: TextFieldProps) {
  const [focused, setFocused] = useState(false);

  return (
    <View style={styles.wrapper}>
      <AppText variant="label">{label}</AppText>
      <View
        style={[
          styles.box,
          focused && styles.boxFocused,
          error ? styles.boxError : null,
        ]}
      >
        <TextInput
          {...inputProps}
          accessibilityLabel={label}
          placeholderTextColor={colors.textSubtle}
          style={styles.input}
          onFocus={(event) => {
            setFocused(true);
            onFocus?.(event);
          }}
          onBlur={(event) => {
            setFocused(false);
            onBlur?.(event);
          }}
        />
        {right ??
          (suffix ? (
            <AppText tone="muted" style={styles.suffix}>
              {suffix}
            </AppText>
          ) : null)}
      </View>
      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrapper: { gap: spacing.sm },
  box: {
    flexDirection: 'row',
    alignItems: 'center',
    height: sizes.control,
    paddingHorizontal: spacing.lg,
    backgroundColor: colors.surface,
    borderRadius: radius.md,
    borderWidth: 1,
    borderColor: colors.border,
  },
  boxFocused: { borderColor: colors.primary, borderWidth: 2 },
  boxError: { borderColor: colors.danger },
  input: {
    flex: 1,
    height: '100%',
    ...typography.body,
    color: colors.text,
  },
  suffix: { marginLeft: spacing.sm },
});