import React from 'react';
import { ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCampus } from '../services/CampusContext';
import { scoreOf, useQuizzes } from '../services/QuizContext';

export default function QuizResultsScreen({ route, navigation, theme }) {
  const insets = useSafeAreaInsets();
  const { studentsOf, loaded: campusLoaded } = useCampus();
  const { quizzes, attempts, attemptFor, loaded } = useQuizzes();
  const quiz = quizzes.find((q) => q.id === route.params?.quizId);

  if (!loaded || !campusLoaded || !quiz) {
    return <View style={{ flex: 1, backgroundColor: theme.background }} />;
  }

  const students = studentsOf(quiz.subjectId);
  const subjectQuizIds = quizzes.filter((q) => q.subjectId === quiz.subjectId).map((q) => q.id);
  const rows = students.map((student) => {
    const attempt = attemptFor(quiz.id, student.id);
    // Is subject ki tamam checked quizzes ka total
    const all = attempts
      .filter((a) => a.studentId === student.id && subjectQuizIds.includes(a.quizId))
      .map(scoreOf)
      .filter((r) => r.pending === 0);
    return {
      student,
      result: attempt && scoreOf(attempt),
      count: all.length,
      score: Math.round(all.reduce((s, r) => s + r.score, 0) * 100) / 100,
      total: Math.round(all.reduce((s, r) => s + r.total, 0) * 100) / 100,
    };
  });

  const attempted = rows.filter((r) => r.result);
  const checked = attempted.filter((r) => r.result.pending === 0);
  const average = checked.length
    ? Math.round(checked.reduce((s, r) => s + (r.result.score / r.result.total) * 100, 0) / checked.length)
    : null;

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 24 }}
    >
      <Text style={[styles.heading, { color: theme.text }]}>{quiz.title}</Text>
      <Text style={{ color: theme.secondary, marginBottom: 12 }}>
        Attempt: {attempted.length}/{students.length} · Marking baqi: {attempted.length - checked.length}
        {average !== null ? ` · Class average: ${average}%` : ''}
      </Text>

      {students.length === 0 && (
        <Text style={{ color: theme.secondary }}>Is subject mein koi student nahi. Pehle students add karein.</Text>
      )}

      {rows.map(({ student, result, count, score, total }) => (
        <TouchableOpacity
          key={student.id}
          style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={() =>
            navigation.navigate('QuizAttempt', { quizId: quiz.id, studentId: student.id })
          }
        >
          <View style={{ flex: 1 }}>
            <Text style={[styles.name, { color: theme.text }]}>
              {student.rollNo} · {student.name}
            </Text>
            {count > 0 && (
              <Text style={{ color: theme.secondary }}>
                Tamam quizzes ({count}): {score}/{total}
              </Text>
            )}
          </View>
          <Text style={{ color: result ? theme.primary : theme.secondary, fontWeight: '600' }}>
            {!result ? 'Attempt karein' : result.pending ? 'Marking baqi' : `${result.score}/${result.total}`}
          </Text>
        </TouchableOpacity>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  heading: { fontSize: 18, fontWeight: '700', marginBottom: 4 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 10 },
  name: { fontSize: 15, fontWeight: '600' },
});