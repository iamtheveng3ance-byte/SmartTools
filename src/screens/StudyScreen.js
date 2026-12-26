import React, { useCallback, useEffect, useState } from 'react';
import { Text, TouchableOpacity } from 'react-native';
import StudyAdmin from '../components/StudyAdmin';
import ChapterTutor from '../components/ChapterTutor';
import { Button, Card, Page, styles, useServer } from '../components/OnlineUI';
import { useLanguage } from '../services/LanguageContext';
import { get } from '../services/online';
import { supabase } from '../services/supabase';

const STEPS = ['class_no', 'board', 'group_name', 'name'];

export default function StudyScreen({ theme }) {
  const { t } = useLanguage();
  const [path, setPath] = useState([]); // chuni hui class, board, group, subject
  const [chapter, setChapter] = useState(null);
  const [answers, setAnswers] = useState({});
  const [checked, setChecked] = useState(false);

  const [isAdmin, setIsAdmin] = useState(false);
  const [adminOpen, setAdminOpen] = useState(false);
  useEffect(() => {
    supabase?.rpc('is_study_admin').then(({ data }) => setIsAdmin(data === true));
  }, []);

  const matches = (subjects) => subjects.filter((s) => path.every((v, i) => s[STEPS[i]] === v));

  const fetcher = useCallback(async () => {
    const subjects = await get(supabase.from('study_subjects').select('*').order('class_no'));
    const subject = path.length === STEPS.length &&
      subjects.find((s) => path.every((v, i) => s[STEPS[i]] === v));
    const chapters = subject
      ? await get(supabase.from('study_chapters').select('*').eq('subject_id', subject.id).eq('published', true).order('number'))
      : [];
    return { subjects, chapters };
  }, [path]);
  const server = useServer(fetcher);
  const subjects = server.data?.subjects || [];
  const done = path.length === STEPS.length;
  const chapters = done ? server.data?.chapters || [] : [];
  const options = done ? [] : [...new Set(matches(subjects).map((s) => s[STEPS[path.length]]))];

  const open = (c) => { setChapter(c); setAnswers({}); setChecked(false); };
  const back = () => (chapter ? open(null) : setPath(path.slice(0, -1)));
  const score = chapter ? chapter.mcqs.filter((q, i) => answers[i] === q.answer).length : 0;
  const heading = (text) => <Text style={[styles.title, { color: theme.text }]}>{text}</Text>;
  const body = (text) => <Text style={{ color: theme.text, lineHeight: 24 }}>{text}</Text>;

  const row = (key, label, onPress) => (
    <TouchableOpacity key={key} onPress={onPress}>
      <Card theme={theme}>{heading(label)}</Card>
    </TouchableOpacity>
  );

  if (adminOpen) {
    return <StudyAdmin theme={theme} onClose={() => { setAdminOpen(false); server.reload(); }} />;
  }

  return (
    <Page theme={theme} server={server}>
      {isAdmin && !path.length && <Button theme={theme} label="Admin: add chapter" onPress={() => setAdminOpen(true)} />}
      {path.length > 0 && <Button theme={theme} outline label={t('study.back')} onPress={back} />}
      <Text style={{ color: theme.secondary, marginVertical: 8 }}>
        {path.length ? path.join(' › ') : t('study.pickClass')}
      </Text>

      {!done && options.map((o) => row(o, path.length ? o : `${t('study.class')} ${o}`, () => setPath([...path, o])))}

      {done && !chapter && chapters.map((c) => row(c.id, `${c.number}. ${c.title}`, () => open(c)))}
      {done && !chapter && !server.loading && !chapters.length && body(t('study.empty'))}

      {chapter && (
        <>
          {heading(chapter.title)}
          {chapter.review_status !== 'verified' && (
            <Text style={{ color: theme.secondary, marginBottom: 8 }}>{t('study.draft')}</Text>
          )}
          <Card theme={theme}>{body(chapter.explanation)}</Card>

          {heading(t('study.short'))}
          {chapter.short_questions.map((q, i) => (
            <Card key={i} theme={theme}>
              {heading(q.q)}
              {body(q.a)}
            </Card>
          ))}

          {heading(t('study.mcqs'))}
          {chapter.mcqs.map((q, i) => (
            <Card key={i} theme={theme}>
              {heading(`${i + 1}. ${q.q}`)}
              {q.options.map((o, n) => {
                const picked = answers[i] === n;
                const mark = checked ? (n === q.answer ? ' ✓' : picked ? ' ✗' : '') : '';
                return (
                  <TouchableOpacity
                    key={n}
                    disabled={checked}
                    onPress={() => setAnswers({ ...answers, [i]: n })}
                    style={[styles.choice, { borderColor: picked ? theme.primary : theme.border, backgroundColor: picked ? theme.primary : 'transparent' }]}
                  >
                    <Text style={{ color: picked ? '#fff' : theme.text }}>{o}{mark}</Text>
                  </TouchableOpacity>
                );
              })}
            </Card>
          ))}
          {checked && heading(`${t('study.score')}: ${score}/${chapter.mcqs.length}`)}
          <Button
            theme={theme}
            label={checked ? t('study.retry') : t('study.check')}
            onPress={() => { if (checked) setAnswers({}); setChecked(!checked); }}
          />
          <ChapterTutor key={chapter.id} theme={theme} classNo={path[0]} board={path[1]} subject={path[3]} chapter={chapter} />
        </>
      )}
    </Page>
  );
}
