import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING, SHADOWS } from '../constants';

const GRADIENT_SETS = [
  ['#6C63FF', '#4B44CC'],
  ['#FF6584', '#CC3052'],
  ['#4ECDC4', '#2BA5A0'],
  ['#FFE66D', '#E6B800'],
  ['#A8EDEA', '#5C9CCC'],
  ['#FF9A9E', '#CC5A60'],
];

const CategoryCard = ({ category, onPress, index = 0, eligible = false }) => {
  const gradColors = GRADIENT_SETS[index % GRADIENT_SETS.length];
  const isPaid = category.price && category.price > 0;

  return (
    <TouchableOpacity
      onPress={onPress}
      activeOpacity={0.88}
      style={styles.container}
    >
      <LinearGradient
        colors={[gradColors[0] + '22', gradColors[1] + '11']}
        style={styles.card}
      >
        {/* Top accent line */}
        <LinearGradient
          colors={gradColors}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 0 }}
          style={styles.accentLine}
        />

        <View style={styles.content}>
          {/* Icon circle */}
          <LinearGradient
            colors={gradColors}
            style={styles.iconCircle}
          >
            <Ionicons name="book-outline" size={22} color="#fff" />
          </LinearGradient>

          <View style={styles.info}>
            <Text style={styles.title} numberOfLines={1}>{category.name}</Text>
            <Text style={styles.subtitle}>
              {isPaid ? `LKR ${category.price?.toFixed(2)}` : 'Free Access'}
            </Text>
          </View>

          <View style={styles.right}>
            {eligible && (
              <View style={styles.eligibleBadge}>
                <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                <Text style={styles.eligibleText}>Active</Text>
              </View>
            )}
            {isPaid && !eligible && (
              <View style={styles.paidBadge}>
                <Ionicons name="lock-closed" size={12} color={COLORS.gold} />
                <Text style={styles.paidText}>Premium</Text>
              </View>
            )}
            <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} style={{ marginTop: 4 }} />
          </View>
        </View>

        {/* Validity info */}
        {eligible && (
          <View style={styles.validityRow}>
            <Ionicons name="time-outline" size={12} color={COLORS.textMuted} />
            <Text style={styles.validityText}>
              Validity: {category.validityDays} days
            </Text>
          </View>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: {
    marginHorizontal: SPACING.base,
    marginBottom: SPACING.md,
    borderRadius: RADIUS.lg,
    ...SHADOWS.md,
  },
  card: {
    borderRadius: RADIUS.lg,
    borderWidth: 1,
    borderColor: 'rgba(255,255,255,0.08)',
    overflow: 'hidden',
  },
  accentLine: {
    height: 3,
    width: '100%',
  },
  content: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: SPACING.base,
  },
  iconCircle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: SPACING.md,
  },
  info: { flex: 1 },
  title: {
    fontFamily: FONTS.semiBold,
    fontSize: FONT_SIZES.base,
    color: COLORS.textPrimary,
  },
  subtitle: {
    fontFamily: FONTS.regular,
    fontSize: FONT_SIZES.sm,
    color: COLORS.textSecondary,
    marginTop: 2,
  },
  right: {
    alignItems: 'flex-end',
    gap: 4,
  },
  eligibleBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(78,205,196,0.15)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    gap: 3,
  },
  eligibleText: {
    fontFamily: FONTS.medium,
    fontSize: FONT_SIZES.xs,
    color: COLORS.success,
  },
  paidBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: 'rgba(255,215,0,0.12)',
    paddingHorizontal: SPACING.sm,
    paddingVertical: 2,
    borderRadius: RADIUS.full,
    gap: 3,
  },
  paidText: {
    fontFamily: FONTS.medium,
    fontSize: FONT_SIZES.xs,
    color: COLORS.gold,
  },
  validityRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: SPACING.base,
    paddingBottom: SPACING.sm,
    gap: 4,
  },
  validityText: {
    fontFamily: FONTS.regular,
    fontSize: FONT_SIZES.xs,
    color: COLORS.textMuted,
  },
});

export default CategoryCard;
