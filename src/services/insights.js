// Analytics aur alerts ka hisaab (sirf calculation, koi UI nahi)
export const LOW = 75;

const percent = (part, whole) => (whole ? Math.round((part / whole) * 100) : null);
const average = (list) => (list.length ? Math.round(list.reduce((a, b) => a + b, 0) / list.length) : null);

export function subjectInsights(campus, quizData, subjectId, scoreOf) {
  const students = campus.studentsOf(subjectId);
  const sessions = campus.attendance
    .filter((a) => a.subjectId === subjectId)
    .sort((a, b) => a.date.localeCompare(b.date));
  const stats = students.map((student) => ({ student, ...campus.studentStats(subjectId, student.id) }));

  const trend = sessions.slice(-6).map((s) => {
    const marks = Object.values(s.records);
    return { date: s.date, percent: percent(marks.filter((m) => m === 'P').length, marks.length) ?? 0 };
  });

  const assignments = campus.assignmentsOf(subjectId).map((a) => {
    const subs = students.map((s) => campus.submissionFor(a.id, s.id)).filter(Boolean);
    const graded = subs.filter((s) => s.marks !== null && s.marks !== undefined);
    return {
      assignment: a,
      received: subs.filter((s) => s.receivedOn || (s.marks !== null && s.marks !== undefined)).length,
      toMark: subs.filter((s) => s.receivedOn && (s.marks === null || s.marks === undefined)).length,
      average: average(graded.map((s) => (s.marks / a.totalMarks) * 100)),
    };
  });

  const quizzes = quizData.quizzes
    .filter((q) => q.subjectId === subjectId)
    .map((quiz) => {
      const results = students
        .map((s) => quizData.attemptFor(quiz.id, s.id))
        .filter(Boolean)
        .map(scoreOf);
      const checked = results.filter((r) => r.pending === 0 && r.total > 0);
      return {
        quiz,
        attempted: results.length,
        toMark: results.length - results.filter((r) => r.pending === 0).length,
        average: average(checked.map((r) => (r.score / r.total) * 100)),
      };
    });

  const topics = campus.topicsOf(subjectId);
  const marked = stats.filter((s) => s.total > 0);
  return {
    students,
    classes: sessions.length,
    attendance: average(marked.map((s) => s.percent)),
    low: marked.filter((s) => s.percent < LOW).sort((a, b) => a.percent - b.percent),
    trend,
    assignments,
    quizzes,
    topicsDone: topics.filter((topic) => topic.done).length,
    topics: topics.length,
  };
}

// today aur soon 'YYYY-MM-DD' hain
export function teacherAlerts(campus, quizData, scoreOf, today, soon, t) {
  const alerts = [];
  campus.subjects.forEach((subject) => {
    const info = subjectInsights(campus, quizData, subject.id, scoreOf);
    const add = (text) => alerts.push({ title: subject.name, text });
    if (info.low.length) add(t('alerts.lowAttendance', { count: info.low.length, percent: LOW }));
    info.assignments.forEach(({ assignment, toMark }) => {
      if (assignment.deadline >= today && assignment.deadline <= soon) {
        add(t('alerts.assignmentDeadline', { title: assignment.title, date: assignment.deadline }));
      }
      if (toMark) add(t('alerts.assignmentMarking', { title: assignment.title, count: toMark }));
    });
    info.quizzes.forEach(({ quiz, toMark }) => {
      if (toMark) add(t('alerts.quizMarking', { title: quiz.title, count: toMark }));
    });
  });
  return alerts;
}