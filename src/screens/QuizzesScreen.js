import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { totalMarks, useQuizzes } from '../services/QuizContext';
import { useLanguage } from '../services/LanguageContext';

export default function QuizzesScreen({ route, navigation, theme }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { quizzes, loaded, addQuiz, deleteQuiz } = useQuizzes();
  const [title, setTitle] = useState('');

  const params = route.params || {};
  const subjectId = params.subjectId ?? params.subject?.id ?? params.id;

  if (subjectId === undefined) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text, textAlign: 'center' }}>
          {t('quizzes.subjectMissing')}
        </Text>
      </View>
    );
  }

  const list = quizzes.filter((q) => q.subjectId === subjectId);
  const card = { backgroundColor: theme.surface, borderColor: theme.border };

  const create = () => {
    if (!title.trim()) return Alert.alert(t('quizzes.titleRequired'));
    const quizId = addQuiz(subjectId, title.trim());
    setTitle('');
    navigation.navigate('QuizEditor', { quizId });
  };

  const confirmDelete = (quiz) =>
    Alert.alert(t('quizzes.deleteTitle'), quiz.title, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: () => deleteQuiz(quiz.id) },
    ]);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
      keyboardShouldPersistTaps="handled"
    >
      <View style={[styles.card, card]}>
        <TextInput
          style={[styles.input, { color: theme.text, borderColor: theme.border }]}
          placeholder={t('quizzes.titlePlaceholder')}
          placeholderTextColor={theme.secondary}
          value={title}
          onChangeText={setTitle}
        />
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={create}
          disabled={!loaded}
        >
          <Text style={styles.buttonText}>{t('quizzes.create')}</Text>
        </TouchableOpacity>
      </View>

      {loaded && list.length === 0 && (
        <Text style={{ color: theme.secondary, textAlign: 'center', marginTop: 24 }}>
          {t('quizzes.empty')}
        </Text>
      )}

      {list.map((quiz) => (
        <TouchableOpacity
          key={quiz.id}
          style={[styles.card, styles.row, card]}
          onPress={() => navigation.navigate('QuizEditor', { quizId: quiz.id })}
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.title, { color: theme.text }]}>{quiz.title}</Text>
            <Text style={{ color: theme.secondary }}>
              {t('quizzes.summary', { questions: quiz.questions.length, marks: totalMarks(quiz) })}
            </Text>
          </View>
          <TouchableOpacity onPress={() => confirmDelete(quiz)} hitSlop={12}>
            <Ionicons name="trash-outline" size={22} color={theme.secondary} />
          </TouchableOpacity>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, justifyContent: 'center', padding: 24 },
  card: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, marginBottom: 10 },
  button: { borderRadius: 10, padding: 13, alignItems: 'center' },
  buttonText: { color: '#fff', fontWeight: '600' },
  title: { fontSize: 16, fontWeight: '600', marginBottom: 2 },
});