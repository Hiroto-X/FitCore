/**
 * Design tokens extracted from Stitch reference screens (design-refs/final/).
 * Single source of truth for all colors, spacing, radii, and typography sizes.
 */
export const c = {
  // Surfaces
  bg: '#FAF8FF',
  card: '#FFFFFF',
  surface: '#F2F3FE',
  surfaceContainer: '#EDEDF8',
  surfaceHigh: '#E7E7F3',
  surfaceHighest: '#E1E2ED',

  // Hairline borders and dividers
  line: '#C3C6D7',
  divider: '#EDEDF8',

  // Typography
  text: '#191B23',
  dim: '#424654',
  muted: '#737686',

  // Single blue accent scale (Stitch Material 3 tokens)
  primary: '#0049BE',
  main: '#1D61E7',
  mainPressed: '#0049BE',
  mainLight: '#7FA6FF',
  mainSoft: '#EEF0FF',
  demoBg: '#D6EFFD',
  secondaryContainer: '#DBE1FF',
  onSecondaryContainer: '#182D62',
  onMain: '#FFFFFF',

  // Muscle map neutral anatomy
  bodyBase: '#E1E2ED',
  bodyStroke: '#FFFFFF',

  // Sheet backdrop scrim
  scrim: 'rgba(25, 27, 35, 0.4)',

  // Subtle icons and chevrons
  iconMuted: '#737686',

  // Gold accent for completed workout days and streak indicator
  gold: '#D99A00',
  goldSoft: '#FFF6D6',
  onGold: '#191B23',
} as const;

export const space = {
  xs: 4,
  s: 8,
  m: 12,
  l: 16,
  xl: 24,
  section: 32,
  page: 20,
} as const;

export const radius = {
  sm: 8,
  default: 12,
  md: 16,
  lg: 20,
  xl: 24,
  pill: 9999,
  s: 8,
  m: 16,
  l: 20,
} as const;

export const type = {
  displayMobile: { fontSize: 30, lineHeight: 34, letterSpacing: -0.4, fontWeight: '800' as const },
  headlineLg: { fontSize: 28, lineHeight: 32, letterSpacing: -0.3, fontWeight: '800' as const },
  headlineMd: { fontSize: 22, lineHeight: 28, letterSpacing: -0.2, fontWeight: '700' as const },
  titleLg: { fontSize: 18, lineHeight: 24, letterSpacing: -0.1, fontWeight: '700' as const },
  titleMd: { fontSize: 16, lineHeight: 22, letterSpacing: 0, fontWeight: '600' as const },
  bodyLg: { fontSize: 15, lineHeight: 22, letterSpacing: 0, fontWeight: '400' as const },
  bodyMd: { fontSize: 14, lineHeight: 20, letterSpacing: 0, fontWeight: '400' as const },
  labelLg: { fontSize: 15, lineHeight: 20, letterSpacing: 0.1, fontWeight: '600' as const },
  labelMd: { fontSize: 13, lineHeight: 18, letterSpacing: 0.1, fontWeight: '500' as const },
  labelSm: { fontSize: 12, lineHeight: 14, letterSpacing: 0.2, fontWeight: '500' as const },
  monoMd: { fontSize: 16, lineHeight: 22, letterSpacing: 0, fontWeight: '600' as const },
} as const;
