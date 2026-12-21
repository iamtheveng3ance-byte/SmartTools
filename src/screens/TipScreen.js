import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

export default function TipScreen({ theme }) {
  const [bill, setBill] = useState('');
  const [percent, setPercent] = useState('10');
  const [people, setPeople] = useState('1');
  const num = (t) => parseFloat(t.replace(/,/g, '')) || 0;
  const tip = (num(bill) * num(percent)) / 100;
  const total = num(bill) + tip;
  const count = Math.max(1, Math.floor(num(people)));
  const each = total / count;
  const valid = num(bill) > 0 && num(percent) >= 0;

  const field = (label, value, onChange) => (
    <View>
      <Text style={[styles.label, { color: theme.text }]}>{label}</Text>
      <TextInput
        value={value}
        onChangeText={onChange}
        keyboardType="numeric"
        placeholder="0"
        placeholderTextColor={theme.secondary}
        style={[styles.input, { color: theme.text, borderColor: theme.border, backgroundColor: theme.surface }]}
      />
    </View>
  );

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 20 }}
      keyboardShouldPersistTaps="handled"
    >
      {field('Bill amount', bill, setBill)}
      {field('Tip %', percent, setPercent)}
      {field('People', people, setPeople)}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {valid ? (
          <View>
            <Text style={[styles.result, { color: theme.text }]}>Tip: {tip.toFixed(2)}</Text>
            <Text style={[styles.result, { color: theme.text }]}>Total: {total.toFixed(2)}</Text>
            <Text style={[styles.result, { color: theme.text }]}>Per person: {each.toFixed(2)}</Text>
          </View>
        ) : (
          <Text style={{ color: theme.secondary }}>Enter the bill amount.</Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  label: { fontSize: 14, fontWeight: '600', marginBottom: 6 },
  input: { borderWidth: 1, borderRadius: 12, padding: 14, fontSize: 16, marginBottom: 16 },
  card: { borderWidth: 1, borderRadius: 16, padding: 18 },
  result: { fontSize: 17, fontWeight: '700', marginVertical: 4 },
});