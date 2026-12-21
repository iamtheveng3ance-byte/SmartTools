import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

const MODES = [
  {
    id: 'of',
    tab: 'X% of Y',
    title: 'What is X% of Y?',
    labelA: 'Percentage (X)',
    labelB: 'Number (Y)',
    suffix: '',
    calc: (a, b) => (a * b) / 100,
  },
  {
    id: 'is',
    tab: 'X is ?% of Y',
    title: 'X is what percent of Y?',
    labelA: 'Number (X)',
    labelB: 'Total (Y)',
    suffix: '%',
    calc: (a, b) => (b === 0 ? NaN : (a / b) * 100),
  },
  {
    id: 'change',
    tab: '% Change',
    title: 'Percentage change from X to Y',
    labelA: 'Old value (X)',
    labelB: 'New value (Y)',
    suffix: '%',
    calc: (a, b) => (a === 0 ? NaN : ((b - a) / Math.abs(a)) * 100),
  },
];

function formatNumber(value) {
  return String(parseFloat(value.toPrecision(12)));
}

export default function PercentageScreen({ theme }) {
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
    errorText = 'Please enter valid numbers.';
  } else if (valid) {
    const result = mode.calc(numA, numB);
    if (!Number.isFinite(result)) {
      errorText = 'Cannot calculate with these values (division by zero).';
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
                {m.tab}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      <Text style={[styles.title, { color: theme.text }]}>{mode.title}</Text>

      <Text style={[styles.label, { color: theme.secondary }]}>{mode.labelA}</Text>
      <TextInput
        style={inputStyle}
        value={a}
        onChangeText={setA}
        keyboardType="numeric"
        placeholder="0"
        placeholderTextColor={theme.secondary}
      />

      <Text style={[styles.label, { color: theme.secondary }]}>{mode.labelB}</Text>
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
        <Text style={[styles.resultLabel, { color: theme.secondary }]}>RESULT</Text>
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
        <Text style={{ color: theme.text, fontWeight: '700' }}>Reset</Text>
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