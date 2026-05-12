import React, { useState, useEffect } from 'react';
import {
  View, Text, StyleSheet, FlatList, TouchableOpacity,
  Modal, Alert, StatusBar, ScrollView, Switch,
  KeyboardAvoidingView, Platform, Image,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import GradientBackground from '../../components/GradientBackground';
import AppButton from '../../components/AppButton';
import AppInput from '../../components/AppInput';
import LoadingOverlay from '../../components/LoadingOverlay';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING } from '../../constants';
import * as ImagePicker from 'expo-image-picker';
import { adminAPI } from '../../services/api';

// ─────────────────────────────────────────────────────────────
// STEP INDICATOR  (Step 1 → 2 → 3)
// ─────────────────────────────────────────────────────────────
const StepIndicator = ({ step }) => {
  const steps = ['Category', 'Subcategory', 'Quizzes'];
  return (
    <View style={stepStyles.row}>
      {steps.map((label, i) => {
        const idx = i + 1;
        const done = step > idx;
        const active = step === idx;
        return (
          <React.Fragment key={label}>
            <View style={stepStyles.item}>
              <View style={[stepStyles.circle, done && stepStyles.circleDone, active && stepStyles.circleActive]}>
                {done
                  ? <Ionicons name="checkmark" size={14} color="#fff" />
                  : <Text style={[stepStyles.num, active && stepStyles.numActive]}>{idx}</Text>
                }
              </View>
              <Text style={[stepStyles.label, active && stepStyles.labelActive]}>{label}</Text>
            </View>
            {i < steps.length - 1 && (
              <View style={[stepStyles.line, (done || active) && stepStyles.lineActive]} />
            )}
          </React.Fragment>
        );
      })}
    </View>
  );
};

const stepStyles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', marginHorizontal: SPACING.base, marginBottom: SPACING.md },
  item: { alignItems: 'center', gap: 4 },
  circle: { width: 28, height: 28, borderRadius: 14, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', borderWidth: 1.5, borderColor: 'rgba(255,255,255,0.15)' },
  circleDone: { backgroundColor: COLORS.success, borderColor: COLORS.success },
  circleActive: { backgroundColor: COLORS.primary, borderColor: COLORS.primary },
  num: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  numActive: { color: '#fff' },
  label: { fontFamily: FONTS.regular, fontSize: 10, color: COLORS.textMuted },
  labelActive: { color: COLORS.primary, fontFamily: FONTS.semiBold },
  line: { flex: 1, height: 2, backgroundColor: COLORS.bgSection, marginBottom: 14, marginHorizontal: 4 },
  lineActive: { backgroundColor: COLORS.primary },
});

// ─────────────────────────────────────────────────────────────
// QUESTION CARD
// ─────────────────────────────────────────────────────────────
const QuestionCard = ({ q, index, onEdit, onDelete }) => {
  const letters = ['A', 'B', 'C', 'D'];
  return (
    <View style={qStyles.card}>
      <View style={qStyles.headerRow}>
        <View style={qStyles.numBadge}>
          <Text style={qStyles.numText}>Q{index + 1}</Text>
        </View>
        <Text style={qStyles.questionText} numberOfLines={3}>{q.text}</Text>
        <View style={qStyles.btns}>
          <TouchableOpacity style={qStyles.btn} onPress={onEdit}>
            <Ionicons name="pencil" size={15} color={COLORS.warning} />
          </TouchableOpacity>
          <TouchableOpacity style={qStyles.btn} onPress={onDelete}>
            <Ionicons name="trash" size={15} color={COLORS.error} />
          </TouchableOpacity>
        </View>
      </View>
      <View style={qStyles.optionsList}>
        {(q.options || []).map((opt, oi) => (
          <View key={oi} style={[qStyles.option, oi === q.correctAnswer && qStyles.optionCorrect]}>
            <View style={[qStyles.optLetter, oi === q.correctAnswer && qStyles.optLetterCorrect]}>
              <Text style={qStyles.optLetterText}>{letters[oi]}</Text>
            </View>
            <Text style={[qStyles.optText, oi === q.correctAnswer && qStyles.optTextCorrect]} numberOfLines={2}>
              {opt}
            </Text>
            {oi === q.correctAnswer && (
              <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
            )}
          </View>
        ))}
      </View>
    </View>
  );
};

