import React, { useRef, useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, ScrollView, Modal, Alert, StatusBar, Dimensions,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING, ADMIN_SECURITY_PIN } from '../../constants';
import { saveAdminToken } from '../../utils/storage';
import { adminAPI } from '../../services/api';

const { width } = Dimensions.get('window');

// ── Bilingual content ─────────────────────────────────────────
const FEATURES = [
  {
    icon: 'checkmark-circle',
    color: COLORS.success,
    en: 'Free Quizzes — Start anytime, no payment needed',
    si: 'නොමිලේ ප්‍රශ්නාවලිය — ගෙවීමකින් තොරව ඕනෑම වේලාවක ආරම්භ කරන්න',
  },
  {
    icon: 'star',
    color: COLORS.gold,
    en: 'Premium Quizzes — One-time payment unlocks full access',
    si: 'ප්‍රිමියම් ප්‍රශ්නාවලිය — එක් ගෙවීමකින් සම්පූර්ණ ප්‍රවේශය',
  },
  {
    icon: 'trophy',
    color: COLORS.primary,
    en: 'Live Scoring — See your score as you answer each question',
    si: 'සජීවී ලකුණු — සෑම ප්‍රශ්නයකටම පිළිතුරු දෙන විට ලකුණු බලන්න',
  },
  {
    icon: 'refresh-circle',
    color: COLORS.secondary,
    en: 'Re-take Quizzes — Repeat within your validity period',
    si: 'නැවත ප්‍රශ්නාවලිය — වලංගු කාලය තුළ නැවත කරන්න',
  },
];

