/** The app's single palette: the dark navy and amber of the approved screens. */
export const colors = {
  background: '#0E1A2B',
  surface: '#16263C',
  line: '#2A3D5A',
  lineSoft: '#22344F',
  lineStrong: '#3A5174',
  rowLine: '#1B2C45',
  /** A picked option, and the tag of a seen country. */
  surfacePicked: '#1E2C3D',
  badge: '#3A2E12',
  /** The empty circle of a country not seen, and of an option not picked. */
  ring: '#5B6F8C',
  radio: '#7F90A8',
  text: '#EEF2F7',
  textMuted: '#A9B8CE',
  /** What covers the screen behind a dialog. */
  scrim: '#060C16',
  accent: '#F2B441',
  onAccent: '#20160A',
  /** The globe: the sea inside the sphere, its edge, and land not seen yet. */
  sphere: '#122540',
  rim: '#2F4466',
  land: '#4A6187',
  /** The land of the continent picked on the first screen. */
  landPicked: '#5B749B',
  /** The dot that stands for a country too small to draw. */
  dot: '#8AA2C6',
  /** A country already seen, and the one just drawn. */
  seen: '#F2B441',
  picked: '#FFFFFF',
} as const;

export type ColorName = keyof typeof colors;

// Gaps and paddings used by the approved screens.
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 28,
} as const;

export const radius = {
  sm: 8,
  md: 12,
  lg: 14,
  xl: 16,
  sheet: 24,
  full: 999,
} as const;

// Font family names match the keys registered in `src/theme/fonts.ts`.
export const fontFamilies = {
  regular: 'Barlow_400Regular',
  medium: 'Barlow_500Medium',
  semiBold: 'Barlow_600SemiBold',
  condensedBold: 'BarlowCondensed_700Bold',
} as const;

export const typography = {
  /** The app name on the first screen, and a large title as "SORTEANDO…". */
  title: { fontFamily: fontFamilies.condensedBold, fontSize: 30, lineHeight: 32, letterSpacing: 1 },
  /** The name of the country that was drawn. */
  display: { fontFamily: fontFamilies.condensedBold, fontSize: 64, lineHeight: 62 },
  heading: { fontFamily: fontFamilies.semiBold, fontSize: 18, lineHeight: 24 },
  body: { fontFamily: fontFamilies.regular, fontSize: 15, lineHeight: 21 },
  bodyStrong: { fontFamily: fontFamilies.medium, fontSize: 17, lineHeight: 23 },
  /** Small capitals above a group ("POR CONTINENTE"). */
  overline: { fontFamily: fontFamilies.semiBold, fontSize: 13, lineHeight: 18, letterSpacing: 1.2 },
  caption: { fontFamily: fontFamilies.regular, fontSize: 13, lineHeight: 18 },
  button: { fontFamily: fontFamilies.semiBold, fontSize: 18, lineHeight: 24 },
} as const;

export type TypographyVariant = keyof typeof typography;

/** How long each animation runs, in ms. The draw is the longest. */
export const durations = {
  spin: 2600,
  lightUp: 600,
  fly: 900,
  sheet: 450,
  /** The globe moving between its place on the map screen and the whole screen. */
  focus: 500,
  /** The opening: the seen countries lighting up one after the other. */
  reveal: 1100,
  fade: 200,
} as const;
