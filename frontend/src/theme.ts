// Avukatımdan – design tokens (mirrors /app/design_guidelines.json)
export const colors = {
  background: "#FFFFFF",
  surface: "#F9F9F9",
  surfaceAlt: "#F3F3F3",
  primary: "#7A1F2B",
  primaryLight: "#962D3D",
  primaryDark: "#5C1721",
  textPrimary: "#0A0A0A",
  textSecondary: "#5C5C5C",
  textTertiary: "#8A8A8A",
  border: "#EAEAEA",
  success: "#1E4620",
  warning: "#B57F00",
  error: "#B00020",
  overlay: "rgba(0,0,0,0.4)",
  // status accents
  statusPending: "#B57F00",
  statusConfirmed: "#1E4620",
  statusCancelled: "#B00020",
  statusCompleted: "#3F3F46",
} as const;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
  xxxl: 64,
} as const;

export const radii = {
  none: 0,
  sm: 4,
  md: 8,
  lg: 16,
  xl: 24,
  pill: 9999,
} as const;

export const typography = {
  h1: { fontFamily: "CormorantGaramond_700Bold", fontSize: 40, lineHeight: 44, letterSpacing: -1 },
  h2: { fontFamily: "CormorantGaramond_600SemiBold", fontSize: 32, lineHeight: 36, letterSpacing: -0.5 },
  h3: { fontFamily: "CormorantGaramond_600SemiBold", fontSize: 24, lineHeight: 28 },
  h4: { fontFamily: "Inter_600SemiBold", fontSize: 18, lineHeight: 24, letterSpacing: -0.2 },
  body1: { fontFamily: "Inter_400Regular", fontSize: 16, lineHeight: 24 },
  body2: { fontFamily: "Inter_400Regular", fontSize: 14, lineHeight: 20 },
  body2Bold: { fontFamily: "Inter_600SemiBold", fontSize: 14, lineHeight: 20 },
  button: { fontFamily: "Inter_500Medium", fontSize: 16, lineHeight: 24, letterSpacing: 0.5 },
  caption: { fontFamily: "Inter_400Regular", fontSize: 12, lineHeight: 16, letterSpacing: 0.2 },
  overline: {
    fontFamily: "Inter_700Bold",
    fontSize: 10,
    lineHeight: 12,
    letterSpacing: 1.5,
    textTransform: "uppercase" as const,
  },
} as const;

export const shadows = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.05,
    shadowRadius: 4,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.08,
    shadowRadius: 12,
    elevation: 4,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.12,
    shadowRadius: 24,
    elevation: 8,
  },
} as const;

export const motion = {
  fast: 200,
  normal: 300,
  slow: 500,
  spring: { damping: 15, stiffness: 150, mass: 1 },
} as const;
