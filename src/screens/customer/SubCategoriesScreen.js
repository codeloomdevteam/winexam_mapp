import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, StatusBar,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from '../../components/GradientBackground';
import LoadingOverlay from '../../components/LoadingOverlay';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING, SHADOWS } from '../../constants';
import { customerAPI } from '../../services/api';
import { isCategoryEligibleLocally } from '../../utils/storage';

// Subcategory grid card
const SubCategoryCard = ({ subCategory, onPress, index }) => {
  const GRAD_SETS = [
    ['#6C63FF','#4B44CC'],
    ['#FF6584','#CC3052'],
    ['#4ECDC4','#2BA5A0'],
    ['#FFE66D','#E6B800'],
    ['#A78BFA','#7C3AED'],
    ['#34D399','#059669'],
  ];
  const colors = GRAD_SETS[index % GRAD_SETS.length];

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={styles.card}>
      <LinearGradient colors={[colors[0] + '22', colors[1] + '11']} style={styles.cardGrad}>
        <LinearGradient colors={colors} style={styles.cardIcon}>
          <Ionicons name="folder-open" size={22} color="#fff" />
        </LinearGradient>
        <Text style={styles.cardName} numberOfLines={2}>{subCategory.name}</Text>
        <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} />
      </LinearGradient>
    </TouchableOpacity>
  );
};

const SubCategoriesScreen = ({ route, navigation }) => {
  const { category, uuid } = route.params;

  const [subCategories, setSubCategories] = useState([]);
  const [loading,       setLoading]       = useState(true);
  const [eligible,      setEligible]      = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const res    = await customerAPI.getSubcategories(category.id);
      const isElig = await isCategoryEligibleLocally(category.id);
      setSubCategories(res.data || []);
      setEligible(isElig === true);
    } catch (err) {
      console.log('SubCategory load error:', err?.message);
    } finally {
      setLoading(false);
    }
  };

  const isPremium = category.price && category.price > 0;

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content"  />
      <LoadingOverlay visible={loading} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={styles.headerInfo}>
          <Text style={styles.headerTitle} numberOfLines={1}>{category.name}</Text>
          <Text style={styles.headerSub}>
            {subCategories.length} subcategor{subCategories.length !== 1 ? 'ies' : 'y'}
          </Text>
        </View>
        {/* Status badge */}
        {eligible ? (
          <View style={[styles.badge, { backgroundColor: 'rgba(78,205,196,0.15)' }]}>
            <Ionicons name="checkmark-circle" size={13} color={COLORS.success} />
            <Text style={[styles.badgeText, { color: COLORS.success }]}>Unlocked</Text>
          </View>
        ) : isPremium ? (
          <View style={[styles.badge, { backgroundColor: 'rgba(255,215,0,0.12)' }]}>
            <Ionicons name="star" size={13} color={COLORS.gold} />
            <Text style={[styles.badgeText, { color: COLORS.gold }]}>Premium</Text>
          </View>
        ) : (
          <View style={[styles.badge, { backgroundColor: 'rgba(78,205,196,0.12)' }]}>
            <Text style={[styles.badgeText, { color: COLORS.success }]}>Free</Text>
          </View>
        )}
      </View>

      {/* Info bar */}
      <View style={styles.infoBar}>
        <View style={styles.infoItem}>
          <Ionicons name="pricetag" size={13} color={COLORS.primary} />
          <Text style={styles.infoText}>
            {isPremium ? `LKR ${category.price?.toFixed(2)}` : 'Free'}
          </Text>
        </View>
        {isPremium && category.validityDays && (
          <View style={styles.infoItem}>
            <Ionicons name="time" size={13} color={COLORS.warning} />
            <Text style={styles.infoText}>{category.validityDays} days validity</Text>
          </View>
        )}
        <View style={styles.infoItem}>
          <Ionicons name="layers" size={13} color={COLORS.secondary} />
          <Text style={styles.infoText}>{subCategories.length} subcategories</Text>
        </View>
      </View>

      {/* Notice: premium but free quizzes still visible */}
      {isPremium && !eligible && (
        <View style={styles.noticeBar}>
          <Ionicons name="information-circle" size={14} color={COLORS.primary} />
          <Text style={styles.noticeText}>
            Free quizzes inside are always open · Premium quizzes need approval code
          </Text>
        </View>
      )}

      {/* Subcategory grid — always visible */}
      <FlatList
        data={subCategories}
        keyExtractor={item => String(item.id)}
        numColumns={2}
        renderItem={({ item, index }) => (
          <SubCategoryCard
            subCategory={item}
            index={index}
            onPress={() =>
              // Always navigate — subcategories are always accessible
              navigation.navigate('Quizzes', {
                subCategory: item,
                category,
                uuid,
                // pass eligible so QuizzesScreen knows without re-checking
                eligible,
              })
            }
          />
        )}
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Ionicons name="folder-open-outline" size={56} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No Subcategories Yet</Text>
              <Text style={styles.emptyHint}>Check back later</Text>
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
  badge:       { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full },
  badgeText:   { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs },

  // Info bar
  infoBar: {
    flexDirection: 'row', alignItems: 'center',
    marginHorizontal: SPACING.base, marginBottom: SPACING.sm,
    backgroundColor: 'rgba(108,99,255,0.08)',
    borderRadius: RADIUS.md, padding: SPACING.md,
    gap: SPACING.lg,
  },
  infoItem: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  infoText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },

  // Notice bar
  noticeBar: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    marginHorizontal: SPACING.base, marginBottom: SPACING.sm,
    backgroundColor: 'rgba(108,99,255,0.08)',
    borderRadius: RADIUS.md, padding: SPACING.sm,
    borderWidth: 1, borderColor: 'rgba(108,99,255,0.2)',
  },
  noticeText: {
    flex: 1, fontFamily: FONTS.regular,
    fontSize: FONT_SIZES.xs, color: COLORS.primaryLight, lineHeight: 18,
  },

  // Grid
  listContent: { padding: SPACING.sm, paddingBottom: SPACING.xl },
  card: { flex: 1, margin: SPACING.sm, borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.sm },
  cardGrad: {
    padding: SPACING.base, borderRadius: RADIUS.lg,
    borderWidth: 1, borderColor: COLORS.border,
    alignItems: 'center', minHeight: 110,
    justifyContent: 'center', gap: SPACING.sm,
  },
  cardIcon: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  cardName: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, textAlign: 'center' },

  empty:     { alignItems: 'center', marginTop: 60 },
  emptyTitle:{ fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.lg, color: COLORS.textSecondary, marginTop: SPACING.md },
  emptyHint: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textMuted, marginTop: SPACING.sm },
});

export default SubCategoriesScreen;
