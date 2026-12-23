import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, Vibration, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';

const pad = (n) => String(n).padStart(2, '0');

function formatMs(ms) {
  const total = Math.ceil(ms / 1000);
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

export default function CountdownScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [hours, setHours] = useState('');
  const [minutes, setMinutes] = useState('');
  const [seconds, setSeconds] = useState('');
  const [mode, setMode] = useState('idle'); // idle | running | paused | done
  const [remaining, setRemaining] = useState(0);
  const endRef = useRef(0);

  useEffect(() => {
    if (mode !== 'running') return undefined;
    const id = setInterval(() => {
      const left = endRef.current - Date.now();
      if (left <= 0) {
        setRemaining(0);
        setMode('done');
        Vibration.vibrate([0, 500, 300, 500]);
      } else {
        setRemaining(left);
      }
    }, 200);
    return () => clearInterval(id);
  }, [mode]);

  const start = () => {
    let total = remaining;
    if (mode === 'idle' || mode === 'done') {
      const h = parseInt(hours, 10) || 0;
      const m = parseInt(minutes, 10) || 0;
      const s = parseInt(seconds, 10) || 0;
      total = (h * 3600 + m * 60 + s) * 1000;
      if (total <= 0) return;
    }
    setRemaining(total);
    endRef.current = Date.now() + total;
    setMode('running');
  };

  const pause = () => {
    setRemaining(Math.max(0, endRef.current - Date.now()));
    setMode('paused');
  };

  const reset = () => {
    setMode('idle');
    setRemaining(0);
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text },
  ];

  const showInputs = mode === 'idle' || mode === 'done';

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.timeArea}>
        <Text style={[styles.time, { color: mode === 'done' ? '#E5484D' : theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
          {showInputs ? (mode === 'done' ? t('time.up') : '00:00:00') : formatMs(remaining)}
        </Text>
      </View>

      {showInputs && (
        <View style={styles.row}>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.secondary }]}>{t('time.hours')}</Text>
            <TextInput style={inputStyle} value={hours} onChangeText={setHours} keyboardType="numeric" maxLength={2} placeholder="0" placeholderTextColor={theme.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.secondary }]}>{t('time.minutes')}</Text>
            <TextInput style={inputStyle} value={minutes} onChangeText={setMinutes} keyboardType="numeric" maxLength={2} placeholder="0" placeholderTextColor={theme.secondary} />
          </View>
          <View style={{ flex: 1 }}>
            <Text style={[styles.label, { color: theme.secondary }]}>{t('time.seconds')}</Text>
            <TextInput style={inputStyle} value={seconds} onChangeText={setSeconds} keyboardType="numeric" maxLength={2} placeholder="0" placeholderTextColor={theme.secondary} />
          </View>
        </View>
      )}

      <View style={styles.buttons}>
        <TouchableOpacity
          disabled={mode === 'idle'}
          onPress={reset}
          style={[styles.button, { backgroundColor: theme.surface, borderColor: theme.border, opacity: mode === 'idle' ? 0.4 : 1 }]}
        >
          <Text style={{ color: theme.text, fontWeight: '800' }}>{t('time.reset')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={mode === 'running' ? pause : start}
          style={[styles.button, { backgroundColor: theme.primary, borderColor: theme.primary }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>
            {mode === 'running' ? t('time.pause') : mode === 'paused' ? t('time.resume') : t('time.start')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 18 },
  timeArea: { height: 200, justifyContent: 'center', alignItems: 'center' },
  time: { fontSize: 60, fontWeight: '800', fontVariant: ['tabular-nums'] },
  row: { flexDirection: 'row', gap: 10, marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 7 },
  input: { height: 54, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 18, textAlign: 'center' },
  buttons: { flexDirection: 'row', gap: 10, marginTop: 10 },
  button: { flex: 1, height: 54, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});