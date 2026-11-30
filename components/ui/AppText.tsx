import { Text, type TextProps } from 'react-native';
import { colors, typography, type TypographyVariant } from '@/constants/theme';

export type TextTone =
  | 'default'
  | 'muted'
  | 'subtle'
  | 'primary'
  | 'onPrimary'
  | 'success'
  | 'warning'
  | 'danger';

const toneColor: Record<TextTone, string> = {
  default: colors.text,
  muted: colors.textMuted,
  subtle: colors.textSubtle,
  primary: colors.primary,
  onPrimary: colors.onPrimary,
  success: colors.success,
  warning: colors.warning,
  danger: colors.danger,
};

interface AppTextProps extends TextProps {
  variant?: TypographyVariant;
  tone?: TextTone;
}

export function AppText({ variant = 'body', tone = 'default', style, ...rest }: AppTextProps) {
  return <Text style={[typography[variant], { color: toneColor[tone] }, style]} {...rest} />;
}