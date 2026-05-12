// ============================================================
// CONSTANTS - Edit API_BASE_URL to match your backend server
// ============================================================

// When running on physical device with USB ADB reverse:
// Use 10.0.2.2 for Android emulator, or your PC's local IP for real device
export const API_BASE_URL = 'https://quizeapplk.online/api';

// If using real device with USB: change to 'http://localhost:8080/api'
// (after running: adb reverse tcp:8080 tcp:8080)

// Admin security PIN - shown before admin login
export const ADMIN_SECURITY_PIN = '1234';

export const COLORS = {
  // Primary — soft blue
  primary:       '#3B82F6',
  primaryDark:   '#2563EB',
  primaryLight:  '#93C5FD',
  primaryBg:     '#EFF6FF',

  // Secondary teal
  secondary:     '#0891B2',
  secondaryBg:   '#ECFEFF',

  // ── Backgrounds — soft gray theme ──
  bgPage:        '#F0F2F5',   // soft gray page bg
  bgCard:        '#FFFFFF',   // white cards on gray
  bgSection:     '#E8EBF0',   // slightly darker section
  bgInput:       '#F8F9FA',   // near-white inputs

  surface:       '#FFFFFF',
  surfaceRaised: '#FFFFFF',

  // Text
  textPrimary:   '#1A1D23',
  textSecondary: '#4B5563',
  textMuted:     '#9CA3AF',
  textLight:     '#D1D5DB',

  // Status
  success:       '#059669',
  successLight:  '#D1FAE5',
  successBg:     '#ECFDF5',
  warning:       '#D97706',
  warningLight:  '#FDE68A',
  warningBg:     '#FFFBEB',
  error:         '#DC2626',
  errorLight:    '#FEE2E2',
  errorBg:       '#FFF5F5',

  // Quiz
  correct:       '#059669',
  wrong:         '#DC2626',

  // Gold/premium
  gold:          '#D97706',
  goldBg:        '#FFFBEB',
  goldLight:     '#FDE68A',

  free:          '#059669',

  // Borders
  border:        '#E5E7EB',
  borderLight:   '#F3F4F6',

  white:         '#FFFFFF',
  black:         '#000000',
  transparent:   'transparent',
  overlay:       'rgba(15,23,42,0.45)',
};

export const FONTS = {
  regular:   'Poppins_400Regular',
  medium:    'Poppins_500Medium',
  semiBold:  'Poppins_600SemiBold',
  bold:      'Poppins_700Bold',
  extraBold: 'Poppins_800ExtraBold',
  light:     'Poppins_300Light',
};

export const FONT_SIZES = {
  xs: 10, sm: 12, md: 14, base: 16,
  lg: 18, xl: 20, '2xl': 24, '3xl': 28, '4xl': 32, '5xl': 40,
};

export const SPACING = {
  xs: 4, sm: 8, md: 12, base: 16, lg: 20,
  xl: 24, '2xl': 32, '3xl': 40, '4xl': 48,
};

export const RADIUS = {
  sm: 6, md: 10, lg: 14, xl: 18, '2xl': 24, full: 9999,
};

export const SHADOWS = {
  sm: { shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.06, shadowRadius: 3, elevation: 2 },
  md: { shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.08, shadowRadius: 6, elevation: 4 },
  lg: { shadowColor: '#000', shadowOffset: { width: 0, height: 4 }, shadowOpacity: 0.10, shadowRadius: 12, elevation: 6 },
};

export const STORAGE_KEYS = {
  USER_UUID:           '@quizapp_uuid',
  FCM_TOKEN:           '@quizapp_fcm_token',
  ELIGIBLE_CATEGORIES: '@quizapp_eligible_cats',
  PENDING_PAYMENTS:    '@quizapp_pending_payments',
  ADMIN_TOKEN:         '@quizapp_admin_token',
};
