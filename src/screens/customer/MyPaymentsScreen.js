import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList,
  TouchableOpacity, StatusBar,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import GradientBackground from '../../components/GradientBackground';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../../constants';
import { getPendingPayments } from '../../utils/storage';

const STATUS_CONFIG = {
  PENDING:  { color: COLORS.warning, icon: 'time',             label: 'PENDING',  bg: COLORS.warningBg  },
  APPROVED: { color: COLORS.success, icon: 'checkmark-circle', label: 'APPROVED', bg: COLORS.successBg  },
  REJECTED: { color: COLORS.error,   icon: 'close-circle',     label: 'REJECTED', bg: COLORS.errorBg    },
};

const MyPaymentsScreen = ({ route, navigation }) => {
  const { uuid } = route.params || {};
  const [payments, setPayments] = useState([]);

  useEffect(() => { load(); }, []);

  const load = async () => {
    const data = await getPendingPayments();
    setPayments([...data].reverse());
  };

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bgPage} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>ගෙවීම් · My Payments</Text>
          <Text style={styles.headerSub}>{payments.length} submission{payments.length !== 1 ? 's' : ''}</Text>
        </View>
      </View>

      <FlatList
        data={payments}
        keyExtractor={(_, i) => String(i)}
        contentContainerStyle={styles.list}
        renderItem={({ item }) => {
          const cfg = STATUS_CONFIG[item.status] || STATUS_CONFIG.PENDING;
          return (
            <View style={styles.card}>
              {/* Status bar on left */}
              <View style={[styles.statusBar, { backgroundColor: cfg.color }]} />

              <View style={styles.cardBody}>
                {/* Top row */}
                <View style={styles.topRow}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.catName} numberOfLines={1}>{item.categoryName}</Text>
                    <View style={styles.refRow}>
                      <Ionicons name="receipt-outline" size={12} color={COLORS.primary} />
                      <Text style={styles.refCode}>{item.referenceCode}</Text>
                    </View>
                    <Text style={styles.date}>
                      {item.submittedAt
                        ? new Date(item.submittedAt).toLocaleString('en-GB', {
                            day: '2-digit', month: 'short', year: 'numeric',
                            hour: '2-digit', minute: '2-digit',
                          })
                        : ''}
                    </Text>
                  </View>
                  <View style={[styles.badge, { backgroundColor: cfg.bg }]}>
                    <Ionicons name={cfg.icon} size={13} color={cfg.color} />
                    <Text style={[styles.badgeText, { color: cfg.color }]}>{cfg.label}</Text>
                  </View>
                </View>

                {/* Status-specific messages and actions */}
                {item.status === 'PENDING' && (
                  <View style={styles.statusMsg}>
                    <Ionicons name="time-outline" size={14} color={COLORS.warning} />
                    <Text style={[styles.statusMsgText, { color: COLORS.warning }]}>
                      Admin review pending · අනුමැතිය බලාපොරොත්තුවෙන්
                    </Text>
                  </View>
                )}

                {item.status === 'APPROVED' && (
                  <View>
                    <View style={styles.statusMsg}>
                      <Ionicons name="mail" size={14} color={COLORS.success} />
                      <Text style={[styles.statusMsgText, { color: COLORS.success }]}>
                        Approval code sent to your email · Approval code email වෙත ලැබී ඇත
                      </Text>
                    </View>
                    {/* Enter code button */}
                    <TouchableOpacity
                      style={styles.actionBtn}
                      onPress={() => navigation.navigate('VerifyCode', {
                        category: {
                          id:           item.categoryId,
                          name:         item.categoryName,
                          validityDays: 30,
                          price:        0,
                        },
                        uuid,
                      })}
                    >
                      <Ionicons name="key" size={15} color={COLORS.primary} />
                      <Text style={styles.actionBtnText}>Enter Approval Code · Code ඇතුළු කරන්න</Text>
                      <Ionicons name="chevron-forward" size={14} color={COLORS.primary} />
                    </TouchableOpacity>
                  </View>
                )}

                {item.status === 'REJECTED' && (
                  <View>
                    <View style={[styles.statusMsg, { backgroundColor: COLORS.errorBg }]}>
                      <Ionicons name="close-circle" size={14} color={COLORS.error} />
                      <Text style={[styles.statusMsgText, { color: COLORS.error }]}>
                        Payment not approved · ගෙවීම අනුමත නොකළේය
                      </Text>
                    </View>
                    {/* Re-submit button */}
                    <TouchableOpacity
                      style={[styles.actionBtn, styles.actionBtnDanger]}
                      onPress={() => navigation.navigate('Payment', {
                        category: {
                          id:           item.categoryId,
                          name:         item.categoryName,
                          validityDays: 30,
                          price:        0,
                        },
                        uuid,
                      })}
                    >
                      <Ionicons name="refresh" size={15} color={COLORS.error} />
                      <Text style={[styles.actionBtnText, { color: COLORS.error }]}>
                        Resubmit Payment · නැවත ගෙවන්න
                      </Text>
                      <Ionicons name="chevron-forward" size={14} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                )}
              </View>
            </View>
          );
        }}
        ListEmptyComponent={
          <View style={styles.empty}>
            <Ionicons name="receipt-outline" size={64} color={COLORS.textLight} />
            <Text style={styles.emptyTitle}>ගෙවීම් නැත · No Payments Yet</Text>
            <Text style={styles.emptyText}>
              Submit a payment for a premium category to see it here
            </Text>
          </View>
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
    backgroundColor: COLORS.bgCard,
    borderBottomWidth: 1, borderBottomColor: COLORS.border,
  },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary },
  headerSub:   { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },

  list: { padding: SPACING.base, paddingBottom: SPACING['2xl'] },

  card: {
    flexDirection: 'row',
    backgroundColor: COLORS.bgCard,
    borderRadius: RADIUS.lg,
    marginBottom: SPACING.sm,
    borderWidth: 1, borderColor: COLORS.border,
    overflow: 'hidden',
    shadowColor: '#000', shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.06, shadowRadius: 3, elevation: 2,
  },
  statusBar: { width: 4 },
  cardBody:  { flex: 1, padding: SPACING.md },

  topRow: { flexDirection: 'row', alignItems: 'flex-start', marginBottom: SPACING.sm },
  catName: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  refRow:  { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 3 },
  refCode: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.primary },
  date:    { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 3 },
  badge:   { flexDirection: 'row', alignItems: 'center', gap: 4, paddingHorizontal: SPACING.sm, paddingVertical: 4, borderRadius: RADIUS.full, marginLeft: SPACING.sm },
  badgeText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs },

  statusMsg: {
    flexDirection: 'row', alignItems: 'flex-start', gap: 6,
    backgroundColor: COLORS.bgSection, padding: SPACING.sm,
    borderRadius: RADIUS.sm, marginBottom: SPACING.sm,
  },
  statusMsgText: { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, lineHeight: 18 },

  actionBtn: {
    flexDirection: 'row', alignItems: 'center', gap: SPACING.sm,
    backgroundColor: COLORS.primaryBg,
    padding: SPACING.sm, borderRadius: RADIUS.md,
    borderWidth: 1, borderColor: COLORS.primaryLight,
  },
  actionBtnDanger: {
    backgroundColor: COLORS.errorBg,
    borderColor: COLORS.errorLight,
  },
  actionBtnText: { flex: 1, fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.primary },

  empty:      { alignItems: 'center', marginTop: 80, paddingHorizontal: SPACING.xl },
  emptyTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.lg, color: COLORS.textSecondary, marginTop: SPACING.md },
  emptyText:  { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textMuted, marginTop: SPACING.sm, textAlign: 'center', lineHeight: 20 },
});

export default MyPaymentsScreen;
