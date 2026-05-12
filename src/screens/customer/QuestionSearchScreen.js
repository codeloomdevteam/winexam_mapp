import React, { useState, useCallback, useRef } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  TextInput, StatusBar, ActivityIndicator, Keyboard,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING, SHADOWS } from '../../constants';
import { customerAPI } from '../../services/api';
import { isCategoryEligibleLocally } from '../../utils/storage';

// ── Single result card ────────────────────────────────────────
const ResultCard = ({ item, onPress }) => {
  const isFree = item.quizFree === true;
  const statusColor = isFree ? COLORS.success : COLORS.gold;

  return (
    <TouchableOpacity style={styles.resultCard} onPress={onPress} activeOpacity={0.85}>
      {/* Left accent */}
      <View style={[styles.resultAccent, { backgroundColor: statusColor }]} />

      <View style={styles.resultBody}>
        {/* Question text */}
        <Text style={styles.resultQ} numberOfLines={3}>{item.text}</Text>

        {/* Options preview */}
        <View style={styles.optionsPreview}>
          {(item.options || []).slice(0, 2).map((opt, i) => (
            <View key={i} style={styles.optChip}>
              <Text style={styles.optChipLetter}>{['A','B','C','D'][i]}.</Text>
              <Text style={styles.optChipText} numberOfLines={1}>{opt}</Text>
            </View>
          ))}
          {(item.options || []).length > 2 && (
            <Text style={styles.moreOpts}>+{(item.options.length - 2)} more options...</Text>
          )}
        </View>

        {/* Quiz / category info */}
        <View style={styles.resultMeta}>
          <View style={styles.metaPath}>
            <Ionicons name="layers" size={11} color={COLORS.textMuted} />
            <Text style={styles.metaPathText} numberOfLines={1}>
              {item.categoryName}
              {item.subCategoryName ? ` › ${item.subCategoryName}` : ''}
            </Text>
          </View>
          <View style={styles.metaRight}>
            <View style={[styles.metaBadge, { backgroundColor: statusColor + '18' }]}>
              <Text style={[styles.metaBadgeText, { color: statusColor }]}>
                {isFree ? 'FREE' : 'PREMIUM'}
              </Text>
            </View>
            <Text style={styles.quizName} numberOfLines={1}>{item.quizTitle}</Text>
          </View>
        </View>
      </View>

      <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} style={styles.chevron} />
    </TouchableOpacity>
  );
};

// ── Main Screen ───────────────────────────────────────────────
const QuestionSearchScreen = ({ navigation, route }) => {
  const { uuid } = route.params || {};

  const [query,    setQuery]    = useState('');
  const [results,  setResults]  = useState([]);
  const [loading,  setLoading]  = useState(false);
  const [searched, setSearched] = useState(false);
  const inputRef = useRef(null);

  const doSearch = useCallback(async (text) => {
    const q = (text || query).trim();
    if (!q || q.length < 2) return;
    Keyboard.dismiss();
    setLoading(true);
    setSearched(true);
    try {
      const res = await customerAPI.searchQuestions(q);
      setResults(res.data || []);
    } catch (err) {
      console.log('Search error:', err?.message);
      setResults([]);
    } finally {
      setLoading(false);
    }
  }, [query]);

  const handleResultPress = async (item) => {
    const eligible = await isCategoryEligibleLocally(item.categoryId);
    const isFree   = item.quizFree === true;

    if (!isFree && !eligible) {
      // Not paid — go to payment for that category
      navigation.navigate('Payment', {
        category: {
          id:           item.categoryId,
          name:         item.categoryName,
          price:        item.categoryPrice,
          validityDays: item.validityDays,
        },
        uuid,
      });
    } else {
      // Free or already paid — go to the quiz
      navigation.navigate('QuizPlay', {
        quiz: {
          id:        item.quizId,
          title:     item.quizTitle,
          timeLimit: item.quizTimeLimit,
          isFree:    item.quizFree,
        },
        uuid,
      });
    }
  };

  const clear = () => { setQuery(''); setResults([]); setSearched(false); inputRef.current?.focus(); };

  return (
    <View style={styles.page}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bgPage} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>ප්‍රශ්න සොයන්න · Search</Text>
          <Text style={styles.headerSub}>Questions & Quizzes</Text>
        </View>
      </View>

      {/* Search bar */}
      <View style={styles.searchWrap}>
        <View style={styles.searchBar}>
          <Ionicons name="search" size={20} color={COLORS.textMuted} />
          <TextInput
            ref={inputRef}
            style={styles.searchInput}
            value={query}
            onChangeText={setQuery}
            placeholder="ප්‍රශ්නයක් සොයන්න · Search a question..."
            placeholderTextColor={COLORS.textMuted}
            returnKeyType="search"
            onSubmitEditing={() => doSearch()}
            autoFocus
          />
          {query.length > 0 && (
            <TouchableOpacity onPress={clear} style={styles.clearBtn}>
              <Ionicons name="close-circle" size={18} color={COLORS.textMuted} />
            </TouchableOpacity>
          )}
        </View>
        <TouchableOpacity
          style={[styles.searchBtn, !query.trim() && styles.searchBtnDisabled]}
          onPress={() => doSearch()}
          disabled={!query.trim()}
        >
          <Text style={styles.searchBtnText}>සොයන්න</Text>
        </TouchableOpacity>
      </View>

      {/* Hint chips */}
      {!searched && (
        <View style={styles.hintWrap}>
          <Text style={styles.hintLabel}>උදාහරණ · Try searching:</Text>
          <View style={styles.hintChips}>
            {['mathematics','science','grammar','history','biology'].map(h => (
              <TouchableOpacity key={h} style={styles.hintChip} onPress={() => { setQuery(h); doSearch(h); }}>
                <Text style={styles.hintChipText}>{h}</Text>
              </TouchableOpacity>
            ))}
          </View>
          {/* Info box */}
          <View style={styles.infoBox}>
            <Ionicons name="information-circle" size={16} color={COLORS.primary} />
            <View style={{ flex: 1 }}>
              <Text style={styles.infoText}>
                ඕනෑම ප්‍රශ්නයක් සොයා, quiz එකට යොමු වන්න.
              </Text>
              <Text style={styles.infoTextEn}>
                Search any question to find which quiz it belongs to and start it directly.
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Loading */}
      {loading && (
        <View style={styles.loadingWrap}>
          <ActivityIndicator size="large" color={COLORS.primary} />
          <Text style={styles.loadingText}>සොයමින්... · Searching...</Text>
        </View>
      )}

      {/* Results */}
      {!loading && searched && (
        <View style={styles.resultsHeader}>
          <Text style={styles.resultsCount}>
            {results.length > 0
              ? `${results.length} ප්‍රතිඵල · results found`
              : 'ප්‍රතිඵල නැත · No results found'}
          </Text>
          {results.length > 0 && (
            <Text style={styles.resultsHint}>Tap a question to go to its quiz</Text>
          )}
        </View>
      )}

      <FlatList
        data={results}
        keyExtractor={(item, i) => `${item.id || i}`}
        renderItem={({ item }) => (
          <ResultCard item={item} onPress={() => handleResultPress(item)} />
        )}
        contentContainerStyle={styles.list}
        keyboardShouldPersistTaps="handled"
        ListEmptyComponent={
          !loading && searched && results.length === 0 ? (
            <View style={styles.empty}>
              <Ionicons name="search" size={52} color={COLORS.textLight} />
              <Text style={styles.emptyTitle}>ප්‍රතිඵල නොමැත</Text>
              <Text style={styles.emptyText}>No questions found for "{query}"</Text>
              <Text style={styles.emptySub}>Try a different keyword or topic</Text>
            </View>
          ) : null
        }
      />
    </View>
  );
};

