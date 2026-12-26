import React, { useState } from 'react';
import { Alert, ScrollView, Text, TextInput } from 'react-native';
import { get } from '../services/online';
import { supabase } from '../services/supabase';
import { Button, styles } from './OnlineUI';

const EMPTY = { class_no: '9', board: 'BISE Multan', group_name: 'Science', name: '', number: '', title: '', explanation: '', short: '', mcqs: '' };

const rows = (text) => text.split('\n').map((l) => l.trim()).filter(Boolean).map((l) => l.split('|').map((p) => p.trim()));

// Har line: sawal | jawab
const parseShort = (text) => rows(text).map((p) => {
  if (p.length !== 2 || !p[0] || !p[1]) throw new Error(`Short question ghalat hai: ${p.join(' | ')}`);
  return { q: p[0], a: p[1] };
});

// Har line: sawal | option1 | option2 | option3 | option4 | sahi option ka number
const parseMcqs = (text) => rows(text).map((p) => {
  const answer = Number(p[5]) - 1;
  if (p.length !== 6 || p.some((x) => !x) || ![0, 1, 2, 3].includes(answer)) throw new Error(`MCQ ghalat hai: ${p.join(' | ')}`);
  return { q: p[0], options: p.slice(1, 5), answer };
});

export default function StudyAdmin({ theme, onClose }) {
  const [form, setForm] = useState(EMPTY);
  const [busy, setBusy] = useState(false);
  const set = (key) => (value) => setForm((f) => ({ ...f, [key]: value }));

  const findSubject = async () => (await get(supabase.from('study_subjects').select('id')
    .match({ class_no: Number(form.class_no), board: form.board.trim(), group_name: form.group_name.trim(), name: form.name.trim() })))[0];

  const findChapter = async (subjectId) => (await get(supabase.from('study_chapters').select('*')
    .match({ subject_id: subjectId, number: Number(form.number) })))[0];

  const run = async (work) => {
    setBusy(true);
    try {
      if (!form.name.trim() || !(Number(form.number) > 0)) throw new Error('Subject aur chapter number likhein.');
      await work();
    } catch (e) {
      Alert.alert('Error', e.message);
    }
    setBusy(false);
  };

  const load = () => run(async () => {
    const subject = await findSubject();
    const c = subject && await findChapter(subject.id);
    if (!c) throw new Error('Yeh chapter abhi mojood nahi.');
    setForm((f) => ({
      ...f,
      title: c.title,
      explanation: c.explanation,
      short: c.short_questions.map((q) => `${q.q} | ${q.a}`).join('\n'),
      mcqs: c.mcqs.map((q) => [q.q, ...q.options, q.answer + 1].join(' | ')).join('\n'),
    }));
  });

  const write = async (status, published) => {
    const chapter = {
      title: form.title.trim(),
      explanation: form.explanation.trim(),
      short_questions: parseShort(form.short),
      mcqs: parseMcqs(form.mcqs),
      review_status: status,
      published,
    };
    const subject = await get(supabase.from('study_subjects')
      .upsert({ class_no: Number(form.class_no), board: form.board.trim(), group_name: form.group_name.trim(), name: form.name.trim() },
        { onConflict: 'class_no,board,group_name,name' })
      .select('id').single());
    await get(supabase.from('study_chapters')
      .upsert({ ...chapter, subject_id: subject.id, number: Number(form.number) }, { onConflict: 'subject_id,number' }));
    Alert.alert('Saved', published ? 'Students ko nazar aayega.' : 'Draft save ho gaya.');
  };

  const save = (status, published) => run(async () => {
    if (!form.title.trim()) throw new Error('Title likhein.');
    const subject = await findSubject();
    if (subject && await findChapter(subject.id)) {
      Alert.alert('Chapter pehle se hai', 'Purana content badal dein?', [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Replace', onPress: () => run(() => write(status, published)) },
      ]);
    } else {
      await write(status, published);
    }
  });

  const field = (key, label, multiline) => (
    <>
      <Text style={{ color: theme.text, marginTop: 12 }}>{label}</Text>
      <TextInput
        style={[styles.input, { color: theme.text, borderColor: theme.border, minHeight: multiline ? 120 : undefined, textAlignVertical: multiline ? 'top' : 'center' }]}
        value={form[key]}
        onChangeText={set(key)}
        multiline={multiline}
      />
    </>
  );

  return (
    <ScrollView style={{ backgroundColor: theme.background }} contentContainerStyle={{ padding: 16, paddingBottom: 80 }} keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets>
      <Button theme={theme} outline label="Back" onPress={onClose} />
      {field('class_no', 'Class (9-12)')}
      {field('board', 'Board')}
      {field('group_name', 'Group')}
      {field('name', 'Subject')}
      {field('number', 'Chapter number')}
      <Button theme={theme} outline disabled={busy} label="Load existing chapter" onPress={load} />
      {field('title', 'Title')}
      {field('explanation', 'Explanation', true)}
      {field('short', 'Short questions (sawal | jawab)', true)}
      {field('mcqs', 'MCQs (sawal | a | b | c | d | sahi number)', true)}
      <Button theme={theme} outline disabled={busy} label="Save draft (hidden)" onPress={() => save('under_review', false)} />
      <Button theme={theme} disabled={busy} label="Publish as verified" onPress={() => save('verified', true)} />
    </ScrollView>
  );
}
