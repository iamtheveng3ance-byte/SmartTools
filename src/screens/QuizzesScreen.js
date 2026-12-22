import { Ionicons } from '@expo/vector-icons';
import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { totalMarks, useQuizzes } from '../services/QuizContext';

export default function QuizzesScreen({ route, navigation, theme }) {
  const insets = useSafeAreaInsets();
  const { quizzes, loaded, addQuiz, deleteQuiz } = useQuizzes();
  const [title, setTitle] = useState('');

  const params = route.params || {};
  const subjectId = params.subjectId ?? params.subject?.id ?? params.id;

  if (subjectId === undefined) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.text, textAlign: 'center' }}>
          Subject nahi mila. Params: {JSON.stringify(params)}
        </Text>
      </View>
    );
  }

  const list = quizzes.filter((q) => q.subjectId === subjectId);
  const card = { backgroundColor: theme.surface, borderColor: theme.border };

  const create = () => {
    if (!title.trim()) return Alert.alert('Quiz ka naam likhein');
    const quizId = addQuiz(subjectId, title.trim());
    setTitle('');
    navigation.navigate('QuizEditor', { quizId });
  };

  const confirmDelete = (quiz) =>
    Alert.alert('Quiz delete karein?', quiz.title, [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Delete', style: 'destructive', onPress: () => deleteQuiz(quiz.id) },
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
          placeholder="Quiz ka naam (jaise: Quiz 1)"
          placeholderTextColor={theme.secondary}
          value={title}
          onChangeText={setTitle}
        />
        <TouchableOpacity
          style={[styles.button, { backgroundColor: theme.primary }]}
          onPress={create}
          disabled={!loaded}
        >
          <Text style={styles.buttonText}>Nayi Quiz banayein</Text>
        </TouchableOpacity>
      </View>

      {loaded && list.length === 0 && (
        <Text style={{ color: theme.secondary, textAlign: 'center', marginTop: 24 }}>
          Abhi koi quiz nahi.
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
              {quiz.questions.length} sawal · {totalMarks(quiz)} marks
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