import React, { useCallback, useState } from 'react';
import { Alert, Text, TextInput, View } from 'react-native';
import { Button, Card, Page, styles, useServer } from '../components/OnlineUI';
import { get, isAuto, onlineScore, scoreText } from '../services/online';
import { supabase } from '../services/supabase';
import { useLanguage } from '../services/LanguageContext';

export default function OnlineMarkingScreen({ route, theme }) {
  const { t } = useLanguage();
  const { quizId } = route.params;
  const [openId, setOpenId] = useState(null);
  const [draft, setDraft] = useState({});
  const [busy, setBusy] = useState(false);

  const fetcher = useCallback(async () => {
    const [quiz, key, submissions] = await Promise.all([
      get(supabase.from('online_quizzes').select('title, questions').eq('id', quizId).single()),
      get(supabase.from('quiz_keys').select('answers').eq('quiz_id', quizId).single()),
      get(supabase.from('quiz_submissions').select('*, enrollments(full_name, roll_no)').eq('quiz_id', quizId).order('submitted_at')),
    ]);
    return { quiz, key: key.answers, submissions };
  }, [quizId]);
  const server = useServer(fetcher);
  const data = server.data;

  const open = (id) => {
    setOpenId(openId === id ? null : id);
    setDraft({});
  };

  const save = async (submission) => {
    const manual = { ...submission.manual };
    for (const [i, q] of data.quiz.questions.entries()) {
      const raw = draft[q.id];
      if (raw === undefined) continue;
      if (!raw.trim()) {
        delete manual[q.id];
        continue;
      }
      const value = Number(raw.trim().replace(',', '.'));
      if (!(value >= 0 && value <= q.marks)) return Alert.alert(t('marking.range', { number: i + 1, marks: q.marks }));
      manual[q.id] = value;
    }
    setBusy(true);
    const { error } = await supabase.from('quiz_submissions').update({ manual }).eq('id', submission.id);
    setBusy(false);
    if (error) return Alert.alert(t('marking.saveFailed'), t('campus.errorDetail', { error: error.message }));
    setDraft({});
    Alert.alert(t('marking.saved'));
    server.reload();
  };

  const answerText = (q, value) => {
    if (value === undefined || value === '') return t('marking.emptyAnswer');
    if (q.type === 'mcq') return q.options[value];
    if (q.type === 'tf') return value ? t('quiz.true') : t('quiz.false');
    return value;
  };

  return (
    <Page theme={theme} server={server}>
      {data && <Text style={[styles.title, { color: theme.text }]}>{data.quiz.title}</Text>}
      {data?.submissions.length === 0 && <Text style={{ color: theme.secondary }}>{t('marking.noSubmissions')}</Text>}
      {data?.submissions.map((s) => (
        <Card key={s.id} theme={theme}>
          <Text style={[styles.title, { color: theme.text }]}>{s.enrollments.roll_no} · {s.enrollments.full_name}</Text>
          <Text style={{ color: theme.primary }}>{scoreText(onlineScore(data.quiz.questions, s))}</Text>
          <Button theme={theme} outline label={openId === s.id ? t('close') : t('marking.viewAnswers')} onPress={() => open(s.id)} />
          {openId === s.id && (
            <>
              {data.quiz.questions.map((q, i) => (
                <View key={q.id} style={{ marginTop: 12 }}>
                  <Text style={{ color: theme.secondary }}>{t('marking.questionLabel', { number: i + 1, marks: q.marks })} · {q.text}</Text>
                  <Text style={{ color: theme.text, marginTop: 4 }}>{t('marking.answerLabel', { answer: answerText(q, s.answers[q.id]) })}</Text>
                  {isAuto(q) ? (
                    <Text style={{ color: theme.primary }}>
                      {s.answers[q.id] === data.key[q.id] ? `✓ ${t('marking.correct')}` : `✗ ${t('marking.correctAnswer', { answer: answerText(q, data.key[q.id]) })}`}
                    </Text>
                  ) : (
                    <TextInput
                      style={[styles.input, { color: theme.text, borderColor: theme.border }]}
                      keyboardType="decimal-pad" placeholder={t('marking.marksRangePlaceholder', { marks: q.marks })} placeholderTextColor={theme.secondary}
                      value={draft[q.id] ?? String(s.manual[q.id] ?? '')}
                      onChangeText={(v) => setDraft((d) => ({ ...d, [q.id]: v }))}
                    />
                  )}
                </View>
              ))}
              {data.quiz.questions.some((q) => !isAuto(q)) && (
                <Button theme={theme} label={t('marking.saveMarks')} onPress={() => save(s)} disabled={busy} />
              )}
            </>
          )}
        </Card>
      ))}
    </Page>
  );
}