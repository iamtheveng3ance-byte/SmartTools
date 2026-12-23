import React, { useState } from 'react';
import { Alert, Modal, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { useCampus, todayKey } from '../services/CampusContext';
import { useLanguage } from '../services/LanguageContext';

const PERIODS = [
  ['week', 'reports.period.week'],
  ['month', 'reports.period.month'],
  ['all', 'reports.period.all'],
];
const STATUS_NAME = { P: 'att.status.P', A: 'att.status.A', L: 'att.status.L' };
const STATUS_COLOR = { P: '#13A88A', A: '#E5484D', L: '#E69B37' };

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
const shortDate = (key, locale) => {
  const d = parseKey(key);
  return new Intl.DateTimeFormat(locale, { day: 'numeric', month: 'short' }).format(d);
};
const escapeHtml = (text) =>
  String(text).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const csvCell = (value) => `"${String(value).replace(/"/g, '""')}"`;
const colorFor = (percent) => (percent >= 75 ? '#13A88A' : percent >= 60 ? '#E69B37' : '#E5484D');

export default function ReportsScreen({ theme, route }) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLanguage();
  const locale = lang === 'ur' ? 'ur-PK' : lang === 'ar' ? 'ar' : 'en-US';
  const { subjectId } = route.params;
  const { subjects, attendance, studentsOf } = useCampus();
  const subject = subjects.find((s) => s.id === subjectId);
  const [period, setPeriod] = useState('month');
  const [detail, setDetail] = useState(null);
  const [busy, setBusy] = useState(false);

  if (!subject) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.secondary }}>{t('campus.subjectMissing')}</Text>
      </View>
    );
  }

  const today = todayKey();
  const inRange = (date) => {
    if (period === 'week') return date >= shiftDate(today, -6) && date <= today;
    if (period === 'month') return date.slice(0, 7) === today.slice(0, 7);
    return true;
  };
  const periodName = t(PERIODS.find((p) => p[0] === period)[1]);

  const sessions = attendance
    .filter((a) => a.subjectId === subjectId && inRange(a.date))
    .sort((a, b) => (a.date < b.date ? -1 : 1));
  const list = studentsOf(subjectId);

  const rows = list.map((st) => {
    const marked = sessions.filter((a) => a.records[st.id]);
    const count = (code) => marked.filter((a) => a.records[st.id] === code).length;
    const total = marked.length;
    const present = count('P');
    return {
      student: st,
      total,
      present,
      absent: count('A'),
      late: count('L'),
      percent: total === 0 ? 0 : Math.round((present / total) * 10000) / 100,
    };
  });

  const withData = rows.filter((r) => r.total > 0);
  const average = withData.length
    ? Math.round((withData.reduce((sum, r) => sum + r.percent, 0) / withData.length) * 100) / 100
    : 0;

  const trend = sessions.slice(-10).map((a) => {
    const values = Object.values(a.records).filter(Boolean);
    const present = values.filter((v) => v === 'P').length;
    return { date: a.date, percent: values.length ? Math.round((present / values.length) * 100) : 0 };
  });

  const shareFile = async (file, mimeType) => {
    if (await Sharing.isAvailableAsync()) {
      await Sharing.shareAsync(file.uri, { mimeType });
    } else {
      Alert.alert(t('reports.saved'), t('reports.sharingUnavailable'));
    }
  };

  const exportCsv = async () => {
    if (rows.length === 0) {
      Alert.alert(t('reports.nothingToExport'), t('att.addStudentsFirst'));
      return;
    }
    setBusy(true);
    try {
      const lines = [[t('campus.student.name'), t('campus.student.roll'), t('att.total'), t('att.status.P'), t('att.status.A'), t('att.status.L'), t('reports.percent')].map(csvCell).join(',')];
      rows.forEach((r) =>
        lines.push(
          [r.student.name, r.student.rollNo, r.total, r.present, r.absent, r.late, r.percent].map(csvCell).join(',')
        )
      );
      const file = new File(Paths.cache, `attendance-${subject.code}-${Date.now()}.csv`);
      file.create();
      file.write('\uFEFF' + lines.join('\n'));
      await shareFile(file, 'text/csv');
    } catch (error) {
      Alert.alert(t('reports.exportFailed'), t('campus.errorDetail', { error: String((error && error.message) || error) }));
    } finally {
      setBusy(false);
    }
  };

  const exportPdf = async () => {
    if (rows.length === 0) {
      Alert.alert(t('reports.nothingToExport'), t('att.addStudentsFirst'));
      return;
    }
    setBusy(true);
    try {
      const body = rows
        .map(
          (r, i) =>
            `<tr><td>${i + 1}</td><td>${escapeHtml(r.student.name)}</td><td>${escapeHtml(r.student.rollNo)}</td><td>${r.total}</td><td>${r.present}</td><td>${r.absent}</td><td>${r.late}</td><td>${r.percent}%</td></tr>`
        )
        .join('');
      const html = `<html><head><meta charset="utf-8"/><style>
        body{font-family:sans-serif;padding:24px;color:#172033}
        h1{font-size:20px;margin:0 0 4px} p{margin:2px 0;font-size:12px;color:#555}
        table{width:100%;border-collapse:collapse;margin-top:16px;font-size:12px}
        th,td{border:1px solid #ccc;padding:6px;text-align:left} th{background:#eef1f8}
      </style></head><body>
        <h1>${t('reports.pdfTitle')}</h1>
        <p>${escapeHtml(subject.name)} (${escapeHtml(subject.code)}) ${subject.section ? escapeHtml(t('campus.sectionShort', { value: subject.section })) : ''}</p>
        <p>${t('reports.pdfSummary', { period: periodName, count: sessions.length, average })}</p>
        <table><tr><th>#</th><th>${t('campus.student.name')}</th><th>${t('campus.student.roll')}</th><th>${t('att.total')}</th><th>P</th><th>A</th><th>L</th><th>%</th></tr>${body}</table>
        <p style="margin-top:14px">${t('reports.generatedOn', { date: prettyDate(today, locale) })}</p>
      </body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      const file = new File(Paths.document, `attendance-${subject.code}-${Date.now()}.pdf`);
      await new File(uri).copy(file);
      await shareFile(file, 'application/pdf');
    } catch (error) {
      Alert.alert(t('reports.exportFailed'), t('campus.errorDetail', { error: String((error && error.message) || error) }));
    } finally {
      setBusy(false);
    }
  };

  const detailDates = detail
    ? sessions
        .filter((a) => a.records[detail.student.id])
        .sort((a, b) => (a.date < b.date ? 1 : -1))
    : [];

  const cell = (text, color, width) => (
    <Text style={{ width, textAlign: 'center', color: color || theme.text, fontSize: 12, fontWeight: '700' }}>
      {text}
    </Text>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 30 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ color: theme.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
          {subject.name}
        </Text>
        <Text style={{ color: theme.secondary, fontSize: 12, marginBottom: 12 }}>
          {[subject.code, subject.section && t('campus.sectionShort', { value: subject.section })].filter(Boolean).join('  •  ')}
        </Text>

        <View style={styles.chipRow}>
          {PERIODS.map(([id, labelKey]) => {
            const active = period === id;
            return (
              <TouchableOpacity
                key={id}
                onPress={() => setPeriod(id)}
                style={[
                  styles.chip,
                  { backgroundColor: active ? theme.primary : theme.surface, borderColor: active ? theme.primary : theme.border },
                ]}
              >
                <Text style={{ color: active ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 12 }}>{t(labelKey)}</Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <View style={styles.summaryRow}>
          {[
            [t('reports.classesHeld'), sessions.length],
            [t('campus.students'), list.length],
            [t('reports.classAverage'), `${average}%`],
          ].map(([label, value]) => (
            <View key={label} style={[styles.summary, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={{ color: theme.text, fontSize: 19, fontWeight: '800' }}>{value}</Text>
              <Text style={{ color: theme.secondary, fontSize: 11 }}>{label}</Text>
            </View>
          ))}
        </View>

        <View style={styles.chipRow}>
          <TouchableOpacity
            style={[styles.exportButton, { backgroundColor: theme.primary, opacity: busy ? 0.6 : 1 }]}
            onPress={exportPdf}
            disabled={busy}
          >
            <Ionicons name="document-text-outline" size={18} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>PDF</Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.exportButton, { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, opacity: busy ? 0.6 : 1 }]}
            onPress={exportCsv}
            disabled={busy}
          >
            <Ionicons name="grid-outline" size={18} color={theme.primary} />
            <Text style={{ color: theme.text, fontWeight: '800' }}>CSV (Excel)</Text>
          </TouchableOpacity>
        </View>

        {trend.length > 1 && (
          <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
            <Text style={[styles.cardTitle, { color: theme.secondary }]}>{t('reports.presentRatePerClass')}</Text>
            <View style={styles.bars}>
              {trend.map((trendItem) => (
                <View key={trendItem.date} style={styles.barWrap}>
                  <View style={[styles.bar, { height: Math.max(4, trendItem.percent * 0.8), backgroundColor: colorFor(trendItem.percent) }]} />
                  <Text style={{ color: theme.secondary, fontSize: 9, marginTop: 4 }}>{shortDate(trendItem.date, locale)}</Text>
                </View>
              ))}
            </View>
          </View>
        )}

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, padding: 0 }]}>
          <View style={[styles.tableHead, { borderBottomColor: theme.border }]}>
            <Text style={{ flex: 1, color: theme.secondary, fontSize: 11, fontWeight: '800' }}>{t('reports.student')}</Text>
            {cell('P', theme.secondary, 34)}
            {cell('A', theme.secondary, 34)}
            {cell('L', theme.secondary, 34)}
            {cell('%', theme.secondary, 54)}
          </View>
          {rows.length === 0 ? (
            <Text style={{ color: theme.secondary, textAlign: 'center', padding: 24 }}>{t('campus.noStudents')}</Text>
          ) : (
            rows.map((r) => (
              <TouchableOpacity
                key={r.student.id}
                style={[styles.tableRow, { borderBottomColor: theme.border }]}
                onPress={() => setDetail(r)}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontWeight: '700', fontSize: 13 }} numberOfLines={1}>
                    {r.student.name}
                  </Text>
                  <Text style={{ color: theme.secondary, fontSize: 11 }}>{r.student.rollNo}</Text>
                </View>
                {cell(r.present, '#13A88A', 34)}
                {cell(r.absent, '#E5484D', 34)}
                {cell(r.late, '#E69B37', 34)}
                {cell(r.total ? `${r.percent}%` : '-', r.total ? colorFor(r.percent) : theme.secondary, 54)}
              </TouchableOpacity>
            ))
          )}
        </View>
        <Text style={{ color: theme.secondary, fontSize: 11, textAlign: 'center' }}>
          {t('reports.explainer')}
        </Text>
      </ScrollView>

      <Modal visible={detail !== null} transparent animationType="slide" onRequestClose={() => setDetail(null)}>
        <View style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
            {detail && (
              <>
                <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{detail.student.name}</Text>
                <Text style={{ color: theme.secondary, marginBottom: 12 }}>
                  {[detail.student.rollNo, detail.student.department].filter(Boolean).join('  •  ')}
                </Text>
                <Text style={{ color: theme.text, marginBottom: 12 }}>
                  {t('reports.studentTotals', { total: detail.total, present: detail.present, absent: detail.absent, late: detail.late })}
                  {'\n'}
                  {t('reports.attendanceLabel', { value: detail.total ? `${detail.percent}%` : t('reports.noClassesMarked') })}
                </Text>
                <ScrollView style={{ maxHeight: 300 }}>
                  {detailDates.map((a) => (
                    <View key={a.id} style={[styles.historyRow, { borderColor: theme.border }]}>
                      <Text style={{ color: theme.text, flex: 1 }}>{prettyDate(a.date, locale)}</Text>
                      <Text style={{ color: STATUS_COLOR[a.records[detail.student.id]], fontWeight: '800' }}>
                        {t(STATUS_NAME[a.records[detail.student.id]])}
                      </Text>
                    </View>
                  ))}
                  {detailDates.length === 0 && (
                    <Text style={{ color: theme.secondary, textAlign: 'center', padding: 16 }}>
                      {t('reports.noAttendancePeriod')}
                    </Text>
                  )}
                </ScrollView>
                <TouchableOpacity
                  style={[styles.closeButton, { borderColor: theme.border }]}
                  onPress={() => setDetail(null)}
                >
                  <Text style={{ color: theme.text, fontWeight: '700' }}>{t('close')}</Text>
                </TouchableOpacity>
              </>
            )}
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1 },
  summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  summary: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 12, alignItems: 'center' },
  exportButton: { flex: 1, height: 48, borderRadius: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  card: { borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 14, overflow: 'hidden' },
  cardTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 12 },
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-around', height: 100 },
  barWrap: { alignItems: 'center' },
  bar: { width: 16, borderRadius: 5 },
  tableHead: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1 },
  tableRow: { flexDirection: 'row', alignItems: 'center', padding: 12, borderBottomWidth: 1 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 30 },
  historyRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 12, borderBottomWidth: 1 },
  closeButton: { height: 48, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center', marginTop: 12 },
});