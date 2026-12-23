import { Ionicons } from '@expo/vector-icons';
import React, { useRef, useState } from 'react';
import {
  Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet,
  Text, TextInput, TouchableOpacity, View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { makeId, totalMarks, useQuizzes } from '../services/QuizContext';
import { useLanguage } from '../services/LanguageContext';

const TYPES = [
  { key: 'mcq', labelKey: 'quiz.type.mcq' },
  { key: 'tf', labelKey: 'quiz.type.tf' },
  { key: 'short', labelKey: 'quiz.type.short' },
  { key: 'long', labelKey: 'quiz.type.long' },
];

const blank = () => ({
  id: null, type: 'mcq', text: '', marks: '1',
  options: ['', '', '', ''], correct: null, answerGuide: '',
});

export default function QuizEditorScreen({ route, navigation, theme }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const scroll = useRef(null);
  const { quizzes, saveQuestion, deleteQuestion, renameQuiz } = useQuizzes();
  const quiz = quizzes.find((q) => q.id === route.params?.quizId);
  const [form, setForm] = useState(blank());
  const [title, setTitle] = useState(quiz?.title || '');

  if (!quiz) return <View style={{ flex: 1, backgroundColor: theme.background }} />;

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const card = { backgroundColor: theme.surface, borderColor: theme.border };
  const input = [styles.input, { color: theme.text, borderColor: theme.border }];

  const save = () => {
    const text = form.text.trim();
    const marks = Number(String(form.marks).replace(',', '.'));
    if (!text) return Alert.alert(t('quiz.questionRequired'));
    if (!(marks > 0)) return Alert.alert(t('quiz.marksPositive'));

    const question = { id: form.id || makeId(), type: form.type, text, marks };

    if (form.type === 'mcq') {
      const filled = form.options
        .map((optionText, i) => ({ text: optionText.trim(), i }))
        .filter((o) => o.text);
      if (filled.length < 2) return Alert.alert(t('quiz.twoOptions'));
      const correct = filled.findIndex((o) => o.i === form.correct);
      if (correct < 0) return Alert.alert(t('quiz.chooseCorrect'));
      question.options = filled.map((o) => o.text);
      question.correct = correct;
    } else if (form.type === 'tf') {
      if (typeof form.correct !== 'boolean') return Alert.alert(t('quiz.chooseTrueFalse'));
      question.correct = form.correct;
    } else {
      question.answerGuide = form.answerGuide.trim();
    }

    saveQuestion(quiz.id, question);
    setForm({ ...blank(), type: form.type, marks: form.marks });
  };

  const edit = (q) => {
    const options = [...(q.options || [])];
    while (options.length < 4) options.push('');
    setForm({
      ...blank(), ...q, marks: String(q.marks), options,
      correct: q.correct ?? null, answerGuide: q.answerGuide || '',
    });
    scroll.current?.scrollTo({ y: 0, animated: true });
  };

  const confirmDelete = (q) =>
    Alert.alert(t('quiz.deleteQuestionTitle'), t('quiz.deleteQuestionBody', { question: q.text }), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteQuestion(quiz.id, q.id);
          if (form.id === q.id) setForm(blank());
        },
      },
    ]);

  const chip = (selected, label, onPress, key) => (
    <TouchableOpacity
      key={key}
      onPress={onPress}
      style={[styles.chip, { borderColor: theme.primary, backgroundColor: selected ? theme.primary : 'transparent' }]}
    >
      <Text style={{ color: selected ? '#fff' : theme.primary, fontWeight: '600' }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      keyboardVerticalOffset={90}
    >
      <ScrollView
        ref={scroll}
        contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
        keyboardShouldPersistTaps="handled"
      >
        <TextInput
          style={[input, styles.quizTitle]}
          value={title}
          onChangeText={(value) => {
            setTitle(value);
            if (value.trim()) renameQuiz(quiz.id, value.trim());
          }}
          placeholder={t('quiz.titlePlaceholder')}
          placeholderTextColor={theme.secondary}
        />
        <Text style={{ color: theme.secondary, marginBottom: 12 }}>
          {t('quiz.questionMarksSummary', { count: quiz.questions.length, marks: totalMarks(quiz) })}
        </Text>

        {quiz.questions.length > 0 && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.primary, marginBottom: 12 }]}
            onPress={() => navigation.navigate('QuizResults', { quizId: quiz.id })}
          >
            <Text style={styles.buttonText}>{t('quiz.attemptResults')}</Text>
          </TouchableOpacity>
        )}

        <View style={[styles.card, card]}>
          <Text style={[styles.heading, { color: theme.text }]}>
            {form.id ? t('quiz.editQuestion') : t('quiz.newQuestion')}
          </Text>
          <View style={styles.wrap}>
            {TYPES.map((questionType) =>
              chip(form.type === questionType.key, t(questionType.labelKey), () => set({ type: questionType.key, correct: null }), questionType.key)
            )}
          </View>
          <TextInput
            style={[input, styles.multi]}
            placeholder={t('quiz.questionPlaceholder')}
            placeholderTextColor={theme.secondary}
            multiline
            value={form.text}
            onChangeText={(text) => set({ text })}
          />

          {form.type === 'mcq' &&
            form.options.map((option, i) => (
              <View key={i} style={styles.optionRow}>
                <TouchableOpacity onPress={() => set({ correct: i })} hitSlop={10}>
                  <Ionicons
                    name={form.correct === i ? 'checkmark-circle' : 'ellipse-outline'}
                    size={26}
                    color={form.correct === i ? theme.primary : theme.secondary}
                  />
                </TouchableOpacity>
                <TextInput
                  style={[input, styles.optionInput]}
                  placeholder={t('quiz.optionPlaceholder', { number: i + 1 })}
                  placeholderTextColor={theme.secondary}
                  value={option}
                  onChangeText={(v) =>
                    set({ options: form.options.map((o, n) => (n === i ? v : o)) })
                  }
                />
              </View>
            ))}

          {form.type === 'tf' && (
            <View style={styles.wrap}>
              {chip(form.correct === true, t('quiz.trueCorrect'), () => set({ correct: true }), 't')}
              {chip(form.correct === false, t('quiz.falseCorrect'), () => set({ correct: false }), 'f')}
            </View>
          )}

          {(form.type === 'short' || form.type === 'long') && (
            <TextInput
              style={[input, styles.multi]}
              placeholder={t('quiz.answerGuidePlaceholder')}
              placeholderTextColor={theme.secondary}
              multiline
              value={form.answerGuide}
              onChangeText={(answerGuide) => set({ answerGuide })}
            />
          )}

          <Text style={{ color: theme.secondary, marginBottom: 4 }}>{t('quiz.marks')}</Text>
          <TextInput
            style={input}
            keyboardType="decimal-pad"
            value={form.marks}
            onChangeText={(marks) => set({ marks })}
          />
          <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={save}>
            <Text style={styles.buttonText}>{form.id ? t('quiz.saveChanges') : t('quiz.addQuestion')}</Text>
          </TouchableOpacity>
          {form.id && (
            <TouchableOpacity style={styles.cancel} onPress={() => setForm(blank())}>
              <Text style={{ color: theme.secondary }}>{t('cancel')}</Text>
            </TouchableOpacity>
          )}
        </View>

        {quiz.questions.map((q, i) => (
          <View key={q.id} style={[styles.card, card]}>
            <Text style={{ color: theme.secondary, marginBottom: 4 }}>
              {t('quiz.questionSummary', { number: i + 1, type: t(TYPES.find((questionType) => questionType.key === q.type)?.labelKey || 'quiz.type.mcq'), marks: q.marks })}
            </Text>
            <Text style={{ color: theme.text, fontSize: 15 }}>{q.text}</Text>
            {q.type === 'mcq' &&
              q.options.map((o, n) => (
                <Text key={n} style={{ color: n === q.correct ? theme.primary : theme.secondary, marginTop: 4 }}>
                  {n === q.correct ? '✓ ' : '• '}{o}
                </Text>
              ))}
            {q.type === 'tf' && (
              <Text style={{ color: theme.primary, marginTop: 4 }}>✓ {q.correct ? t('quiz.true') : t('quiz.false')}</Text>
            )}
            <View style={styles.actions}>
              <TouchableOpacity onPress={() => edit(q)} hitSlop={12}>
                <Ionicons name="create-outline" size={22} color={theme.primary} />
              </TouchableOpacity>
              <TouchableOpacity onPress={() => confirmDelete(q)} hitSlop={12}>
                <Ionicons name="trash-outline" size={22} color={theme.secondary} />
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  heading: { fontSize: 16, fontWeight: '700', marginBottom: 10 },
  quizTitle: { fontSize: 18, fontWeight: '700', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 10 },
  multi: { minHeight: 70, textAlignVertical: 'top' },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  chip: { borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8 },
  optionRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  optionInput: { flex: 1 },
  button: { borderRadius: 10, padding: 13, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  cancel: { alignItems: 'center', paddingTop: 12 },
  actions: { flexDirection: 'row', justifyContent: 'flex-end', gap: 20, marginTop: 10 },
});