const qStyles = StyleSheet.create({
  card: { backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, padding: SPACING.md, marginBottom: SPACING.sm, borderWidth: 1, borderColor: COLORS.border },
  headerRow: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  numBadge: { width: 28, height: 28, borderRadius: 14, backgroundColor: COLORS.primary + '33', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  numText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs, color: COLORS.primary },
  questionText: { flex: 1, fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, lineHeight: 20 },
  btns: { flexDirection: 'row', gap: 4 },
  btn: { width: 30, height: 30, borderRadius: 15, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  optionsList: { gap: 5 },
  option: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.sm, borderRadius: RADIUS.md, backgroundColor: 'rgba(255,255,255,0.04)' },
  optionCorrect: { backgroundColor: 'rgba(78,205,196,0.12)' },
  optLetter: { width: 22, height: 22, borderRadius: 11, backgroundColor: 'rgba(255,255,255,0.1)', alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  optLetterCorrect: { backgroundColor: COLORS.success },
  optLetterText: { fontFamily: FONTS.bold, fontSize: 10, color: '#fff' },
  optText: { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  optTextCorrect: { color: COLORS.success, fontFamily: FONTS.medium },
});

// ─────────────────────────────────────────────────────────────
// MAIN SCREEN
// ─────────────────────────────────────────────────────────────
const AdminQuizzesScreen = ({ navigation }) => {
  // Step navigation: 1=pick category, 2=pick subcategory, 3=quizzes list
  const [step, setStep] = useState(1);

  // Data
  const [categories, setCategories] = useState([]);
  const [subcategories, setSubcategories] = useState([]);
  const [quizzes, setQuizzes] = useState([]);
  const [questions, setQuestions] = useState([]);

  // Selected
  const [selectedCat, setSelectedCat] = useState(null);
  const [selectedSub, setSelectedSub] = useState(null);
  const [selectedQuiz, setSelectedQuiz] = useState(null);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Quiz modal
  const [quizModal, setQuizModal] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [qTitle, setQTitle] = useState('');
  const [qDesc, setQDesc] = useState('');
  const [qTime, setQTime] = useState('600');
  const [qFree, setQFree] = useState(false);
  const [qPublished, setQPublished] = useState(true);

  // Question modal
  const [questionModal, setQuestionModal] = useState(false);
  const [editingQuestion, setEditingQuestion] = useState(null);
  const [qText, setQText] = useState('');
  const [options, setOptions] = useState(['', '', '', '']);
  const [correctIdx, setCorrectIdx] = useState(0);
  const [questionImage, setQuestionImage] = useState(null); // { uri } or null
  const [removeImage, setRemoveImage] = useState(false);

  useEffect(() => { loadCategories(); }, []);

  // ── Loaders ────────────────────────────────────────────────
  const loadCategories = async () => {
    setLoading(true);
    try {
      const res = await adminAPI.getCategories();
      setCategories(res.data || []);
    } catch { } finally { setLoading(false); }
  };

  const loadSubcategories = async (catId) => {
    setLoading(true);
    try {
      const res = await adminAPI.getSubcategories(catId);
      const raw = res.data || [];
      const seen = new Set();
      const deduped = raw.filter(item => {
        if (!item || item.id == null) return false;
        if (seen.has(item.id)) return false;
        seen.add(item.id); return true;
      });
      setSubcategories(deduped);
    } catch { setSubcategories([]); } finally { setLoading(false); }
  };

  const loadQuizzes = async (subId) => {
    setLoading(true);
    try {
      const res = await adminAPI.getQuizzesBySubcategory(subId);
      const raw = res.data || [];
      const seen = new Set();
      const deduped = raw.filter(item => {
        if (!item || item.id == null) return false;
        if (seen.has(item.id)) return false;
        seen.add(item.id); return true;
      });
      setQuizzes(deduped);
    } catch { setQuizzes([]); } finally { setLoading(false); }
  };

  const loadQuestions = async (quizId) => {
    try {
      const res = await adminAPI.getQuestions(quizId);
      const raw = res.data || [];
      const seen = new Set();
      const deduped = raw.filter(item => {
        if (!item || item.id == null) return false;
        if (seen.has(item.id)) return false;
        seen.add(item.id); return true;
      });
      setQuestions(deduped);
    } catch { setQuestions([]); }
  };

  // ── Step navigation ────────────────────────────────────────
  const pickCategory = (cat) => {
    setSelectedCat(cat);
    loadSubcategories(cat.id);
    setStep(2);
  };

  const pickSubcategory = (sub) => {
    setSelectedSub(sub);
    loadQuizzes(sub.id);
    setStep(3);
  };

  const goBack = () => {
    if (step === 3) { setStep(2); setSelectedSub(null); setQuizzes([]); setSelectedQuiz(null); setQuestions([]); }
    else if (step === 2) { setStep(1); setSelectedCat(null); setSubcategories([]); }
    else navigation.goBack();
  };

  // ── Quiz CRUD ──────────────────────────────────────────────
  const openAddQuiz = () => {
    setEditingQuiz(null); setQTitle(''); setQDesc(''); setQTime('600');
    setQFree(false); setQPublished(true); setQuizModal(true);
  };
  const openEditQuiz = (quiz) => {
    setEditingQuiz(quiz);
    setQTitle(quiz.title || '');
    setQDesc(quiz.description || '');
    setQTime(String(quiz.timeLimit || 600));
    // Handle both "free" and "isFree" from backend
    const freeVal = quiz.isFree === true || quiz.free === true;
    const pubVal  = quiz.isPublished !== false && quiz.published !== false;
    setQFree(freeVal);
    setQPublished(pubVal);
    setQuizModal(true);
  };
  const handleSaveQuiz = async () => {
    if (!qTitle.trim()) { Alert.alert('Error', 'Quiz title is required.'); return; }
    if (!selectedSub?.id) { Alert.alert('Error', 'No subcategory selected.'); return; }
    setSaving(true);
    try {
      // Send BOTH field name variants so backend accepts regardless of field name
      const data = {
        title: qTitle.trim(),
        description: qDesc.trim(),
        timeLimit: parseInt(qTime) || 600,
        isFree: qFree,        // for Boolean isFree field
        free: qFree,          // for boolean free field
        isPublished: qPublished,  // for Boolean isPublished field
        published: qPublished,    // for boolean published field
        subCategory: { id: selectedSub.id },
      };
      console.log('Saving quiz data:', JSON.stringify(data));
      if (editingQuiz) {
        await adminAPI.updateQuiz(editingQuiz.id, data);
      } else {
        await adminAPI.createQuiz(data);
      }
      setQuizModal(false);
      loadQuizzes(selectedSub.id);
    } catch (err) {
      console.log('Save quiz error:', err?.response?.data || err?.message);
      Alert.alert('Error', err?.response?.data?.message || 'Failed to save quiz.');
    }
    finally { setSaving(false); }
  };
  const handleDeleteQuiz = (quiz) => {
    Alert.alert('Delete Quiz', `Delete "${quiz.title}" and all its questions?`, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await adminAPI.deleteQuiz(quiz.id); loadQuizzes(selectedSub.id); if (selectedQuiz?.id === quiz.id) { setSelectedQuiz(null); setQuestions([]); } }
        catch { Alert.alert('Error', 'Failed to delete.'); }
      }},
    ]);
  };

  // ── Question CRUD ──────────────────────────────────────────
  const openAddQuestion = () => {
    setEditingQuestion(null); setQText(''); setOptions(['', '', '', '']); setCorrectIdx(0);
    setQuestionModal(true);
  };
  const openEditQuestion = (q) => {
    setEditingQuestion(q);
    setQText(q.text || '');
    setOptions(q.options?.length === 4 ? [...q.options] : ['', '', '', '']);
    setCorrectIdx(q.correctAnswer || 0);
    setQuestionImage(q.imageUrl ? { uri: q.imageUrl, existing: true } : null);
    setRemoveImage(false);
    setQuestionModal(true);
  };
  const handleSaveQuestion = async () => {
    if (!qText.trim()) { Alert.alert('Error', 'Question text is required.'); return; }
    const filled = options.filter(o => o.trim());
    if (filled.length < 4) { Alert.alert('Error', 'All 4 answer options are required.'); return; }
    setSaving(true);
    try {
      // If there's a NEW image selected (not existing), use multipart endpoint
      const hasNewImage = questionImage && !questionImage.existing;

      if (hasNewImage || removeImage) {
        // Use multipart form for image upload/removal
        const formData = new FormData();
        formData.append('text', qText.trim());
        options.forEach((o, i) => formData.append('options', o.trim()));
        formData.append('correctAnswer', String(correctIdx));
        if (hasNewImage) {
          const ext = questionImage.uri.split('.').pop() || 'jpg';
          formData.append('image', {
            uri: questionImage.uri,
            name: `question_${Date.now()}.${ext}`,
            type: `image/${ext}`,
          });
        }
        if (removeImage) formData.append('removeImage', 'true');

        if (editingQuestion) {
          await adminAPI.updateQuestionWithImage(editingQuestion.id, formData);
        } else {
          await adminAPI.createQuestionWithImage(selectedQuiz.id, formData);
        }
      } else {
        // No image change — use regular JSON endpoint
        const data = {
          text: qText.trim(),
          options: options.map(o => o.trim()),
          correctAnswer: correctIdx,
        };
        if (editingQuestion) {
          await adminAPI.updateQuestion(editingQuestion.id, data);
        } else {
          await adminAPI.createQuestion(selectedQuiz.id, data);
        }
      }
      setQuestionModal(false);
      setEditingQuestion(null); setQText(''); setOptions(['', '', '', '']); setCorrectIdx(0); setQuestionImage(null); setRemoveImage(false);
      loadQuestions(selectedQuiz.id);
    } catch (err) {
      console.log('Save question error:', err?.response?.data || err?.message);
      Alert.alert('Error', 'Failed to save question. Check backend.');
    }
    finally { setSaving(false); }
  };
  const handleDeleteQuestion = (q) => {
    Alert.alert('Delete Question', 'Remove this question?', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: async () => {
        try { await adminAPI.deleteQuestion(q.id); loadQuestions(selectedQuiz.id); }
        catch { Alert.alert('Error', 'Failed to delete.'); }
      }},
    ]);
  };

  const setOption = (idx, val) => {
    const updated = [...options]; updated[idx] = val; setOptions(updated);
  };

  const letters = ['A', 'B', 'C', 'D'];
  const optColors = [COLORS.primary, COLORS.secondary, COLORS.success, COLORS.warning];

  // ─────────────────────────────────────────────────────────
  return (
    <GradientBackground>
      <StatusBar barStyle="dark-content"  />
      <LoadingOverlay visible={loading} />

      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={goBack} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={22} color={COLORS.textPrimary} />
        </TouchableOpacity>
        <View style={{ flex: 1 }}>
          <Text style={styles.headerTitle}>Quiz Management</Text>
          {selectedCat && <Text style={styles.headerSub} numberOfLines={1}>
            {selectedCat.name}{selectedSub ? ` › ${selectedSub.name}` : ''}
          </Text>}
        </View>
        {step === 3 && (
          <TouchableOpacity onPress={openAddQuiz} style={styles.addBtn}>
            <Ionicons name="add" size={22} color="#fff" />
          </TouchableOpacity>
        )}
      </View>

      {/* Step indicator */}
      <StepIndicator step={step} />

      {/* ── STEP 1: PICK CATEGORY ── */}
      {step === 1 && (
        <FlatList
          data={categories.filter(i => i && i.id != null)}
          keyExtractor={(item, index) => item.id != null ? String(item.id) : `cat_${index}`}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.stepHint}>
              <Ionicons name="information-circle" size={16} color={COLORS.primary} />
              <Text style={styles.stepHintText}>Step 1: Select a Category</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.pickCard} onPress={() => pickCategory(item)} activeOpacity={0.8}>
              <LinearGradient colors={[COLORS.primary + '33', COLORS.primary + '11']} style={styles.pickGrad}>
                <View style={styles.pickIcon}>
                  <Ionicons name="layers" size={22} color={COLORS.primary} />
                </View>
                <View style={styles.pickInfo}>
                  <Text style={styles.pickTitle}>{item.name}</Text>
                  <Text style={styles.pickSub}>
                    {item.price > 0 ? `LKR ${item.price} · ${item.validityDays} days` : 'Free Category'}
                  </Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </LinearGradient>
            </TouchableOpacity>
          )}
          ListEmptyComponent={!loading && (
            <View style={styles.empty}>
              <Ionicons name="layers-outline" size={60} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No Categories</Text>
              <Text style={styles.emptyHint}>Add categories first from the Categories screen</Text>
            </View>
          )}
        />
      )}

      {/* ── STEP 2: PICK SUBCATEGORY ── */}
      {step === 2 && (
        <FlatList
          data={subcategories.filter(i => i && i.id != null)}
          keyExtractor={(item, index) => item.id != null ? String(item.id) : `sub_${index}`}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.stepHint}>
              <Ionicons name="information-circle" size={16} color={COLORS.secondary} />
              <Text style={[styles.stepHintText, { color: COLORS.secondary }]}>Step 2: Select a Subcategory</Text>
            </View>
          }
          renderItem={({ item }) => (
            <TouchableOpacity style={styles.pickCard} onPress={() => pickSubcategory(item)} activeOpacity={0.8}>
              <LinearGradient colors={[COLORS.secondary + '33', COLORS.secondary + '11']} style={styles.pickGrad}>
                <View style={[styles.pickIcon, { backgroundColor: COLORS.secondary + '33' }]}>
                  <Ionicons name="folder-open" size={22} color={COLORS.secondary} />
                </View>
                <View style={styles.pickInfo}>
                  <Text style={styles.pickTitle}>{item.name}</Text>
                  <Text style={styles.pickSub}>Under {selectedCat?.name}</Text>
                </View>
                <Ionicons name="chevron-forward" size={20} color={COLORS.textMuted} />
              </LinearGradient>
            </TouchableOpacity>
          )}
          ListEmptyComponent={!loading && (
            <View style={styles.empty}>
              <Ionicons name="folder-open-outline" size={60} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No Subcategories</Text>
              <Text style={styles.emptyHint}>Add subcategories first from the Categories screen</Text>
            </View>
          )}
        />
      )}

      {/* ── STEP 3: QUIZZES LIST ── */}
      {step === 3 && !selectedQuiz && (
        <FlatList
          data={quizzes.filter(i => i && i.id != null)}
          keyExtractor={(item, index) => item.id != null ? String(item.id) : `quiz_${index}`}
          contentContainerStyle={styles.list}
          ListHeaderComponent={
            <View style={styles.stepHint}>
              <Ionicons name="information-circle" size={16} color={COLORS.success} />
              <Text style={[styles.stepHintText, { color: COLORS.success }]}>
                Step 3: Quizzes under "{selectedSub?.name}"
              </Text>
            </View>
          }
          renderItem={({ item }) => (
            <View style={styles.quizCard}>
              <LinearGradient colors={[COLORS.success + '22', COLORS.success + '08']} style={styles.quizCardGrad}>
                <View style={styles.quizCardTop}>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.quizTitle}>{item.title}</Text>
                    {item.description ? (
                      <Text style={styles.quizDesc} numberOfLines={1}>{item.description}</Text>
                    ) : null}
                    <View style={styles.quizMeta}>
                      {(item.isFree === true || item.free === true) ? (
                        <View style={[styles.badge, { backgroundColor: 'rgba(78,205,196,0.15)' }]}>
                          <Ionicons name="checkmark-circle" size={11} color={COLORS.success} />
                          <Text style={[styles.badgeText, { color: COLORS.success }]}>FREE</Text>
                        </View>
                      ) : (
                        <View style={[styles.badge, { backgroundColor: 'rgba(255,215,0,0.1)' }]}>
                          <Ionicons name="star" size={11} color={COLORS.gold} />
                          <Text style={[styles.badgeText, { color: COLORS.gold }]}>PREMIUM</Text>
                        </View>
                      )}
                      <View style={styles.badge}>
                        <Ionicons name="time-outline" size={11} color={COLORS.textMuted} />
                        <Text style={styles.badgeText}>{Math.floor((item.timeLimit || 600) / 60)} min</Text>
                      </View>
                      {(item.isPublished === true || item.published === true) ? (
                        <View style={[styles.badge, { backgroundColor: 'rgba(78,205,196,0.1)' }]}>
                          <Ionicons name="eye" size={11} color={COLORS.success} />
                          <Text style={[styles.badgeText, { color: COLORS.success }]}>Live</Text>
                        </View>
                      ) : (
                        <View style={[styles.badge, { backgroundColor: 'rgba(255,71,87,0.1)' }]}>
                          <Ionicons name="eye-off" size={11} color={COLORS.error} />
                          <Text style={[styles.badgeText, { color: COLORS.error }]}>Hidden</Text>
                        </View>
                      )}
                    </View>
                  </View>
                  <View style={styles.quizCardActions}>
                    <TouchableOpacity
                      style={styles.questionsBtn}
                      onPress={() => { setSelectedQuiz(item); loadQuestions(item.id); }}
                    >
                      <Ionicons name="help-circle" size={15} color={COLORS.primary} />
                      <Text style={styles.questionsBtnText}>Questions</Text>
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => openEditQuiz(item)}>
                      <Ionicons name="pencil" size={16} color={COLORS.warning} />
                    </TouchableOpacity>
                    <TouchableOpacity style={styles.actionBtn} onPress={() => handleDeleteQuiz(item)}>
                      <Ionicons name="trash" size={16} color={COLORS.error} />
                    </TouchableOpacity>
                  </View>
                </View>
              </LinearGradient>
            </View>
          )}
          ListEmptyComponent={!loading && (
            <View style={styles.empty}>
              <Ionicons name="document-text-outline" size={60} color={COLORS.textMuted} />
              <Text style={styles.emptyTitle}>No Quizzes Yet</Text>
              <Text style={styles.emptyHint}>Tap the + button to create your first quiz</Text>
            </View>
          )}
        />
      )}

      {/* ── QUESTIONS VIEW (when quiz selected) ── */}
      {step === 3 && selectedQuiz && (
        <View style={{ flex: 1 }}>
          {/* Quiz info bar */}
          <View style={styles.quizInfoBar}>
            <TouchableOpacity onPress={() => { setSelectedQuiz(null); setQuestions([]); }} style={styles.backSmall}>
              <Ionicons name="arrow-back" size={16} color={COLORS.primary} />
              <Text style={styles.backSmallText}>Back to Quizzes</Text>
            </TouchableOpacity>
          </View>
          <View style={styles.quizInfoCard}>
            <Text style={styles.quizInfoTitle}>{selectedQuiz.title}</Text>
            <Text style={styles.quizInfoSub}>{questions.length} questions</Text>
            <TouchableOpacity onPress={openAddQuestion} style={styles.addQBtn}>
              <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.addQBtnGrad}>
                <Ionicons name="add-circle" size={16} color="#fff" />
                <Text style={styles.addQBtnText}>Add Question</Text>
              </LinearGradient>
            </TouchableOpacity>
          </View>

          <FlatList
            data={questions.filter(i => i && i.id != null)}
            keyExtractor={(item, index) => item.id != null ? String(item.id) : `q_${index}`}
            contentContainerStyle={styles.list}
            renderItem={({ item, index }) => (
              <QuestionCard
                q={item}
                index={index}
                onEdit={() => openEditQuestion(item)}
                onDelete={() => handleDeleteQuestion(item)}
              />
            )}
            ListEmptyComponent={
              <View style={styles.empty}>
                <Ionicons name="help-circle-outline" size={60} color={COLORS.textMuted} />
                <Text style={styles.emptyTitle}>No Questions Yet</Text>
                <Text style={styles.emptyHint}>Tap "Add Question" to create MCQ questions</Text>
              </View>
            }
          />
        </View>
      )}

      {/* ══ QUIZ MODAL ══ */}
      <Modal visible={quizModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={styles.overlay}>
            <View style={styles.sheet}>
              <LinearGradient colors={[COLORS.success, '#2BA5A0']} style={styles.sheetHeader}>
                <Ionicons name="document-text" size={20} color="#fff" />
                <Text style={styles.sheetTitle}>{editingQuiz ? 'Edit Quiz' : 'New Quiz'}</Text>
                <TouchableOpacity onPress={() => setQuizModal(false)}>
                  <Ionicons name="close" size={22} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
              </LinearGradient>

              <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
                {/* Category + Sub info */}
                <View style={styles.crumbRow}>
                  <Ionicons name="layers" size={12} color={COLORS.textMuted} />
                  <Text style={styles.crumbText}>{selectedCat?.name} › {selectedSub?.name}</Text>
                </View>

                <AppInput
                  label="Quiz Title *"
                  value={qTitle}
                  onChangeText={setQTitle}
                  placeholder="e.g. Algebra Basics, Past Papers 2023"
                  icon={<Ionicons name="document-text-outline" size={16} color={COLORS.textMuted} />}
                />
                <AppInput
                  label="Description (optional)"
                  value={qDesc}
                  onChangeText={setQDesc}
                  placeholder="Brief description of this quiz"
                  multiline
                  numberOfLines={2}
                />
                <AppInput
                  label="Time Limit (seconds)"
                  value={qTime}
                  onChangeText={setQTime}
                  placeholder="600 = 10 minutes"
                  keyboardType="number-pad"
                  icon={<Ionicons name="time-outline" size={16} color={COLORS.textMuted} />}
                />

                {/* Free/Premium toggle */}
                <View style={styles.toggleRow}>
                  <View>
                    <Text style={styles.toggleLabel}>Free Quiz</Text>
                    <Text style={styles.toggleSub}>
                      {qFree ? 'Anyone can attempt — no payment needed' : 'Requires category payment to attempt'}
                    </Text>
                  </View>
                  <Switch
                    value={qFree}
                    onValueChange={setQFree}
                    trackColor={{ false: 'rgba(255,255,255,0.15)', true: COLORS.success }}
                    thumbColor="#fff"
                  />
                </View>

                {/* Published toggle */}
                <View style={styles.toggleRow}>
                  <View>
                    <Text style={styles.toggleLabel}>Published (Visible to students)</Text>
                    <Text style={styles.toggleSub}>
                      {qPublished ? 'Students can see this quiz' : 'Hidden from students'}
                    </Text>
                  </View>
                  <Switch
                    value={qPublished}
                    onValueChange={setQPublished}
                    trackColor={{ false: 'rgba(255,255,255,0.15)', true: COLORS.primary }}
                    thumbColor="#fff"
                  />
                </View>
              </ScrollView>

              <View style={styles.sheetFooter}>
                <AppButton title="Cancel" onPress={() => setQuizModal(false)} variant="outline" size="md" fullWidth={false} style={{ flex: 1, marginRight: SPACING.sm }} />
                <AppButton title={editingQuiz ? 'Update Quiz' : 'Create Quiz'} onPress={handleSaveQuiz} loading={saving} size="md" fullWidth={false} style={{ flex: 1 }} />
              </View>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ══ QUESTION MODAL ══ */}
      <Modal visible={questionModal} transparent animationType="slide">
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : 'height'} style={{ flex: 1 }}>
          <View style={styles.overlay}>
            <View style={styles.sheet}>
              <LinearGradient colors={[COLORS.primary, COLORS.primaryDark]} style={styles.sheetHeader}>
                <Ionicons name="help-circle" size={20} color="#fff" />
                <Text style={styles.sheetTitle}>{editingQuestion ? 'Edit Question' : 'Add MCQ Question'}</Text>
                <TouchableOpacity onPress={() => setQuestionModal(false)}>
                  <Ionicons name="close" size={22} color="rgba(255,255,255,0.8)" />
                </TouchableOpacity>
              </LinearGradient>

              <ScrollView style={styles.sheetBody} keyboardShouldPersistTaps="handled">
                <AppInput
                  label="Question Text * (Sinhala / English supported)"
                  value={qText}
                  onChangeText={setQText}
                  placeholder="Type your question here..."
                  multiline
                  numberOfLines={3}
                />

                {/* 4 Options */}
                <Text style={styles.optionsLabel}>
                  Answer Options * — Tap circle to mark correct answer
                </Text>
                <View style={styles.noteBox}>
                  <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                  <Text style={styles.noteText}>
                    Tap the circle (○) next to the correct answer to select it. It will turn green.
                  </Text>
                </View>

                {options.map((opt, i) => (
                  <View key={i} style={[styles.optionRow, correctIdx === i && styles.optionRowCorrect]}>
                    {/* Correct answer radio */}
                    <TouchableOpacity
                      style={[styles.radio, correctIdx === i && styles.radioActive]}
                      onPress={() => setCorrectIdx(i)}
                    >
                      {correctIdx === i && <View style={styles.radioDot} />}
                    </TouchableOpacity>

                    {/* Letter badge */}
                    <View style={[styles.optBadge, { backgroundColor: optColors[i] + '33' }]}>
                      <Text style={[styles.optBadgeText, { color: optColors[i] }]}>{letters[i]}</Text>
                    </View>

                    {/* Text input */}
                    <View style={{ flex: 1 }}>
                      <AppInput
                        value={opt}
                        onChangeText={(val) => setOption(i, val)}
                        placeholder={`Option ${letters[i]}${correctIdx === i ? ' ← Correct' : ''}`}
                        style={{ marginBottom: 0 }}
                        inputStyle={correctIdx === i ? { color: COLORS.success } : undefined}
                      />
                    </View>
                  </View>
                ))}

                {/* Optional Question Image */}
                <View style={styles.imgSection}>
                  <Text style={styles.imgLabel}>ප්‍රශ්නයේ රූපය (අවශ්‍ය නොවේ) · Question Image (Optional)</Text>
                  <View style={styles.imgRow}>
                    <TouchableOpacity
                      style={styles.pickImgBtn}
                      onPress={async () => {
                        const { status } = await ImagePicker.requestMediaLibraryPermissionsAsync();
                        if (status !== 'granted') { Alert.alert('Permission needed'); return; }
                        const r = await ImagePicker.launchImageLibraryAsync({ quality: 0.8 });
                        if (!r.canceled) { setQuestionImage(r.assets[0]); setRemoveImage(false); }
                      }}
                    >
                      <Ionicons name="image-outline" size={18} color={COLORS.primary} />
                      <Text style={styles.pickImgText}>{questionImage ? 'Change Image' : 'Add Image'}</Text>
                    </TouchableOpacity>
                    {questionImage && (
                      <TouchableOpacity
                        style={styles.removeImgBtn}
                        onPress={() => { setQuestionImage(null); setRemoveImage(true); }}
                      >
                        <Ionicons name="trash-outline" size={16} color={COLORS.error} />
                        <Text style={styles.removeImgText}>Remove</Text>
                      </TouchableOpacity>
                    )}
                  </View>
                  {questionImage && !questionImage.existing && (
                    <Image source={{ uri: questionImage.uri }} style={styles.imgPreview} resizeMode="cover" />
                  )}
                  {questionImage && questionImage.existing && (
                    <View style={styles.existingImgBadge}>
                      <Ionicons name="checkmark-circle" size={14} color={COLORS.success} />
                      <Text style={styles.existingImgText}>Image already saved</Text>
                    </View>
                  )}
                </View>

                {/* Current correct answer summary */}
                <View style={styles.correctSummary}>
                  <Ionicons name="checkmark-circle" size={16} color={COLORS.success} />
                  <Text style={styles.correctSummaryText}>
                    Correct Answer: <Text style={{ color: COLORS.success, fontFamily: FONTS.bold }}>
                      Option {letters[correctIdx]}{options[correctIdx] ? ` — "${options[correctIdx]}"` : ''}
                    </Text>
                  </Text>
                </View>
              </ScrollView>

              <View style={styles.sheetFooter}>
                <AppButton title="Cancel" onPress={() => setQuestionModal(false)} variant="outline" size="md" fullWidth={false} style={{ flex: 1, marginRight: SPACING.sm }} />
                <AppButton
                  title={editingQuestion ? 'Update' : 'Save Question'}
                  onPress={handleSaveQuestion}
                  loading={saving}
                  size="md"
                  fullWidth={false}
                  style={{ flex: 1 }}
                />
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
  headerTitle: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xl, color: COLORS.textPrimary },
  headerSub: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  addBtn: { width: 40, height: 40, borderRadius: 20, backgroundColor: COLORS.primary, alignItems: 'center', justifyContent: 'center' },
  stepHint: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: COLORS.bgSection, padding: SPACING.md, borderRadius: RADIUS.md, marginBottom: SPACING.sm },
  stepHintText: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.primary },
  list: { padding: SPACING.base, paddingBottom: SPACING['2xl'] },

  // Pick cards (step 1 & 2)
  pickCard: { marginBottom: SPACING.sm, borderRadius: RADIUS.lg, overflow: 'hidden' },
  pickGrad: { flexDirection: 'row', alignItems: 'center', padding: SPACING.base, borderRadius: RADIUS.lg, borderWidth: 1, borderColor: COLORS.border, gap: SPACING.md },
  pickIcon: { width: 46, height: 46, borderRadius: 23, backgroundColor: COLORS.primary + '33', alignItems: 'center', justifyContent: 'center' },
  pickInfo: { flex: 1 },
  pickTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  pickSub: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: 3 },

  // Quiz card
  quizCard: { marginBottom: SPACING.sm, borderRadius: RADIUS.lg, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border },
  quizCardGrad: { padding: SPACING.base },
  quizCardTop: { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm },
  quizTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  quizDesc: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginTop: 3 },
  quizMeta: { flexDirection: 'row', gap: SPACING.sm, marginTop: 6, flexWrap: 'wrap' },
  badge: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'COLORS.border', paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  badgeText: { fontFamily: FONTS.medium, fontSize: 10, color: COLORS.textMuted },
  quizCardActions: { gap: 5, alignItems: 'center' },
  questionsBtn: { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: 'rgba(108,99,255,0.15)', paddingHorizontal: SPACING.sm, paddingVertical: SPACING.xs, borderRadius: RADIUS.full, marginBottom: 4 },
  questionsBtnText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, color: COLORS.primary },
  actionBtn: { width: 32, height: 32, borderRadius: 16, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },

  // Questions view
  quizInfoBar: { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.base, paddingBottom: SPACING.sm },
  backSmall: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  backSmallText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.primary },
  quizInfoCard: { flexDirection: 'row', alignItems: 'center', marginHorizontal: SPACING.base, marginBottom: SPACING.sm, backgroundColor: COLORS.bgCard, borderRadius: RADIUS.lg, padding: SPACING.md, borderWidth: 1, borderColor: COLORS.border, gap: SPACING.sm },
  quizInfoTitle: { flex: 1, fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  quizInfoSub: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 2 },
  addQBtn: { borderRadius: RADIUS.md, overflow: 'hidden' },
  addQBtnGrad: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm },
  addQBtnText: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: '#fff' },

  // Empty
  empty: { alignItems: 'center', marginTop: 50, paddingHorizontal: SPACING.xl },
  emptyTitle: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.lg, color: COLORS.textSecondary, marginTop: SPACING.md },
  emptyHint: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textMuted, textAlign: 'center', marginTop: SPACING.sm },

  // Modal sheet
  overlay: { flex: 1, backgroundColor: 'rgba(0,0,0,0.75)', justifyContent: 'flex-end' },
  sheet: { backgroundColor: COLORS.white, borderTopLeftRadius: RADIUS.xl, borderTopRightRadius: RADIUS.xl, maxHeight: '92%', overflow: 'hidden' },
  sheetHeader: { flexDirection: 'row', alignItems: 'center', padding: SPACING.base, gap: SPACING.sm },
  sheetTitle: { flex: 1, fontFamily: FONTS.bold, fontSize: FONT_SIZES.lg, color: '#fff' },
  sheetBody: { padding: SPACING.base, maxHeight: 480 },
  sheetFooter: { flexDirection: 'row', padding: SPACING.base, borderTopWidth: 1, borderTopColor: 'rgba(255,255,255,0.08)' },

  // Quiz modal specifics
  crumbRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: SPACING.md, backgroundColor: COLORS.bgSection, padding: SPACING.sm, borderRadius: RADIUS.md },
  crumbText: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary },
  toggleRow: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingVertical: SPACING.sm, borderBottomWidth: 1, borderBottomColor: 'rgba(255,255,255,0.06)', marginBottom: SPACING.sm },
  toggleLabel: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.base, color: COLORS.textPrimary },
  toggleSub: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, marginTop: 2 },

  // Question modal specifics
  optionsLabel: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  noteBox: { flexDirection: 'row', alignItems: 'flex-start', gap: 7, backgroundColor: 'rgba(78,205,196,0.08)', padding: SPACING.sm, borderRadius: RADIUS.md, marginBottom: SPACING.md },
  noteText: { flex: 1, fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.success, lineHeight: 18 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, marginBottom: SPACING.sm, padding: SPACING.sm, borderRadius: RADIUS.md, backgroundColor: 'rgba(255,255,255,0.03)', borderWidth: 1, borderColor: 'transparent' },
  optionRowCorrect: { backgroundColor: 'rgba(78,205,196,0.06)', borderColor: 'rgba(78,205,196,0.3)' },
  radio: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, borderColor: COLORS.textMuted, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  radioActive: { borderColor: COLORS.success },
  radioDot: { width: 10, height: 10, borderRadius: 5, backgroundColor: COLORS.success },
  optBadge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  optBadgeText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.sm },
  correctSummary: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: 'rgba(78,205,196,0.08)', padding: SPACING.md, borderRadius: RADIUS.md, marginTop: SPACING.sm },
  correctSummaryText: { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, flex: 1 },
  // Image upload styles
  imgSection:     { marginBottom: SPACING.md, padding: SPACING.md, backgroundColor: COLORS.bgSection, borderRadius: RADIUS.md },
  imgLabel:       { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textSecondary, marginBottom: SPACING.sm },
  imgRow:         { flexDirection: 'row', gap: SPACING.sm, marginBottom: SPACING.sm },
  pickImgBtn:     { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.primaryBg, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.md, borderWidth: 1, borderColor: COLORS.primaryLight },
  pickImgText:    { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.primary },
  removeImgBtn:   { flexDirection: 'row', alignItems: 'center', gap: 6, backgroundColor: COLORS.errorBg, paddingHorizontal: SPACING.md, paddingVertical: SPACING.sm, borderRadius: RADIUS.md },
  removeImgText:  { fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.error },
  imgPreview:     { width: '100%', height: 140, borderRadius: RADIUS.md, backgroundColor: COLORS.border },
  existingImgBadge: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  existingImgText:  { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.success },
});

export default AdminQuizzesScreen;
