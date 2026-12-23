import React, { useCallback, useState } from 'react';
import { Alert, Text, View } from 'react-native';
import { Button, Card, Page, styles, useServer } from '../components/OnlineUI';
import { submissionStatus, useCampus } from '../services/CampusContext';
import { get, myUserId, onlineScore, scoreText } from '../services/online';
import { scoreOf, useQuizzes } from '../services/QuizContext';
import { supabase } from '../services/supabase';
import { useLanguage } from '../services/LanguageContext';

export default function ClassScreen({ route, navigation, theme }) {
  const { t, lang } = useLanguage();
  const locale = lang === 'ur' ? 'ur-PK' : lang === 'ar' ? 'ar' : 'en-US';
  const { classId } = route.params;
  const campus = useCampus();
  const local = useQuizzes();
  const [busy, setBusy] = useState(false);

  const fetcher = useCallback(async () => {
    const userId = await myUserId();
    const [cls, content, reports, quizzes, submissions, enrollments] = await Promise.all([
      get(supabase.from('classes').select('*').eq('id', classId).single()),
      get(supabase.from('class_content').select('data, updated_at').eq('class_id', classId).maybeSingle()),
      get(supabase.from('student_reports').select('enrollment_id, data').eq('class_id', classId)),
      get(supabase.from('online_quizzes').select('*').eq('class_id', classId).order('created_at')),
      get(supabase.from('quiz_submissions').select('*')),
      get(supabase.from('enrollments').select('*').eq('class_id', classId)),
    ]);
    return { teacher: cls.teacher_id === userId, cls, content, reports, quizzes, submissions, enrollments };
  }, [classId]);

  const server = useServer(fetcher);
  const data = server.data;
  const title = [styles.title, { color: theme.text }];
  const text = { color: theme.text, marginTop: 4 };
  const muted = { color: theme.secondary, marginTop: 4 };

  const act = async (work, success) => {
    setBusy(true);
    try {
      await work();
      if (success) Alert.alert(success);
      await server.reload();
    } catch (e) {
      Alert.alert(t('classes.actionFailed'), t('campus.errorDetail', { error: e.message }));
    }
    setBusy(false);
  };

  // Phone ka data server par bhejo
  const publishData = () => {
    const id = data.cls.local_subject_id;
    if (!campus.subjects.some((s) => s.id === id)) {
      return Alert.alert(t('class.phoneSubjectMissing'), t('class.phoneSubjectMissingBody'));
    }
    const assignments = campus.assignmentsOf(id);
    const content = {
      syllabus: campus.topicsOf(id).map(({ week, title: topicTitle, done }) => ({ week, title: topicTitle, done })),
      assignments: assignments.map(({ title: assignmentTitle, instructions, totalMarks, deadline }) => ({
        title: assignmentTitle, instructions, totalMarks, deadline,
      })),
    };
    const students = campus.studentsOf(id);
    const offlineQuizzes = local.quizzes.filter((q) => q.subjectId === id);
    const missing = [];
    const rows = data.enrollments
      .filter((e) => e.status === 'approved')
      .flatMap((e) => {
        const student = students.find((s) => s.rollNo.trim().toLowerCase() === e.roll_no.trim().toLowerCase());
        if (!student) {
          missing.push(e.roll_no);
          return [];
        }
        const report = {
          attendance: campus.studentStats(id, student.id),
          assignments: assignments.map((a) => {
            const sub = campus.submissionFor(a.id, student.id);
            return {
              title: a.title, total: a.totalMarks, status: submissionStatus(a, sub),
              marks: sub?.marks ?? null, feedback: sub?.feedback || '',
            };
          }),
          quizzes: offlineQuizzes.flatMap((q) => {
            const attempt = local.attemptFor(q.id, student.id);
            return attempt ? [{ title: q.title, ...scoreOf(attempt) }] : [];
          }),
        };
        return [{ enrollment_id: e.id, class_id: classId, data: report, updated_at: new Date().toISOString() }];
      });

    act(async () => {
      await get(supabase.from('class_content').upsert({
        class_id: classId, data: content, updated_at: new Date().toISOString(),
      }));
      if (rows.length) await get(supabase.from('student_reports').upsert(rows));
      if (missing.length) Alert.alert(t('class.studentsMissing'), t('class.missingRolls', { rolls: missing.join(', ') }));
    }, missing.length ? undefined : t('class.studentsSent', { count: rows.length }));
  };

  const publishQuiz = (quiz) => {
    const questions = quiz.questions.map(({ id, type, text: questionText, marks, options }) => ({ id, type, text: questionText, marks, options }));
    const key = Object.fromEntries(
      quiz.questions.filter((q) => q.type === 'mcq' || q.type === 'tf').map((q) => [q.id, q.correct])
    );
    act(() => get(supabase.rpc('publish_quiz', {
      p_class: classId, p_local: quiz.id, p_title: quiz.title, p_questions: questions, p_key: key,
    })), t('class.quizPublished'));
  };

  const removeQuiz = (quiz) =>
    Alert.alert(t('class.deleteQuizTitle'), t('class.deleteQuizBody'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: () => act(() => get(supabase.from('online_quizzes').delete().eq('id', quiz.id))) },
    ]);

  if (!data) return <Page theme={theme} server={server} />;

  if (data.teacher) {
    const offline = local.quizzes.filter(
      (q) => q.subjectId === data.cls.local_subject_id && q.questions.length > 0 &&
        !data.quizzes.some((o) => o.local_quiz_id === q.id)
    );
    return (
      <Page theme={theme} server={server}>
        <Card theme={theme}>
          <Text style={title}>{data.cls.name}</Text>
          <Text style={muted}>
            {data.content ? t('class.lastSent', { date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(data.content.updated_at)) }) : t('class.noDataSent')}
          </Text>
          <Text style={muted}>{t('class.resendHint')}</Text>
          <Button theme={theme} label={t('class.publishAttendance')} onPress={publishData} disabled={busy} />
        </Card>

        {data.quizzes.map((q) => (
          <Card key={q.id} theme={theme}>
            <Text style={title}>{q.title}</Text>
            <Text style={muted}>
              {q.is_open ? t('class.quizOpen') : t('class.quizClosed')} · {t('class.answerCount', { count: data.submissions.filter((s) => s.quiz_id === q.id).length })}
            </Text>
            <Button theme={theme} label={t('class.answersMarking')} onPress={() => navigation.navigate('OnlineMarking', { quizId: q.id })} />
            <Button
              theme={theme} outline disabled={busy} label={q.is_open ? t('class.closeQuiz') : t('class.openQuiz')}
              onPress={() => act(() => get(supabase.from('online_quizzes').update({ is_open: !q.is_open }).eq('id', q.id)))}
            />
            <Button theme={theme} outline disabled={busy} label={t('delete')} onPress={() => removeQuiz(q)} />
          </Card>
        ))}

        {offline.map((q) => (
          <Card key={q.id} theme={theme}>
            <Text style={title}>{q.title}</Text>
            <Text style={muted}>{t('class.onlyPhone')}</Text>
            <Button theme={theme} label={t('class.publishQuiz')} onPress={() => publishQuiz(q)} disabled={busy} />
          </Card>
        ))}
      </Page>
    );
  }

  // ---------- Student portal ----------
  const report = data.reports[0]?.data;
  const content = data.content?.data;
  return (
    <Page theme={theme} server={server}>
      <Card theme={theme}>
        <Text style={title}>{t('campus.attendance')}</Text>
        {report ? (
          <>
            <Text style={[styles.title, { color: theme.primary, fontSize: 28 }]}>{report.attendance.percent}%</Text>
            <Text style={text}>
              {t('class.attendanceSummary', { present: report.attendance.present, absent: report.attendance.absent, late: report.attendance.late, total: report.attendance.total })}
            </Text>
            <Text style={muted}>{t('class.updated', { date: new Intl.DateTimeFormat(locale, { dateStyle: 'medium', timeStyle: 'short' }).format(new Date(data.content.updated_at)) })}</Text>
          </>
        ) : (
          <Text style={muted}>{t('class.teacherNoData')}</Text>
        )}
      </Card>

      {data.quizzes.map((q) => {
        const sub = data.submissions.find((s) => s.quiz_id === q.id);
        return (
          <Card key={q.id} theme={theme}>
            <Text style={title}>{q.title}</Text>
            {sub ? (
              <Text style={text}>{scoreText(onlineScore(q.questions, sub))}</Text>
            ) : (
              <Button theme={theme} label={t('class.takeQuiz')} onPress={() => navigation.navigate('OnlineQuiz', { quizId: q.id })} />
            )}
          </Card>
        );
      })}

      {!!report?.quizzes.length && (
        <Card theme={theme}>
          <Text style={title}>{t('class.completedQuizzes')}</Text>
          {report.quizzes.map((q, i) => (
            <Text key={i} style={text}>{q.title}: {scoreText(q)}</Text>
          ))}
        </Card>
      )}

      {!!content?.assignments.length && (
        <Card theme={theme}>
          <Text style={title}>{t('campus.assignments')}</Text>
          {content.assignments.map((a, i) => {
            const mine = report?.assignments[i];
            return (
              <View key={i} style={{ marginTop: 8 }}>
                <Text style={[text, { fontWeight: '600' }]}>{a.title}</Text>
                {!!a.instructions && <Text style={muted}>{a.instructions}</Text>}
                <Text style={muted}>{t('class.deadlineMarks', { date: a.deadline, marks: a.totalMarks })}</Text>
                {mine && (
                  <Text style={{ color: theme.primary, marginTop: 4 }}>
                    {t(`assignment.status.${mine.status}`)}{mine.marks !== null ? ` · ${mine.marks}/${mine.total}` : ''}
                  </Text>
                )}
                {!!mine?.feedback && <Text style={muted}>{mine.feedback}</Text>}
              </View>
            );
          })}
        </Card>
      )}

      {!!content?.syllabus.length && (
        <Card theme={theme}>
          <Text style={title}>{t('campus.syllabus')}</Text>
          {content.syllabus.map((topic, i) => (
            <Text key={i} style={text}>{topic.done ? '✓' : '○'} {topic.week ? `${t('syllabus.week', { week: topic.week })}: ` : ''}{topic.title}</Text>
          ))}
        </Card>
      )}
    </Page>
  );
}