import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, StatusBar, ActivityIndicator, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GradientBackground from '../../components/GradientBackground';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../../constants';
import { adminAPI } from '../../services/api';

// ── Info box component ─────────────────────────────────────────
const InfoBox = ({ icon, color, title, children }) => (
  <View style={[styles.infoBox, { borderColor: color + '44', backgroundColor: color + '11' }]}>
    <View style={styles.infoBoxHeader}>
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[styles.infoBoxTitle, { color }]}>{title}</Text>
    </View>
    <Text style={styles.infoBoxText}>{children}</Text>
  </View>
);

const AdminSettingsScreen = ({ navigation }) => {
  const [loadingSettings, setLoadingSettings] = useState(true);
  const [saving, setSaving] = useState(false);

  // Bank fields
  const [bankName, setBankName]           = useState('');
  const [branch, setBranch]               = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [accountName, setAccountName]     = useState('');
  const [description, setDescription]     = useState('');

  // Contact fields
  const [adminEmail, setAdminEmail] = useState('');
  const [whatsapp, setWhatsapp]     = useState('');

  // Load existing settings from DB on mount
  useEffect(() => { loadSettings(); }, []);

  const loadSettings = async () => {
    setLoadingSettings(true);
    try {
      const res = await adminAPI.getPaymentInfo();
      const d   = res.data || {};
      setBankName(d.bankName       || '');
      setBranch(d.branch           || '');
      setAccountNumber(d.accountNumber || '');
      setAccountName(d.accountName || '');
      setDescription(d.description || '');
      setAdminEmail(d.adminEmail   || '');
      setWhatsapp(d.whatsapp       || '');
    } catch (err) {
      console.log('Settings load error:', err?.message);
      Alert.alert('Notice', 'Could not load saved settings. Please check backend.');
    } finally {
      setLoadingSettings(false);
    }
  };

  const handleSave = async () => {
    if (!adminEmail.trim() || !adminEmail.includes('@')) {
      Alert.alert('Error', 'Please enter a valid admin email address.');
      return;
    }
    setSaving(true);
    try {
      await adminAPI.updatePaymentInfo({
        bankName:      bankName.trim(),
        branch:        branch.trim(),
        accountNumber: accountNumber.trim(),
        accountName:   accountName.trim(),
        description:   description.trim(),
        adminEmail:    adminEmail.trim(),
        whatsapp:      whatsapp.trim(),
      });
      Alert.alert('✅ Saved!', 'Settings saved to database successfully.\n\nThese details will now appear to customers during payment and will be used for all email notifications.');
    } catch (err) {
      console.log('Settings save error:', err?.response?.data || err?.message);
      Alert.alert('Error', err?.response?.data?.message || 'Failed to save settings. Check backend.');
    } finally {
      setSaving(false);
    }
  };

  if (loadingSettings) {
    return (
      <GradientBackground>
        <View style={styles.loadingContainer}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>Loading settings...</Text>
        </View>
      </GradientBackground>
    );
  }

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content"  />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Settings</Text>
          <Text style={styles.headerSub}>Saved to database</Text>
        </View>
        <TouchableOpacity onPress={loadSettings} style={styles.refreshBtn}>
          <Ionicons name="refresh" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>
      </View>

      <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

        {/* ── BANK DETAILS SECTION ── */}
        <View style={styles.sectionLabel}>
          <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.sectionLabelDot} />
          <Text style={styles.sectionLabelText}>Bank Payment Details</Text>
        </View>

        <View style={styles.section}>
          <InfoBox icon="information-circle" color={COLORS.primary} title="Shown to customers">
            These bank details appear on the payment screen when a customer taps "Pay & Unlock" for a premium category.
          </InfoBox>

          <AppInput
            label="Bank Name *"
            value={bankName}
            onChangeText={setBankName}
            placeholder="e.g. Commercial Bank of Ceylon"
            icon={<Ionicons name="business-outline" size={16} color={COLORS.textMuted} />}
          />
          <AppInput
            label="Branch"
            value={branch}
            onChangeText={setBranch}
            placeholder="e.g. Colombo 03"
            icon={<Ionicons name="location-outline" size={16} color={COLORS.textMuted} />}
          />
          <AppInput
            label="Account Number *"
            value={accountNumber}
            onChangeText={setAccountNumber}
            placeholder="e.g. 1234567890"
            keyboardType="number-pad"
            icon={<Ionicons name="card-outline" size={16} color={COLORS.textMuted} />}
          />
          <AppInput
            label="Account Name *"
            value={accountName}
            onChangeText={setAccountName}
            placeholder="e.g. Win Exam Pvt Ltd"
            icon={<Ionicons name="person-outline" size={16} color={COLORS.textMuted} />}
          />
          <AppInput
            label="Payment Note / Instructions"
            value={description}
            onChangeText={setDescription}
            placeholder="e.g. Use your reference code as payment description"
            multiline
            numberOfLines={3}
          />
        </View>

        {/* ── ADMIN CONTACT SECTION ── */}
        <View style={styles.sectionLabel}>
          <LinearGradient colors={[COLORS.secondary, '#CC3052']} style={styles.sectionLabelDot} />
          <Text style={styles.sectionLabelText}>Admin Contact & Notifications</Text>
        </View>

        <View style={styles.section}>
          <InfoBox icon="mail" color={COLORS.secondary} title="Email notifications">
            This email receives a notification whenever a customer submits a payment. It is also used as the sender address for approval/rejection emails to customers.
          </InfoBox>

          <AppInput
            label="Admin Email * (receives payment alerts)"
            value={adminEmail}
            onChangeText={setAdminEmail}
            placeholder="admin@gmail.com"
            keyboardType="email-address"
            autoCapitalize="none"
            icon={<Ionicons name="mail-outline" size={16} color={COLORS.textMuted} />}
          />
          <AppInput
            label="WhatsApp Number (shown to customers)"
            value={whatsapp}
            onChangeText={setWhatsapp}
            placeholder="+94 77 123 4567"
            keyboardType="phone-pad"
            icon={<Ionicons name="logo-whatsapp" size={16} color={COLORS.textMuted} />}
          />
        </View>

        {/* ── GMAIL SETUP GUIDE ── */}
        <View style={styles.sectionLabel}>
          <LinearGradient colors={[COLORS.success, '#2BA5A0']} style={styles.sectionLabelDot} />
          <Text style={styles.sectionLabelText}>Gmail Setup Guide</Text>
        </View>

        <View style={styles.section}>
          <InfoBox icon="alert-circle" color={COLORS.warning} title="Required for email to work">
            The backend uses your Gmail account to send emails. You must create an App Password — your normal Gmail password will NOT work.
          </InfoBox>

          {[
            {
              num: '1',
              title: 'Enable 2-Step Verification',
              desc: 'Go to myaccount.google.com → Security → 2-Step Verification → Turn On',
              color: COLORS.primary,
            },
            {
              num: '2',
              title: 'Create an App Password',
              desc: 'Go to myaccount.google.com → Security → App Passwords\nSelect App: "Mail"\nSelect Device: "Other (Custom)"\nType: "QuizApp"\nClick Generate → Copy the 16-character password',
              color: COLORS.secondary,
            },
            {
              num: '3',
              title: 'Update application.properties',
              desc: 'Open src/main/resources/application.properties and set:\n\nspring.mail.username=your-gmail@gmail.com\nspring.mail.password=xxxx xxxx xxxx xxxx\n\n(Use the 16-char App Password — no spaces)',
              color: COLORS.success,
            },
            {
              num: '4',
              title: 'Restart Spring Boot',
              desc: 'Stop and restart the backend. Email will now work for payment confirmations, approvals, and rejections.',
              color: COLORS.warning,
            },
          ].map((step) => (
            <View key={step.num} style={styles.guideStep}>
              <View style={[styles.guideNum, { backgroundColor: step.color }]}>
                <Text style={styles.guideNumText}>{step.num}</Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.guideTitle}>{step.title}</Text>
                <Text style={styles.guideDesc}>{step.desc}</Text>
              </View>
            </View>
          ))}

          <TouchableOpacity
            style={styles.gmailBtn}
            onPress={() => Linking.openURL('https://myaccount.google.com/security')}
          >
            <Ionicons name="open-outline" size={16} color={COLORS.primary} />
            <Text style={styles.gmailBtnText}>Open Google Account Security Settings</Text>
          </TouchableOpacity>
        </View>

        {/* ── EMAIL FLOW OVERVIEW ── */}
        <View style={styles.sectionLabel}>
          <LinearGradient colors={[COLORS.gold, '#E6B800']} style={styles.sectionLabelDot} />
          <Text style={styles.sectionLabelText}>How Email Flow Works</Text>
        </View>

        <View style={styles.section}>
          {[
            { icon: 'person', color: COLORS.primary,   label: 'Customer submits payment',       desc: '→ Customer gets "Payment Received" email with reference code\n→ Admin gets "New Payment Alert" email' },
            { icon: 'eye',    color: COLORS.warning,    label: 'Admin reviews payment slip',      desc: '→ Admin sees new payment badge on dashboard\n→ Opens Payments screen to view slip image' },
            { icon: 'checkmark-circle', color: COLORS.success, label: 'Admin approves payment', desc: '→ System generates unique approval code\n→ Customer gets email with the approval code\n→ Customer enters code in app to unlock category' },
            { icon: 'close-circle',     color: COLORS.error,   label: 'Admin rejects payment',  desc: '→ Admin enters rejection reason\n→ Customer gets email with rejection reason\n→ Customer can submit payment again' },
          ].map((flow, i) => (
            <View key={i} style={styles.flowItem}>
              <View style={[styles.flowIcon, { backgroundColor: flow.color + '22' }]}>
                <Ionicons name={flow.icon} size={18} color={flow.color} />
              </View>
              <View style={{ flex: 1 }}>
                <Text style={styles.flowLabel}>{flow.label}</Text>
                <Text style={styles.flowDesc}>{flow.desc}</Text>
              </View>
            </View>
          ))}
        </View>

        {/* Save button */}
        <AppButton
          title="Save Settings to Database"
          onPress={handleSave}
          loading={saving}
          icon={<Ionicons name="save" size={18} color="#fff" />}
          style={{ marginHorizontal: SPACING.base, marginBottom: SPACING.xl }}
        />
      </ScrollView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  loadingText: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.base, color: COLORS.textSecondary, marginTop: SPACING.md },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 52, paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.base, gap: SPACING.sm,
  },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  refreshBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary },
  headerSub: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  scroll: { paddingBottom: SPACING['2xl'] },

  // Section labels
  sectionLabel: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, paddingHorizontal: SPACING.base, marginBottom: SPACING.sm, marginTop: SPACING.base },
  sectionLabelDot: { width: 4, height: 18, borderRadius: 2 },
  sectionLabelText: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },

  // Section card
  section: {
    backgroundColor: COLORS.bgCard, marginHorizontal: SPACING.base,
    borderRadius: RADIUS.lg, padding: SPACING.base,
    borderWidth: 1, borderColor: COLORS.border,
  },

  // Info box
  infoBox: { borderWidth: 1, borderRadius: RADIUS.md, padding: SPACING.sm, marginBottom: SPACING.md },
  infoBoxHeader: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 4 },
  infoBoxTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm },
  infoBoxText: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, lineHeight: 18 },

  // Guide steps
  guideStep: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.md },
  guideNum: { width: 26, height: 26, borderRadius: 13, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 },
  guideNumText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.sm, color: '#fff' },
  guideTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, marginBottom: 3 },
  guideDesc: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, lineHeight: 18 },
  gmailBtn: {
    flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: SPACING.sm, marginTop: SPACING.sm,
    backgroundColor: 'rgba(108,99,255,0.1)', padding: SPACING.md,
    borderRadius: RADIUS.md, borderWidth: 1, borderColor: 'rgba(108,99,255,0.25)',
  },
  gmailBtnText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.primary },

  // Flow items
  flowItem: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.md },
  flowIcon: { width: 36, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  flowLabel: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, marginBottom: 3 },
  flowDesc: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textSecondary, lineHeight: 17 },
});

export default AdminSettingsScreen;
