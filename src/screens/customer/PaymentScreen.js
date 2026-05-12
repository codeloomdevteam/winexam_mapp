import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  Alert, StatusBar, Image, Linking, KeyboardAvoidingView, Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as DocumentPicker from 'expo-document-picker';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import LoadingOverlay from '../../components/LoadingOverlay';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../../constants';
import { customerAPI, adminAPI } from '../../services/api';
import { savePendingPayment } from '../../utils/storage';

const PaymentScreen = ({ route, navigation }) => {
  const { category, uuid } = route.params || {};

  // Safety guard — if no category passed, go back
  if (!category) {
    return (
      <View style={{ flex: 1, backgroundColor: COLORS.bgPage, alignItems: 'center', justifyContent: 'center' }}>
        <Ionicons name="alert-circle-outline" size={52} color={COLORS.textMuted} />
        <Text style={{ fontFamily: FONTS.medium, fontSize: FONT_SIZES.base, color: COLORS.textSecondary, marginTop: 12 }}>
          Category not found
        </Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={{ marginTop: 20, backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingHorizontal: 24, paddingVertical: 12 }}
        >
          <Text style={{ fontFamily: FONTS.semiBold, color: '#fff' }}>Go Back</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const [name,    setName]    = useState('');
  const [phone,   setPhone]   = useState('');
  const [email,   setEmail]   = useState('');
  const [slip,    setSlip]    = useState(null);
  const [loading, setLoading] = useState(false);
  const [errors,  setErrors]  = useState({});
  const [bankInfo,setBankInfo] = useState(null);

  // Load bank info from settings
  useEffect(() => {
    loadBankInfo();
  }, []);

  const loadBankInfo = async () => {
    try {
      const res = await adminAPI.getPaymentInfo();
      setBankInfo(res.data);
    } catch {
      setBankInfo({
        bankName: 'Commercial Bank of Ceylon',
        branch: 'Colombo 03',
        accountNumber: '1234567890',
        accountName: 'WinExam Pvt Ltd',
        description: 'ගෙවීමේ විස්තරය ලෙස ඔබේ reference code භාවිත කරන්න.',
        adminEmail: 'udheerawanigasooriya@gmail.com',
        whatsapp: '+94713148760',
      });
    }
  };

  const validate = () => {
    const e = {};
    if (!name.trim())                           e.name  = 'නම අවශ්‍යය / Name required';
    if (!phone.trim() || phone.length < 9)      e.phone = 'දුරකථන අංකය අවශ්‍යය / Valid phone required';
    if (!email.trim() || !email.includes('@'))   e.email = 'Email ලිපිනය අවශ්‍යය / Valid email required';
    if (!slip)                                   e.slip  = 'ගෙවීම් රිසිට්පත අවශ්‍යය / Slip required';
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const pickImage = () => {
    Alert.alert(
      'ගෙවීම් රිසිට්පත · Payment Slip',
      'ගෙවීම් රිසිට්පත ඉදිරිපත් කිරීමේ ක්‍රමය තෝරන්න\nSelect how to upload your payment slip',
      [
        {
          text: '📷 Camera',
          onPress: async () => {
            const { status } = await ImagePicker.requestCameraPermissionsAsync();
            if (status !== 'granted') { Alert.alert('Permission needed'); return; }
            const r = await ImagePicker.launchCameraAsync({ quality: 0.8, allowsEditing: true });
            if (!r.canceled) setSlip(r.assets[0]);
          },
        },
        {
          text: '🖼 Gallery',
          onPress: async () => {
            const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
            if (status !== 'granted') { Alert.alert('Permission needed'); return; }
            const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
            if (!r.canceled) setSlip(r.assets[0]);
          },
        },
        {
          text: '📄 PDF File',
          onPress: async () => {
            const r = await DocumentPicker.getDocumentAsync({ type: ['application/pdf', 'image/*'] });
            if (!r.canceled && r.assets?.length > 0) setSlip({ uri: r.assets[0].uri, type: 'pdf' });
          },
        },
        { text: 'Cancel', style: 'cancel' },
      ]
    );
  };

  const handleSubmit = async () => {
    if (!validate()) return;
    setLoading(true);
    try {
      const res = await customerAPI.submitPayment(uuid, category.id, name, phone, email, slip.uri);
      const ref = res.data.referenceCode;

      await savePendingPayment({
        referenceCode: ref, categoryId: category.id,
        categoryName: category.name, name, phone, email,
        status: 'PENDING', submittedAt: new Date().toISOString(),
      });

      Alert.alert(
        '✅ ගෙවීම ඉදිරිපත් විය!',
        `ඔබේ reference code:\n\n${ref}\n\n` +
        `${email} වෙත තහවුරු කිරීමේ email එකක් ලැබෙනු ඇත.\n\n` +
        `Admin අනුමත කළ පසු approval code ඔබේ email වෙත ලැබෙනු ඇත.\n\n` +
        `Your reference code: ${ref}\nConfirmation sent to ${email}.`,
        [{ text: 'හරි / OK', onPress: () => navigation.goBack() }]
      );
    } catch (err) {
      Alert.alert(
        'ඉදිරිපත් කිරීම අසාර්ථකය / Submission Failed',
        err?.response?.data?.message || 'නැවත උත්සාහ කරන්න / Please try again.'
      );
    } finally {
      setLoading(false);
    }
  };

  const bank = bankInfo || {};

  return (
    <View style={styles.page}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bgPage} />
      <LoadingOverlay visible={loading} text="ඉදිරිපත් කරමින්... / Submitting..." />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>ගෙවීම · Payment</Text>
          <Text style={styles.headerSub} numberOfLines={1}>{category.name}</Text>
        </View>
      </View>

      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={{ flex: 1 }}
      >
        <ScrollView contentContainerStyle={styles.scroll} showsVerticalScrollIndicator={false}>

          {/* ── Price banner ── */}
          <LinearGradient
            colors={[COLORS.primary, COLORS.secondary]}
            start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}
            style={styles.priceBanner}
          >
            <View>
              <Text style={styles.priceLabel}>ගෙවිය යුතු මුදල · Amount</Text>
              <Text style={styles.priceValue}>LKR {category.price?.toFixed(2)}</Text>
            </View>
            <View style={styles.priceMeta}>
              <Ionicons name="time-outline" size={14} color="rgba(255,255,255,0.8)" />
              <Text style={styles.priceMetaText}>
                {category.validityDays} දින වලංගු / {category.validityDays} days access
              </Text>
            </View>
          </LinearGradient>

          {/* ── Payment Steps — Bilingual ── */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconWrap, { backgroundColor: COLORS.primaryBg }]}>
                <Ionicons name="list-circle" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.cardTitle}>ගෙවීම් පියවර · Payment Steps</Text>
            </View>

            {[
              {
                num: '1', color: COLORS.primary,
                si: 'පහත බැංකු විස්තර අනුව ගෙවීම සිදු කරන්න',
                en: 'Make the payment to the bank account below',
              },
              {
                num: '2', color: COLORS.secondary,
                si: 'ගෙවීමේ රිසිට්පතෙහි හෝ screenshot එකක ඡායාරූපයක් ගන්න',
                en: 'Take a photo or screenshot of your payment receipt',
              },
              {
                num: '3', color: COLORS.success,
                si: 'ඔබේ තොරතුරු සහ රිසිට්පත පෝරමය සම්පූර්ණ කර Submit කරන්න',
                en: 'Fill in your details, upload the slip and tap Submit',
              },
              {
                num: '4', color: COLORS.warning,
                si: 'Admin අනුමත කළ පසු approval code ඔබේ email වෙත ලැබේ (1 පැය ඇතුළත)',
                en: 'After admin approves, your code arrives via email (within 1 hour)',
              },
              {
                num: '5', color: COLORS.gold,
                si: 'Email හි code ගෙන app හි "Enter Approval Code" යටතේ ඇතුළු කරන්න',
                en: 'Enter the code in the app under "Enter Approval Code" to unlock',
              },
            ].map((step) => (
              <View key={step.num} style={styles.step}>
                <View style={[styles.stepNum, { backgroundColor: step.color }]}>
                  <Text style={styles.stepNumText}>{step.num}</Text>
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={styles.stepSi}>{step.si}</Text>
                  <Text style={styles.stepEn}>{step.en}</Text>
                </View>
              </View>
            ))}
          </View>

          {/* ── Bank Details ── */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconWrap, { backgroundColor: COLORS.successBg }]}>
                <Ionicons name="business" size={20} color={COLORS.success} />
              </View>
              <Text style={styles.cardTitle}>බැංකු විස්තර · Bank Details</Text>
            </View>

            {[
              { label: 'බැංකුව / Bank',        value: bank.bankName },
              { label: 'ශාඛාව / Branch',       value: bank.branch },
              { label: 'ගිණුම් අංකය / Acc No', value: bank.accountNumber },
              { label: 'ගිණුම් නාමය / Acc Name', value: bank.accountName },
            ].map((row) => (
              <View key={row.label} style={styles.bankRow}>
                <Text style={styles.bankLabel}>{row.label}</Text>
                <Text style={styles.bankValue} selectable>{row.value || '-'}</Text>
              </View>
            ))}

            {bank.description ? (
              <View style={styles.noteBox}>
                <Ionicons name="information-circle" size={16} color={COLORS.warning} />
                <Text style={styles.noteText}>{bank.description}</Text>
              </View>
            ) : null}
          </View>

          {/* ── Contact ── */}
          <View style={styles.contactRow}>
            <TouchableOpacity style={styles.contactBtn}
              onPress={() => bank.adminEmail && Linking.openURL(`mailto:${bank.adminEmail}`)}>
              <Ionicons name="mail" size={16} color={COLORS.primary} />
              <Text style={styles.contactBtnText}>Email Admin</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.contactBtn}
              onPress={() => bank.whatsapp && Linking.openURL(`https://wa.me/${bank.whatsapp.replace(/\D/g, '')}`)}>
              <Ionicons name="logo-whatsapp" size={16} color={COLORS.success} />
              <Text style={styles.contactBtnText}>WhatsApp</Text>
            </TouchableOpacity>
          </View>

          {/* ── Your Details Form ── */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconWrap, { backgroundColor: COLORS.primaryBg }]}>
                <Ionicons name="person" size={20} color={COLORS.primary} />
              </View>
              <Text style={styles.cardTitle}>ඔබේ තොරතුරු · Your Details</Text>
            </View>

            <AppInput
              label="සම්පූර්ණ නම * / Full Name *"
              value={name} onChangeText={setName}
              placeholder="Kamal Perera"
              icon={<Ionicons name="person-outline" size={16} color={COLORS.textMuted} />}
              error={errors.name}
            />
            <AppInput
              label="දුරකථන අංකය * / Mobile Number *"
              value={phone} onChangeText={setPhone}
              placeholder="07X XXX XXXX"
              keyboardType="phone-pad"
              icon={<Ionicons name="call-outline" size={16} color={COLORS.textMuted} />}
              error={errors.phone}
            />
            <AppInput
              label="Email ලිපිනය * / Email Address *"
              value={email} onChangeText={setEmail}
              placeholder="you@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              icon={<Ionicons name="mail-outline" size={16} color={COLORS.textMuted} />}
              error={errors.email}
            />
          </View>

          {/* ── Slip Upload ── */}
          <View style={styles.card}>
            <View style={styles.cardHeader}>
              <View style={[styles.cardIconWrap, { backgroundColor: COLORS.secondaryBg }]}>
                <Ionicons name="image" size={20} color={COLORS.secondary} />
              </View>
              <View>
                <Text style={styles.cardTitle}>ගෙවීම් රිසිට්පත * / Payment Slip *</Text>
                <Text style={styles.cardSub}>Image හෝ PDF · max 5MB</Text>
              </View>
            </View>

            <TouchableOpacity style={styles.uploadBox} onPress={pickImage}>
              {slip ? (
                <>
                  {slip.type === 'pdf' ? (
                    <View style={styles.pdfPreview}>
                      <Ionicons name="document" size={40} color={COLORS.secondary} />
                      <Text style={styles.pdfText}>PDF Selected ✓</Text>
                    </View>
                  ) : (
                    <Image source={{ uri: slip.uri }} style={styles.slipImg} />
                  )}
                  <View style={styles.changeOverlay}>
                    <Text style={styles.changeText}>Tap to change</Text>
                  </View>
                </>
              ) : (
                <View style={styles.uploadPlaceholder}>
                  <Ionicons name="cloud-upload-outline" size={36} color={COLORS.textMuted} />
                  <Text style={styles.uploadText}>ඡායාරූපය / PDF Upload කරන්න</Text>
                  <Text style={styles.uploadSub}>Tap to select image or PDF</Text>
                </View>
              )}
            </TouchableOpacity>
            {errors.slip && <Text style={styles.fieldErr}>{errors.slip}</Text>}
          </View>

          {/* Submit */}
          <View style={{ marginHorizontal: SPACING.base, marginBottom: SPACING.xl }}>
            <AppButton
              title="ගෙවීම ඉදිරිපත් කරන්න · Submit Payment"
              onPress={handleSubmit}
              loading={loading}
              icon={<Ionicons name="send" size={16} color="#fff" />}
            />
          </View>

        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.bgPage },
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 52, paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.sm, gap: SPACING.sm,
    backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.lg, color: COLORS.textPrimary },
  headerSub:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  scroll: { paddingBottom: SPACING['2xl'] },

  // Price banner
  priceBanner: { margin: SPACING.base, borderRadius: RADIUS.lg, padding: SPACING.base },
  priceLabel:  { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: 'rgba(255,255,255,0.8)' },
  priceValue:  { fontFamily: FONTS.extraBold, fontSize: FONT_SIZES['3xl'], color: '#fff', marginTop: 2 },
  priceMeta:   { flexDirection: 'row', alignItems: 'center', gap: 5, marginTop: SPACING.sm },
  priceMetaText: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: 'rgba(255,255,255,0.8)' },

  // Cards
  card: { backgroundColor: COLORS.white, marginHorizontal: SPACING.base, marginBottom: SPACING.sm, borderRadius: RADIUS.lg, padding: SPACING.base, borderWidth: 1, borderColor: COLORS.border },
  cardHeader: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.md },
  cardIconWrap: { width: 38, height: 38, borderRadius: RADIUS.md, alignItems: 'center', justifyContent: 'center' },
  cardTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary, flex: 1 },
  cardSub:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },

  // Steps
  step:       { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  stepNum:    { width: 24, height: 24, borderRadius: 12, alignItems: 'center', justifyContent: 'center', flexShrink: 0, marginTop: 2 },
  stepNumText:{ fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs, color: '#fff' },
  stepSi:     { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, lineHeight: 20 },
  stepEn:     { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, lineHeight: 18, marginTop: 2 },

  // Bank rows
  bankRow:   { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: COLORS.borderLight },
  bankLabel: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textMuted, flex: 1 },
  bankValue: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, flex: 1, textAlign: 'right' },
  noteBox:   { flexDirection: 'row', alignItems: 'flex-start', gap: 6, marginTop: SPACING.sm, backgroundColor: COLORS.warningBg, padding: SPACING.sm, borderRadius: RADIUS.sm },
  noteText:  { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.warning, lineHeight: 18 },

  // Contact
  contactRow: { flexDirection: 'row', marginHorizontal: SPACING.base, marginBottom: SPACING.sm, gap: SPACING.sm },
  contactBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.white, padding: SPACING.sm, borderRadius: RADIUS.md, gap: 6, borderWidth: 1, borderColor: COLORS.border },
  contactBtnText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },

  // Upload
  uploadBox:         { height: 150, borderRadius: RADIUS.md, borderWidth: 1.5, borderColor: COLORS.primaryLight, borderStyle: 'dashed', overflow: 'hidden', backgroundColor: COLORS.primaryBg },
  uploadPlaceholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 6 },
  uploadText:        { fontFamily: FONTS.medium, fontSize: FONT_SIZES.base, color: COLORS.textSecondary },
  uploadSub:         { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  slipImg:           { width: '100%', height: '100%', resizeMode: 'cover' },
  pdfPreview:        { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 8 },
  pdfText:           { fontFamily: FONTS.semiBold, color: COLORS.secondary },
  changeOverlay:     { position: 'absolute', bottom: 0, left: 0, right: 0, backgroundColor: 'rgba(0,0,0,0.4)', padding: SPACING.sm, alignItems: 'center' },
  changeText:        { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: '#fff' },
  fieldErr:          { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.error, marginTop: SPACING.xs },
});

export default PaymentScreen;
