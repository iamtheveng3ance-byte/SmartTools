import React, { useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';
import { Card, Page, styles } from '../components/OnlineUI';
import { prettyDate, useCampus } from '../services/CampusContext';
import { LOW, subjectInsights } from '../services/insights';
import { scoreOf, useQuizzes } from '../services/QuizContext';
import { useLanguage } from '../services/LanguageContext';

const NO_SERVER = { loading: false, error: '', reload: () => {} };
const show = (n) => (n === null ? '-' : `${n}%`);

export default function AnalyticsScreen({ theme }) {
  const { t } = useLanguage();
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
      {!subject && <Text style={muted}>{t('analytics.noSubject')}</Text>}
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
            <Text style={title}>{t('analytics.overview')}</Text>
            <Text style={text}>{t('analytics.studentsClasses', { students: info.students.length, classes: info.classes })}</Text>
            <Text style={text}>{t('analytics.averageAttendance', { value: show(info.attendance) })}</Text>
            <Text style={text}>{t('analytics.syllabus', { done: info.topicsDone, total: info.topics })}</Text>
          </Card>

          <Card theme={theme}>
            <Text style={title}>{t('analytics.attendanceTrend')}</Text>
            {info.trend.length === 0 && <Text style={muted}>{t('analytics.noAttendance')}</Text>}
            {info.trend.map((trendItem) => bar(prettyDate(trendItem.date), trendItem.percent, trendItem.date))}
          </Card>

          <Card theme={theme}>
            <Text style={title}>{t('analytics.belowAttendance', { percent: LOW })}</Text>
            {info.low.length === 0 && <Text style={muted}>{t('analytics.none')}</Text>}
            {info.low.map((s) => (
              <Text key={s.student.id} style={text}>{s.student.rollNo} · {s.student.name}: {s.percent}%</Text>
            ))}
          </Card>

          <Card theme={theme}>
            <Text style={title}>{t('analytics.assignments')}</Text>
            {info.assignments.length === 0 && <Text style={muted}>{t('analytics.noAssignments')}</Text>}
            {info.assignments.map((a) => (
              <Text key={a.assignment.id} style={text}>
                {t('analytics.assignmentSummary', { title: a.assignment.title, received: a.received, students: info.students.length, average: show(a.average) })}
              </Text>
            ))}
          </Card>

          <Card theme={theme}>
            <Text style={title}>{t('analytics.quizzes')}</Text>
            {info.quizzes.length === 0 && <Text style={muted}>{t('analytics.noQuizzes')}</Text>}
            {info.quizzes.map((q) => (
              <Text key={q.quiz.id} style={text}>
                {t('analytics.quizSummary', { title: q.quiz.title, attempted: q.attempted, students: info.students.length, average: show(q.average) })}
              </Text>
            ))}
          </Card>
        </>
      )}
    </Page>
  );
}