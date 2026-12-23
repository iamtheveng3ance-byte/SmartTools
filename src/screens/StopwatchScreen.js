import React, { useEffect, useRef, useState } from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';

const pad = (n, size = 2) => String(n).padStart(size, '0');

function formatTime(ms) {
  const totalCentis = Math.floor(ms / 10);
  const centis = totalCentis % 100;
  const totalSeconds = Math.floor(totalCentis / 100);
  const seconds = totalSeconds % 60;
  const minutes = Math.floor(totalSeconds / 60) % 60;
  const hours = Math.floor(totalSeconds / 3600);
  const base = `${pad(minutes)}:${pad(seconds)}.${pad(centis)}`;
  return hours > 0 ? `${hours}:${base}` : base;
}

export default function StopwatchScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [elapsed, setElapsed] = useState(0);
  const [running, setRunning] = useState(false);
  const [laps, setLaps] = useState([]);
  const baseRef = useRef(0);
  const startRef = useRef(0);

  useEffect(() => {
    if (!running) return undefined;
    const id = setInterval(() => {
      setElapsed(baseRef.current + Date.now() - startRef.current);
    }, 50);
    return () => clearInterval(id);
  }, [running]);

  const start = () => {
    startRef.current = Date.now();
    setRunning(true);
  };

  const pause = () => {
    baseRef.current = baseRef.current + Date.now() - startRef.current;
    setElapsed(baseRef.current);
    setRunning(false);
  };

  const reset = () => {
    baseRef.current = 0;
    setElapsed(0);
    setLaps([]);
    setRunning(false);
  };

  const lap = () => {
    setLaps((prev) => [{ total: elapsed, split: elapsed - (prev.length ? prev[0].total : 0) }, ...prev]);
  };

  const canReset = elapsed > 0 || running;

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingBottom: insets.bottom + 16 }]}>
      <View style={styles.timeArea}>
        <Text style={[styles.time, { color: theme.text }]} numberOfLines={1} adjustsFontSizeToFit>
          {formatTime(elapsed)}
        </Text>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity
          disabled={!canReset}
          onPress={reset}
          style={[styles.button, { backgroundColor: theme.surface, borderColor: theme.border, opacity: canReset ? 1 : 0.4 }]}
        >
          <Text style={{ color: theme.text, fontWeight: '800' }}>{t('time.reset')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          onPress={running ? pause : start}
          style={[styles.button, { backgroundColor: theme.primary, borderColor: theme.primary }]}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{running ? t('time.pause') : elapsed > 0 ? t('time.resume') : t('time.start')}</Text>
        </TouchableOpacity>

        <TouchableOpacity
          disabled={!running}
          onPress={lap}
          style={[styles.button, { backgroundColor: theme.surface, borderColor: theme.border, opacity: running ? 1 : 0.4 }]}
        >
          <Text style={{ color: theme.text, fontWeight: '800' }}>{t('time.lap')}</Text>
        </TouchableOpacity>
      </View>

      <ScrollView style={styles.laps} showsVerticalScrollIndicator={false}>
        {laps.map((l, i) => (
          <View key={laps.length - i} style={[styles.lapRow, { borderBottomColor: theme.border }]}>
            <Text style={{ color: theme.secondary, fontWeight: '700' }}>{t('time.lap')} {laps.length - i}</Text>
            <Text style={{ color: theme.text, fontWeight: '700' }}>{formatTime(l.split)}</Text>
            <Text style={{ color: theme.secondary }}>{formatTime(l.total)}</Text>
          </View>
        ))}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 18 },
  timeArea: { height: 180, justifyContent: 'center', alignItems: 'center' },
  time: { fontSize: 64, fontWeight: '800', fontVariant: ['tabular-nums'] },
  buttons: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  button: { flex: 1, height: 54, borderRadius: 16, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  laps: { flex: 1 },
  lapRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 13, borderBottomWidth: 1 },
});