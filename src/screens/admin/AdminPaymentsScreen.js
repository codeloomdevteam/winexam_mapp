import React, { useState, useEffect, useCallback } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, Alert, StatusBar, Image, RefreshControl, Linking,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GradientBackground from '../../components/GradientBackground';
import AppButton from '../../components/AppButton';
import LoadingOverlay from '../../components/LoadingOverlay';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING, API_BASE_URL } from '../../constants';
import { adminAPI } from '../../services/api';

const AdminPaymentsScreen = ({ navigation }) => {
  const [payments, setPayments] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [detailModal, setDetailModal] = useState(false);
  const [approving, setApproving] = useState(false);
  const [rejecting, setRejecting] = useState(false);
  const [rejectReason, setRejectReason] = useState('');
  const [showRejectInput, setShowRejectInput] = useState(false);

  useEffect(() => { load(); }, []);

  const load = async () => {
    try {
      const res = await adminAPI.getPendingPayments();
      setPayments(res.data || []);
    } catch (err) {
      console.log('Payments load error:', err?.message);
    } finally { setLoading(false); setRefreshing(false); }
  };

  const onRefresh = useCallback(() => { setRefreshing(true); load(); }, []);

  const openDetail = (payment) => {
    setSelectedPayment(payment);
    setShowRejectInput(false);
    setRejectReason('');
    setDetailModal(true);
  };

  const handleApprove = async () => {
    Alert.alert(
      'Approve Payment',
      `Approve payment from ${selectedPayment.name}?\n\nAn approval code will be generated and emailed to ${selectedPayment.email}.`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Approve',
          onPress: async () => {
            setApproving(true);
            try {
              await adminAPI.approvePayment(selectedPayment.id);
              setDetailModal(false);
              load();
              Alert.alert('✅ Approved!', `Approval code sent to ${selectedPayment.email}`);
            } catch (err) {
              Alert.alert('Error', err?.response?.data?.message || 'Failed to approve payment.');
            } finally { setApproving(false); }
          },
        },
      ]
    );
  };

  const handleReject = async () => {
    Alert.alert(
      'Reject Payment',
      `Reject payment from ${selectedPayment.name}?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Reject',
          style: 'destructive',
          onPress: async () => {
            setRejecting(true);
            try {
              await adminAPI.rejectPayment(selectedPayment.id, rejectReason || 'Payment rejected');
              setDetailModal(false);
              load();
              Alert.alert('Rejected', 'Payment has been rejected and customer notified.');
            } catch (err) {
              Alert.alert('Error', 'Failed to reject payment.');
            } finally { setRejecting(false); }
          },
        },
      ]
    );
  };

  const getSlipUrl = (slipPath) => {
    if (!slipPath) return null;
    if (slipPath.startsWith('http')) return slipPath;
    return `${API_BASE_URL.replace('/api', '')}/${slipPath}`;
  };

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content"  />
      <LoadingOverlay visible={loading} />

      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View>
          <Text style={styles.headerTitle}>Pending Payments</Text>
          <Text style={styles.headerSub}>{payments.length} awaiting review</Text>
        </View>
      </View>

      <FlatList
        data={payments}
        keyExtractor={(item) => String(item.id)}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} tintColor={COLORS.primary} />}
        renderItem={({ item }) => (
          <TouchableOpacity style={styles.paymentCard} onPress={() => openDetail(item)} activeOpacity={0.85}>
            <View style={styles.paymentAvatar}>
              <Text style={styles.paymentAvatarText}>{item.name?.[0]?.toUpperCase() || 'U'}</Text>
            </View>
            <View style={styles.paymentInfo}>
              <Text style={styles.paymentName}>{item.name}</Text>
              <Text style={styles.paymentPhone}>{item.phone}</Text>
              <Text style={styles.paymentRef}>Ref: {item.referenceCode}</Text>
              <Text style={styles.paymentDate}>
                {new Date(item.createdAt).toLocaleString()}
              </Text>
            </View>
            <View style={styles.paymentRight}>
              <View style={styles.pendingBadge}>
                <Ionicons name="time" size={12} color={COLORS.warning} />
                <Text style={styles.pendingText}>PENDING</Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={COLORS.textMuted} style={{ marginTop: 8 }} />
            </View>
          </TouchableOpacity>
        )}
        contentContainerStyle={styles.list}
        ListEmptyComponent={
          !loading && (
            <View style={styles.empty}>
              <Ionicons name="checkmark-circle" size={60} color={COLORS.success} />
              <Text style={styles.emptyText}>All payments reviewed!</Text>
              <Text style={styles.emptySubText}>No pending payments.</Text>
            </View>
          )
        }
      />

      {/* Payment Detail Modal */}
      <Modal visible={detailModal} transparent animationType="slide">
        <View style={styles.modalOverlay}>
          <View style={styles.modalBox}>
            <View style={styles.modalHeader}>
              <Text style={styles.modalTitle}>Payment Details</Text>
              <TouchableOpacity onPress={() => setDetailModal(false)}>
                <Ionicons name="close" size={22} color={COLORS.textSecondary} />
              </TouchableOpacity>
            </View>

            {selectedPayment && (
              <View style={styles.detailContent}>
                {/* Customer info */}
                <View style={styles.detailSection}>
                  {[
                    { icon: 'person', label: 'Name', value: selectedPayment.name },
                    { icon: 'call', label: 'Phone', value: selectedPayment.phone },
                    { icon: 'mail', label: 'Email', value: selectedPayment.email },
                    { icon: 'receipt', label: 'Reference', value: selectedPayment.referenceCode },
                    { icon: 'layers', label: 'Category ID', value: String(selectedPayment.categoryId) },
                  ].map((row) => (
                    <View key={row.label} style={styles.detailRow}>
                      <Ionicons name={row.icon} size={16} color={COLORS.primary} />
                      <Text style={styles.detailLabel}>{row.label}:</Text>
                      <Text style={styles.detailValue} selectable>{row.value}</Text>
                    </View>
                  ))}
                </View>

                {/* Contact actions */}
                <View style={styles.contactRow}>
                  <TouchableOpacity
                    style={styles.contactBtn}
                    onPress={() => Linking.openURL(`tel:${selectedPayment.phone}`)}
                  >
                    <Ionicons name="call" size={16} color={COLORS.success} />
                    <Text style={styles.contactBtnText}>Call</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.contactBtn}
                    onPress={() => Linking.openURL(`mailto:${selectedPayment.email}`)}
                  >
                    <Ionicons name="mail" size={16} color={COLORS.primary} />
                    <Text style={styles.contactBtnText}>Email</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={styles.contactBtn}
                    onPress={() => Linking.openURL(`https://wa.me/${selectedPayment.phone?.replace(/\D/g, '')}`)}
                  >
                    <Ionicons name="logo-whatsapp" size={16} color={COLORS.success} />
                    <Text style={styles.contactBtnText}>WhatsApp</Text>
                  </TouchableOpacity>
                </View>

                {/* Payment slip */}
                {selectedPayment.slipUrl && (
                  <View style={styles.slipSection}>
                    <Text style={styles.slipLabel}>Payment Slip</Text>
                    <TouchableOpacity
                      onPress={() => {
                        const url = getSlipUrl(selectedPayment.slipUrl);
                        if (url) Linking.openURL(url);
                      }}
                    >
                      <Image
                        source={{ uri: getSlipUrl(selectedPayment.slipUrl) }}
                        style={styles.slipImage}
                        resizeMode="contain"
                      />
                      <Text style={styles.slipTap}>Tap to open full image</Text>
                    </TouchableOpacity>
                  </View>
                )}

                {/* Actions */}
                <View style={styles.actionButtons}>
                  <AppButton
                    title="✅ Approve"
                    onPress={handleApprove}
                    loading={approving}
                    size="md"
                    fullWidth={false}
                    style={[styles.approveBtn, { flex: 1, marginRight: SPACING.sm }]}
                  />
                  <AppButton
                    title="❌ Reject"
                    onPress={handleReject}
                    loading={rejecting}
                    variant="danger"
                    size="md"
                    fullWidth={false}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
            )}
          </View>
        </View>
      </Modal>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 52, paddingHorizontal: SPACING.base, paddingBottom: SPACING.base, gap: SPACING.sm },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary },
  headerSub: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  list: { padding: SPACING.base, paddingBottom: SPACING['2xl'] },
  paymentCard: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border, gap: SPACING.sm },
  paymentAvatar: { width: 46, height: 46, borderRadius: 23, backgroundColor: COLORS.primary + '33', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  paymentAvatarText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.lg, color: COLORS.primary },
  paymentInfo: { flex: 1 },
  paymentName: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  paymentPhone: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  paymentRef: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, color: COLORS.primary, marginTop: 2 },
  paymentDate: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 2 },
  paymentRight: { alignItems: 'flex-end' },
  pendingBadge: { flexDirection: 'row', alignItems: 'center', gap: 3, backgroundColor: COLORS.warning + '22', paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  pendingText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs, color: COLORS.warning },
  empty: { alignItems: 'center', marginTop: 80 },
  emptyText: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.lg, color: COLORS.textSecondary, marginTop: SPACING.md },
  emptySubText: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textMuted },
  // Modal
  modalOverlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  modalBox: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, maxHeight: '90%' },
  modalHeader: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', padding: SPACING.base, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.08)' },
  modalTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.lg, color: COLORS.textPrimary },
  detailContent: { padding: SPACING.base },
  detailSection: { backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.md, borderWidth: 1, borderColor: COLORS.border },
  detailRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm },
  detailLabel: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textMuted, width: 70 },
  detailValue: { flex: 1, fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textPrimary },
  contactRow: { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.md },
  contactBtn: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', backgroundColor: COLORS.bgCard, padding: SPACING.sm, borderRadius: RADIUS.md, gap: 5, borderWidth: 1, borderColor: COLORS.border },
  contactBtnText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  slipSection: { marginBottom: SPACING.md },
  slipLabel: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  slipImage: { width: '100%', height: 200, borderRadius: RADIUS.md, backgroundColor: COLORS.bgCard },
  slipTap: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.primary, textAlign: 'center', marginTop: 4 },
  actionButtons: { flexDirection: 'row', marginTop: SPACING.sm },
  approveBtn: { backgroundColor: COLORS.success },
});

export default AdminPaymentsScreen;
