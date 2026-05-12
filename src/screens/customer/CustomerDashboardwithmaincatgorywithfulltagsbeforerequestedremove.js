import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, Animated, RefreshControl, StatusBar, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from '../../components/GradientBackground';
import LoadingOverlay from '../../components/LoadingOverlay';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING, SHADOWS } from '../../constants';
import { customerAPI } from '../../services/api';
import {
  getOrCreateUUID,
  isCategoryEligibleLocally,
  getEligibleCategories,
} from '../../utils/storage';

// ── Info Banner shown once on first visit ─────────────────────
const InfoBanner = ({ visible, onClose }) => {
  const slideAnim = React.useRef(new Animated.Value(300)).current;
  useEffect(() => {
    if (visible) {
      Animated.spring(slideAnim, { toValue: 0, friction: 8, useNativeDriver: true }).start();
    }
  }, [visible]);
  const handleClose = () => {
    Animated.timing(slideAnim, { toValue: 300, duration: 250, useNativeDriver: true })
      .start(() => onClose());
  };
  if (!visible) return null;
  return (
    <Modal transparent animationType="fade" visible={visible}>
      <View style={bannerStyles.overlay}>
        <Animated.View style={[bannerStyles.container, { transform: [{ translateY: slideAnim }] }]}>
          <LinearGradient colors={[COLORS.primary, COLORS.bgSection]} style={bannerStyles.gradient}>
            <View style={bannerStyles.header}>
              <View style={bannerStyles.iconCircle}>
                <Ionicons name="information-circle" size={28} color="#fff" />
              </View>
              <Text style={bannerStyles.title}>Welcome to Win Exam!</Text>
              <TouchableOpacity onPress={handleClose} style={bannerStyles.closeBtn}>
                <Ionicons name="close" size={22} color="rgba(255,255,255,0.7)" />
              </TouchableOpacity>
            </View>
            {[
              { icon: 'checkmark-circle', color: COLORS.success, text: 'Free quizzes — start immediately, no payment needed.' },
              { icon: 'star',             color: COLORS.gold,    text: 'Premium quizzes — require a one-time category payment.' },
              { icon: 'card',             color: COLORS.secondary, text: 'Upload your bank slip and wait for admin approval.' },
              { icon: 'mail',             color: COLORS.primaryLight, text: 'Receive your approval code via email after verification.' },
              { icon: 'key',              color: COLORS.warning, text: 'Enter the code on the category card to unlock all quizzes.' },
            ].map((item, i) => (
              <View key={i} style={bannerStyles.item}>
                <Ionicons name={item.icon} size={17} color={item.color} />
                <Text style={bannerStyles.itemText}>{item.text}</Text>
              </View>
            ))}
            <TouchableOpacity onPress={handleClose} style={bannerStyles.gotItBtn}>
              <Text style={bannerStyles.gotItText}>Got it, Let's Go!</Text>
            </TouchableOpacity>
          </LinearGradient>
        </Animated.View>
      </View>
    </Modal>
  );
};