const styles = StyleSheet.create({
  page:   { flex: 1, backgroundColor: COLORS.bgPage },
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 52, paddingHorizontal: SPACING.base, paddingBottom: SPACING.sm, gap: SPACING.sm, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  backBtn:{ width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.lg, color: COLORS.textPrimary },
  headerSub:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },

  // Search bar
  searchWrap: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.base, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  searchBar:  { flex: 1, flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.bgInput, borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.border, paddingHorizontal: SPACING.md, gap: SPACING.sm },
  searchInput:{ flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.base, color: COLORS.textPrimary, paddingVertical: SPACING.md },
  clearBtn:   { padding: 4 },
  searchBtn:  { backgroundColor: COLORS.primary, borderRadius: RADIUS.md, paddingHorizontal: SPACING.md, paddingVertical: SPACING.md },
  searchBtnDisabled: { backgroundColor: COLORS.textLight },
  searchBtnText: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: '#fff' },

  // Hints
  hintWrap:  { padding: SPACING.base },
  hintLabel: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textMuted, marginBottom: SPACING.sm },
  hintChips: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.base },
  hintChip:  { backgroundColor: COLORS.white, borderRadius: RADIUS.full, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderWidth: 1, borderColor: COLORS.border },
  hintChipText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.primary },
  infoBox:   { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, backgroundColor: COLORS.primaryBg, padding: SPACING.md, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.primaryLight + '60' },
  infoText:  { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.primary, lineHeight: 20 },
  infoTextEn:{ fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, lineHeight: 18, marginTop: 3 },

  // Loading
  loadingWrap: { alignItems: 'center', marginTop: 60, gap: SPACING.md },
  loadingText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.base, color: COLORS.textSecondary },

  // Results header
  resultsHeader: { paddingHorizontal: SPACING.base, paddingVertical: SPACING.sm, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' },
  resultsCount:  { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  resultsHint:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },

  // Result card
  list:       { padding: SPACING.base, paddingTop: 0, paddingBottom: SPACING['2xl'] },
  resultCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.white, borderRadius: RADIUS.lg, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border, overflow: 'hidden', ...SHADOWS.sm },
  resultAccent: { width: 4, alignSelf: 'stretch' },
  resultBody: { flex: 1, padding: SPACING.md },
  resultQ:    { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary, lineHeight: 22, marginBottom: SPACING.sm },
  optionsPreview: { marginBottom: SPACING.sm, gap: 4 },
  optChip:    { flexDirection: 'row', alignItems: 'center', gap: 5 },
  optChipLetter: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs, color: COLORS.primary, width: 16 },
  optChipText:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, flex: 1 },
  moreOpts:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, fontStyle: 'italic' },
  resultMeta: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: SPACING.sm },
  metaPath:   { flexDirection: 'row', alignItems: 'center', gap: 4, flex: 1 },
  metaPathText:  { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  metaRight:  { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
  metaBadge:  { paddingHorizontal: SPACING.sm, paddingVertical: 2, borderRadius: RADIUS.full },
  metaBadgeText: { fontFamily: FONTS.bold, fontSize: 9, letterSpacing: 0.5 },
  quizName:   { fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, maxWidth: 100 },
  chevron:    { marginRight: SPACING.sm },

  // Empty
  empty:      { alignItems: 'center', marginTop: 60, paddingHorizontal: SPACING.xl },
  emptyTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.lg, color: COLORS.textSecondary, marginTop: SPACING.md },
  emptyText:  { fontFamily: FONTS.regular, fontSize: FONT_SIZES.base, color: COLORS.textMuted, marginTop: SPACING.sm, textAlign: 'center' },
  emptySub:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textLight, marginTop: 4 },
});

export default QuestionSearchScreen;
