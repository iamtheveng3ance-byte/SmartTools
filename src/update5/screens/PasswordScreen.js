import React, { useEffect, useState } from 'react';
import { View, Text, Switch, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';
import * as Crypto from 'expo-crypto';
import * as Clipboard from 'expo-clipboard';

const SETS = {
  lower: 'abcdefghijklmnopqrstuvwxyz',
  upper: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  numbers: '0123456789',
  symbols: '!@#$%^&*()-_=+[]{};:,.?',
};

function randomInt(max) {
  const limit = Math.floor(4294967296 / max) * max;
  let value;
  do {
    value = Crypto.getRandomValues(new Uint32Array(1))[0];
  } while (value >= limit);
  return value % max;
}

function generate(length, options) {
  const active = Object.keys(SETS).filter((k) => options[k]);
  if (active.length === 0) return '';
  const pool = active.map((k) => SETS[k]).join('');
  const chars = active.map((k) => SETS[k][randomInt(SETS[k].length)]);
  while (chars.length < length) chars.push(pool[randomInt(pool.length)]);
  for (let i = chars.length - 1; i > 0; i -= 1) {
    const j = randomInt(i + 1);
    [chars[i], chars[j]] = [chars[j], chars[i]];
  }
  return chars.join('');
}

function strength(length, options) {
  const sets = Object.keys(SETS).filter((k) => options[k]).length;
  const score = (length >= 12 ? 1 : 0) + (length >= 16 ? 1 : 0) + (sets >= 3 ? 1 : 0) + (sets === 4 ? 1 : 0);
  if (sets === 0) return { label: '—', color: '#748096' };
  if (score <= 1) return { label: 'pw.weak', color: '#E5484D' };
  if (score === 2) return { label: 'pw.medium', color: '#E69B37' };
  if (score === 3) return { label: 'pw.strong', color: '#13A88A' };
  return { label: 'pw.vstrong', color: '#13A88A' };
}

const OPTION_LABELS = [
  ['lower', 'pw.lower'],
  ['upper', 'pw.upper'],
  ['numbers', 'pw.numbers'],
  ['symbols', 'pw.symbols'],
];

export default function PasswordScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [length, setLength] = useState(16);
  const [options, setOptions] = useState({ lower: true, upper: true, numbers: true, symbols: true });
  const [password, setPassword] = useState('');
  const [copied, setCopied] = useState(false);

  const make = (len = length, opts = options) => {
    setPassword(generate(len, opts));
    setCopied(false);
  };

  useEffect(() => {
    make();
  }, []);

  const changeLength = (delta) => {
    const next = Math.min(64, Math.max(4, length + delta));
    setLength(next);
    make(next, options);
  };

  const toggle = (key) => {
    const next = { ...options, [key]: !options[key] };
    setOptions(next);
    make(length, next);
  };

  const copy = async () => {
    if (!password) return;
    await Clipboard.setStringAsync(password);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const s = strength(length, options);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
    >
      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardLabel, { color: theme.secondary }]}>{t('pw.yours')}</Text>
        <Text selectable style={[styles.password, { color: theme.text }]}>
          {password || t('pw.select')}
        </Text>
        <Text style={{ color: s.color, fontWeight: '800', marginTop: 10 }}>{t(s.label)}</Text>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity onPress={() => make()} style={[styles.button, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ color: theme.text, fontWeight: '800' }}>{t('pw.new')}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={copy} style={[styles.button, { backgroundColor: theme.primary, borderColor: theme.primary }]}>
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{copied ? t('pw.copied') : t('pw.copy')}</Text>
        </TouchableOpacity>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <View style={styles.lengthRow}>
          <Text style={{ color: theme.text, fontWeight: '700', flex: 1 }}>{t('pw.length')}: {length}</Text>
          <TouchableOpacity onPress={() => changeLength(-1)} style={[styles.step, { borderColor: theme.border }]}>
            <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>−</Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => changeLength(1)} style={[styles.step, { borderColor: theme.border }]}>
            <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>+</Text>
          </TouchableOpacity>
        </View>

        {OPTION_LABELS.map(([key, label]) => (
          <View key={key} style={styles.optionRow}>
            <Text style={{ color: theme.text, flex: 1, fontWeight: '600' }}>{t(label)}</Text>
            <Switch
              value={options[key]}
              onValueChange={() => toggle(key)}
              trackColor={{ false: '#C5CBD8', true: theme.primary }}
            />
          </View>
        ))}
      </View>

      <Text style={{ color: theme.secondary, fontSize: 12, textAlign: 'center' }}>
        {t('pw.note')}
      </Text>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  card: { borderRadius: 18, borderWidth: 1, padding: 20, marginBottom: 16 },
  cardLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 10 },
  password: { fontSize: 22, fontWeight: '700', letterSpacing: 0.5 },
  buttons: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  button: { flex: 1, height: 52, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  lengthRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 10 },
  step: { width: 44, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  optionRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 8 },
});