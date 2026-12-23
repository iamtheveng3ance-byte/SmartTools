import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';

const MODES = [
  {
    id: 'of',
    tab: 'pct.tabOf',
    title: 'pct.titleOf',
    labelA: 'pct.pct',
    labelB: 'pct.numY',
    suffix: '',
    calc: (a, b) => (a * b) / 100,
  },
  {
    id: 'is',
    tab: 'pct.tabIs',
    title: 'pct.titleIs',
    labelA: 'pct.numX',
    labelB: 'pct.totalY',
    suffix: '%',
    calc: (a, b) => (b === 0 ? NaN : (a / b) * 100),
  },
  {
    id: 'change',
    tab: 'pct.tabChange',
    title: 'pct.titleChange',
    labelA: 'pct.old',
    labelB: 'pct.new',
    suffix: '%',
    calc: (a, b) => (a === 0 ? NaN : ((b - a) / Math.abs(a)) * 100),
  },
];

function formatNumber(value) {
  return String(parseFloat(value.toPrecision(12)));
}

export default function PercentageScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [modeId, setModeId] = useState('of');
  const [a, setA] = useState('');
  const [b, setB] = useState('');

  const mode = MODES.find((m) => m.id === modeId);
  const numA = parseFloat(a);
  const numB = parseFloat(b);
  const hasInput = a.trim() !== '' && b.trim() !== '';
  const valid = hasInput && !Number.isNaN(numA) && !Number.isNaN(numB);

  let resultText = '';
  let errorText = '';
  if (hasInput && !valid) {
    errorText = t('pct.invalid');
  } else if (valid) {
    const result = mode.calc(numA, numB);
    if (!Number.isFinite(result)) {
      errorText = t('pct.zero');
    } else {
      resultText = formatNumber(result) + mode.suffix;
    }
  }

  const reset = () => {
    setA('');
    setB('');
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
  ];

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.tabs}>
        {MODES.map((m) => {
          const active = m.id === modeId;
          return (
            <TouchableOpacity
              key={m.id}
              style={[
                styles.tab,
                {
                  backgroundColor: active ? theme.primary : theme.surface,
                  borderColor: active ? theme.primary : theme.border,
                },
              ]}
              onPress={() => {
                setModeId(m.id);
                reset();
              }}
            >
              <Text style={[styles.tabText, { color: active ? '#FFFFFF' : theme.text }]}>
                {t(m.tab)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.title, { color: theme.text }]}>{t(mode.title)}</Text>

      <Text style={[styles.label, { color: theme.secondary }]}>{t(mode.labelA)}</Text>
      <TextInput
        style={inputStyle}
        value={a}
        onChangeText={setA}
        keyboardType="numeric"
        placeholder="0"
        placeholderTextColor={theme.secondary}
      />

      <Text style={[styles.label, { color: theme.secondary }]}>{t(mode.labelB)}</Text>
      <TextInput
        style={inputStyle}
        value={b}
        onChangeText={setB}
        keyboardType="numeric"
        placeholder="0"
        placeholderTextColor={theme.secondary}
      />

      <View
        style={[styles.resultCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
      >
        <Text style={[styles.resultLabel, { color: theme.secondary }]}>{t('pct.result')}</Text>
        {errorText ? (
          <Text style={[styles.error, { color: '#E5484D' }]}>{errorText}</Text>
        ) : (
          <Text style={[styles.result, { color: theme.primary }]}>{resultText || '—'}</Text>
        )}
      </View>

      <TouchableOpacity
        style={[styles.resetButton, { borderColor: theme.border }]}
        onPress={reset}
      >
        <Text style={{ color: theme.text, fontWeight: '700' }}>{t('pct.reset')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  tabs: { flexDirection: 'row', gap: 8, marginBottom: 22 },
  tab: {
    flex: 1,
    paddingVertical: 11,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
  },
  tabText: { fontSize: 12, fontWeight: '700' },
  title: { fontSize: 20, fontWeight: '800', marginBottom: 18 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 7 },
  input: {
    height: 54,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 16,
    fontSize: 18,
    marginBottom: 16,
  },
  resultCard: { borderRadius: 18, borderWidth: 1, padding: 20, marginTop: 6, marginBottom: 16 },
  resultLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 8 },
  result: { fontSize: 38, fontWeight: '800' },
  error: { fontSize: 14, fontWeight: '600' },
  resetButton: {
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});