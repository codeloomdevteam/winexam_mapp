import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GradientBackground from '../../components/GradientBackground';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../../constants';
import { adminAPI } from '../../services/api';
import { clearAdminToken } from '../../utils/storage';
import AsyncStorage from '@react-native-async-storage/async-storage';

const PURPLE = '#8B5CF6';
const PURPLE_BG = '#F5F3FF';
const PURPLE_LIGHT = '#DDD6FE';

// ── Section card ──────────────────────────────────────────────
const SectionCard = ({ icon, color, title, subtitle, children }) => (
  <View style={styles.card}>
    <View style={styles.cardHeader}>
      <View style={[styles.cardIconWrap, { backgroundColor: color + '18' }]}>
        <Ionicons name={icon} size={20} color={color} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={styles.cardTitle}>{title}</Text>
        {subtitle ? <Text style={styles.cardSubtitle}>{subtitle}</Text> : null}
      </View>
    </View>
    {children}
  </View>
);

const AdminSecurityScreen = ({ navigation }) => {
  // ── Change Password ────────────────────────────────────────
  const [currentPwd,  setCurrentPwd]  = useState('');
  const [newPwd,      setNewPwd]      = useState('');
  const [confirmPwd,  setConfirmPwd]  = useState('');
  const [pwdLoading,  setPwdLoading]  = useState(false);
  const [pwdErrors,   setPwdErrors]   = useState({});

  // ── Change PIN ────────────────────────────────────────────
  const [currentPin,  setCurrentPin]  = useState('');
  const [newPin,      setNewPin]      = useState('');
  const [confirmPin,  setConfirmPin]  = useState('');
  const [pinLoading,  setPinLoading]  = useState(false);
  const [pinErrors,   setPinErrors]   = useState({});

  // ── Validate password form ─────────────────────────────────
  const validatePwd = () => {
    const e = {};
    if (!currentPwd.trim())    e.currentPwd  = 'Current password is required';
    if (!newPwd.trim())        e.newPwd      = 'New password is required';
    if (newPwd.length < 6)     e.newPwd      = 'Password must be at least 6 characters';
    if (newPwd !== confirmPwd) e.confirmPwd  = 'Passwords do not match';
    if (newPwd === currentPwd) e.newPwd      = 'New password must be different';
    setPwdErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Handle password change ─────────────────────────────────
  const handleChangePassword = async () => {
    if (!validatePwd()) return;
    setPwdLoading(true);
    try {
      await adminAPI.changePassword({
        currentPassword: currentPwd,
        newPassword:     newPwd,
      });

      Alert.alert(
        '✅ Password Changed',
        'Your admin password has been updated.\n\nAll devices have been logged out for security.\nPlease log in again with your new password.',
        [{
          text: 'OK',
          onPress: async () => {
            // Clear token — forces re-login on ALL devices
            await clearAdminToken();
            // Also clear from all storage keys
            await AsyncStorage.removeItem('@quizapp_admin_token');
            navigation.replace('Welcome');
          },
        }]
      );
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data || err?.message;
      if (msg && msg.toString().includes('incorrect')) {
        setPwdErrors({ currentPwd: 'Current password is incorrect' });
      } else {
        Alert.alert('Error', 'Failed to change password. Please try again.');
      }
      console.log('Change password error:', msg);
    } finally {
      setPwdLoading(false);
    }
  };

  // ── Validate PIN form ──────────────────────────────────────
  const validatePin = () => {
    const e = {};
    if (!currentPin.trim())    e.currentPin  = 'Current PIN is required';
    if (!newPin.trim())        e.newPin      = 'New PIN is required';
    if (!/^\d+$/.test(newPin)) e.newPin      = 'PIN must contain only numbers';
    if (newPin.length < 4)     e.newPin      = 'PIN must be at least 4 digits';
    if (newPin !== confirmPin) e.confirmPin  = 'PINs do not match';
    if (newPin === currentPin) e.newPin      = 'New PIN must be different';
    setPinErrors(e);
    return Object.keys(e).length === 0;
  };

  // ── Handle PIN change ──────────────────────────────────────
  const handleChangePin = async () => {
    if (!validatePin()) return;
    setPinLoading(true);
    try {
      await adminAPI.changePin({
        currentPin: currentPin,
        newPin:     newPin,
      });

      setCurrentPin(''); setNewPin(''); setConfirmPin('');
      Alert.alert(
        '✅ PIN Changed',
        `Your admin security PIN has been updated to: ${newPin}\n\nNote this PIN securely. It is required to access the admin panel.`,
        [{ text: 'OK' }]
      );
    } catch (err) {
      const msg = err?.response?.data?.message || err?.response?.data || err?.message;
      if (msg && msg.toString().includes('incorrect')) {
        setPinErrors({ currentPin: 'Current PIN is incorrect' });
      } else {
        Alert.alert('Error', 'Failed to change PIN. Please try again.');
      }
      console.log('Change PIN error:', msg);
    } finally {
      setPinLoading(false);
    }
  };

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bgPage} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Security</Text>
          <Text style={styles.headerSub}>Password & PIN management</Text>
        </View>
        <View style={[styles.headerIcon, { backgroundColor: PURPLE + '18' }]}>
          <Ionicons name="shield-checkmark" size={22} color={PURPLE} />
        </View>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── Security notice ── */}
        <View style={styles.notice}>
          <Ionicons name="information-circle" size={18} color={PURPLE} />
          <Text style={styles.noticeText}>
            Changing your password will log out all admin sessions immediately on all devices.
            You will need to log in again with the new password.
          </Text>
        </View>

        {/* ══ CHANGE PASSWORD ══════════════════════════════════ */}
        <SectionCard
          icon="lock-closed"
          color={COLORS.primary}
          title="Change Admin Password"
          subtitle="Updates login password — logs out all devices"
        >
          <View style={styles.formWrap}>
            <AppInput
              label="Current Password"
              value={currentPwd}
              onChangeText={setCurrentPwd}
              placeholder="Enter current password"
              secureTextEntry
              autoCapitalize="none"
              icon={<Ionicons name="lock-closed-outline" size={16} color={COLORS.textMuted} />}
              error={pwdErrors.currentPwd}
            />
            <AppInput
              label="New Password"
              value={newPwd}
              onChangeText={setNewPwd}
              placeholder="Minimum 6 characters"
              secureTextEntry
              autoCapitalize="none"
              icon={<Ionicons name="key-outline" size={16} color={COLORS.textMuted} />}
              error={pwdErrors.newPwd}
            />
            <AppInput
              label="Confirm New Password"
              value={confirmPwd}
              onChangeText={setConfirmPwd}
              placeholder="Re-enter new password"
              secureTextEntry
              autoCapitalize="none"
              icon={<Ionicons name="checkmark-circle-outline" size={16} color={COLORS.textMuted} />}
              error={pwdErrors.confirmPwd}
            />

            {/* Password strength indicator */}
            {newPwd.length > 0 && (
              <PasswordStrength password={newPwd} />
            )}

            <AppButton
              title="Update Password"
              onPress={handleChangePassword}
              loading={pwdLoading}
              icon={<Ionicons name="shield-checkmark" size={16} color="#fff" />}
              style={{ marginTop: SPACING.sm }}
            />
          </View>
        </SectionCard>



        {/* ══ SECURITY INFO ════════════════════════════════════ */}
        <View style={styles.infoCard}>
          <Text style={styles.infoTitle}>🔐 Security Tips</Text>
          {[
            'Use a strong password with letters, numbers and symbols',
            'Never share your admin password or PIN with anyone',
            'Change your password regularly for best security',
            'After changing password, all logged-in sessions are invalidated',
          ].map((tip, i) => (
            <View key={i} style={styles.tipRow}>
              <View style={styles.tipDot} />
              <Text style={styles.tipText}>{tip}</Text>
            </View>
          ))}
        </View>

      </ScrollView>
    </GradientBackground>
  );
};

