import type { TextStyle } from 'react-native';

/**
 * Tema central. Toda la UI consume estos tokens: no se escriben colores,
 * espaciados ni tamaños sueltos en los componentes.
 */
export const colors = {
  background: '#F5F3EE',
  surface: '#FFFFFF',
  surfaceMuted: '#EEEBE3',
  border: '#E2DED3',
  borderStrong: '#CFC9BA',

  text: '#1A1D1B',
  textMuted: '#5F665F',
  textSubtle: '#8B9189',

  primary: '#0E5A49',
  primaryPressed: '#0A463A',
  primarySoft: '#DCEBE5',
  onPrimary: '#FFFFFF',

  success: '#2E7D4F',
  successSoft: '#DDF0E3',
  warning: '#9A5B00',
  warningSoft: '#FBEBCB',
  danger: '#B3261E',
  dangerSoft: '#F8DDDA',

  overlay: 'rgba(20, 24, 22, 0.45)',
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  pill: 999,
} as const;

export const sizes = {
  /** Alto de botones e inputs principales: cómodo para usar con una mano. */
  control: 56,
  controlSmall: 44,
  minTouch: 48,
  icon: 22,
  avatar: 40,
} as const;

export const typography = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '700', letterSpacing: -0.6 },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700', letterSpacing: -0.4 },
  heading: { fontSize: 17, lineHeight: 24, fontWeight: '600', letterSpacing: -0.1 },
  body: { fontSize: 16, lineHeight: 22, fontWeight: '400' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 12.5, lineHeight: 17, fontWeight: '500' },
  numeric: {
    fontSize: 16,
    lineHeight: 22,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  numericLarge: {
    fontSize: 28,
    lineHeight: 32,
    fontWeight: '700',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
} satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

export const motion = {
  pressScale: 0.97,
} as const;