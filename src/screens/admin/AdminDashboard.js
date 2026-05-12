import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, ScrollView, TouchableOpacity,
  RefreshControl, StatusBar, Alert,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from '../../components/GradientBackground';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING, SHADOWS } from '../../constants';
import { adminAPI } from '../../services/api';
import { clearAdminToken } from '../../utils/storage';

const StatCard = ({ icon, label, value, color, onPress }) => (
  <TouchableOpacity onPress={onPress} activeOpacity={onPress ? 0.8 : 1} style={styles.statCard}>
    <LinearGradient colors={[color + '33', color + '11']} style={styles.statGrad}>
      <View style={[styles.statIcon, { backgroundColor: color + '33' }]}>
        <Ionicons name={icon} size={22} color={color} />
      </View>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
      <Text style={styles.statLabel}>{label}</Text>
    </LinearGradient>
  </TouchableOpacity>
);

const AdminDashboard = ({ navigation }) => {
  const [stats, setStats] = useState({ pending: 0, categories: 0, quizzes: 0 });
  const [pendingPayments, setPendingPayments] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    load();
  }, []);

  const load = async () => {
    try {
      const [paymentsRes, categoriesRes, quizzesRes] = await Promise.all([
        adminAPI.getPendingPayments(),
        adminAPI.getCategories(),
        adminAPI.getQuizzes(),
      ]);
      const pending = paymentsRes.data || [];
      setPendingPayments(pending.slice(0, 5));
      setStats({
        pending: pending.length,
        categories: (categoriesRes.data || []).length,
        quizzes: (quizzesRes.data || []).length,
      });
    } catch (err) {
      console.log('Admin load error:', err?.message);
    } finally {
      setRefreshing(false);
    }
  };

  const onRefresh = useCallback(() => { setRefreshing(true); load(); }, []);

  const handleLogout = () => {
    Alert.alert('Logout', 'Are you sure you want to logout?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Logout',
        style: 'destructive',
        onPress: async () => {
          await clearAdminToken();
          navigation.replace('Welcome');
        },
      },
    ]);
  };

  const navItems = [
    { icon: 'layers',       label: 'Categories', screen: 'AdminCategories', color: COLORS.primary   },
    { icon: 'document-text',label: 'Quizzes',    screen: 'AdminQuizzes',    color: COLORS.secondary },
    { icon: 'card',         label: 'Payments',   screen: 'AdminPayments',   color: COLORS.warning   },
    { icon: 'settings',     label: 'Settings',   screen: 'AdminSettings',   color: COLORS.success   },
    { icon: 'shield',       label: 'Security',   screen: 'AdminSecurity',   color: '#8B5CF6'        },
  ];

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content"  />

      {/* Header */}
      <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.header}>
        <View style={styles.headerContent}>
          <View>
            <Text style={styles.headerGreet}>Admin Panel</Text>
            <Text style={styles.headerSub}>WinExam Dashboard</Text>
          </View>
          <TouchableOpacity onPress={handleLogout} style={styles.logoutBtn}>
            <Ionicons name="log-out-outline" size={22} color="rgba(255,255,255,0.8)" />
          </TouchableOpacity>
        </View>
      </LinearGradient>

      <ScrollView
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        contentContainerStyle={styles.scroll}
      >
        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard
            icon="time" label="Pending" value={stats.pending}
            color={COLORS.warning} onPress={() => navigation.navigate('AdminPayments')}
          />
          <StatCard icon="layers" label="Categories" value={stats.categories} color={COLORS.primary} />
          <StatCard icon="document-text" label="Quizzes" value={stats.quizzes} color={COLORS.success} />
        </View>

        {/* Navigation grid */}
        <Text style={styles.sectionTitle}>Management</Text>
        <View style={styles.navGrid}>
          {navItems.map((item) => (
            <TouchableOpacity
              key={item.screen}
              style={styles.navCard}
              onPress={() => navigation.navigate(item.screen)}
              activeOpacity={0.85}
            >
              <LinearGradient colors={[item.color + '33', item.color + '11']} style={styles.navCardGrad}>
                <View style={[styles.navIcon, { backgroundColor: item.color + '33' }]}>
                  <Ionicons name={item.icon} size={26} color={item.color} />
                </View>
                <Text style={styles.navLabel}>{item.label}</Text>
                {item.screen === 'AdminPayments' && stats.pending > 0 && (
                  <View style={styles.badge}>
                    <Text style={styles.badgeText}>{stats.pending}</Text>
                  </View>
                )}
              </LinearGradient>
            </TouchableOpacity>
          ))}
        </View>

        {/* Recent Payments */}
        {pendingPayments.length > 0 && (
          <>
            <View style={styles.sectionRow}>
              <Text style={styles.sectionTitle}>Pending Payments</Text>
              <TouchableOpacity onPress={() => navigation.navigate('AdminPayments')}>
                <Text style={styles.seeAll}>See All</Text>
              </TouchableOpacity>
            </View>
            {pendingPayments.map((p) => (
              <TouchableOpacity
                key={p.id}
                style={styles.paymentItem}
                onPress={() => navigation.navigate('AdminPayments')}
              >
                <View style={styles.paymentAvatar}>
                  <Text style={styles.paymentAvatarText}>{p.name?.[0]?.toUpperCase() || 'U'}</Text>
                </View>
                <View style={styles.paymentInfo}>
                  <Text style={styles.paymentName}>{p.name}</Text>
                  <Text style={styles.paymentRef}>Ref: {p.referenceCode}</Text>
                </View>
                <View style={styles.pendingBadge}>
                  <Text style={styles.pendingBadgeText}>PENDING</Text>
                </View>
              </TouchableOpacity>
            ))}
          </>
        )}
      </ScrollView>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  header: { paddingTop: 52, paddingBottom: SPACING.lg },
  headerContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.base,
  },
  headerGreet: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: '#fff' },
  headerSub: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: 'rgba(255,255,255,0.7)' },
  logoutBtn: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: 'rgba(255,255,255,0.15)',
    alignItems: 'center', justifyContent: 'center',
  },
  scroll: { padding: SPACING.base, paddingBottom: SPACING['2xl'] },
  statsRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.lg },
  statCard: { flex: 1, borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.sm },
  statGrad: {
    padding: SPACING.md, borderRadius: RADIUS.lg, alignItems: 'center',
    borderWidth: 1, borderColor: COLORS.border,
  },
  statIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
  statValue: { fontFamily: FONTS.extraBold, fontSize: FONT_SIZES['2xl'] },
  statLabel: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 2 },
  sectionTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary, marginBottom: SPACING.sm },
  sectionRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: SPACING.sm },
  seeAll: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.primary },
  navGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: SPACING.sm, marginBottom: SPACING.lg },
  navCard: { width: '47%', borderRadius: RADIUS.lg, overflow: 'hidden', ...SHADOWS.sm },
  navCardGrad: {
    padding: SPACING.base, borderRadius: RADIUS.lg, alignItems: 'center',
    minHeight: 100, justifyContent: 'center',
    borderWidth: 1, borderColor: COLORS.border,
    position: 'relative',
  },
  navIcon: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center', marginBottom: SPACING.sm },
  navLabel: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  badge: {
    position: 'absolute', top: 8, right: 8,
    backgroundColor: COLORS.error, width: 20, height: 20,
    borderRadius: 10, alignItems: 'center', justifyContent: 'center',
  },
  badgeText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs, color: '#fff' },
  paymentItem: {
    flexDirection: 'row', alignItems: 'center',
    backgroundColor: COLORS.bgCard, borderRadius: RADIUS.md,
    padding: SPACING.md, marginBottom: SPACING.sm,
    borderWidth: 1, borderColor: COLORS.border,
    gap: SPACING.sm,
  },
  paymentAvatar: {
    width: 40, height: 40, borderRadius: 20,
    backgroundColor: COLORS.primary + '44',
    alignItems: 'center', justifyContent: 'center',
  },
  paymentAvatarText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.base, color: COLORS.primary },
  paymentInfo: { flex: 1 },
  paymentName: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  paymentRef: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  pendingBadge: {
    backgroundColor: COLORS.warning + '22', paddingHorizontal: SPACING.sm,
    paddingVertical: 3, borderRadius: RADIUS.full,
  },
  pendingBadgeText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs, color: COLORS.warning },
});

export default AdminDashboard;