const bannerStyles = StyleSheet.create({
  overlay:    { flex: 1, backgroundColor: 'rgba(0,0,0,0.7)', justifyContent: 'center', padding: SPACING.lg },
  container:  { borderRadius: RADIUS.xl, overflow: 'hidden' },
  gradient:   { padding: SPACING.lg },
  header:     { flexDirection: 'row', alignItems: 'center', marginBottom: SPACING.lg, gap: SPACING.sm },
  iconCircle: { width: 42, height: 42, borderRadius: 21, backgroundColor: 'rgba(255,255,255,0.15)', alignItems: 'center', justifyContent: 'center' },
  title:      { flex: 1, fontFamily: FONTS.bold, fontSize: FONT_SIZES.lg, color: '#fff' },
  closeBtn:   { padding: SPACING.xs },
  item:       { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  itemText:   { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: 'rgba(255,255,255,0.85)', lineHeight: 20 },
  gotItBtn:   { marginTop: SPACING.md, backgroundColor: 'rgba(255,255,255,0.15)', borderRadius: RADIUS.md, padding: SPACING.md, alignItems: 'center' },
  gotItText:  { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: '#fff' },
});

// ── Category card with all states ─────────────────────────────
const CategoryCard = ({ category, eligible, eligibleInfo, onPress, onPay, onEnterCode, index }) => {
  const isPaid     = category.price && category.price > 0;
  const isExpired  = eligible === 'expired';
  const isActive   = eligible === true;
  const isPending  = eligible === false && isPaid; // paid but not yet unlocked

  // Gradient accent colors per index
  const GRADIENTS = [
    ['#6C63FF','#4B44CC'], ['#FF6584','#CC3052'],
    ['#4ECDC4','#2BA5A0'], ['#FFE66D','#E6B800'],
    ['#A78BFA','#7C3AED'], ['#34D399','#059669'],
  ];
  const grad = GRADIENTS[index % GRADIENTS.length];

  // Format valid until date
  const validUntilStr = eligibleInfo?.validUntil
    ? new Date(eligibleInfo.validUntil).toLocaleDateString('en-GB', {
        day: '2-digit', month: 'short', year: 'numeric',
      })
    : null;

  return (
    <View style={cardStyles.wrapper}>
      {/* Top accent line */}
      <LinearGradient colors={grad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }} style={cardStyles.accentLine} />

      <TouchableOpacity onPress={onPress} activeOpacity={0.88} style={cardStyles.card}>
        {/* Icon + Info */}
        <View style={cardStyles.row}>
          <LinearGradient colors={grad} style={cardStyles.iconCircle}>
            <Ionicons name="book-outline" size={20} color="#fff" />
          </LinearGradient>

          <View style={cardStyles.info}>
            <Text style={cardStyles.name} numberOfLines={1}>{category.name}</Text>

            {/* Status line */}
            {isActive && validUntilStr && (
              <View style={cardStyles.statusRow}>
                <Ionicons name="checkmark-circle" size={13} color={COLORS.success} />
                <Text style={[cardStyles.statusText, { color: COLORS.success }]}>
                  Unlocked · Valid till {validUntilStr}
                </Text>
              </View>
            )}
            {isExpired && (
              <View style={cardStyles.statusRow}>
                <Ionicons name="time" size={13} color={COLORS.error} />
                <Text style={[cardStyles.statusText, { color: COLORS.error }]}>
                  Access expired — payment required
                </Text>
              </View>
            )}
            {!isActive && !isExpired && isPaid && (
              <View style={cardStyles.statusRow}>
                <Ionicons name="lock-closed" size={13} color={COLORS.gold} />
                <Text style={[cardStyles.statusText, { color: COLORS.gold }]}>
                  LKR {category.price?.toFixed(2)} · {category.validityDays} days access
                </Text>
              </View>
            )}
            {!isPaid && (
              <View style={cardStyles.statusRow}>
                <Ionicons name="gift" size={13} color={COLORS.success} />
                <Text style={[cardStyles.statusText, { color: COLORS.success }]}>Free access</Text>
              </View>
            )}
          </View>

          {/* Right badge */}
          <View style={cardStyles.right}>
            {isActive  && <View style={[cardStyles.badge, cardStyles.badgeActive]}><Text style={[cardStyles.badgeText, { color: COLORS.success }]}>ACTIVE</Text></View>}
            {isExpired && <View style={[cardStyles.badge, cardStyles.badgeExpired]}><Text style={[cardStyles.badgeText, { color: COLORS.error }]}>EXPIRED</Text></View>}
            {!isActive && !isExpired && isPaid && <View style={[cardStyles.badge, cardStyles.badgeLocked]}><Ionicons name="lock-closed" size={11} color={COLORS.gold} /><Text style={[cardStyles.badgeText, { color: COLORS.gold }]}>PREMIUM</Text></View>}
            {!isPaid   && <View style={[cardStyles.badge, cardStyles.badgeFree]}><Text style={[cardStyles.badgeText, { color: COLORS.success }]}>FREE</Text></View>}
            <Ionicons name="chevron-forward" size={16} color={COLORS.textMuted} style={{ marginTop: 4 }} />
          </View>
        </View>

        {/* Validity progress bar for active categories */}
        {isActive && eligibleInfo?.validUntil && eligibleInfo?.approvedAt && (
          <View style={cardStyles.progressWrap}>
            <ValidityBar approvedAt={eligibleInfo.approvedAt} validUntil={eligibleInfo.validUntil} />
          </View>
        )}
      </TouchableOpacity>

      {/* Action buttons below card */}
      {isPaid && isActive && (
        <TouchableOpacity style={cardStyles.actionBtnActive} onPress={onPress}>
          <Ionicons name="play-circle" size={16} color={COLORS.success} />
          <Text style={[cardStyles.actionBtnText, { color: COLORS.success }]}>Browse Quizzes</Text>
        </TouchableOpacity>
      )}

      {isPaid && !isActive && !isExpired && (
        <View style={cardStyles.actionRow}>
          {/* Enter code if they already paid */}
          <TouchableOpacity style={[cardStyles.actionBtnHalf, cardStyles.codeBtn]} onPress={onEnterCode}>
            <Ionicons name="key" size={14} color={COLORS.primary} />
            <Text style={[cardStyles.actionBtnText, { color: COLORS.primary }]}>Enter Code</Text>
          </TouchableOpacity>
          {/* Pay button */}
          <TouchableOpacity style={[cardStyles.actionBtnHalf, cardStyles.payBtn]} onPress={onPay}>
            <Ionicons name="card" size={14} color="#fff" />
            <Text style={[cardStyles.actionBtnText, { color: '#fff' }]}>Pay & Unlock</Text>
          </TouchableOpacity>
        </View>
      )}

      {(isPaid && isExpired) && (
        <TouchableOpacity style={[cardStyles.actionBtnFull, cardStyles.payBtn]} onPress={onPay}>
          <Ionicons name="card" size={14} color="#fff" />
          <Text style={[cardStyles.actionBtnText, { color: '#fff' }]}>Renew Payment</Text>
        </TouchableOpacity>
      )}
    </View>
  );
};

