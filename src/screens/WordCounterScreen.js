import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';

function analyze(text) {
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const sentences = text.split(/[.!?]+/).filter((s) => s.trim().length > 0).length;
  const paragraphs = text.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;
  return {
    words,
    characters: text.length,
    noSpaces: text.replace(/\s/g, '').length,
    sentences,
    paragraphs,
    minutes: words === 0 ? 0 : Math.max(1, Math.ceil(words / 200)),
  };
}

function Stat({ label, value, theme }) {
  return (
    <View style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.statValue, { color: theme.primary }]}>{value}</Text>
      <Text style={[styles.statLabel, { color: theme.secondary }]}>{label}</Text>
    </View>
  );
}

export default function WordCounterScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const s = analyze(text);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <TextInput
        style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
        value={text}
        onChangeText={setText}
        multiline
        textAlignVertical="top"
        placeholder={t('text.placeholder')}
        placeholderTextColor={theme.secondary}
      />

      <View style={styles.grid}>
        <Stat label={t('words.words')} value={s.words} theme={theme} />
        <Stat label={t('words.chars')} value={s.characters} theme={theme} />
        <Stat label={t('words.noSpaces')} value={s.noSpaces} theme={theme} />
        <Stat label={t('words.sentences')} value={s.sentences} theme={theme} />
        <Stat label={t('words.paragraphs')} value={s.paragraphs} theme={theme} />
        <Stat label={t('words.minutes')} value={s.minutes} theme={theme} />
      </View>

      <TouchableOpacity style={[styles.button, { borderColor: theme.border }]} onPress={() => setText('')}>
        <Text style={{ color: theme.text, fontWeight: '700' }}>{t('text.clear')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  input: { minHeight: 180, borderRadius: 16, borderWidth: 1, padding: 16, fontSize: 16, marginBottom: 16 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  stat: { width: '48%', borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 12 },
  statValue: { fontSize: 28, fontWeight: '800' },
  statLabel: { fontSize: 12, marginTop: 4, fontWeight: '600' },
  button: { height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 4 },
});