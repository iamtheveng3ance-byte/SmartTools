import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';

const money = (v) => v.toFixed(2);

export default function DiscountScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [price, setPrice] = useState('');
  const [discount, setDiscount] = useState('');

  const reset = () => {
    setPrice('');
    setDiscount('');
  };

  const filled = price.trim() !== '' && discount.trim() !== '';
  const p = parseFloat(price);
  const dsc = parseFloat(discount);
  let error = '';
  let result = null;

  if (filled) {
    if (Number.isNaN(p) || Number.isNaN(dsc)) {
      error = t('discount.invalid');
    } else if (p < 0) {
      error = t('discount.negative');
    } else if (dsc < 0 || dsc > 100) {
      error = t('discount.range');
    } else {
      const saved = (p * dsc) / 100;
      result = { saved, final: p - saved };
    }
  }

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
      <Text style={[styles.title, { color: theme.text }]}>{t('discount.title')}</Text>

      <Text style={[styles.label, { color: theme.secondary }]}>{t('discount.price')}</Text>
      <TextInput style={inputStyle} value={price} onChangeText={setPrice} keyboardType="numeric" placeholder="0.00" placeholderTextColor={theme.secondary} />

      <Text style={[styles.label, { color: theme.secondary }]}>{t('discount.percent')}</Text>
      <TextInput style={inputStyle} value={discount} onChangeText={setDiscount} keyboardType="numeric" placeholder="0" placeholderTextColor={theme.secondary} />

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardLabel, { color: theme.secondary }]}>{t('discount.final')}</Text>
        {error ? (
          <Text style={{ color: '#E5484D', fontWeight: '600' }}>{error}</Text>
        ) : result ? (
          <>
            <Text style={[styles.big, { color: theme.primary }]}>{money(result.final)}</Text>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <Text style={[styles.info, { color: theme.secondary }]}>
              {t('discount.save')}: <Text style={{ color: theme.text, fontWeight: '700' }}>{money(result.saved)}</Text>
            </Text>
          </>
        ) : (
          <Text style={[styles.big, { color: theme.primary }]}>—</Text>
        )}
      </View>

      <TouchableOpacity style={[styles.resetButton, { borderColor: theme.border }]} onPress={reset}>
        <Text style={{ color: theme.text, fontWeight: '700' }}>{t('discount.reset')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  title: { fontSize: 20, fontWeight: '800', marginBottom: 18 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 7 },
  input: { height: 54, borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, fontSize: 18, marginBottom: 16 },
  card: { borderRadius: 18, borderWidth: 1, padding: 20, marginTop: 6, marginBottom: 16 },
  cardLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 8 },
  big: { fontSize: 38, fontWeight: '800' },
  divider: { height: 1, marginVertical: 14 },
  info: { fontSize: 14 },
  resetButton: { height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});