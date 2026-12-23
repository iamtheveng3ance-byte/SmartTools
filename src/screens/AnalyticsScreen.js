import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Card, Page, styles } from '../components/OnlineUI';
import { prettyDate, useCampus } from '../services/CampusContext';
import { LOW, subjectInsights } from '../services/insights';
import { scoreOf, useQuizzes } from '../services/QuizContext';

const NO_SERVER = { loading: false, error: '', reload: () => {} };
const show = (n) => (n === null ? '-' : `${n}%`);

export default function AnalyticsScreen({ theme }) {
  const campus = useCampus();
  const quizData = useQuizzes();
  const [selected, setSelected] = useState(null);
  const subject = campus.subjects.find((s) => s.id === selected) || campus.subjects[0];
  const info = subject && subjectInsights(campus, quizData, subject.id, scoreOf);

  const title = [styles.title, { color: theme.text }];
  const text = { color: theme.text, marginTop: 4 };
  const muted = { color: theme.secondary, marginTop: 4 };
  const bar = (label, value, key) => (
    <View key={key} style={{ marginTop: 8 }}>
      <Text style={muted}>{label} · {value}%</Text>
      <View style={{ height: 8, borderRadius: 4, backgroundColor: theme.border, marginTop: 4 }}>
        <View style={{ height: 8, borderRadius: 4, width: `${value}%`, backgroundColor: value < LOW ? '#E5484D' : theme.primary }} />
      </View>
    </View>
  );

  return (
    <Page theme={theme} server={NO_SERVER}>
      {!subject && <Text style={muted}>Pehle Smart Campus mein subject banayein.</Text>}
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 }}>
        {campus.subjects.map((s) => (
          <TouchableOpacity
            key={s.id}
            onPress={() => setSelected(s.id)}
            style={{ borderWidth: 1, borderRadius: 20, paddingHorizontal: 14, paddingVertical: 8, borderColor: theme.primary, backgroundColor: s.id === subject.id ? theme.primary : 'transparent' }}
          >
            <Text style={{ color: s.id === subject.id ? '#fff' : theme.primary }}>{s.name}</Text>
          </TouchableOpacity>
        ))}
      </View>

      {info && (
        <>
          <Card theme={theme}>
            <Text style={title}>Overview</Text>
            <Text style={text}>Students: {info.students.length} · Classes: {info.classes}</Text>
            <Text style={text}>Average attendance: {show(info.attendance)}</Text>
            <Text style={text}>Syllabus: {info.topicsDone}/{info.topics} topics</Text>
          </Card>

          <Card theme={theme}>
            <Text style={title}>Pichli classes ki attendance</Text>
            {info.trend.length === 0 && <Text style={muted}>Abhi attendance nahi lagi.</Text>}
            {info.trend.map((t) => bar(prettyDate(t.date), t.percent, t.date))}
          </Card>

          <Card theme={theme}>
            <Text style={title}>{LOW}% se kam attendance</Text>
            {info.low.length === 0 && <Text style={muted}>Koi nahi.</Text>}
            {info.low.map((s) => (
              <Text key={s.student.id} style={text}>{s.student.rollNo} · {s.student.name}: {s.percent}%</Text>
            ))}
          </Card>

          <Card theme={theme}>
            <Text style={title}>Assignments</Text>
            {info.assignments.length === 0 && <Text style={muted}>Koi assignment nahi.</Text>}
            {info.assignments.map((a) => (
              <Text key={a.assignment.id} style={text}>
                {a.assignment.title}: {a.received}/{info.students.length} mile · average {show(a.average)}
              </Text>
            ))}
          </Card>

          <Card theme={theme}>
            <Text style={title}>Phone wali quizzes</Text>
            {info.quizzes.length === 0 && <Text style={muted}>Koi quiz nahi.</Text>}
            {info.quizzes.map((q) => (
              <Text key={q.quiz.id} style={text}>
                {q.quiz.title}: {q.attempted}/{info.students.length} attempt · average {show(q.average)}
              </Text>
            ))}
          </Card>
        </>
      )}
    </Page>
  );
}