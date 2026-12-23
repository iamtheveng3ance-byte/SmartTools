import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';

const MODES = [
  { id: 'upper', name: 'UPPERCASE', fn: (value) => value.toUpperCase() },
  { id: 'lower', name: 'lowercase', fn: (value) => value.toLowerCase() },
  {
    id: 'title',
    name: 'Title Case',
    fn: (value) => value.toLowerCase().replace(/(^|\s)(\S)/g, (m, space, ch) => space + ch.toUpperCase()),
  },
  {
    id: 'sentence',
    name: 'Sentence case',
    fn: (value) => value.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (m, pre, ch) => pre + ch.toUpperCase()),
  },
];

export default function CaseConverterScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const [modeId, setModeId] = useState('upper');

  const mode = MODES.find((m) => m.id === modeId);
  const output = text ? mode.fn(text) : '';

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

      <View style={styles.modes}>
        {MODES.map((m) => {
          const active = m.id === modeId;
          return (
            <TouchableOpacity
              key={m.id}
              onPress={() => setModeId(m.id)}
              style={[
                styles.chip,
                {
                  backgroundColor: active ? theme.primary : theme.surface,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
            >
              <Text style={{ color: active ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 13 }}>
                {m.name}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardLabel, { color: theme.secondary }]}>{t('case.result')}</Text>
        <Text selectable style={[styles.output, { color: theme.text }]}>
          {output || '—'}
        </Text>
        <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 10 }}>
          {t('case.hint')}
        </Text>
      </View>

      <TouchableOpacity style={[styles.button, { borderColor: theme.border }]} onPress={() => setText('')}>
        <Text style={{ color: theme.text, fontWeight: '700' }}>{t('text.clear')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  input: { minHeight: 140, borderRadius: 16, borderWidth: 1, padding: 16, fontSize: 16, marginBottom: 16 },
  modes: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 16 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  card: { borderRadius: 18, borderWidth: 1, padding: 20, marginBottom: 16 },
  cardLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 8 },
  output: { fontSize: 17, lineHeight: 25 },
  button: { height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});