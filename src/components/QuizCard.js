import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING, SHADOWS } from '../constants';

const checkFree = (q) => q.isFree === true || q.free === true;

const QuizCard = ({ quiz, onPress }) => {
  const isFree   = checkFree(quiz);
  const isLocked = !isFree && (quiz.locked === true);

  return (
    <TouchableOpacity onPress={onPress} activeOpacity={0.85} style={styles.container}>
      <View style={[styles.card, isLocked && styles.lockedCard]}>
        {/* Left accent bar */}
        <View style={[styles.bar, { backgroundColor: isFree ? COLORS.success : COLORS.primary }]} />

        <View style={styles.content}>
          <View style={styles.row}>
            <Text style={[styles.title, isLocked && styles.titleLocked]} numberOfLines={2}>
              {quiz.title}
            </Text>
            {isLocked
              ? <Ionicons name="lock-closed" size={18} color={COLORS.gold} />
              : <Ionicons name="play-circle"  size={20} color={isFree ? COLORS.success : COLORS.primary} />
            }
          </View>

          {quiz.description
            ? <Text style={styles.desc} numberOfLines={1}>{quiz.description}</Text>
            : null
          }

          <View style={styles.footer}>
            {isFree ? (
              <View style={[styles.chip, { backgroundColor: COLORS.successLight }]}>
                <Text style={[styles.chipText, { color: COLORS.success }]}>නොමිලේ · FREE</Text>
              </View>
            ) : (
              <View style={[styles.chip, { backgroundColor: COLORS.goldBg }]}>
                <Ionicons name="star" size={10} color={COLORS.gold} />
                <Text style={[styles.chipText, { color: COLORS.gold }]}>PREMIUM</Text>
              </View>
            )}
            {quiz.timeLimit
              ? (
                <View style={styles.meta}>
                  <Ionicons name="time-outline" size={12} color={COLORS.textMuted} />
                  <Text style={styles.metaText}>{Math.floor(quiz.timeLimit / 60)} min</Text>
                </View>
              ) : null
            }
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
};

const styles = StyleSheet.create({
  container: { marginHorizontal: SPACING.base, marginBottom: SPACING.sm, borderRadius: RADIUS.md, ...SHADOWS.sm },
  card:       { flexDirection: 'row', backgroundColor: COLORS.white, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden' },
  lockedCard: { opacity: 0.7 },
  bar:        { width: 4 },
  content:    { flex: 1, padding: SPACING.md },
  row:        { flexDirection: 'row', alignItems: 'flex-start', justifyContent: 'space-between', gap: SPACING.sm },
  title:      { flex: 1, fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  titleLocked:{ color: COLORS.textMuted },
  desc:       { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: 3 },
  footer:     { flexDirection: 'row', alignItems: 'center', marginTop: SPACING.sm, gap: SPACING.sm },
  chip:       { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  chipText:   { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs, letterSpacing: 0.5 },
  meta:       { flexDirection: 'row', alignItems: 'center', gap: 3 },
  metaText:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
});

export default QuizCard;
