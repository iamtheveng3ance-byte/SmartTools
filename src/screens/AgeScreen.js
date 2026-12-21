import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

function daysInMonth(year, month) {
  return new Date(year, month, 0).getDate();
}

function calculateAge(d, m, y, today) {
  let years = today.getFullYear() - y;
  let months = today.getMonth() + 1 - m;
  let days = today.getDate() - d;

  if (days < 0) {
    months -= 1;
    const prevMonth = today.getMonth() === 0 ? 12 : today.getMonth();
    const prevYear = today.getMonth() === 0 ? today.getFullYear() - 1 : today.getFullYear();
    days += daysInMonth(prevYear, prevMonth);
  }
  if (months < 0) {
    years -= 1;
    months += 12;
  }
  return { years, months, days };
}

export default function AgeScreen({ theme }) {
  const insets = useSafeAreaInsets();
  const [day, setDay] = useState('');
  const [month, setMonth] = useState('');
  const [year, setYear] = useState('');

  const reset = () => {
    setDay('');
    setMonth('');
    setYear('');
  };

  const filled = day.trim() !== '' && month.trim() !== '' && year.trim().length === 4;
  let error = '';
  let result = null;

  if (filled) {
    const d = parseInt(day, 10);
    const m = parseInt(month, 10);
    const y = parseInt(year, 10);
    const t = new Date();
    const today = new Date(t.getFullYear(), t.getMonth(), t.getDate());

    if ([d, m, y].some((n) => Number.isNaN(n))) {
      error = 'Please enter valid numbers.';
    } else if (y < 1900 || m < 1 || m > 12) {
      error = 'Please enter a valid month (1-12) and a year from 1900.';
    } else if (d < 1 || d > daysInMonth(y, m)) {
      error = 'This day does not exist in the selected month.';
    } else {
      const birth = new Date(y, m - 1, d);
      if (birth > today) {
        error = 'Date of birth cannot be in the future.';
      } else {
        const age = calculateAge(d, m, y, today);
        const totalDays = Math.round((today - birth) / 86400000);
        let next = new Date(today.getFullYear(), m - 1, d);
        if (next < today) next = new Date(today.getFullYear() + 1, m - 1, d);
        const toBirthday = Math.round((next - today) / 86400000);
        result = { age, totalDays, toBirthday };
      }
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
      <Text style={[styles.title, { color: theme.text }]}>Enter your date of birth</Text>

      <View style={styles.row}>
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.secondary }]}>Day</Text>
          <TextInput style={inputStyle} value={day} onChangeText={setDay} keyboardType="numeric" maxLength={2} placeholder="DD" placeholderTextColor={theme.secondary} />
        </View>
        <View style={{ flex: 1 }}>
          <Text style={[styles.label, { color: theme.secondary }]}>Month</Text>
          <TextInput style={inputStyle} value={month} onChangeText={setMonth} keyboardType="numeric" maxLength={2} placeholder="MM" placeholderTextColor={theme.secondary} />
        </View>
        <View style={{ flex: 1.4 }}>
          <Text style={[styles.label, { color: theme.secondary }]}>Year</Text>
          <TextInput style={inputStyle} value={year} onChangeText={setYear} keyboardType="numeric" maxLength={4} placeholder="YYYY" placeholderTextColor={theme.secondary} />
        </View>
      </View>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardLabel, { color: theme.secondary }]}>YOUR AGE</Text>
        {error ? (
          <Text style={{ color: '#E5484D', fontWeight: '600' }}>{error}</Text>
        ) : result ? (
          <>
            <Text style={[styles.big, { color: theme.primary }]}>
              {result.age.years} years
            </Text>
            <Text style={[styles.sub, { color: theme.text }]}>
              {result.age.months} months, {result.age.days} days
            </Text>
            <View style={[styles.divider, { backgroundColor: theme.border }]} />
            <Text style={[styles.info, { color: theme.secondary }]}>
              Total days lived: <Text style={{ color: theme.text, fontWeight: '700' }}>{result.totalDays}</Text>
            </Text>
            <Text style={[styles.info, { color: theme.secondary }]}>
              Next birthday in:{' '}
              <Text style={{ color: theme.text, fontWeight: '700' }}>
                {result.toBirthday === 0 ? 'Today! 🎉' : `${result.toBirthday} days`}
              </Text>
            </Text>
          </>
        ) : (
          <Text style={[styles.big, { color: theme.primary }]}>—</Text>
        )}
      </View>

      <TouchableOpacity style={[styles.resetButton, { borderColor: theme.border }]} onPress={reset}>
        <Text style={{ color: theme.text, fontWeight: '700' }}>Reset</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  title: { fontSize: 20, fontWeight: '800', marginBottom: 18 },
  row: { flexDirection: 'row', gap: 10, marginBottom: 6 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 7 },
  input: { height: 54, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 18, marginBottom: 16 },
  card: { borderRadius: 18, borderWidth: 1, padding: 20, marginTop: 6, marginBottom: 16 },
  cardLabel: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 8 },
  big: { fontSize: 38, fontWeight: '800' },
  sub: { fontSize: 18, fontWeight: '700', marginTop: 4 },
  divider: { height: 1, marginVertical: 14 },
  info: { fontSize: 14, marginBottom: 6 },
  resetButton: { height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});