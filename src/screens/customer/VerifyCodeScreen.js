import React, { useState } from 'react';
import {
  View, Text, StyleSheet, ScrollView,
  TouchableOpacity, Alert, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from '../../components/GradientBackground';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../../constants';
import { customerAPI } from '../../services/api';
import { saveEligibleCategory } from '../../utils/storage';

const VerifyCodeScreen = ({ route, navigation }) => {
  const { category, uuid, onSuccess } = route.params;
  const [code, setCode]       = useState('');
  const [loading, setLoading] = useState(false);

  const handleVerify = async () => {
    const trimmed = code.trim().toUpperCase();
    if (!trimmed) {
      Alert.alert('Error', 'Please enter your approval code.');
      return;
    }
    setLoading(true);
    try {
      const res = await customerAPI.validateCode(uuid, category.id, trimmed);

      if (res.data?.valid) {
        // Save eligibility locally with validUntil based on category validity days
        const validUntil = new Date();
        validUntil.setDate(validUntil.getDate() + (category.validityDays || 30));
        await saveEligibleCategory(category.id, validUntil.toISOString());

        Alert.alert(
          '🎉 Access Granted!',
          `You now have full access to:\n\n"${category.name}"\n\nValid for ${category.validityDays || 30} days.\n\nEnjoy all premium quizzes!`,
          [{
            text: "Let's Go!",
            onPress: () => {
              // Call the callback so dashboard refreshes
              if (onSuccess) onSuccess();
              navigation.goBack();
            },
          }]
        );
      } else {
        Alert.alert(
          '❌ Invalid Code',
          'The approval code is incorrect or has already expired.\n\nPlease check your email and try again.'
        );
      }
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Verification failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content"  />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Enter Approval Code</Text>
      </View>

      <ScrollView contentContainerStyle={styles.scroll}>
        {/* Hero */}
        <View style={styles.hero}>
          <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.heroIcon}>
            <Ionicons name="key" size={44} color="#fff" />
          </LinearGradient>
          <Text style={styles.heroTitle}>Unlock Category</Text>
          <Text style={styles.heroSub}>
            Enter the approval code sent to your email to unlock{' '}
            <Text style={{ color: COLORS.primaryLight, fontFamily: FONTS.semiBold }}>
              {category.name}
            </Text>
          </Text>
        </View>

        {/* Category info */}
        <View style={styles.catInfoCard}>
          <View style={styles.catInfoRow}>
            <Ionicons name="layers" size={16} color={COLORS.primary} />
            <Text style={styles.catInfoName}>{category.name}</Text>
          </View>
          <View style={styles.catInfoMeta}>
            {category.price > 0 && (
              <View style={styles.metaChip}>
                <Ionicons name="pricetag" size={12} color={COLORS.gold} />
                <Text style={[styles.metaChipText, { color: COLORS.gold }]}>LKR {category.price?.toFixed(2)}</Text>
              </View>
            )}
            {category.validityDays && (
              <View style={styles.metaChip}>
                <Ionicons name="time" size={12} color={COLORS.textMuted} />
                <Text style={styles.metaChipText}>{category.validityDays} days validity</Text>
              </View>
            )}
          </View>
        </View>

        {/* Steps */}
        <View style={styles.stepsCard}>
          <Text style={styles.stepsTitle}>How to get your code</Text>
          {[
            { icon: 'mail',   color: COLORS.primary,   text: 'Open the email you received after payment was approved' },
            { icon: 'copy',   color: COLORS.secondary, text: 'Copy the approval code from the email (e.g. A1B2C3D4)' },
            { icon: 'key',    color: COLORS.success,   text: 'Paste it in the box below and tap Verify' },
          ].map((s, i) => (
            <View key={i} style={styles.step}>
              <View style={[styles.stepNum, { backgroundColor: s.color }]}>
                <Text style={styles.stepNumText}>{i + 1}</Text>
              </View>
              <Ionicons name={s.icon} size={16} color={s.color} />
              <Text style={styles.stepText}>{s.text}</Text>
            </View>
          ))}
        </View>

        {/* Code input */}
        <View style={styles.inputCard}>
          <AppInput
            label="Approval Code"
            value={code}
            onChangeText={(t) => setCode(t.toUpperCase())}
            placeholder="e.g. A1B2C3D4"
            autoCapitalize="characters"
            icon={<Ionicons name="key-outline" size={18} color={COLORS.textMuted} />}
            inputStyle={styles.codeInput}
          />
          <AppButton
            title="Verify & Unlock Access"
            onPress={handleVerify}
            loading={loading}
            icon={<Ionicons name="checkmark-circle" size={18} color="#fff" />}
          />
        </View>

        {/* Didn't receive code? */}
        <View style={styles.helpCard}>
          <Ionicons name="help-circle" size={18} color={COLORS.textMuted} />
          <View style={{ flex: 1 }}>
            <Text style={styles.helpTitle}>Didn't receive the code?</Text>
            <Text style={styles.helpText}>
              Check your spam/junk folder. If you haven't made a payment yet, tap below.
            </Text>
          </View>
        </View>

        <TouchableOpacity
          style={styles.payLink}
          onPress={() => navigation.navigate('Payment', { category, uuid })}
        >
          <Ionicons name="card-outline" size={16} color={COLORS.primary} />
          <Text style={styles.payLinkText}>Make a payment to get access →</Text>
        </TouchableOpacity>
      </ScrollView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 52, paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.base, gap: SPACING.sm,
  },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary },
  scroll: { padding: SPACING.base, paddingBottom: SPACING['2xl'] },

  // Hero
  hero: { alignItems: 'center', marginVertical: SPACING.lg },
  heroIcon: { width: 88, height: 88, borderRadius: 44, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.base },
  heroTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES['2xl'], color: COLORS.textPrimary },
  heroSub: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.base, color: COLORS.textSecondary, textAlign: 'center', marginTop: SPACING.sm, lineHeight: 22, paddingHorizontal: SPACING.lg },

  // Category info
  catInfoCard: { backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.base, borderWidth: 1, borderColor: COLORS.border },
  catInfoRow:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: 6 },
  catInfoName: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  catInfoMeta: { flexDirection: 'row', gap: SPACING.sm },
  metaChip:    { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.bgSection, paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  metaChipText:{ fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },

  // Steps
  stepsCard:   { backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, padding: SPACING.base, marginBottom: SPACING.base, borderWidth: 1, borderColor: COLORS.border },
  stepsTitle:  { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary, marginBottom: SPACING.md },
  step:        { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  stepNum:     { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 1 },
  stepNumText: { fontFamily: FONTS.bold, fontSize: 11, color: '#fff' },
  stepText:    { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, lineHeight: 20 },

  // Input
  inputCard: { backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, padding: SPACING.base, marginBottom: SPACING.base, borderWidth: 1, borderColor: COLORS.border },
  codeInput: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, letterSpacing: 4, textAlign: 'center' },

  // Help
  helpCard:  { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, backgroundColor: 'rgba(255,255,255,0.04)', borderRadius: RADIUS.md, padding: SPACING.md, marginBottom: SPACING.sm },
  helpTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  helpText:  { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 3, lineHeight: 18 },
  payLink:   { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: SPACING.sm, padding: SPACING.md },
  payLinkText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.primary, textDecorationLine: 'underline' },
});

export default VerifyCodeScreen;