// Validity progress bar
const ValidityBar = ({ approvedAt, validUntil }) => {
  const start = new Date(approvedAt).getTime();
  const end   = new Date(validUntil).getTime();
  const now   = Date.now();
  const total = end - start;
  const used  = now - start;
  const pct   = Math.max(0, Math.min(1, 1 - used / total));
  const color = pct > 0.5 ? COLORS.success : pct > 0.25 ? COLORS.warning : COLORS.error;
  const daysLeft = Math.max(0, Math.ceil((end - now) / 86400000));
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: SPACING.sm }}>
      <View style={{ flex: 1, height: 4, backgroundColor: 'rgba(255,255,255,0.1)', borderRadius: 2, overflow: 'hidden' }}>
        <View style={{ width: `${pct * 100}%`, height: '100%', backgroundColor: color, borderRadius: 2 }} />
      </View>
      <Text style={{ fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, color, width: 55, textAlign: 'right' }}>
        {daysLeft}d left
      </Text>
    </View>
  );
};

const cardStyles = StyleSheet.create({
  wrapper:     { marginHorizontal: SPACING.base, marginBottom: SPACING.md, borderRadius: RADIUS.lg, overflow: 'hidden', backgroundColor: COLORS.bgCard, borderWidth: 1, borderColor: 'COLORS.border', ...SHADOWS.md },
  accentLine:  { height: 3 },
  card:        { padding: SPACING.base },
  row:         { flexDirection: 'row', alignItems: 'center', gap: SPACING.md },
  iconCircle:  { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  info:        { flex: 1 },
  name:        { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  statusRow:   { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  statusText:  { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  right:       { alignItems: 'flex-end', gap: 4 },
  badge:       { flexDirection: 'row', alignItems: 'center', gap: 3, paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  badgeText:   { fontFamily: FONTS.bold, fontSize: 10, letterSpacing: 0.5 },
  badgeActive: { backgroundColor: 'rgba(78,205,196,0.15)' },
  badgeExpired:{ backgroundColor: 'rgba(255,71,87,0.15)' },
  badgeLocked: { backgroundColor: 'rgba(255,215,0,0.12)' },
  badgeFree:   { backgroundColor: 'rgba(78,205,196,0.12)' },
  progressWrap:{ marginTop: SPACING.sm },
  // Action buttons
  actionRow:      { flexDirection: 'row', borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  actionBtnHalf:  { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: SPACING.sm },
  actionBtnFull:  { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: SPACING.sm, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.06)' },
  actionBtnActive:{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, padding: SPACING.sm, borderTopWidth: 1, borderTopColor: 'rgba(78,205,196,0.2)', backgroundColor: 'rgba(78,205,196,0.06)' },
  actionBtnText:  { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm },
  codeBtn: { borderRightWidth: 1, borderRightColor: 'rgba(255,255,255,0.06)', backgroundColor: 'rgba(108,99,255,0.08)' },
  payBtn:  { backgroundColor: COLORS.secondary },
});

// ── Main Screen ───────────────────────────────────────────────
const CustomerDashboard = ({ navigation }) => {
  const [categories,  setCategories]  = useState([]);
  const [loading,     setLoading]     = useState(true);
  const [refreshing,  setRefreshing]  = useState(false);
  const [uuid,        setUuid]        = useState(null);
  const [showBanner,  setShowBanner]  = useState(true);
  // eligibleMap: categoryId → true | false | 'expired'
  const [eligibleMap,  setEligibleMap]  = useState({});
  // eligibleInfo: categoryId → { validUntil, approvedAt }
  const [eligibleInfo, setEligibleInfo] = useState({});

  useEffect(() => { init(); }, []);

  const init = async () => {
    const id = await getOrCreateUUID();
    setUuid(id);
    await loadCategories(id);
  };

  const loadCategories = async (id) => {
    try {
      const res  = await customerAPI.getCategories();
      const cats = res.data || [];

      // Load all eligible categories from local storage
      const allElig = await getEligibleCategories();
      const eligMap  = {};
      const infoMap  = {};

      for (const cat of cats) {
        const catId  = cat.id;
        const record = allElig[catId];

        if (!record) {
          eligMap[catId]  = false;
        } else {
          const validUntil = new Date(record.validUntil);
          const now        = new Date();
          if (validUntil > now) {
            eligMap[catId]  = true;
            infoMap[catId]  = record;
          } else {
            eligMap[catId]  = 'expired';
            infoMap[catId]  = record;
          }
        }
      }

      setEligibleMap(eligMap);
      setEligibleInfo(infoMap);
      setCategories(cats);
    } catch (err) {
      console.log('Load categories error:', err?.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => {
    setRefreshing(true);
    loadCategories(uuid);
  }, [uuid]);

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content"  />
      <LoadingOverlay visible={loading} text="Loading categories..." />
      <InfoBanner visible={showBanner} onClose={() => setShowBanner(false)} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Quiz Categories</Text>
          <Text style={styles.headerSub}>Select a category to start</Text>
        </View>
        <View style={{ flexDirection: 'row', gap: SPACING.sm }}>
          <TouchableOpacity
            onPress={() => navigation.navigate('QuestionSearch', { uuid })}
            style={styles.headerRight}
          >
            <Ionicons name="search" size={22} color={COLORS.primary} />
          </TouchableOpacity>
          <TouchableOpacity
            onPress={() => navigation.navigate('MyPayments', { uuid })}
            style={styles.headerRight}
          >
            <Ionicons name="receipt-outline" size={22} color={COLORS.textSecondary} />
          </TouchableOpacity>
        </View>
      </View>

      {/* Legend row */}
      <View style={styles.legend}>
        {[
          { color: COLORS.success, label: 'Active' },
          { color: COLORS.gold,    label: 'Premium' },
          { color: COLORS.primary, label: 'Free' },
        ].map((l) => (
          <View key={l.label} style={styles.legendItem}>
            <View style={[styles.legendDot, { backgroundColor: l.color }]} />
            <Text style={styles.legendText}>{l.label}</Text>
          </View>
        ))}
        <TouchableOpacity
          onPress={() => loadCategories(uuid)}
          style={styles.refreshBtn}
        >
          <Ionicons name="refresh" size={14} color={COLORS.textMuted} />
          <Text style={styles.legendText}>Refresh</Text>
        </TouchableOpacity>
      </View>

      {/* Categories List */}
      <FlatList
        data={categories}
        keyExtractor={(item) => String(item.id)}
        renderItem={({ item, index }) => (
          <CategoryCard
            category={item}
            eligible={eligibleMap[item.id]}
            eligibleInfo={eligibleInfo[item.id]}
            index={index}
            onPress={() =>
              navigation.navigate('SubCategories', {
                category: item,
                uuid,
                eligible: eligibleMap[item.id] === true,
              })
            }
            onPay={() => navigation.navigate('Payment', { category: item, uuid })}
            onEnterCode={() =>
              navigation.navigate('VerifyCode', {
                category:   item,
                uuid,
                onSuccess: () => loadCategories(uuid),
              })
            }
          />
        )}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={onRefresh}
            tintColor={COLORS.primary}
          />
        }
        contentContainerStyle={styles.listContent}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Ionicons name="folder-open-outline" size={60} color={COLORS.textMuted} />
              <Text style={styles.emptyText}>No categories yet</Text>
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
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary },
  headerSub:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  headerRight: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  legend:      { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.base, marginBottom: SPACING.sm, gap: SPACING.md },
  legendItem:  { flexDirection: 'row', alignItems: 'center', gap: 4 },
  legendDot:   { width: 8, height: 8, borderRadius: 4 },
  legendText:  { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  refreshBtn:  { flexDirection: 'row', alignItems: 'center', gap: 4, marginLeft: 'auto' },
  listContent: { paddingTop: SPACING.sm, paddingBottom: SPACING.xl },
  empty:       { alignItems: 'center', marginTop: 60 },
  emptyText:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.base, color: COLORS.textMuted, marginTop: SPACING.md },
});

export default CustomerDashboard;
