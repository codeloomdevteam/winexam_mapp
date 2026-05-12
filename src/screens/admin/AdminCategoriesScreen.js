import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, Alert, StatusBar, ScrollView, KeyboardAvoidingView, Platform,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GradientBackground from '../../components/GradientBackground';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import LoadingOverlay from '../../components/LoadingOverlay';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../../constants';
import { adminAPI } from '../../services/api';

const AdminCategoriesScreen = ({ navigation }) => {
  const [activeTab, setActiveTab] = useState(0); // 0=Categories, 1=Subcategories
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [selectedCategoryId, setSelectedCategoryId] = useState(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Category form state
  const [catModal, setCatModal] = useState(false);
  const [editingCat, setEditingCat] = useState(null);
  const [catName, setCatName] = useState('');
  const [catPrice, setCatPrice] = useState('');
  const [catValidity, setCatValidity] = useState('30');

  // Subcategory form state
  const [subModal, setSubModal] = useState(false);
  const [editingSub, setEditingSub] = useState(null);
  const [subName, setSubName] = useState('');
  const [subCatId, setSubCatId] = useState('');

  useEffect(() => { loadCategories(); }, []);

  useEffect(() => {
    if (activeTab === 1 && categories.length > 0 && !selectedCategoryId) {
      const firstId = String(categories[0].id);
      setSelectedCategoryId(firstId);
      loadSubcategories(firstId);
    }
  }, [activeTab, categories]);

  // ── Loaders ────────────────────────────────────────────────
  const loadCategories = async () => {
    try {
      const res = await adminAPI.getCategories();
      setCategories(res.data || []);
    } catch { Alert.alert('Error', 'Failed to load categories.'); }
    finally { setLoading(false); }
  };

  const loadSubcategories = async (catId) => {
    if (!catId) return;
    setLoading(true);
    try {
      const res = await adminAPI.getSubcategories(catId);
      const raw = res.data || [];
      // Deduplicate by id to prevent the circular-ref backend issue
      const seen = new Set();
      const deduped = raw.filter(item => {
        if (!item || item.id == null) return false;
        if (seen.has(item.id)) return false;
        seen.add(item.id);
        return true;
      });
      setSubcategories(deduped);
    } catch { setSubcategories([]); }
    finally { setLoading(false); }
  };

  const handleCatTabSelect = (catId) => {
    setSelectedCategoryId(catId);
    loadSubcategories(catId);
  };

  // ── Category CRUD ──────────────────────────────────────────
  const openAddCat = () => {
    setEditingCat(null); setCatName(''); setCatPrice(''); setCatValidity('30');
    setCatModal(true);
  };
  const openEditCat = (cat) => {
    setEditingCat(cat);
    setCatName(cat.name);
    setCatPrice(cat.price ? String(cat.price) : '');
    setCatValidity(cat.validityDays ? String(cat.validityDays) : '30');
    setCatModal(true);
  };
  const handleSaveCat = async () => {
    if (!catName.trim()) { Alert.alert('Error', 'Category name is required.'); return; }
    setSaving(true);
    try {
      const data = {
        name: catName.trim(),
        price: catPrice ? parseFloat(catPrice) : null,
        validityDays: catValidity ? parseInt(catValidity) : 30,
      };
      editingCat ? await adminAPI.updateCategory(editingCat.id, data) : await adminAPI.createCategory(data);
      setCatModal(false);
      loadCategories();
    } catch (err) {
      Alert.alert('Error', err?.response?.data?.message || 'Failed to save.');
    } finally { setSaving(false); }
  };
  const handleDeleteCat = (cat) => {
    Alert.alert('Delete Category', `Delete "${cat.name}"?\n\nAll subcategories and quizzes will be removed.`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await adminAPI.deleteCategory(cat.id); loadCategories(); }
        catch { Alert.alert('Error', 'Failed to delete.'); }
      }},
    ]);
  };

  // ── Subcategory CRUD ───────────────────────────────────────
  const openAddSub = () => {
    if (!selectedCategoryId) { Alert.alert('Select Category', 'Choose a category first.'); return; }
    setEditingSub(null); setSubName(''); setSubCatId(selectedCategoryId); setSubModal(true);
  };
  const openEditSub = (sub) => {
    setEditingSub(sub);
    setSubName(sub.name);
    setSubCatId(String(sub.category?.id || selectedCategoryId));
    setSubModal(true);
  };
  const handleSaveSub = async () => {
    if (!subName.trim()) { Alert.alert('Error', 'Subcategory name is required.'); return; }
    if (!subCatId) { Alert.alert('Error', 'Please select a category.'); return; }
    setSaving(true);
    try {
      const data = { name: subName.trim(), category: { id: parseInt(subCatId) } };
      editingSub ? await adminAPI.updateSubcategory(editingSub.id, data) : await adminAPI.createSubcategory(data);
      setSubModal(false);
      loadSubcategories(subCatId);
    } catch { Alert.alert('Error', 'Failed to save subcategory.'); }
    finally { setSaving(false); }
  };
  const handleDeleteSub = (sub) => {
    Alert.alert('Delete Subcategory', `Delete "${sub.name}"?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await adminAPI.deleteSubcategory(sub.id); loadSubcategories(selectedCategoryId); }
        catch { Alert.alert('Error', 'Failed to delete.'); }
      }},
    ]);
  };

  const selectedCatName = categories.find(c => String(c.id) === String(selectedCategoryId))?.name || '';

  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content"  />
      <LoadingOverlay visible={loading} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <Text style={styles.headerTitle}>
          {activeTab === 0 ? 'Categories' : 'Subcategories'}
        </Text>
        <TouchableOpacity
          onPress={activeTab === 0 ? openAddCat : openAddSub}
          style={styles.addBtn}
        >
          <Ionicons name="add" size={24} color="#fff" />
        </TouchableOpacity>
      </View>

      {/* Tab switcher */}
      <View style={styles.tabBar}>
        {[
          { label: 'Categories', icon: 'layers' },
          { label: 'Subcategories', icon: 'folder-open' },
        ].map((tab, i) => (
          <TouchableOpacity
            key={i}
            style={[styles.tab, activeTab === i && styles.tabActive]}
            onPress={() => setActiveTab(i)}
          >
            <Ionicons name={tab.icon} size={15} color={activeTab === i ? COLORS.primary : COLORS.textMuted} />
            <Text style={[styles.tabText, activeTab === i && styles.tabTextActive]}>{tab.label}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* ── CATEGORIES TAB ── */}
      {activeTab === 0 && (
        <FlatList
          data={categories}
          keyExtractor={(item) => String(item.id)}
          contentContainerStyle={styles.list}
          renderItem={({ item }) => (
            <View style={styles.card}>
              <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.cardBar} />
              <View style={styles.cardBody}>
                <Text style={styles.cardTitle}>{item.name}</Text>
                <View style={styles.metaRow}>
                  {item.price && item.price > 0 ? (
                    <View style={[styles.badge, { backgroundColor: 'rgba(255,215,0,0.12)' }]}>
                      <Ionicons name="pricetag" size={11} color={COLORS.gold} />
                      <Text style={[styles.badgeText, { color: COLORS.gold }]}>LKR {item.price}</Text>
                    </View>
                  ) : (
                    <View style={[styles.badge, { backgroundColor: 'rgba(78,205,196,0.12)' }]}>
                      <Text style={[styles.badgeText, { color: COLORS.success }]}>FREE</Text>
                    </View>
                  )}
                  {item.validityDays && (
                    <View style={styles.badge}>
                      <Ionicons name="time-outline" size={11} color={COLORS.textMuted} />
                      <Text style={styles.badgeText}>{item.validityDays} days</Text>
                    </View>
                  )}
                </View>
              </View>
              <View style={styles.actions}>
                <TouchableOpacity style={styles.actionBtn} onPress={() => { handleCatTabSelect(String(item.id)); setActiveTab(1); }}>
                  <Ionicons name="folder-open" size={17} color={COLORS.primary} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => openEditCat(item)}>
                  <Ionicons name="pencil" size={17} color={COLORS.warning} />
                </TouchableOpacity>
                <TouchableOpacity style={styles.actionBtn} onPress={() => handleDeleteCat(item)}>
                  <Ionicons name="trash" size={17} color={COLORS.error} />
                </TouchableOpacity>
              </View>
            </View>
          )}
          ListEmptyComponent={!loading && (
            <View style={styles.empty}>
              <Ionicons name="layers-outline" size={64} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No Categories Yet</Text>
              <Text style={styles.emptyHint}>Tap the + button above to add your first category</Text>
            </View>
          )}
        />
      )}

      {/* ── SUBCATEGORIES TAB ── */}
      {activeTab === 1 && (
        <View style={{ flex: 1 }}>
          {/* Category picker */}
          <View style={styles.pickerWrap}>
            <Text style={styles.pickerLabel}>Choose a Category:</Text>
            <ScrollView horizontal showsHorizontalScrollIndicator={false}>
              {categories.map((cat) => (
                <TouchableOpacity
                  key={cat.id}
                  style={[styles.catChip, String(cat.id) === String(selectedCategoryId) && styles.catChipActive]}
                  onPress={() => handleCatTabSelect(String(cat.id))}
                >
                  <Text style={[styles.catChipText, String(cat.id) === String(selectedCategoryId) && styles.catChipTextActive]}>
                    {cat.name}
                  </Text>
                </TouchableOpacity>
              ))}
            </ScrollView>
          </View>

          {selectedCatName ? (
            <View style={styles.selectedBar}>
              <Ionicons name="layers" size={13} color={COLORS.primaryLight} />
              <Text style={styles.selectedBarText}>
                Subcategories under: <Text style={{ color: COLORS.primaryLight, fontFamily: FONTS.semiBold }}>{selectedCatName}</Text>
              </Text>
            </View>
          ) : null}

          <FlatList
            data={subcategories.filter(item => item && item.id != null)}
            keyExtractor={(item, index) => item.id != null ? String(item.id) : `sub_${index}`}
            contentContainerStyle={styles.list}
            renderItem={({ item }) => (
              <View style={styles.card}>
                <LinearGradient colors={[COLORS.secondary, '#CC3052']} style={styles.cardBar} />
                <View style={styles.cardBody}>
                  <Text style={styles.cardTitle}>{item.name}</Text>
                  <Text style={styles.cardSub}>Under: {selectedCatName}</Text>
                </View>
                <View style={styles.actions}>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => openEditSub(item)}>
                    <Ionicons name="pencil" size={17} color={COLORS.warning} />
                  </TouchableOpacity>
                  <TouchableOpacity style={styles.actionBtn} onPress={() => handleDeleteSub(item)}>
                    <Ionicons name="trash" size={17} color={COLORS.error} />
                  </TouchableOpacity>
                </View>
              </View>
            )}
            ListEmptyComponent={!loading && selectedCategoryId && (
              <View style={styles.empty}>
                <Ionicons name="folder-open-outline" size={64} color={COLORS.textMuted} />
                <Text style={styles.emptyTitle}>No Subcategories</Text>
                <Text style={styles.emptyHint}>Add subcategories under "{selectedCatName}"</Text>
              </View>
            )}
          />
        </View>
      )}

      {/* ══ CATEGORY MODAL ══ */}
      <Modal visible={catModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={styles.overlay}>
            <View style={styles.sheet}>
              <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.sheetHeader}>
                <Ionicons name="layers" size={20} color="#fff" />
                <Text style={styles.sheetTitle}>{editingCat ? 'Edit Category' : 'New Category'}</Text>
                <TouchableOpacity onPress={() => setCatModal(false)}>
                  <Ionicons name="close" size={22} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
              </LinearGradient>

              <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
                <AppInput
                  label="Category Name *"
                  value={catName}
                  onChangeText={setCatName}
                  placeholder="e.g. Mathematics, Science, English"
                  icon={<Ionicons name="layers-outline" size={16} color={COLORS.textMuted} />}
                />

                {/* Payment note */}
                <View style={styles.noteBox}>
                  <Ionicons name="information-circle" size={15} color={COLORS.primary} />
                  <Text style={styles.noteText}>
                    Payment is set at category level only. All premium quizzes inside this category require this one-time payment.
                  </Text>
                </View>

                <AppInput
                  label="Category Price (LKR) — Leave blank for FREE"
                  value={catPrice}
                  onChangeText={setCatPrice}
                  placeholder="e.g. 500.00  |  Leave empty = Free"
                  keyboardType="decimal-pad"
                  icon={<Ionicons name="pricetag-outline" size={16} color={COLORS.textMuted} />}
                />
                <AppInput
                  label="Validity Period (days after payment approval) *"
                  value={catValidity}
                  onChangeText={setCatValidity}
                  placeholder="e.g. 30"
                  keyboardType="number-pad"
                  icon={<Ionicons name="time-outline" size={16} color={COLORS.textMuted} />}
                />

                {/* Live preview */}
                {catName ? (
                  <View style={styles.preview}>
                    <Text style={styles.previewLabel}>PREVIEW</Text>
                    <Text style={styles.previewName}>{catName}</Text>
                    <View style={styles.metaRow}>
                      <View style={[styles.badge, { backgroundColor: catPrice ? 'rgba(255,215,0,0.12)' : 'rgba(78,205,196,0.12)' }]}>
                        <Text style={[styles.badgeText, { color: catPrice ? COLORS.gold : COLORS.success }]}>
                          {catPrice ? `LKR ${catPrice}` : 'FREE'}
                        </Text>
                      </View>
                      {catValidity ? (
                        <View style={styles.badge}>
                          <Ionicons name="time-outline" size={11} color={COLORS.textMuted} />
                          <Text style={styles.badgeText}>{catValidity} days validity</Text>
                        </View>
                      ) : null}
                    </View>
                  </View>
                ) : null}
              </ScrollView>

              <View style={styles.sheetFooter}>
                <AppButton title="Cancel" onPress={() => setCatModal(false)} variant="outline" size="md" fullWidth={false} style={{ flex: 1, marginRight: SPACING.sm }} />
                <AppButton title={editingCat ? 'Update' : 'Save Category'} onPress={handleSaveCat} loading={saving} size="md" fullWidth={false} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ══ SUBCATEGORY MODAL ══ */}
      <Modal visible={subModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={styles.overlay}>
            <View style={styles.sheet}>
              <LinearGradient colors={[COLORS.secondary, '#CC3052']} style={styles.sheetHeader}>
                <Ionicons name="folder-open" size={20} color="#fff" />
                <Text style={styles.sheetTitle}>{editingSub ? 'Edit Subcategory' : 'New Subcategory'}</Text>
                <TouchableOpacity onPress={() => setSubModal(false)}>
                  <Ionicons name="close" size={22} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
              </LinearGradient>

              <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
                <Text style={styles.fieldLabel}>Under Category *</Text>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: SPACING.md }}>
                  {categories.map((cat) => (
                    <TouchableOpacity
                      key={cat.id}
                      style={[styles.catChip, String(cat.id) === String(subCatId) && styles.catChipActive]}
                      onPress={() => setSubCatId(String(cat.id))}
                    >
                      <Text style={[styles.catChipText, String(cat.id) === String(subCatId) && styles.catChipTextActive]}>
                        {cat.name}
                      </Text>
                    </TouchableOpacity>
                  ))}
                </ScrollView>

                <AppInput
                  label="Subcategory Name *"
                  value={subName}
                  onChangeText={setSubName}
                  placeholder="e.g. Algebra, Geometry, Grammar"
                  icon={<Ionicons name="folder-open-outline" size={16} color={COLORS.textMuted} />}
                />
              </ScrollView>

              <View style={styles.sheetFooter}>
                <AppButton title="Cancel" onPress={() => setSubModal(false)} variant="outline" size="md" fullWidth={false} style={{ flex: 1, marginRight: SPACING.sm }} />
                <AppButton title={editingSub ? 'Update' : 'Save Subcategory'} onPress={handleSaveSub} loading={saving} size="md" fullWidth={false} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </GradientBackground>
  );
};

const styles = StyleSheet.create({
  header: { flexDirection: 'row', alignItems: 'center', paddingTop: 52, paddingHorizontal: SPACING.base, paddingBottom: SPACING.sm, gap: SPACING.sm },
  backBtn: { width: 38, height: 38, borderRadius: 19, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  headerTitle: { flex: 1, fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  tabBar: { flexDirection: 'row', marginHorizontal: SPACING.base, marginBottom: SPACING.sm, backgroundColor: COLORS.bgSection, borderRadius: RADIUS.lg, padding: 4 },
  tab: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, paddingVertical: SPACING.sm, borderRadius: RADIUS.md },
  tabActive: { backgroundColor: COLORS.white },
  tabText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textMuted },
  tabTextActive: { color: COLORS.primary },
  list: { padding: SPACING.base, paddingBottom: SPACING['2xl'] },
  card: { flexDirection: 'row', alignItems: 'center', backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, marginBottom: SPACING.sm, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border },
  cardBar: { width: 4, alignSelf: 'stretch' },
  cardBody: { flex: 1, padding: SPACING.md },
  cardTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  cardSub: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 3 },
  metaRow: { flexDirection: 'row', gap: SPACING.sm, marginTop: 5, flexWrap: 'wrap' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.bgSection, paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  badgeText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  actions: { flexDirection: 'row', gap: 4, paddingRight: SPACING.sm },
  actionBtn: { width: 34, height: 34, borderRadius: 17, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  pickerWrap: { paddingHorizontal: SPACING.base, marginBottom: SPACING.sm },
  pickerLabel: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  catChip: { paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.full, borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.12)', marginRight: SPACING.sm, backgroundColor: COLORS.bgSection },
  catChipActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  catChipText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textMuted },
  catChipTextActive: { color: '#fff' },
  selectedBar: { flexDirection: 'row', alignItems: 'center', gap: 6, marginHorizontal: SPACING.base, marginBottom: SPACING.sm, backgroundColor: 'rgba(108,99,255,0.1)', paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.md },
  selectedBarText: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  empty: { alignItems: 'center', marginTop: 60, paddingHorizontal: SPACING.xl },
  emptyTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.lg, color: COLORS.textSecondary, marginTop: SPACING.md },
  emptyHint: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.sm },
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, maxHeight: '88%', overflow: 'hidden' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', padding: SPACING.base, gap: SPACING.sm },
  sheetTitle: { flex: 1, fontFamily: FONTS.bold, fontSize: FONT_SIZES.lg, color: '#fff' },
  sheetBody: { padding: SPACING.base, maxHeight: 420 },
  sheetFooter: { flexDirection: 'row', padding: SPACING.base, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },
  noteBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 8, backgroundColor: 'rgba(108,99,255,0.1)', padding: SPACING.sm, borderRadius: RADIUS.md, marginBottom: SPACING.sm },
  noteText: { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.primaryLight, lineHeight: 18 },
  preview: { backgroundColor: 'rgba(108,99,255,0.08)', borderRadius: RADIUS.md, padding: SPACING.md, borderWidth: 1, borderColor: 'rgba(108,99,255,0.2)', marginTop: SPACING.sm },
  previewLabel: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginBottom: 6, letterSpacing: 1 },
  previewName: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.lg, color: COLORS.textPrimary, marginBottom: 6 },
  fieldLabel: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: SPACING.sm },
});

export default AdminCategoriesScreen;
