import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, Alert, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from '../../components/GradientBackground';
import QuizCard from '../../components/QuizCard';
import LoadingOverlay from '../../components/LoadingOverlay';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../../constants';
import { customerAPI } from '../../services/api';
import { isCategoryEligibleLocally } from '../../utils/storage';

const QuizzesScreen = ({ route, navigation }) => {
  const { subCategory, category, uuid } = route.params;

  const [quizzes,   setQuizzes]   = useState([]);
  const [loading,   setLoading]   = useState(true);
  // eligible = true means code was entered & valid for this category
  const [eligible,  setEligible]  = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      // Check local eligibility first (from previously entered code)
      const isElig = await isCategoryEligibleLocally(category.id);
      setEligible(isElig === true);

      const res = await customerAPI.getQuizzes(subCategory.id, uuid);
      setQuizzes(res.data || []);
    } catch (err) {
      console.log('Quizzes load error:', err?.message);
    } finally {
      setLoading(false);
    }
  };

  // ── What happens when a quiz card is tapped ──────────────────
  const handleQuizPress = (quiz) => {
    const isFree  = quiz.isFree === true || quiz.free === true;

    // FREE quiz → always allow, no check needed
    if (isFree) {
      navigation.navigate('QuizPlay', { quiz, uuid });
      return;
    }

    // PREMIUM quiz + category is ELIGIBLE → allow
    if (eligible) {
      navigation.navigate('QuizPlay', { quiz, uuid });
      return;
    }

    // PREMIUM quiz + NOT eligible → prompt to enter code or pay
    Alert.alert(
      '🔒 Premium Quiz',
      `This quiz is part of the "${category.name}" premium category.\n\nIf you have already paid and received an approval code, tap "Enter Code".\n\nOtherwise tap "Pay & Unlock" to make a payment.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Enter Code',
          onPress: () =>
            navigation.navigate('VerifyCode', {
              category,
              uuid,
              onSuccess: () => load(), // refresh after successful code entry
            }),
        },
        {
          text: 'Pay & Unlock',
          onPress: () => navigation.navigate('Payment', { category, uuid }),
        },
      ]
    );
  };

  // Separate free and premium quizzes
  const freeQuizzes    = quizzes.filter(q => q.isFree === true || q.free === true);
  const premiumQuizzes = quizzes.filter(q => q.isFree !== true && q.free !== true);

  const renderSection = (title, data, icon, color) => {
    if (data.length === 0) return null;
    return (
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Ionicons name={icon} size={15} color={color} />
          <Text style={[styles.sectionTitle, { color }]}>{title}</Text>
          <View style={[styles.sectionBadge, { backgroundColor: color + '22' }]}>
            <Text style={[styles.sectionBadgeText, { color }]}>{data.length}</Text>
          </View>
        </View>
        {data.map(quiz => (
          <QuizCard
            key={String(quiz.id)}
            quiz={{ ...quiz, locked: (quiz.isFree !== true && quiz.free !== true) && !eligible }}
            onPress={() => handleQuizPress(quiz)}
            eligible={eligible}
          />
        ))}
      </View>
    );
  };

  const isPremiumCategory = category.price && category.price > 0;

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content"  />
      <LoadingOverlay visible={loading} />

      {/* ── Header ── */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>{subCategory.name}</Text>
          <Text style={styles.headerSub}>{category.name}</Text>
        </View>
        {/* Badge */}
        {eligible ? (
          <View style={[styles.badge, styles.badgeActive]}>
            <Ionicons name="checkmark-circle" size={13} color={COLORS.success} />
            <Text style={[styles.badgeText, { color: COLORS.success }]}>Unlocked</Text>
          </View>
        ) : isPremiumCategory ? (
          <View style={[styles.badge, styles.badgeLocked]}>
            <Ionicons name="lock-closed" size={13} color={COLORS.gold} />
            <Text style={[styles.badgeText, { color: COLORS.gold }]}>Premium</Text>
          </View>
        ) : (
          <View style={[styles.badge, styles.badgeFree]}>
            <Text style={[styles.badgeText, { color: COLORS.success }]}>Free</Text>
          </View>
        )}
      </View>

      {/* ── Action bar for premium unverified ── */}
      {isPremiumCategory && !eligible && (
        <View style={styles.actionBar}>
          {/* Info text */}
          <View style={styles.actionBarInfo}>
            <Ionicons name="information-circle" size={14} color={COLORS.textMuted} />
            <Text style={styles.actionBarInfoText}>
              Free quizzes are open · Premium quizzes need code
            </Text>
          </View>
          {/* Two buttons */}
          <View style={styles.actionBarBtns}>
            <TouchableOpacity
              style={styles.enterCodeBtn}
              onPress={() =>
                navigation.navigate('VerifyCode', {
                  category,
                  uuid,
                  onSuccess: () => load(),
                })
              }
            >
              <Ionicons name="key" size={14} color={COLORS.primary} />
              <Text style={styles.enterCodeText}>Enter Approval Code</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={styles.payBtn}
              onPress={() => navigation.navigate('Payment', { category, uuid })}
            >
              <Ionicons name="card" size={14} color="#fff" />
              <Text style={styles.payBtnText}>Pay LKR {category.price?.toFixed(0)}</Text>
            </TouchableOpacity>
          </View>
        </View>
      )}

      {/* ── Unlocked banner ── */}
      {eligible && isPremiumCategory && (
        <View style={styles.unlockedBar}>
          <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
          <Text style={styles.unlockedText}>
            All premium quizzes are unlocked for this category!
          </Text>
        </View>
      )}

      {/* ── Quiz list ── */}
      <FlatList
        data={[{ key: 'content' }]}
        renderItem={() => (
          <View>
            {renderSection('Free Quizzes', freeQuizzes, 'checkmark-circle', COLORS.success)}
            {renderSection(
              eligible ? 'Premium Quizzes (Unlocked ✅)' : 'Premium Quizzes',
              premiumQuizzes,
              eligible ? 'unlock-open' : 'star',
              eligible ? COLORS.success : COLORS.gold
            )}
          </View>
        )}
        keyExtractor={item => item.key}
        contentContainerStyle={styles.content}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Ionicons name="document-outline" size={56} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No quizzes in this subcategory</Text>
            </View>
          )
        }
      />
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row', alignItems: 'center',
    paddingTop: 52, paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.base, gap: SPACING.sm,
  },
  backBtn: {
    width: 38, height: 38, borderRadius: 19,
    backgroundColor: COLORS.bgSection,
    alignItems: 'center', justifyContent: 'center',
  },
  headerInfo: { flex: 1 },
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary },
  headerSub:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },

  // Badges
  badge:       { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full },
  badgeText:   { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs },
  badgeActive: { backgroundColor: 'rgba(78,205,196,0.15)' },
  badgeLocked: { backgroundColor: 'rgba(255,215,0,0.12)' },
  badgeFree:   { backgroundColor: 'rgba(78,205,196,0.12)' },

  // Action bar (for premium not yet unlocked)
  actionBar: {
    marginHorizontal: SPACING.base,
    marginBottom: SPACING.sm,
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    overflow: 'hidden',
    borderWidth: 1,
    borderColor: 'COLORS.border',
  },
  actionBarInfo: {
    flexDirection: 'row', alignItems: 'center', gap: 6,
    padding: SPACING.sm,
    borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)',
  },
  actionBarInfoText: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, flex: 1 },
  actionBarBtns: { flexDirection: 'row' },
  enterCodeBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, padding: SPACING.sm,
    backgroundColor: 'rgba(108,99,255,0.1)',
    borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.06)',
  },
  enterCodeText: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.primary },
  payBtn: {
    flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center',
    gap: 6, padding: SPACING.sm,
    backgroundColor: COLORS.secondary,
  },
  payBtnText: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: '#fff' },

  // Unlocked banner
  unlockedBar: {
    flexDirection: 'row', alignItems: 'center', gap: 8,
    marginHorizontal: SPACING.base, marginBottom: SPACING.sm,
    padding: SPACING.md, borderRadius: RADIUS.md,
    backgroundColor: 'rgba(78,205,196,0.1)',
    borderWidth: 1, borderColor: 'rgba(78,205,196,0.25)',
  },
  unlockedText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.success, flex: 1 },

  content: { paddingBottom: SPACING['2xl'] },
  section: { marginBottom: SPACING.base },
  sectionHeader: {
    flexDirection: 'row', alignItems: 'center',
    paddingHorizontal: SPACING.base, marginBottom: SPACING.sm, gap: SPACING.sm,
  },
  sectionTitle:     { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base },
  sectionBadge:     { paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: RADIUS.full },
  sectionBadgeText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs },
  empty:    { alignItems: 'center', marginTop: SPACING['4xl'] },
  emptyText:{ fontFamily: FONTS.regular, fontSize: FONT_SIZES.base, color: COLORS.textMuted, marginTop: SPACING.md },
});

export default QuizzesScreen;
