import React, { useState } from 'react';
import { View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';

const KEYS = [
  ['C', '±', '%', '÷'],
  ['7', '8', '9', '×'],
  ['4', '5', '6', '−'],
  ['1', '2', '3', '+'],
  ['0', '.', '⌫', '='],
];

const OPERATORS = ['÷', '×', '−', '+'];

function compute(a, b, op) {
  switch (op) {
    case '+':
      return a + b;
    case '−':
      return a - b;
    case '×':
      return a * b;
    case '÷':
      return b === 0 ? NaN : a / b;
    default:
      return b;
  }
}

function format(value) {
  if (!Number.isFinite(value)) return 'Error';
  return String(parseFloat(value.toPrecision(12)));
}

export default function CalculatorScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [display, setDisplay] = useState('0');
  const [stored, setStored] = useState(null);
  const [operator, setOperator] = useState(null);
  const [waiting, setWaiting] = useState(false);

  const reset = () => {
    setDisplay('0');
    setStored(null);
    setOperator(null);
    setWaiting(false);
  };

  const handlePress = (key) => {
    if (display === 'Error' && key !== 'C') {
      reset();
      if (!/[0-9]/.test(key)) return;
    }

    const current = display === 'Error' ? 0 : parseFloat(display);

    if (/[0-9]/.test(key)) {
      if (waiting || display === '0' || display === 'Error') {
        setDisplay(key);
        setWaiting(false);
      } else if (display.replace('-', '').replace('.', '').length < 12) {
        setDisplay(display + key);
      }
      return;
    }

    if (key === '.') {
      if (waiting || display === 'Error') {
        setDisplay('0.');
        setWaiting(false);
      } else if (!display.includes('.')) {
        setDisplay(display + '.');
      }
      return;
    }

    if (key === 'C') {
      reset();
      return;
    }

    if (key === '⌫') {
      if (waiting) return;
      if (display.length > 1 && !(display.length === 2 && display.startsWith('-'))) {
        setDisplay(display.slice(0, -1));
      } else {
        setDisplay('0');
      }
      return;
    }

    if (key === '±') {
      if (display !== '0') {
        setDisplay(display.startsWith('-') ? display.slice(1) : '-' + display);
      }
      return;
    }

    if (key === '%') {
      setDisplay(format(current / 100));
      return;
    }

    if (OPERATORS.includes(key)) {
      if (operator && !waiting && stored !== null) {
        const result = compute(stored, current, operator);
        setDisplay(format(result));
        setStored(Number.isFinite(result) ? result : null);
        if (!Number.isFinite(result)) {
          setOperator(null);
          setWaiting(true);
          return;
        }
      } else {
        setStored(current);
      }
      setOperator(key);
      setWaiting(true);
      return;
    }

    if (key === '=') {
      if (operator && stored !== null) {
        const result = compute(stored, current, operator);
        setDisplay(format(result));
        setStored(null);
        setOperator(null);
        setWaiting(true);
      }
    }
  };

  const keyStyle = (key) => {
    if (key === '=') {
      return { backgroundColor: theme.primary };
    }
    if (OPERATORS.includes(key)) {
      return {
        backgroundColor: theme.primary + '22',
        borderColor: theme.primary,
        borderWidth: 1,
      };
    }
    if (['C', '±', '%', '⌫'].includes(key)) {
      return { backgroundColor: theme.border };
    }
    return {
      backgroundColor: theme.surface,
      borderColor: theme.border,
      borderWidth: 1,
    };
  };

  const keyTextColor = (key) => {
    if (key === '=') return '#FFFFFF';
    if (OPERATORS.includes(key)) return theme.primary;
    return theme.text;
  };

  const fontSize = display.length > 10 ? 38 : display.length > 7 ? 52 : 64;

  return (
    <View
      style={[
        styles.container,
        { backgroundColor: theme.background, paddingBottom: insets.bottom + 12 },
      ]}
    >
      <View style={styles.displayArea}>
        <Text style={[styles.history, { color: theme.secondary }]}>
          {stored !== null && operator ? `${format(stored)} ${operator}` : ' '}
        </Text>
        <Text
          style={[styles.display, { color: theme.text, fontSize }]}
          numberOfLines={1}
          adjustsFontSizeToFit
        >
          {display === 'Error' ? t('error') : display}
        </Text>
      </View>

      <View>
        {KEYS.map((row, rowIndex) => (
          <View key={rowIndex} style={styles.row}>
            {row.map((key) => (
              <TouchableOpacity
                key={key}
                activeOpacity={0.7}
                style={[styles.key, keyStyle(key)]}
                onPress={() => handlePress(key)}
              >
                <Text style={[styles.keyText, { color: keyTextColor(key) }]}>{key}</Text>
              </TouchableOpacity>
            ))}
          </View>
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 16 },
  displayArea: { flex: 1, justifyContent: 'flex-end', alignItems: 'flex-end', paddingBottom: 18 },
  history: { fontSize: 18, marginBottom: 6 },
  display: { fontWeight: '800' },
  row: { flexDirection: 'row', marginBottom: 10, gap: 10 },
  key: {
    flex: 1,
    height: 68,
    borderRadius: 18,
    alignItems: 'center',
    justifyContent: 'center',
  },
  keyText: { fontSize: 24, fontWeight: '700' },
});
