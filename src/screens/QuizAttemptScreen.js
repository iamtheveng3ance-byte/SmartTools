import { usePreventRemove } from '@react-navigation/native';
import React, { useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCampus } from '../services/CampusContext';
import { isAuto, isBlank, marksFor, scoreOf, useQuizzes } from '../services/QuizContext';
import { useLanguage } from '../services/LanguageContext';

export default function QuizAttemptScreen({ route, navigation, theme }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { quizId, studentId } = route.params || {};
  const { students } = useCampus();
  const { quizzes, attemptFor, submitAttempt, saveMarks, deleteAttempt, loaded } = useQuizzes();
  const quiz = quizzes.find((q) => q.id === quizId);
  const student = students.find((s) => s.id === studentId);
  const attempt = attemptFor(quizId, studentId);

  const [answers, setAnswers] = useState({});
  const [draftMarks, setDraftMarks] = useState({});
  // Submit ke baad jawab turant nahi dikhte, taake phone teacher ko diya ja sake
  const [justSubmitted, setJustSubmitted] = useState(false);

  usePreventRemove(!attempt && Object.keys(answers).length > 0, ({ data }) =>
    Alert.alert(t('quizAttempt.leaveTitle'), t('quizAttempt.leaveBody'), [
      { text: t('quizAttempt.keepGoing'), style: 'cancel' },
      { text: t('quizAttempt.leave'), style: 'destructive', onPress: () => navigation.dispatch(data.action) },
    ])
  );

  if (!loaded || !quiz || !student) {
    return <View style={{ flex: 1, backgroundColor: theme.background }} />;
  }

  const card = { backgroundColor: theme.surface, borderColor: theme.border };
  const input = [styles.input, { color: theme.text, borderColor: theme.border }];
  const questions = attempt ? attempt.questions : quiz.questions;

  const submit = () => {
    const left = quiz.questions.filter((q) => isBlank(answers[q.id])).length;
    Alert.alert(t('quizAttempt.submitTitle'), left ? t('quizAttempt.blankQuestions', { count: left }) : t('quizAttempt.submitWarning'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('quizAttempt.submit'),
        onPress: () => {
          submitAttempt(quiz, studentId, answers);
          setJustSubmitted(true);
        },
      },
    ]);
  };

  const save = () => {
    const manual = { ...attempt.manual };
    for (const [i, q] of questions.entries()) {
      const text = draftMarks[q.id];
      if (text === undefined) continue;
      if (!text.trim()) {
        delete manual[q.id];
        continue;
      }
      const value = Number(text.trim().replace(',', '.'));
      if (!(value >= 0 && value <= q.marks)) {
        return Alert.alert(t('marking.range', { number: i + 1, marks: q.marks }));
      }
      manual[q.id] = value;
    }
    saveMarks(attempt.id, manual);
    setDraftMarks({});
    Alert.alert(t('marking.saved'));
  };

  const retake = () =>
    Alert.alert(t('quizAttempt.retakeTitle'), t('quizAttempt.retakeBody'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteAttempt(attempt.id);
          setAnswers({});
          setDraftMarks({});
          setJustSubmitted(false);
        },
      },
    ]);

  if (attempt && justSubmitted) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={[styles.heading, { color: theme.text }]}>{t('quizAttempt.submitted')}</Text>
        <Text style={{ color: theme.secondary, marginBottom: 20 }}>{t('quizAttempt.givePhoneBack')}</Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary, alignSelf: 'stretch' }]}
          onPress={() => setJustSubmitted(false)}
        >
          <Text style={styles.buttonText}>{t('quizAttempt.teacherMarking')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const choice = (selected, label, onPress, key) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      style={[styles.choice, { borderColor: selected ? theme.primary : theme.border, backgroundColor: selected ? theme.primary : 'transparent' }]}
    >
      <Text style={{ color: selected ? '#fff' : theme.text }}>{label}</Text>
    </TouchableOpacity>
  );

  const answerText = (q) => {
    const a = attempt.answers[q.id];
    if (isBlank(a)) return t('marking.emptyAnswer');
    if (q.type === 'mcq') return q.options[a];
    if (q.type === 'tf') return a ? t('quiz.true') : t('quiz.false');
    return a;
  };

  const result = attempt && scoreOf(attempt);

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <Text style={[styles.heading, { color: theme.text }]}>{student.rollNo} · {student.name}</Text>
        <Text style={{ color: theme.secondary, marginBottom: 12 }}>
          {quiz.title}
          {result ? ` · ${t('quizAttempt.score', { score: result.score, total: result.total })}${result.pending ? ` (${t('quizAttempt.markingPending', { count: result.pending })})` : ''}` : ''}
        </Text>

        {questions.map((q, i) => (
          <View key={q.id} style={[styles.card, card]}>
            <Text style={{ color: theme.secondary, marginBottom: 4 }}>{t('quiz.questionSummary', { number: i + 1, type: t(`quiz.type.${q.type}`), marks: q.marks })}</Text>
            <Text style={{ color: theme.text, fontSize: 15, marginBottom: 10 }}>{q.text}</Text>

            {!attempt && q.type === 'mcq' &&
              q.options.map((o, n) =>
                choice(answers[q.id] === n, o, () => setAnswers((a) => ({ ...a, [q.id]: n })), n)
              )}
            {!attempt && q.type === 'tf' &&
              [true, false].map((v) =>
                choice(answers[q.id] === v, v ? t('quiz.true') : t('quiz.false'), () => setAnswers((a) => ({ ...a, [q.id]: v })), String(v))
              )}
            {!attempt && !isAuto(q) && (
              <TextInput
                style={[input, q.type === 'long' ? styles.long : styles.short]}
                placeholder={t('quizAttempt.answerPlaceholder')}
                placeholderTextColor={theme.secondary}
                multiline
                value={answers[q.id] || ''}
                onChangeText={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
              />
            )}

            {attempt && (
              <>
                <Text style={{ color: theme.text }}>{t('marking.answerLabel', { answer: answerText(q) })}</Text>
                {isAuto(q) && (
                  <Text style={{ color: theme.primary, marginTop: 6 }}>
                    {attempt.answers[q.id] === q.correct ? `✓ ${t('marking.correct')}` : `✗ ${t('quizAttempt.wrongCorrect', { answer: q.type === 'mcq' ? q.options[q.correct] : q.correct ? t('quiz.true') : t('quiz.false') })}`}
                    {' · '}{marksFor(attempt, q)}/{q.marks}
                  </Text>
                )}
                {!isAuto(q) && (
                  <>
                    {!!q.answerGuide && (
                      <Text style={{ color: theme.secondary, marginTop: 6 }}>{t('quiz.answerGuideLabel')} {q.answerGuide}</Text>
                    )}
                    <TextInput
                      style={[input, { marginTop: 8 }]}
                      keyboardType="decimal-pad"
                      placeholder={t('marking.marksRangePlaceholder', { marks: q.marks })}
                      placeholderTextColor={theme.secondary}
                      value={draftMarks[q.id] ?? String(marksFor(attempt, q) ?? '')}
                      onChangeText={(v) => setDraftMarks((d) => ({ ...d, [q.id]: v }))}
                    />
                  </>
                )}
              </>
            )}
          </View>
        ))}

        {!attempt ? (
          <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={submit}>
            <Text style={styles.buttonText}>{t('quizAttempt.submit')}</Text>
          </TouchableOpacity>
        ) : (
          <>
            {questions.some((q) => !isAuto(q)) && (
              <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={save}>
                <Text style={styles.buttonText}>{t('marking.saveMarks')}</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.retake} onPress={retake}>
              <Text style={{ color: theme.secondary }}>{t('quizAttempt.retake')}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', alignItems: 'center', padding: 24 },
  heading: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  choice: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 8 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12 },
  short: { minHeight: 70, textAlignVertical: 'top' },
  long: { minHeight: 150, textAlignVertical: 'top' },
  button: { borderRadius: 10, padding: 13, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  retake: { alignItems: 'center', paddingTop: 16 },
});