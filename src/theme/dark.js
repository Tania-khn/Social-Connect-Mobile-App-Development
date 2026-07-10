/**
 * Dark theme color palette for SocialConnect.
 *
 * Mirrors the light palette structure but with dark surface colors
 * and light text. Used when ThemeContext.mode === 'dark'.
 */
export const darkColors = {
  // Brand (slightly lighter for contrast on dark surfaces)
  primary: '#818CF8',
  primaryDark: '#6366F1',
  secondary: '#A78BFA',
  accent: '#F472B6',

  // Surfaces
  background: '#0F172A',
  surface: '#1E293B',
  surfaceAlt: '#334155',
  cardBorder: '#475569',

  // Text
  text: '#F1F5F9',
  textSecondary: '#CBD5E1',
  textMuted: '#94A3B8',
  textInverse: '#0F172A',

  // States
  success: '#34D399',
  warning: '#FBBF24',
  error: '#F87171',
  info: '#60A5FA',

  // Social
  like: '#F87171',
  likeActive: '#EF4444',
  comment: '#60A5FA',
  share: '#34D399',

  // Misc
  overlay: 'rgba(0, 0, 0, 0.6)',
  shadow: 'rgba(0, 0, 0, 0.4)',
  divider: '#334155',
};

export default darkColors;
