import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  View, Text, StyleSheet, TouchableOpacity,
  Animated, Alert, StatusBar, ScrollView,
  BackHandler, Image, Dimensions,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { Audio } from 'expo-av';
import GradientBackground from '../../components/GradientBackground';
import LoadingOverlay from '../../components/LoadingOverlay';
import { COLORS, FONTS, FONT_SIZES, RADIUS, SPACING, SHADOWS, API_BASE_URL } from '../../constants';
import { customerAPI } from '../../services/api';

// Base server URL — strips /api so images resolve correctly
// e.g. http://10.0.2.2:8080/api → http://10.0.2.2:8080
const SERVER_URL = API_BASE_URL.replace('/api', '');

const { width } = Dimensions.get('window');
const OPTION_LETTERS = ['A', 'B', 'C', 'D'];
const OPTION_COLORS  = ['#3B82F6', '#8B5CF6', '#0891B2', '#D97706'];

// ── Sound helper ──────────────────────────────────────────────
const playSound = async (type) => {
  try {
    const { sound } = await Audio.Sound.createAsync(
      type === 'correct'
        ? require('../../../assets/sounds/correct.mp3')
        : require('../../../assets/sounds/wrong.mp3')
    );
    await sound.playAsync();
    sound.setOnPlaybackStatusUpdate(s => { if (s.didJustFinish) sound.unloadAsync(); });
  } catch (_) {}
};

// ── Timer bar ─────────────────────────────────────────────────
const TimerBar = ({ timeLeft, totalTime }) => {
  const pct   = timeLeft / totalTime;
  const color = pct > 0.5 ? COLORS.success : pct > 0.25 ? COLORS.warning : COLORS.error;
  const mins  = Math.floor(timeLeft / 60);
  const secs  = timeLeft % 60;
  return (
    <View style={timerStyles.wrap}>
      <View style={timerStyles.bar}>
        <View style={[timerStyles.fill, { width: `${pct * 100}%`, backgroundColor: color }]} />
      </View>
      <Text style={[timerStyles.label, { color }]}>
        {mins}:{secs.toString().padStart(2, '0')}
      </Text>
    </View>
  );
};
const timerStyles = StyleSheet.create({
  wrap:  { flexDirection: 'row', alignItems: 'center', paddingHorizontal: SPACING.base, gap: SPACING.sm, marginBottom: SPACING.sm },
  bar:   { flex: 1, height: 6, backgroundColor: COLORS.bgSection, borderRadius: RADIUS.full, overflow: 'hidden' },
  fill:  { height: '100%', borderRadius: RADIUS.full },
  label: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.sm, width: 38, textAlign: 'right' },
});

