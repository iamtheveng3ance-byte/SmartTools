import React, { useEffect, useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCampus, todayKey } from '../services/CampusContext';
import { useLanguage } from '../services/LanguageContext';

const STATUS = [
  ['P', 'att.status.P', '#13A88A'],
  ['A', 'att.status.A', '#E5484D'],
  ['L', 'att.status.L', '#E69B37'],
];
const FILTERS = [
  ['all', 'att.filter.all'],
  ['none', 'att.filter.none'],
  ['P', 'att.status.P'],
  ['A', 'att.status.A'],
  ['L', 'att.status.L'],
];

const parseKey = (key) => {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
};
const shiftDate = (key, days) => {
  const d = parseKey(key);
  d.setDate(d.getDate() + days);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
};
const prettyDate = (key, locale) => {
  const d = parseKey(key);
  return new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(d);
};

export default function AttendanceScreen({ theme, navigation, route }) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLanguage();
  const locale = lang === 'ur' ? 'ur-PK' : lang === 'ar' ? 'ar' : 'en-US';
  const { subjectId } = route.params;
  const { subjects, loaded, studentsOf, attendance, getAttendance, saveAttendance } = useCampus();
  const subject = subjects.find((s) => s.id === subjectId);

  const [dateKey, setDateKey] = useState(todayKey());
  const [records, setRecords] = useState({});
  const [dirty, setDirty] = useState(false);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('all');
  const [confirming, setConfirming] = useState(false);
  const [history, setHistory] = useState(false);

  const saved = getAttendance(subjectId, dateKey);

  // Load the saved register whenever the date changes (or data finishes loading).
  useEffect(() => {
    const entry = getAttendance(subjectId, dateKey);
    setRecords(entry ? { ...entry.records } : {});
    setDirty(false);
  }, [dateKey, loaded, subjectId]);

  // Warn before leaving with unsaved changes.
  useEffect(() => {
    const unsubscribe = navigation.addListener('beforeRemove', (e) => {
      if (!dirty) return;
      e.preventDefault();
      Alert.alert(t('att.discardTitle'), t('att.discardBody'), [
        { text: t('att.keepEditing'), style: 'cancel' },
        { text: t('att.discard'), style: 'destructive', onPress: () => navigation.dispatch(e.data.action) },
      ]);
    });
    return unsubscribe;
  }, [navigation, dirty]);

  if (!subject) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.secondary }}>{t('campus.subjectMissing')}</Text>
      </View>
    );
  }

  const list = studentsOf(subjectId);
  const count = (code) => list.filter((st) => records[st.id] === code).length;
  const present = count('P');
  const absent = count('A');
  const late = count('L');
  const unmarked = list.length - present - absent - late;
  const isToday = dateKey >= todayKey();

  const q = query.trim().toLowerCase();
  const shown = list.filter((st) => {
    if (q && !(st.name + ' ' + st.rollNo).toLowerCase().includes(q)) return false;
    if (filter === 'all') return true;
    if (filter === 'none') return !records[st.id];
    return records[st.id] === filter;
  });

  const mark = (id, code) => {
    setRecords((prev) => ({ ...prev, [id]: prev[id] === code ? undefined : code }));
    setDirty(true);
  };

  const markAll = (code) => {
    const next = {};
    list.forEach((st) => {
      if (code) next[st.id] = code;
    });
    setRecords(next);
    setDirty(true);
  };

  const changeDate = (key) => {
    if (key === dateKey) return;
    if (dirty) {
      Alert.alert(t('att.unsavedTitle'), t('att.switchDateBody'), [
        { text: t('cancel'), style: 'cancel' },
        { text: t('att.discard'), style: 'destructive', onPress: () => setDateKey(key) },
      ]);
    } else {
      setDateKey(key);
    }
  };

  const review = () => {
    if (list.length === 0) {
      Alert.alert(t('att.noStudents'), t('att.addStudentsFirst'));
      return;
    }
    if (unmarked > 0) {
      setFilter('none');
      Alert.alert(t('att.markEveryone'), t('att.unmarkedNotice', { count: unmarked }));
      return;
    }
    setConfirming(true);
  };

  const confirmSave = () => {
    const final = {};
    list.forEach((st) => {
      final[st.id] = records[st.id];
    });
    saveAttendance(subjectId, dateKey, final);
    setDirty(false);
    setConfirming(false);
    Alert.alert(t('att.saved'), t('att.savedBody', { date: prettyDate(dateKey, locale) }));
  };

  const dates = attendance
    .filter((a) => a.subjectId === subjectId)
    .sort((a, b) => (a.date < b.date ? 1 : -1));

  const percent = list.length ? Math.round((present / list.length) * 10000) / 100 : 0;

  const tool = (label, onPress, color) => (
    <TouchableOpacity
      style={[styles.tool, { backgroundColor: theme.surface, borderColor: theme.border }]}
      onPress={onPress}
    >
      <Text style={{ color: color || theme.text, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </TouchableOpacity>
  );

  const statBox = (label, value, color) => (
    <View style={[styles.statBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
      <Text style={{ color, fontSize: 20, fontWeight: '800' }}>{value}</Text>
      <Text style={{ color: theme.secondary, fontSize: 11 }}>{label}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 110 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ color: theme.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
          {subject.name}
        </Text>
        <Text style={{ color: theme.secondary, fontSize: 12, marginBottom: 12 }}>
          {[subject.code, subject.section && t('campus.sectionShort', { value: subject.section })].filter(Boolean).join('  •  ')}
        </Text>

        <View style={[styles.dateBar, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <TouchableOpacity onPress={() => changeDate(shiftDate(dateKey, -1))} hitSlop={10}>
            <Ionicons name="chevron-back" size={22} color={theme.primary} />
          </TouchableOpacity>
          <TouchableOpacity style={{ flex: 1, alignItems: 'center' }} onPress={() => changeDate(todayKey())}>
            <Text style={{ color: theme.text, fontWeight: '800' }}>{prettyDate(dateKey, locale)}</Text>
            {dateKey !== todayKey() && <Text style={{ color: theme.primary, fontSize: 11 }}>{t('att.goToday')}</Text>}
          </TouchableOpacity>
          <TouchableOpacity onPress={() => !isToday && changeDate(shiftDate(dateKey, 1))} hitSlop={10}>
            <Ionicons name="chevron-forward" size={22} color={isToday ? theme.border : theme.primary} />
          </TouchableOpacity>
        </View>

        {saved && (
          <Text style={{ color: theme.secondary, fontSize: 12, marginBottom: 10 }}>
            {t('att.savedRegister')}
          </Text>
        )}

        <View style={styles.toolRow}>
          {tool(t('att.allPresent'), () => markAll('P'), '#13A88A')}
          {tool(t('att.allAbsent'), () => markAll('A'), '#E5484D')}
          {tool(t('att.clear'), () => markAll(null))}
          {tool(t('att.previous'), () => setHistory(true), theme.primary)}
        </View>

        <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="search-outline" size={19} color={theme.secondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            value={query}
            onChangeText={setQuery}
            placeholder={t('att.searchStudent')}
            placeholderTextColor={theme.secondary}
          />
        </View>

        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 14 }}>
          {FILTERS.map(([id, label]) => {
            const active = filter === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setFilter(id)}
                style={[
                  styles.chip,
                  {
                    backgroundColor: active ? theme.primary : theme.surface,
                    borderColor: active ? theme.primary : theme.border,
                  },
                ]}
              >
                <Text style={{ color: active ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 12 }}>{label}</Text>
              </TouchableOpacity>
            );
          })}
        </ScrollView>

        {list.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={48} color={theme.primary} />
            <Text style={{ color: theme.text, fontWeight: '800', fontSize: 17 }}>{t('campus.noStudents')}</Text>
            <Text style={{ color: theme.secondary, textAlign: 'center' }}>
              {t('att.addStudentsFirst')}
            </Text>
          </View>
        ) : shown.length === 0 ? (
          <Text style={{ color: theme.secondary, textAlign: 'center', padding: 20 }}>{t('att.noMatchingStudents')}</Text>
        ) : (
          shown.map((st) => (
            <View
              key={st.id}
              style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={{ color: theme.text, fontWeight: '800', fontSize: 14 }} numberOfLines={1}>
                {st.name}
              </Text>
              <Text style={{ color: theme.secondary, fontSize: 12, marginBottom: 10 }}>{st.rollNo}</Text>
              <View style={styles.statusRow}>
                {STATUS.map(([code, label, color]) => {
                  const on = records[st.id] === code;
                  return (
                    <TouchableOpacity
                      key={code}
                      onPress={() => mark(st.id, code)}
                      style={[
                        styles.status,
                        { backgroundColor: on ? color : 'transparent', borderColor: on ? color : theme.border },
                      ]}
                    >
                      <Text style={{ color: on ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 12 }}>
                        {t(label)}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
            </View>
          ))
        )}
      </ScrollView>

      <View
        style={[
          styles.bottomBar,
          { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom + 12 },
        ]}
      >
        <Text style={{ color: theme.secondary, fontSize: 12, flex: 1 }}>
          P {present}  •  A {absent}  •  L {late}  •  {t('att.unmarked')} {unmarked}
        </Text>
        <TouchableOpacity
          style={[styles.saveButton, { backgroundColor: theme.primary, opacity: dirty || !saved ? 1 : 0.6 }]}
          onPress={review}
        >
          <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{saved ? t('att.update') : t('att.reviewSave')}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={confirming} transparent animationType="fade" onRequestClose={() => setConfirming(false)}>
        <View style={styles.overlay}>
          <View style={[styles.dialog, { backgroundColor: theme.surface }]}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{t('att.confirmTitle')}</Text>
            <Text style={{ color: theme.secondary, marginTop: 4, marginBottom: 14 }}>
              {subject.name}  •  {prettyDate(dateKey, locale)}
            </Text>
            <View style={styles.statGrid}>
              {statBox(t('att.total'), list.length, theme.text)}
              {statBox(t('att.status.P'), present, '#13A88A')}
              {statBox(t('att.status.A'), absent, '#E5484D')}
              {statBox(t('att.status.L'), late, '#E69B37')}
            </View>
            <Text style={{ color: theme.text, fontWeight: '700', marginVertical: 12 }}>
              {t('att.presentRate', { percent })}
            </Text>
            <View style={{ flexDirection: 'row', gap: 10 }}>
              <TouchableOpacity
                style={[styles.dialogButton, { borderColor: theme.border }]}
                onPress={() => setConfirming(false)}
              >
                <Text style={{ color: theme.text, fontWeight: '700' }}>{t('back')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.dialogButton, { backgroundColor: theme.primary, borderColor: theme.primary }]}
                onPress={confirmSave}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{t('att.confirmSave')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      <Modal visible={history} transparent animationType="slide" onRequestClose={() => setHistory(false)}>
        <View style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800', marginBottom: 12 }}>
              {t('att.previousAttendance')}
            </Text>
            <ScrollView style={{ maxHeight: 380 }}>
              {dates.length === 0 ? (
                <Text style={{ color: theme.secondary, paddingVertical: 20, textAlign: 'center' }}>
                  {t('att.noSavedAttendance')}
                </Text>
              ) : (
                dates.map((a) => {
                  const vals = Object.values(a.records);
                  const c = (code) => vals.filter((v) => v === code).length;
                  return (
                    <TouchableOpacity
                      key={a.id}
                      style={[styles.historyRow, { borderColor: theme.border }]}
                      onPress={() => {
                        setHistory(false);
                        changeDate(a.date);
                      }}
                    >
                      <Text style={{ color: theme.text, fontWeight: '700', flex: 1 }}>{prettyDate(a.date, locale)}</Text>
                      <Text style={{ color: theme.secondary, fontSize: 12 }}>
                        P {c('P')}  A {c('A')}  L {c('L')}
                      </Text>
                    </TouchableOpacity>
                  );
                })
              )}
            </ScrollView>
            <TouchableOpacity
              style={[styles.dialogButton, { borderColor: theme.border, marginTop: 12 }]}
              onPress={() => setHistory(false)}
            >
              <Text style={{ color: theme.text, fontWeight: '700' }}>{t('close')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  dateBar: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 10 },
  toolRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  tool: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  searchBox: { height: 46, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 12 },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1, marginRight: 8 },
  empty: { alignItems: 'center', paddingTop: 40, gap: 10 },
  row: { borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 10 },
  statusRow: { flexDirection: 'row', gap: 8 },
  status: { flex: 1, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, borderTopWidth: 1, paddingHorizontal: 18, paddingTop: 12, flexDirection: 'row', alignItems: 'center', gap: 10 },
  saveButton: { height: 46, borderRadius: 14, paddingHorizontal: 18, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, justifyContent: 'center', padding: 24, backgroundColor: 'rgba(0,0,0,0.5)' },
  dialog: { borderRadius: 22, padding: 22 },
  statGrid: { flexDirection: 'row', gap: 8 },
  statBox: { flex: 1, borderRadius: 12, borderWidth: 1, paddingVertical: 12, alignItems: 'center' },
  dialogButton: { flex: 1, height: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sheet: { borderRadius: 22, padding: 22 },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1 },
});