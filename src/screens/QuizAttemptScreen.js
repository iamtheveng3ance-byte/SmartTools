import { usePreventRemove } from '@react-navigation/native';
import React, { useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCampus } from '../services/CampusContext';
import { isAuto, isBlank, marksFor, scoreOf, useQuizzes } from '../services/QuizContext';

export default function QuizAttemptScreen({ route, navigation, theme }) {
  const insets = useSafeAreaInsets();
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
    Alert.alert('Attempt chhor dein?', 'Jawab save nahi honge.', [
      { text: 'Ruk jayein', style: 'cancel' },
      { text: 'Chhor dein', style: 'destructive', onPress: () => navigation.dispatch(data.action) },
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
    Alert.alert('Quiz submit karein?', left ? `${left} sawal khali hain.` : 'Submit ke baad jawab nahi badlenge.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Submit',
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
        return Alert.alert(`Q${i + 1}: marks 0 se ${q.marks} tak hon`);
      }
      manual[q.id] = value;
    }
    saveMarks(attempt.id, manual);
    setDraftMarks({});
    Alert.alert('Marks save ho gaye');
  };

  const retake = () =>
    Alert.alert('Dobara attempt?', 'Is student ke purane jawab aur marks delete ho jayenge.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Delete',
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
        <Text style={[styles.heading, { color: theme.text }]}>Quiz submit ho gayi</Text>
        <Text style={{ color: theme.secondary, marginBottom: 20 }}>Phone teacher ko wapas dein.</Text>
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary, alignSelf: 'stretch' }]}
          onPress={() => setJustSubmitted(false)}
        >
          <Text style={styles.buttonText}>Teacher: marking kholein</Text>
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
    if (isBlank(a)) return '(khali)';
    if (q.type === 'mcq') return q.options[a];
    if (q.type === 'tf') return a ? 'True' : 'False';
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
          {result ? ` · Score: ${result.score}/${result.total}${result.pending ? ` (${result.pending} sawal ki marking baqi)` : ''}` : ''}
        </Text>

        {questions.map((q, i) => (
          <View key={q.id} style={[styles.card, card]}>
            <Text style={{ color: theme.secondary, marginBottom: 4 }}>Q{i + 1} · {q.marks} marks</Text>
            <Text style={{ color: theme.text, fontSize: 15, marginBottom: 10 }}>{q.text}</Text>

            {!attempt && q.type === 'mcq' &&
              q.options.map((o, n) =>
                choice(answers[q.id] === n, o, () => setAnswers((a) => ({ ...a, [q.id]: n })), n)
              )}
            {!attempt && q.type === 'tf' &&
              [true, false].map((v) =>
                choice(answers[q.id] === v, v ? 'True' : 'False', () => setAnswers((a) => ({ ...a, [q.id]: v })), String(v))
              )}
            {!attempt && !isAuto(q) && (
              <TextInput
                style={[input, q.type === 'long' ? styles.long : styles.short]}
                placeholder="Jawab likhein"
                placeholderTextColor={theme.secondary}
                multiline
                value={answers[q.id] || ''}
                onChangeText={(v) => setAnswers((a) => ({ ...a, [q.id]: v }))}
              />
            )}

            {attempt && (
              <>
                <Text style={{ color: theme.text }}>Jawab: {answerText(q)}</Text>
                {isAuto(q) && (
                  <Text style={{ color: theme.primary, marginTop: 6 }}>
                    {attempt.answers[q.id] === q.correct ? '✓ Sahi' : `✗ Ghalat. Sahi: ${q.type === 'mcq' ? q.options[q.correct] : q.correct ? 'True' : 'False'}`}
                    {' · '}{marksFor(attempt, q)}/{q.marks}
                  </Text>
                )}
                {!isAuto(q) && (
                  <>
                    {!!q.answerGuide && (
                      <Text style={{ color: theme.secondary, marginTop: 6 }}>Model jawab: {q.answerGuide}</Text>
                    )}
                    <TextInput
                      style={[input, { marginTop: 8 }]}
                      keyboardType="decimal-pad"
                      placeholder={`Marks (0 - ${q.marks})`}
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
            <Text style={styles.buttonText}>Submit</Text>
          </TouchableOpacity>
        ) : (
          <>
            {questions.some((q) => !isAuto(q)) && (
              <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={save}>
                <Text style={styles.buttonText}>Marks save karein</Text>
              </TouchableOpacity>
            )}
            <TouchableOpacity style={styles.retake} onPress={retake}>
              <Text style={{ color: theme.secondary }}>Attempt delete karke dobara lein</Text>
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