// ── Password strength component ───────────────────────────────
const PasswordStrength = ({ password }) => {
  let score = 0;
  if (password.length >= 6)  score++;
  if (password.length >= 10) score++;
  if (/[A-Z]/.test(password)) score++;
  if (/[0-9]/.test(password)) score++;
  if (/[^A-Za-z0-9]/.test(password)) score++;

  const levels = [
    { label: 'Very Weak', color: COLORS.error   },
    { label: 'Weak',      color: COLORS.error   },
    { label: 'Fair',      color: COLORS.warning  },
    { label: 'Good',      color: COLORS.primary  },
    { label: 'Strong',    color: COLORS.success  },
  ];
  const level = levels[Math.min(score, 4)];

  return (
    <View style={pwStyles.wrap}>
      <View style={pwStyles.bars}>
        {[0,1,2,3,4].map(i => (
          <View
            key={i}
            style={[pwStyles.bar, { backgroundColor: i <= score - 1 ? level.color : COLORS.border }]}
          />
        ))}
      </View>
      <Text style={[pwStyles.label, { color: level.color }]}>{level.label}</Text>
    </View>
  );
};

const pwStyles = StyleSheet.create({
  wrap:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  bars:  { flex: 1, flexDirection: 'row', gap: 4 },
  bar:   { flex: 1, height: 5, borderRadius: 3 },
  label: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, width: 70, textAlign: 'right' },
});

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 52, paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.base, gap: SPACING.sm,
    backgroundColor: COLORS.bgCard,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary },
  headerSub:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  headerIcon:  { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },

  scroll: { padding: SPACING.base, paddingBottom: SPACING['2xl'] },

  notice: {
    flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm,
    backgroundColor: PURPLE_BG, borderRadius: RADIUS.md, padding: SPACING.md,
    marginBottom: SPACING.base, borderWidth: 1, borderColor: PURPLE_LIGHT,
  },
  noticeText: { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: '#5B21B6', lineHeight: 20 },

  card: {
    backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, padding: SPACING.base,
    marginBottom: SPACING.base, borderWidth: 1, borderColor: COLORS.border,
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 2,
  },
  cardHeader: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.base },
  cardIconWrap: { width: 40, height: 40, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  cardTitle:    { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  cardSubtitle: { fontFamily: FONTS.regular,  fontSize: FONT_SIZES.xs,   color: COLORS.textMuted, marginTop: 2, lineHeight: 16 },
  formWrap: { gap: 0 },

  pinNote: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    backgroundColor: PURPLE_BG, padding: SPACING.sm, borderRadius: RADIUS.sm,
    marginBottom: SPACING.sm,
  },
  pinNoteText: { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: '#5B21B6', lineHeight: 17 },

  infoCard: {
    backgroundColor: COLORS.bgSection, borderRadius: RADIUS.lg,
    padding: SPACING.base, marginBottom: SPACING.base,
    borderWidth: 1, borderColor: COLORS.border,
  },
  infoTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary, marginBottom: SPACING.md },
  tipRow:    { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  tipDot:    { width: 6, height: 6, borderRadius: 3, backgroundColor: COLORS.primary, marginTop: 6, flexShrink: 0 },
  tipText:   { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, lineHeight: 20 },
});

export default AdminSecurityScreen;
