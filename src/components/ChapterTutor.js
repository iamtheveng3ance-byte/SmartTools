import React, { useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { askAssistant } from '../services/aiClient';
import { useLanguage } from '../services/LanguageContext';
import { Button, Card, styles } from './OnlineUI';

const REPLY_IN = { ur: 'Urdu', ar: 'Arabic', en: 'simple English' };

export default function ChapterTutor({ theme, classNo, board, subject, chapter }) {
  const { t, lang } = useLanguage();
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Chapter ka context har sawal ke saath jata hai, student ko nazar nahi aata
  const context = `You are a patient tutor for a Class ${classNo} student (${board}), subject ${subject}, ` +
    `chapter "${chapter.title}". Reply in ${REPLY_IN[lang] || 'simple English'}, or Roman Urdu if the student writes it. ` +
    'Keep it short and easy. Say when you are not sure. Never invent past papers or references.\n' +
    `Chapter notes:\n${chapter.explanation.slice(0, 2000)}\n\nStudent question: `;

  const ask = async (question) => {
    const text = question.trim();
    if (!text || loading) return;
    const next = [...messages, { role: 'user', text }];
    setMessages(next);
    setInput('');
    setError('');
    setLoading(true);
    try {
      const recent = next.slice(-7);
      const reply = await askAssistant(recent.map((m, i) => (i ? m : { role: m.role, text: context + m.text })));
      setMessages([...next, { role: 'model', text: reply }]);
    } catch (e) {
      setMessages(messages);
      setInput(text);
      setError(e.message);
    }
    setLoading(false);
  };

  return (
    <View style={{ marginTop: 16 }}>
      <Text style={[styles.title, { color: theme.text }]}>{t('tutor.title')}</Text>
      <Text style={{ color: theme.secondary, marginBottom: 8 }}>{t('tutor.note')}</Text>
      {messages.map((m, i) => (
        <Card key={i} theme={theme}>
          <Text selectable style={{ color: m.role === 'user' ? theme.primary : theme.text, lineHeight: 22 }}>{m.text}</Text>
        </Card>
      ))}
      {['tutor.easy', 'tutor.example', 'tutor.quiz'].map((k) => (
        <Button key={k} theme={theme} outline disabled={loading} label={t(k)} onPress={() => ask(t(k))} />
      ))}
      <TextInput
        style={[styles.input, { color: theme.text, borderColor: theme.border }]}
        placeholder={t('tutor.ph')}
        placeholderTextColor={theme.secondary}
        value={input}
        onChangeText={setInput}
        maxLength={500}
        multiline
      />
      {!!error && <Text style={{ color: theme.text }}>{error}</Text>}
      <Button theme={theme} disabled={loading || !input.trim()} label={loading ? t('tutor.wait') : t('tutor.send')} onPress={() => ask(input)} />
    </View>
  );
}