const WelcomeScreen = ({ navigation }) => {
  const fadeAnim  = useRef(new Animated.Value(0)).current;
  const slideAnim = useRef(new Animated.Value(30)).current;
  const logoScale = useRef(new Animated.Value(0.85)).current;

  const [showPin,      setShowPin]      = useState(false);
  const [showLogin,    setShowLogin]    = useState(false);
  const [pin,          setPin]          = useState('');
  const [username,     setUsername]     = useState('');
  const [password,     setPassword]     = useState('');
  const [loginLoading, setLoginLoading] = useState(false);
  const [pinError,     setPinError]     = useState('');
  const [serverPin,    setServerPin]    = useState(ADMIN_SECURITY_PIN); // fallback to constant

  // Load current PIN from server on mount (admin may have changed it)
  useEffect(() => {
    fetch(require('../../constants').API_BASE_URL + '/admin/security/current-pin')
      .then(r => r.json())
      .then(d => { if (d.pin) setServerPin(d.pin); })
      .catch(() => {}); // silently fail — use default PIN
  }, []);

  useEffect(() => {
    Animated.parallel([
      Animated.timing(fadeAnim,  { toValue: 1, duration: 900, useNativeDriver: true }),
      Animated.spring(logoScale, { toValue: 1, friction: 7,   useNativeDriver: true }),
      Animated.timing(slideAnim, { toValue: 0, duration: 700, useNativeDriver: true }),
    ]).start();
  }, []);

  const handlePinSubmit = () => {
    if (pin === serverPin) {
      setShowPin(false); setPin(''); setPinError('');
      setTimeout(() => setShowLogin(true), 300);
    } else {
      setPinError('PIN වැරදිය / Incorrect PIN');
      setPin('');
    }
  };

  const handleAdminLogin = async () => {
    if (!username || !password) {
      Alert.alert('Error', 'Please enter username and password.');
      return;
    }
    setLoginLoading(true);
    try {
      const res = await adminAPI.login(username, password);
      await saveAdminToken(res.data.token);
      setShowLogin(false); setUsername(''); setPassword('');
      navigation.navigate('AdminDashboard');
    } catch {
      Alert.alert('Login Failed', 'Invalid credentials. / අක්තපත්‍ර වැරදිය.');
    } finally {
      setLoginLoading(false);
    }
  };

  return (
    <>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bgPage} />
      <View style={styles.container}>
        {/* Top blue wave */}
        <LinearGradient
          colors={[COLORS.primary, COLORS.secondary]}
          start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
          style={styles.topWave}
        />

        <ScrollView
          contentContainerStyle={styles.scroll}
          showsVerticalScrollIndicator={false}
        >
          <Animated.View style={[styles.hero, { opacity: fadeAnim, transform: [{ translateY: slideAnim }] }]}>
            {/* Logo — long press opens admin */}
            <TouchableOpacity
              onLongPress={() => setShowPin(true)}
              delayLongPress={2000}
              activeOpacity={0.9}
            >
              <Animated.View style={[styles.logoWrap, { transform: [{ scale: logoScale }] }]}>
                <LinearGradient
                  colors={[COLORS.primary, COLORS.secondary]}
                  style={styles.logoBg}
                >
                  <Ionicons name="bulb" size={48} color="#fff" />
                </LinearGradient>
              </Animated.View>
            </TouchableOpacity>

            {/* App name bilingual */}
            <Text style={styles.appName}>WinExam</Text>
            <Text style={styles.enTagline}>Knowledge Unlocked</Text>
          </Animated.View>

          {/* Feature cards */}
          <Animated.View style={[styles.featuresWrap, { opacity: fadeAnim }]}>
            <Text style={styles.sectionLabel}>
              ✦ What you get ✦
            </Text>
            {FEATURES.map((f, i) => (
              <View key={i} style={styles.featureCard}>
                <View style={[styles.featureIcon, { backgroundColor: f.color + '18' }]}>
                  <Ionicons name={f.icon} size={22} color={f.color} />
                </View>
                <View style={styles.featureText}>
                  <Text style={styles.featureSi}>{f.si}</Text>
                  <Text style={styles.featureEn}>{f.en}</Text>
                </View>
              </View>
            ))}
          </Animated.View>

          {/* CTA */}
          <Animated.View style={[styles.ctaWrap, { opacity: fadeAnim }]}>
            <AppButton
              title="ආරම්භ කරන්න · Start Learning"
              onPress={() => navigation.navigate('CustomerDashboard')}
              size="lg"
            />

          </Animated.View>
        </ScrollView>
      </View>

      {/* ── PIN Modal ── */}
      <Modal visible={showPin} transparent animationType="fade">
        <View style={mStyles.overlay}>
          <View style={mStyles.box}>
            <View style={[mStyles.iconWrap, { backgroundColor: COLORS.primaryBg }]}>
              <Ionicons name="shield-checkmark" size={32} color={COLORS.primary} />
            </View>
            <Text style={mStyles.title}>Admin Access</Text>
            <Text style={mStyles.sub}>ආරක්ෂක PIN ඇතුළු කරන්න{'\n'}Enter security PIN</Text>
            <AppInput
              value={pin}
              onChangeText={setPin}
              placeholder="PIN"
              secureTextEntry
              keyboardType="number-pad"
              autoCapitalize="none"
              maxLength={6}
              error={pinError}
              style={{ marginTop: SPACING.base }}
            />
            <View style={mStyles.btnRow}>
              <AppButton title="Cancel" onPress={() => { setShowPin(false); setPin(''); setPinError(''); }}
                variant="outline" size="sm" fullWidth={false} style={{ flex: 1, marginRight: SPACING.sm }} />
              <AppButton title="Confirm" onPress={handlePinSubmit}
                size="sm" fullWidth={false} style={{ flex: 1 }} />
            </View>
          </View>
        </View>
      </Modal>

      {/* ── Admin Login Modal ── */}
      <Modal visible={showLogin} transparent animationType="slide">
        <View style={mStyles.overlay}>
          <View style={mStyles.box}>
            <LinearGradient colors={[COLORS.primary, COLORS.secondary]} style={mStyles.loginHeader}>
              <Ionicons name="person-circle" size={32} color="#fff" />
              <Text style={mStyles.loginHeaderText}>Admin Login</Text>
            </LinearGradient>
            <View style={mStyles.loginBody}>
              <AppInput label="Username" value={username} onChangeText={setUsername}
                placeholder="admin" autoCapitalize="none"
                icon={<Ionicons name="person-outline" size={16} color={COLORS.textMuted} />} />
              <AppInput label="Password" value={password} onChangeText={setPassword}
                placeholder="••••••••" secureTextEntry autoCapitalize="none"
                icon={<Ionicons name="lock-closed-outline" size={16} color={COLORS.textMuted} />} />
              <View style={mStyles.btnRow}>
                <AppButton title="Cancel" onPress={() => { setShowLogin(false); setUsername(''); setPassword(''); }}
                  variant="outline" size="sm" fullWidth={false} style={{ flex: 1, marginRight: SPACING.sm }} />
                <AppButton title="Login" onPress={handleAdminLogin} loading={loginLoading}
                  size="sm" fullWidth={false} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        </View>
      </Modal>
    </>
  );
};

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: COLORS.bgPage },
  topWave:   { height: 4, width: '100%' },
  scroll:    { paddingBottom: SPACING['2xl'] },
  hero:      { alignItems: 'center', paddingTop: SPACING['2xl'], paddingBottom: SPACING.xl, paddingHorizontal: SPACING.base },
  logoWrap:  { marginBottom: SPACING.lg },
  logoBg:    { width: 100, height: 100, borderRadius: 28, alignItems: 'center', justifyContent: 'center', shadowColor: COLORS.primary, shadowOffset: { width: 0, height: 6 }, shadowOpacity: 0.3, shadowRadius: 12, elevation: 8 },
  appName:   { fontFamily: FONTS.extraBold, fontSize: FONT_SIZES['4xl'], color: COLORS.textPrimary, letterSpacing: -0.5 },
  siTagline: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.base, color: COLORS.textSecondary, marginTop: 4 },
  enTagline: { fontFamily: FONTS.light, fontSize: FONT_SIZES.sm, color: COLORS.textMuted, letterSpacing: 2, textTransform: 'uppercase' },

  featuresWrap: { paddingHorizontal: SPACING.base, marginBottom: SPACING.lg },
  sectionLabel: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textMuted, textAlign: 'center', marginBottom: SPACING.md, letterSpacing: 0.5 },
  featureCard:  { flexDirection: 'row', alignItems: 'flex-start', backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border, gap: SPACING.md, shadowColor: '#000', shadowOffset: { width: 0, height: 1 }, shadowOpacity: 0.05, shadowRadius: 3, elevation: 1 },
  featureIcon:  { width: 44, height: 44, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  featureText:  { flex: 1 },
  featureSi:    { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, lineHeight: 20, marginBottom: 3 },
  featureEn:    { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, lineHeight: 18 },

  ctaWrap:   { paddingHorizontal: SPACING.base, alignItems: 'center' },
  adminHint: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: SPACING.sm, textAlign: 'center' },
});

const mStyles = StyleSheet.create({
  overlay:   { flex: 1, backgroundColor: COLORS.overlay, alignItems: 'center', justifyContent: 'center', padding: SPACING.lg },
  box:       { width: '100%', backgroundColor: COLORS.white, borderRadius: RADIUS.xl, overflow: 'hidden', shadowColor: '#000', shadowOffset: { width: 0, height: 8 }, shadowOpacity: 0.15, shadowRadius: 20, elevation: 12 },
  iconWrap:  { width: 64, height: 64, borderRadius: 32, alignItems: 'center', justifyContent: 'center', alignSelf: 'center', marginTop: SPACING.xl },
  title:     { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary, textAlign: 'center', marginTop: SPACING.sm },
  sub:       { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, textAlign: 'center', marginTop: 4, paddingHorizontal: SPACING.base, lineHeight: 20 },
  loginHeader:    { flexDirection: 'row', alignItems: 'center', padding: SPACING.base, gap: SPACING.sm },
  loginHeaderText:{ fontFamily: FONTS.bold, fontSize: FONT_SIZES.lg, color: '#fff' },
  loginBody: { padding: SPACING.base },
  btnRow:    { flexDirection: 'row', marginTop: SPACING.sm },
});

export default WelcomeScreen;
