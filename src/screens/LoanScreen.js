import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { useLanguage } from '../services/LanguageContext';

export default function LoanScreen({ theme }) {
  const { t } = useLanguage();
  const [amount, setAmount] = useState('');
  const [rate, setRate] = useState('');
  const [months, setMonths] = useState('');
  const num = (rawValue) => parseFloat(rawValue.replace(/,/g, '')) || 0;
  const p = num(amount);
  const n = Math.floor(num(months));
  const r = num(rate) / 1200;
  const valid = p > 0 && n > 0 && r >= 0;
  const emi = !valid ? 0 : r === 0 ? p / n : (p * r) / (1 - Math.pow(1 + r, -n));
  const total = emi * n;
  const interest = total - p;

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
      {field(t('loan.amount'), amount, setAmount)}
      {field(t('loan.rate'), rate, setRate)}
      {field(t('loan.months'), months, setMonths)}
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {valid ? (
          <View>
            <Text style={[styles.result, { color: theme.text }]}>{t('loan.emi')}: {emi.toFixed(2)}</Text>
            <Text style={[styles.result, { color: theme.text }]}>{t('loan.interest')}: {interest.toFixed(2)}</Text>
            <Text style={[styles.result, { color: theme.text }]}>{t('loan.payment')}: {total.toFixed(2)}</Text>
          </View>
        ) : (
          <Text style={{ color: theme.secondary }}>{t('loan.empty')}</Text>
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