// ── MCQ Option button ─────────────────────────────────────────
const OptionBtn = ({ text, index, selected, isCorrect, isWrong, onPress, answered }) => {
  const scaleAnim = useRef(new Animated.Value(1)).current;

  const getBg = () => {
    if (!answered) return selected ? OPTION_COLORS[index] + '18' : COLORS.white;
    if (isCorrect)  return COLORS.successBg;
    if (isWrong)    return COLORS.errorBg;
    return COLORS.white;
  };
  const getBorder = () => {
    if (!answered) return selected ? OPTION_COLORS[index] : COLORS.border;
    if (isCorrect)  return COLORS.success;
    if (isWrong)    return COLORS.error;
    return COLORS.border;
  };

  const handlePress = () => {
    if (answered) return;
    Animated.sequence([
      Animated.timing(scaleAnim, { toValue: 0.97, duration: 70, useNativeDriver: true }),
      Animated.timing(scaleAnim, { toValue: 1,    duration: 70, useNativeDriver: true }),
    ]).start();
    onPress();
  };

  return (
    <Animated.View style={{ transform: [{ scale: scaleAnim }], marginBottom: SPACING.sm }}>
      <TouchableOpacity
        onPress={handlePress}
        activeOpacity={answered ? 1 : 0.85}
        style={[
          optStyles.btn,
          { backgroundColor: getBg(), borderColor: getBorder() },
          (isCorrect || isWrong) && optStyles.answeredBtn,
        ]}
      >
        {/* Letter circle */}
        <View style={[
          optStyles.letter,
          {
            backgroundColor: answered
              ? (isCorrect ? COLORS.success : isWrong ? COLORS.error : OPTION_COLORS[index] + '30')
              : (selected   ? OPTION_COLORS[index] : OPTION_COLORS[index] + '20'),
          }
        ]}>
          <Text style={[
            optStyles.letterText,
            { color: (selected && !answered) || isCorrect || isWrong ? '#fff' : OPTION_COLORS[index] }
          ]}>
            {OPTION_LETTERS[index]}
          </Text>
        </View>

        {/* Option text */}
        <Text style={[
          optStyles.text,
          isCorrect && { color: COLORS.success, fontFamily: FONTS.semiBold },
          isWrong   && { color: COLORS.error },
        ]}>
          {text}
        </Text>

        {/* Result icon */}
        {answered && (
          isCorrect
            ? <Ionicons name="checkmark-circle" size={20} color={COLORS.success} />
            : isWrong
              ? <Ionicons name="close-circle" size={20} color={COLORS.error} />
              : null
        )}
      </TouchableOpacity>
    </Animated.View>
  );
};
const optStyles = StyleSheet.create({
  btn: {
    flexDirection: 'row', alignItems: 'center',
    borderRadius: RADIUS.lg, borderWidth: 1.5,
    padding: SPACING.md, gap: SPACING.md,
    backgroundColor: COLORS.white,
    ...SHADOWS.sm,
  },
  answeredBtn: { ...SHADOWS.sm },
  letter: { width: 34, height: 34, borderRadius: 17, alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
  letterText: { fontFamily: FONTS.bold, fontSize: FONT_SIZES.sm },
  text: { flex: 1, fontFamily: FONTS.medium, fontSize: FONT_SIZES.base, color: COLORS.textPrimary, lineHeight: 22 },
});

// ── Main Screen ───────────────────────────────────────────────
const QuizPlayScreen = ({ route, navigation }) => {
  const { quiz, uuid } = route.params;

  const [questions,     setQuestions]     = useState([]);
  const [currentIndex,  setCurrentIndex]  = useState(0);
  const [selectedOption,setSelectedOption]= useState(null);
  const [answered,      setAnswered]      = useState(false);
  const [score,         setScore]         = useState(0);
  const [correctCount,  setCorrectCount]  = useState(0);
  const [wrongCount,    setWrongCount]    = useState(0);
  const [timeLeft,      setTimeLeft]      = useState(quiz.timeLimit || 600);
  const [loading,       setLoading]       = useState(true);
  const [quizFinished,  setQuizFinished]  = useState(false);
  const [answers,       setAnswers]       = useState([]);
  const [imgError,      setImgError]      = useState({});

  const timerRef   = useRef(null);
  const slideAnim  = useRef(new Animated.Value(0)).current;
  const scoreAnim  = useRef(new Animated.Value(1)).current;
  const totalTime  = quiz.timeLimit || 600;

  // Back handler
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (!quizFinished) {
        Alert.alert('ප්‍රශ්නාවලිය නවත්වන්නද? / Quit Quiz?', 'Your progress will be lost.', [
          { text: 'Continue', style: 'cancel' },
          { text: 'Quit', onPress: () => navigation.goBack() },
        ]);
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [quizFinished]);

  useEffect(() => { loadQuestions(); }, []);

  const loadQuestions = async () => {
    try {
      const res = await customerAPI.getQuestions(quiz.id);
      setQuestions(res.data?.length ? res.data : (quiz.questions || []));
    } catch {
      setQuestions(quiz.questions || []);
    } finally {
      setLoading(false);
    }
  };

  // Timer
  useEffect(() => {
    if (loading || quizFinished || questions.length === 0) return;
    timerRef.current = setInterval(() => {
      setTimeLeft(t => {
        if (t <= 1) { clearInterval(timerRef.current); finishQuiz(); return 0; }
        return t - 1;
      });
    }, 1000);
    return () => clearInterval(timerRef.current);
  }, [loading, quizFinished, questions]);

  const animateSlide = () => {
    slideAnim.setValue(40);
    Animated.spring(slideAnim, { toValue: 0, friction: 8, useNativeDriver: true }).start();
  };
  const animateScore = () => {
    Animated.sequence([
      Animated.timing(scoreAnim, { toValue: 1.35, duration: 140, useNativeDriver: true }),
      Animated.timing(scoreAnim, { toValue: 1,    duration: 140, useNativeDriver: true }),
    ]).start();
  };

  const handleSelect = useCallback(async (optIdx) => {
    if (answered) return;
    setSelectedOption(optIdx);
    setAnswered(true);

    const q = questions[currentIndex];
    const correct = optIdx === q.correctAnswer;
    await playSound(correct ? 'correct' : 'wrong');

    setAnswers(prev => [...prev, { question: q, selected: optIdx, correct }]);
    if (correct) { setScore(s => s + 10); setCorrectCount(c => c + 1); animateScore(); }
    else { setWrongCount(w => w + 1); }

    setTimeout(() => {
      if (currentIndex + 1 >= questions.length) finishQuiz();
      else { setCurrentIndex(i => i + 1); setSelectedOption(null); setAnswered(false); animateSlide(); }
    }, 1600);
  }, [answered, currentIndex, questions]);

  const finishQuiz = () => {
    clearInterval(timerRef.current);
    setQuizFinished(true);
  };

  if (loading) return <LoadingOverlay visible text="Loading quiz..." />;

  // ── RESULTS ───────────────────────────────────────────────
  if (quizFinished) {
    const total = questions.length;
    const pct   = total > 0 ? Math.round((correctCount / total) * 100) : 0;
    const grade = pct >= 80 ? { label: 'විශිෂ්ට! · Excellent!',   color: COLORS.success, icon: 'trophy'         }
                : pct >= 60 ? { label: 'හොඳයි! · Good Job!',      color: COLORS.warning, icon: 'ribbon'         }
                : pct >= 40 ? { label: 'දිගටම යන්න · Keep Going', color: COLORS.primary, icon: 'school'         }
                :             { label: 'නැවත උත්සාහ කරන්න · Try Again', color: COLORS.error, icon: 'refresh-circle' };

    return (
      <View style={styles.page}>
        <StatusBar barStyle="dark-content" backgroundColor={COLORS.bgPage} />
        <ScrollView contentContainerStyle={styles.resultsScroll}>
          {/* Grade header */}
          <View style={[styles.gradeHeader, { backgroundColor: grade.color }]}>
            <Ionicons name={grade.icon} size={52} color="#fff" />
            <Text style={styles.gradeLabel}>{grade.label}</Text>
            <Text style={styles.quizNameResult}>{quiz.title}</Text>
          </View>

          {/* Score circle */}
          <View style={styles.scoreCircleWrap}>
            <View style={[styles.scoreCircle, { borderColor: grade.color }]}>
              <Text style={[styles.scorePct, { color: grade.color }]}>{pct}%</Text>
              <Text style={styles.scoreSubLabel}>Score</Text>
            </View>
          </View>

          {/* Stat chips */}
          <View style={styles.statsRow}>
            {[
              { icon: 'checkmark-circle', label: 'Correct',   value: correctCount, color: COLORS.success },
              { icon: 'close-circle',     label: 'Wrong',     value: wrongCount,   color: COLORS.error   },
              { icon: 'star',             label: 'Points',    value: score,        color: COLORS.primary },
              { icon: 'help-circle',      label: 'Total',     value: total,        color: COLORS.textMuted},
            ].map(s => (
              <View key={s.label} style={[styles.statCard, { borderTopColor: s.color }]}>
                <Ionicons name={s.icon} size={20} color={s.color} />
                <Text style={[styles.statValue, { color: s.color }]}>{s.value}</Text>
                <Text style={styles.statLabel}>{s.label}</Text>
              </View>
            ))}
          </View>

          {/* Answer review */}
          <Text style={styles.reviewHeading}>පිළිතුරු සමාලෝචනය · Answer Review</Text>
          {answers.map((a, i) => (
            <View key={i} style={[styles.reviewCard, { borderLeftColor: a.correct ? COLORS.success : COLORS.error }]}>
              <View style={styles.reviewTop}>
                <View style={[styles.reviewNum, { backgroundColor: a.correct ? COLORS.successBg : COLORS.errorBg }]}>
                  <Text style={[styles.reviewNumText, { color: a.correct ? COLORS.success : COLORS.error }]}>Q{i + 1}</Text>
                </View>
                <Text style={styles.reviewQ} numberOfLines={3}>{a.question.text}</Text>
                <Ionicons name={a.correct ? 'checkmark-circle' : 'close-circle'} size={18} color={a.correct ? COLORS.success : COLORS.error} />
              </View>
              <View style={styles.reviewAnswers}>
                <Text style={styles.reviewYourLabel}>Your answer: </Text>
                <Text style={[styles.reviewYourVal, { color: a.correct ? COLORS.success : COLORS.error }]}>
                  {a.question.options?.[a.selected] || `Option ${a.selected + 1}`}
                </Text>
              </View>
              {!a.correct && (
                <View style={styles.reviewAnswers}>
                  <Text style={styles.reviewYourLabel}>Correct: </Text>
                  <Text style={[styles.reviewYourVal, { color: COLORS.success }]}>
                    {a.question.options?.[a.question.correctAnswer] || `Option ${a.question.correctAnswer + 1}`}
                  </Text>
                </View>
              )}
            </View>
          ))}

          {/* Action buttons */}
          <View style={styles.resultBtns}>
            <TouchableOpacity style={styles.retryBtn} onPress={() => {
              setCurrentIndex(0); setScore(0); setCorrectCount(0); setWrongCount(0);
              setSelectedOption(null); setAnswered(false); setAnswers([]);
              setTimeLeft(totalTime); setQuizFinished(false);
            }}>
              <Ionicons name="refresh" size={16} color={COLORS.primary} />
              <Text style={styles.retryText}>නැවත කරන්න · Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity style={styles.doneBtn} onPress={() => navigation.goBack()}>
              <Ionicons name="checkmark" size={16} color="#fff" />
              <Text style={styles.doneBtnText}>ඉවරයි · Done</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </View>
    );
  }

  // ── QUIZ PLAY ─────────────────────────────────────────────
  const q = questions[currentIndex];
  if (!q) return null;

  const hasImage = q.imageUrl && q.imageUrl.trim() !== '';
  const imageUri = hasImage
    ? (q.imageUrl.startsWith('http')
        ? q.imageUrl
        : `${SERVER_URL}/${q.imageUrl.replace(/^\/+/, '')}`)
    : null;

  return (
    <View style={styles.page}>
      <StatusBar barStyle="dark-content" backgroundColor={COLORS.bgPage} />

      {/* Top bar */}
      <View style={styles.topBar}>
        <TouchableOpacity
          style={styles.quitBtn}
          onPress={() => Alert.alert('Quit?', 'Your progress will be lost.', [
            { text: 'Continue', style: 'cancel' },
            { text: 'Quit', onPress: () => navigation.goBack() },
          ])}
        >
          <Ionicons name="close" size={20} color={COLORS.textSecondary} />
        </TouchableOpacity>

        {/* Progress */}
        <View style={styles.progressWrap}>
          <View style={styles.progressBar}>
            <View style={[styles.progressFill, { width: `${((currentIndex + 1) / questions.length) * 100}%` }]} />
          </View>
          <Text style={styles.progressText}>{currentIndex + 1}/{questions.length}</Text>
        </View>

        {/* Live score */}
        <Animated.View style={[styles.scorePill, { transform: [{ scale: scoreAnim }] }]}>
          <Ionicons name="star" size={13} color={COLORS.gold} />
          <Text style={styles.scorePillText}>{score}</Text>
        </Animated.View>
      </View>

      {/* Timer */}
      <TimerBar timeLeft={timeLeft} totalTime={totalTime} />

      <ScrollView contentContainerStyle={styles.quizScroll} showsVerticalScrollIndicator={false}>
        <Animated.View style={{ transform: [{ translateY: slideAnim }] }}>

          {/* Question card */}
          <View style={styles.questionCard}>
            <View style={styles.qNumRow}>
              <View style={styles.qNumBadge}>
                <Text style={styles.qNumText}>ප්‍රශ්නය / Question {currentIndex + 1}</Text>
              </View>
            </View>

            <Text style={styles.questionText}>{q.text}</Text>

            {/* Optional question image */}
            {hasImage && !imgError[currentIndex] && imageUri && (
              <View style={styles.questionImgWrap}>
                <Image
                  source={{ uri: imageUri }}
                  style={styles.questionImg}
                  resizeMode="contain"
                  onError={(e) => {
                    console.log('Image load error:', imageUri, e.nativeEvent?.error);
                    setImgError(prev => ({ ...prev, [currentIndex]: true }));
                  }}
                  onLoad={() => console.log('Image loaded:', imageUri)}
                />
              </View>
            )}
            {hasImage && imgError[currentIndex] && (
              <View style={styles.imgErrorWrap}>
                <Ionicons name="image-outline" size={28} color={COLORS.textMuted} />
                <Text style={styles.imgErrorText}>Image could not be loaded</Text>
              </View>
            )}
          </View>

          {/* MCQ Options */}
          <View style={styles.optionsWrap}>
            {(q.options || []).map((opt, i) => (
              <OptionBtn
                key={i}
                text={opt}
                index={i}
                selected={selectedOption === i}
                isCorrect={answered && i === q.correctAnswer}
                isWrong={answered && selectedOption === i && i !== q.correctAnswer}
                onPress={() => handleSelect(i)}
                answered={answered}
              />
            ))}
          </View>

          {/* Feedback banner */}
          {answered && (
            <View style={[
              styles.feedbackBanner,
              selectedOption === q.correctAnswer ? styles.feedbackCorrect : styles.feedbackWrong,
            ]}>
              <Ionicons
                name={selectedOption === q.correctAnswer ? 'checkmark-circle' : 'close-circle'}
                size={22}
                color={selectedOption === q.correctAnswer ? COLORS.success : COLORS.error}
              />
              <Text style={[
                styles.feedbackText,
                { color: selectedOption === q.correctAnswer ? COLORS.success : COLORS.error },
              ]}>
                {selectedOption === q.correctAnswer
                  ? 'නිවැරදි! +10 ලකුණු · Correct! +10 pts'
                  : `වැරදි · Wrong! නිවැරදි: ${q.options?.[q.correctAnswer]}`}
              </Text>
            </View>
          )}
        </Animated.View>
      </ScrollView>
    </View>
  );
};

const styles = StyleSheet.create({
  page: { flex: 1, backgroundColor: COLORS.bgPage },

  // Top bar
  topBar: { flexDirection: 'row', alignItems: 'center', paddingTop: 52, paddingHorizontal: SPACING.base, paddingBottom: SPACING.sm, gap: SPACING.sm, backgroundColor: COLORS.white, borderBottomWidth: 1, borderBottomColor: COLORS.border },
  quitBtn: { width: 36, height: 36, borderRadius: 18, backgroundColor: COLORS.bgSection, alignItems: 'center', justifyContent: 'center' },
  progressWrap: { flex: 1, gap: 4 },
  progressBar:  { height: 6, backgroundColor: COLORS.bgSection, borderRadius: RADIUS.full, overflow: 'hidden' },
  progressFill: { height: '100%', backgroundColor: COLORS.primary, borderRadius: RADIUS.full },
  progressText: { fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, color: COLORS.textMuted, textAlign: 'right' },
  scorePill:    { flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: COLORS.goldBg, paddingHorizontal: SPACING.sm, paddingVertical: 5, borderRadius: RADIUS.full, borderWidth: 1, borderColor: COLORS.goldLight },
  scorePillText:{ fontFamily: FONTS.bold, fontSize: FONT_SIZES.sm, color: COLORS.gold },

  quizScroll: { padding: SPACING.base, paddingBottom: SPACING['2xl'] },

  // Question card
  questionCard: { backgroundColor: COLORS.white, borderRadius: RADIUS.xl, padding: SPACING.lg, marginBottom: SPACING.base, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.md },
  qNumRow:      { marginBottom: SPACING.sm },
  qNumBadge:    { alignSelf: 'flex-start', backgroundColor: COLORS.primaryBg, paddingHorizontal: SPACING.sm, paddingVertical: 3, borderRadius: RADIUS.full },
  qNumText:     { fontFamily: FONTS.medium, fontSize: FONT_SIZES.xs, color: COLORS.primary },
  questionText: { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.lg, color: COLORS.textPrimary, lineHeight: 28 },

  // Question image
  questionImgWrap: { marginTop: SPACING.md, borderRadius: RADIUS.md, overflow: 'hidden', borderWidth: 1, borderColor: COLORS.border, backgroundColor: COLORS.bgSection },
  questionImg:     { width: '100%', height: 200 },
  imgErrorWrap:    { marginTop: SPACING.md, flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md, backgroundColor: COLORS.bgSection, borderRadius: RADIUS.md },
  imgErrorText:    { fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textMuted },

  // Options
  optionsWrap: { gap: 0 },

  // Feedback
  feedbackBanner: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm, padding: SPACING.md, borderRadius: RADIUS.lg, borderWidth: 1, marginTop: SPACING.sm },
  feedbackCorrect:{ backgroundColor: COLORS.successBg, borderColor: COLORS.successLight },
  feedbackWrong:  { backgroundColor: COLORS.errorBg,   borderColor: COLORS.errorLight   },
  feedbackText:   { flex: 1, fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, lineHeight: 20 },

  // Results
  resultsScroll: { paddingBottom: SPACING['2xl'] },
  gradeHeader:   { alignItems: 'center', paddingTop: 60, paddingBottom: SPACING['2xl'], paddingHorizontal: SPACING.lg },
  gradeLabel:    { fontFamily: FONTS.extraBold, fontSize: FONT_SIZES['3xl'], color: '#fff', marginTop: SPACING.sm },
  quizNameResult:{ fontFamily: FONTS.regular, fontSize: FONT_SIZES.base, color: 'rgba(255,255,255,0.8)', marginTop: 4 },
  scoreCircleWrap:{ alignItems: 'center', marginTop: -40, marginBottom: SPACING.lg },
  scoreCircle:    { width: 96, height: 96, borderRadius: 48, borderWidth: 3, backgroundColor: COLORS.white, alignItems: 'center', justifyContent: 'center', ...SHADOWS.lg },
  scorePct:       { fontFamily: FONTS.extraBold, fontSize: FONT_SIZES['2xl'] },
  scoreSubLabel:  { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  statsRow:       { flexDirection: 'row', marginHorizontal: SPACING.base, gap: SPACING.sm, marginBottom: SPACING.lg },
  statCard:       { flex: 1, backgroundColor: COLORS.white, borderRadius: RADIUS.lg, padding: SPACING.md, alignItems: 'center', gap: 4, borderTopWidth: 3, ...SHADOWS.sm },
  statValue:      { fontFamily: FONTS.extraBold, fontSize: FONT_SIZES.xl },
  statLabel:      { fontFamily: FONTS.regular, fontSize: FONT_SIZES.xs, color: COLORS.textMuted },
  reviewHeading:  { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.textPrimary, marginHorizontal: SPACING.base, marginBottom: SPACING.sm },
  reviewCard:     { backgroundColor: COLORS.white, marginHorizontal: SPACING.base, marginBottom: SPACING.sm, borderRadius: RADIUS.md, padding: SPACING.md, borderLeftWidth: 4, borderWidth: 1, borderColor: COLORS.border, ...SHADOWS.sm },
  reviewTop:      { flexDirection: 'row', alignItems: 'flex-start', gap: SPACING.sm, marginBottom: SPACING.sm },
  reviewNum:      { paddingHorizontal: 8, paddingVertical: 3, borderRadius: RADIUS.full },
  reviewNumText:  { fontFamily: FONTS.bold, fontSize: FONT_SIZES.xs },
  reviewQ:        { flex: 1, fontFamily: FONTS.medium, fontSize: FONT_SIZES.sm, color: COLORS.textPrimary, lineHeight: 20 },
  reviewAnswers:  { flexDirection: 'row', alignItems: 'flex-start' },
  reviewYourLabel:{ fontFamily: FONTS.regular, fontSize: FONT_SIZES.sm, color: COLORS.textMuted },
  reviewYourVal:  { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.sm, flex: 1 },
  resultBtns:     { flexDirection: 'row', marginHorizontal: SPACING.base, marginTop: SPACING.lg, gap: SPACING.sm },
  retryBtn:       { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: RADIUS.lg, borderWidth: 1.5, borderColor: COLORS.primary, padding: SPACING.md },
  retryText:      { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: COLORS.primary },
  doneBtn:        { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6, borderRadius: RADIUS.lg, backgroundColor: COLORS.primary, padding: SPACING.md },
  doneBtnText:    { fontFamily: FONTS.semiBold, fontSize: FONT_SIZES.base, color: '#fff' },
});

export default QuizPlayScreen;
