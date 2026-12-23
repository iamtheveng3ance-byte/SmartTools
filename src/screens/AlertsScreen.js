import React, { useCallback } from 'react';
import { Text } from 'react-native';
import { Card, Page, styles, useServer } from '../components/OnlineUI';
import { shiftDate, todayKey, useCampus } from '../services/CampusContext';
import { LOW, teacherAlerts } from '../services/insights';
import { get } from '../services/online';
import { scoreOf, useQuizzes } from '../services/QuizContext';
import { supabase } from '../services/supabase';
import { useLanguage } from '../services/LanguageContext';

// Login ho to online alerts, warna sirf phone wale
async function onlineAlerts(t) {
  if (!supabase) return [];
  const { data: auth } = await supabase.auth.getSession();
  const userId = auth.session?.user.id;
  if (!userId) return [];

  const today = todayKey();
  const soon = shiftDate(today, 3);
  const [classes, enrollments, contents, reports, quizzes, submissions] = await Promise.all([
    get(supabase.from('classes').select('id, name, teacher_id')),
    get(supabase.from('enrollments').select('class_id, student_id, status')),
    get(supabase.from('class_content').select('class_id, data')),
    get(supabase.from('student_reports').select('class_id, data')),
    get(supabase.from('online_quizzes').select('id, class_id, title, is_open')),
    get(supabase.from('quiz_submissions').select('quiz_id')),
  ]);

  const alerts = [];
  classes.forEach((c) => {
    const add = (text) => alerts.push({ title: c.name, text });
    if (c.teacher_id === userId) {
      const waiting = enrollments.filter((e) => e.class_id === c.id && e.status === 'pending').length;
      if (waiting) add(t('alerts.approvals', { count: waiting }));
      return;
    }
    quizzes
      .filter((q) => q.class_id === c.id && q.is_open && !submissions.some((s) => s.quiz_id === q.id))
      .forEach((q) => add(t('alerts.newQuiz', { title: q.title })));
    contents
      .find((x) => x.class_id === c.id)
      ?.data.assignments?.filter((a) => a.deadline >= today && a.deadline <= soon)
      .forEach((a) => add(t('alerts.assignmentDeadline', { title: a.title, date: a.deadline })));
    const attendance = reports.find((x) => x.class_id === c.id)?.data.attendance;
    if (attendance?.total && attendance.percent < LOW) add(t('alerts.attendance', { percent: attendance.percent }));
  });
  return alerts;
}

export default function AlertsScreen({ theme }) {
  const { t } = useLanguage();
  const campus = useCampus();
  const quizData = useQuizzes();
  const server = useServer(useCallback(() => onlineAlerts(t), [t]));
  const today = todayKey();
  const local = teacherAlerts(campus, quizData, scoreOf, today, shiftDate(today, 3), t);
  const all = [...(server.data || []), ...local];

  return (
    <Page theme={theme} server={server}>
      {!server.loading && all.length === 0 && (
        <Text style={{ color: theme.secondary, textAlign: 'center', marginTop: 24 }}>{t('alerts.empty')}</Text>
      )}
      {all.map((a, i) => (
        <Card key={i} theme={theme}>
          <Text style={[styles.title, { color: theme.text }]}>{a.title}</Text>
          <Text style={{ color: theme.secondary }}>{a.text}</Text>
        </Card>
      ))}
    </Page>
  );
}