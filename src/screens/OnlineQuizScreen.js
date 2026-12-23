import React, { useCallback, useState } from 'react';
import { Alert, Text, TextInput, TouchableOpacity } from 'react-native';
import { Button, Card, Page, styles, useServer } from '../components/OnlineUI';
import { useLanguage } from '../services/LanguageContext';
import { get, onlineScore } from '../services/online';
import { supabase } from '../services/supabase';

const isBlank = (value) =>
  value === undefined || (typeof value === 'string' && !value.trim());

export default function OnlineQuizScreen({ route, theme }) {
  const { quizId } = route.params;
  const { t } = useLanguage();
  const [answers, setAnswers] = useState({});
  const [busy, setBusy] = useState(false);

  // Row-level security restricts the submission query to the signed-in student.
  const fetcher = useCallback(async () => {
    const [quiz, submission] = await Promise.all([
      get(supabase.from('online_quizzes').select('title, questions, is_open').eq('id', quizId).single()),
      get(supabase.from('quiz_submissions').select('*').eq('quiz_id', quizId).maybeSingle()),
    ]);
    return { quiz, submission };
  }, [quizId]);

  const server = useServer(fetcher);
  const quiz = server.data?.quiz;
  const submission = server.data?.submission;
  const canAnswer = Boolean(quiz && !submission && quiz.is_open);

  const setAnswer = (questionId, value) =>
    setAnswers((current) => ({ ...current, [questionId]: value }));

  const submit = async () => {
    setBusy(true);
    try {
      const filledAnswers = Object.fromEntries(
        Object.entries(answers).filter(([, value]) => !isBlank(value))
      );
      const { error } = await supabase.rpc('submit_quiz', {
        p_quiz: quizId,
        p_answers: filledAnswers,
      });
      if (error) {
        Alert.alert(t('onlineQuiz.submitFailed'), t('campus.errorDetail', { error: error.message }));
        return;
      }
      setAnswers({});
      Alert.alert(t('onlineQuiz.submitted'));
      await server.reload();
    } catch (error) {
      Alert.alert(t('onlineQuiz.submitFailed'), t('campus.errorDetail', { error: error.message || error }));
    } finally {
      setBusy(false);
    }
  };

  const confirmSubmit = () => {
    const unanswered = quiz.questions.filter((question) => isBlank(answers[question.id])).length;
    Alert.alert(
      t('onlineQuiz.confirmTitle'),
      unanswered > 0
        ? `${t('onlineQuiz.confirmBody')}\n${t('onlineQuiz.unanswered', { count: unanswered })}`
        : t('onlineQuiz.confirmBody'),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('onlineQuiz.submit'), onPress: submit },
      ]
    );
  };

  const answerText = (question, value) => {
    if (isBlank(value)) return t('onlineQuiz.blank');
    if (question.type === 'mcq') return question.options[value];
    if (question.type === 'tf') return value ? t('quiz.true') : t('quiz.false');
    return value;
  };

  const choice = (question, value, label) => {
    const active = answers[question.id] === value;
    return (
      <TouchableOpacity
        key={String(value)}
        onPress={() => setAnswer(question.id, value)}
        style={[
          styles.choice,
          {
            borderColor: active ? theme.primary : theme.border,
            backgroundColor: active ? theme.primary : 'transparent',
          },
        ]}
      >
        <Text style={{ color: active ? '#FFFFFF' : theme.text }}>{label}</Text>
      </TouchableOpacity>
    );
  };

  const result = submission && quiz ? onlineScore(quiz.questions, submission) : null;

  return (
    <Page theme={theme} server={server}>
      {quiz && <Text style={[styles.title, { color: theme.text }]}>{quiz.title}</Text>}

      {result && (
        <Card theme={theme}>
          <Text style={{ color: theme.primary, fontWeight: '700' }}>
            {result.pending > 0
              ? t('onlineQuiz.scorePending', { score: result.score, total: result.total, count: result.pending })
              : t('onlineQuiz.score', { score: result.score, total: result.total })}
          </Text>
        </Card>
      )}

      {quiz && !submission && !quiz.is_open && (
        <Text style={{ color: theme.secondary }}>{t('onlineQuiz.closed')}</Text>
      )}

      {(canAnswer || submission) && quiz.questions.map((question, index) => (
        <Card key={question.id} theme={theme}>
          <Text style={{ color: theme.secondary }}>
            {t('quiz.questionSummary', {
              number: index + 1,
              type: t(`quiz.type.${question.type}`),
              marks: question.marks,
            })}
          </Text>
          <Text style={[styles.title, { color: theme.text }]}>{question.text}</Text>

          {submission ? (
            <Text style={{ color: theme.text }}>
              {t('onlineQuiz.answer')}: {answerText(question, submission.answers[question.id])}
            </Text>
          ) : question.type === 'mcq' ? (
            question.options.map((option, optionIndex) => choice(question, optionIndex, option))
          ) : question.type === 'tf' ? (
            [true, false].map((value) =>
              choice(question, value, value ? t('quiz.true') : t('quiz.false'))
            )
          ) : (
            <TextInput
              style={[
                styles.input,
                {
                  color: theme.text,
                  borderColor: theme.border,
                  minHeight: question.type === 'long' ? 110 : undefined,
                  textAlignVertical: question.type === 'long' ? 'top' : 'center',
                },
              ]}
              multiline={question.type === 'long'}
              placeholder={t('onlineQuiz.writeAnswer')}
              placeholderTextColor={theme.secondary}
              value={answers[question.id] || ''}
              onChangeText={(value) => setAnswer(question.id, value)}
            />
          )}
        </Card>
      ))}

      {canAnswer && (
        <Button
          theme={theme}
          label={busy ? t('onlineQuiz.submitting') : t('onlineQuiz.submit')}
          disabled={busy}
          onPress={confirmSubmit}
        />
      )}
    </Page>
  );
}