import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';

const CATEGORIES = [
  {
    id: 'length',
    name: 'Length',
    units: [
      { name: 'Meter', symbol: 'm', factor: 1 },
      { name: 'Kilometer', symbol: 'km', factor: 1000 },
      { name: 'Centimeter', symbol: 'cm', factor: 0.01 },
      { name: 'Millimeter', symbol: 'mm', factor: 0.001 },
      { name: 'Mile', symbol: 'mi', factor: 1609.344 },
      { name: 'Foot', symbol: 'ft', factor: 0.3048 },
      { name: 'Inch', symbol: 'in', factor: 0.0254 },
    ],
  },
  {
    id: 'weight',
    name: 'Weight',
    units: [
      { name: 'Kilogram', symbol: 'kg', factor: 1 },
      { name: 'Gram', symbol: 'g', factor: 0.001 },
      { name: 'Pound', symbol: 'lb', factor: 0.45359237 },
      { name: 'Ounce', symbol: 'oz', factor: 0.028349523125 },
      { name: 'Tonne', symbol: 't', factor: 1000 },
    ],
  },
  {
    id: 'temperature',
    name: 'Temperature',
    temperature: true,
    units: [
      { name: 'Celsius', symbol: '°C' },
      { name: 'Fahrenheit', symbol: '°F' },
      { name: 'Kelvin', symbol: 'K' },
    ],
  },
  {
    id: 'speed',
    name: 'Speed',
    units: [
      { name: 'Meter/second', symbol: 'm/s', factor: 1 },
      { name: 'Kilometer/hour', symbol: 'km/h', factor: 1 / 3.6 },
      { name: 'Mile/hour', symbol: 'mph', factor: 0.44704 },
      { name: 'Knot', symbol: 'kn', factor: 0.514444 },
    ],
  },
];

function convertTemperature(value, from, to) {
  let c;
  if (from === 'Celsius') c = value;
  else if (from === 'Fahrenheit') c = ((value - 32) * 5) / 9;
  else c = value - 273.15;

  if (to === 'Celsius') return c;
  if (to === 'Fahrenheit') return (c * 9) / 5 + 32;
  return c + 273.15;
}

function convert(category, value, fromUnit, toUnit) {
  if (category.temperature) {
    return convertTemperature(value, fromUnit.name, toUnit.name);
  }
  return (value * fromUnit.factor) / toUnit.factor;
}

function formatNumber(v) {
  if (!Number.isFinite(v)) return '—';
  return String(parseFloat(v.toPrecision(10)));
}

function Chips({ units, selected, onSelect, theme }) {
  const { t } = useLanguage();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 16 }}>
      {units.map((u, i) => {
        const active = i === selected;
        return (
          <TouchableOpacity
            key={t('unit.' + u.name)}
            onPress={() => onSelect(i)}
            style={[
              styles.chip,
              {
                backgroundColor: active ? theme.primary : theme.surface,
                borderColor: active ? theme.primary : theme.border,
              },
            ]}
          >
            <Text style={{ color: active ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 13 }}>
              {u.name}
            </Text>
          </TouchableOpacity>
        );
      })}
    </ScrollView>
  );
}

export default function UnitConverterScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [catIndex, setCatIndex] = useState(0);
  const [fromIndex, setFromIndex] = useState(0);
  const [toIndex, setToIndex] = useState(1);
  const [value, setValue] = useState('');

  const category = CATEGORIES[catIndex];
  const fromUnit = category.units[fromIndex];
  const toUnit = category.units[toIndex];

  const chooseCategory = (i) => {
    setCatIndex(i);
    setFromIndex(0);
    setToIndex(1);
    setValue('');
  };

  const swap = () => {
    setFromIndex(toIndex);
    setToIndex(fromIndex);
  };

  const num = parseFloat(value);
  let resultText = '—';
  let error = '';
  if (value.trim() !== '') {
    if (Number.isNaN(num)) {
      error = t('conv.invalid');
    } else {
      resultText = `${formatNumber(convert(category, num, fromUnit, toUnit))} ${toUnit.symbol}`;
    }
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Chips units={CATEGORIES} selected={catIndex} onSelect={chooseCategory} theme={theme} />

      <Text style={[styles.label, { color: theme.secondary }]}>{t('conv.from')}</Text>
      <Chips units={category.units} selected={fromIndex} onSelect={setFromIndex} theme={theme} />

      <TextInput
        style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
        value={value}
        onChangeText={setValue}
        keyboardType="numeric"
        placeholder={t('conv.enter', { unit: fromUnit.symbol })}
        placeholderTextColor={theme.secondary}
      />

      <TouchableOpacity style={[styles.swap, { borderColor: theme.border, backgroundColor: theme.surface }]} onPress={swap}>
        <Text style={{ color: theme.primary, fontWeight: '800' }}>⇅  {t('conv.swap')}</Text>
      </TouchableOpacity>

      <Text style={[styles.label, { color: theme.secondary }]}>{t('conv.to')}</Text>
      <Chips units={category.units} selected={toIndex} onSelect={setToIndex} theme={theme} />

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardLabel, { color: theme.secondary }]}>{t('conv.result')}</Text>
        {error ? (
          <Text style={{ color: '#E5484D', fontWeight: '600' }}>{error}</Text>
        ) : (
          <Text style={[styles.big, { color: theme.primary }]} numberOfLines={2} adjustsFontSizeToFit>
            {resultText}
          </Text>
        )}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1, marginRight: 8 },
  input: { height: 54, borderRadius: 14, borderWidth: 1, paddingHorizontal: 16, fontSize: 18, marginBottom: 14 },
  swap: { height: 46, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginBottom: 18 },
  card: { borderRadius: 18, borderWidth: 1, padding: 20, marginTop: 6 },
  cardLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 8 },
  big: { fontSize: 34, fontWeight: '800' },
});