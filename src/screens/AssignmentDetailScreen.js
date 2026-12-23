import React, { useState } from 'react';
import {
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useCampus, todayKey, shiftDate, submissionStatus } from '../services/CampusContext';
import { useLanguage } from '../services/LanguageContext';

const STATUS = {
  pending: ['assignment.status.pending', '#8A94A8'],
  submitted: ['assignment.status.submitted', '#4777FF'],
  late: ['assignment.status.late', '#E69B37'],
  graded: ['assignment.status.graded', '#13A88A'],
};

const formatDate = (key, locale) => new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${key}T12:00:00`));

export default function AssignmentDetailScreen({ theme, route }) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLanguage();
  const locale = lang === 'ur' ? 'ur-PK' : lang === 'ar' ? 'ar' : 'en-US';
  const { assignmentId } = route.params;
  const { assignments, studentsOf, submissionFor, saveSubmission } = useCampus();
  const assignment = assignments.find((a) => a.id === assignmentId);
  const [edit, setEdit] = useState(null);

  if (!assignment) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.secondary }}>{t('assignment.missing')}</Text>
      </View>
    );
  }

  const today = todayKey();
  const students = studentsOf(assignment.subjectId);
  const rows = students.map((st) => {
    const sub = submissionFor(assignment.id, st.id);
    return { student: st, sub, status: submissionStatus(assignment, sub) };
  });
  const count = (key) => rows.filter((r) => r.status === key).length;
  const gradedRows = rows.filter((r) => r.status === 'graded');
  const average = gradedRows.length
    ? Math.round((gradedRows.reduce((sum, r) => sum + r.sub.marks, 0) / gradedRows.length) * 100) / 100
    : null;

  const openStudent = (row) =>
    setEdit({
      student: row.student,
      received: !!(row.sub && row.sub.receivedOn),
      receivedOn: (row.sub && row.sub.receivedOn) || today,
      marks: row.sub && row.sub.marks !== null && row.sub.marks !== undefined ? String(row.sub.marks) : '',
      feedback: (row.sub && row.sub.feedback) || '',
    });

  const save = () => {
    let marks = null;
    if (edit.marks.trim() !== '') {
      marks = parseFloat(edit.marks);
      if (Number.isNaN(marks) || marks < 0 || marks > assignment.totalMarks) {
        Alert.alert(t('assignment.checkMarks'), t('assignment.marksRange', { total: assignment.totalMarks }));
        return;
      }
    }
    // Entering marks means the work was received.
    const receivedOn = edit.received || marks !== null ? edit.receivedOn : null;
    saveSubmission(assignment.id, edit.student.id, {
      receivedOn,
      marks,
      feedback: edit.feedback.trim(),
    });
    setEdit(null);
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.background, borderColor: theme.border, color: theme.text },
  ];

  const chip = (label, active, onPress) => (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        { backgroundColor: active ? theme.primary : theme.background, borderColor: active ? theme.primary : theme.border },
      ]}
    >
      <Text style={{ color: active ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </TouchableOpacity>
  );

  const stepButton = (label, days) => (
    <TouchableOpacity
      style={[styles.step, { borderColor: theme.border, backgroundColor: theme.background }]}
      onPress={() => setEdit({ ...edit, receivedOn: shiftDate(edit.receivedOn, days) })}
    >
      <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 30 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.hero, { backgroundColor: theme.primary }]}>
          <Text style={styles.heroTitle}>{assignment.title}</Text>
          <Text style={styles.heroText}>
            {t('assignment.dueSummary', { marks: assignment.totalMarks, date: formatDate(assignment.deadline, locale) })}
          </Text>
          {assignment.instructions ? (
            <Text style={[styles.heroText, { marginTop: 8 }]}>{assignment.instructions}</Text>
          ) : null}
        </View>

        <View style={styles.summaryRow}>
          {[
            [t('assignment.status.pending'), count('pending')],
            [t('assignment.submitted'), count('submitted') + count('late')],
            [t('assignment.status.graded'), count('graded')],
            [t('assignment.average'), average === null ? '-' : average],
          ].map(([label, value]) => (
            <View key={label} style={[styles.summary, { backgroundColor: theme.surface, borderColor: theme.border }]}>
              <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{value}</Text>
              <Text style={{ color: theme.secondary, fontSize: 11 }}>{label}</Text>
            </View>
          ))}
        </View>

        {rows.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={44} color={theme.primary} />
            <Text style={{ color: theme.secondary, textAlign: 'center' }}>
              {t('assignment.noStudentsYet')}
            </Text>
          </View>
        ) : (
          rows.map((row) => {
            const [labelKey, color] = STATUS[row.status];
            return (
              <TouchableOpacity
                key={row.student.id}
                activeOpacity={0.8}
                onPress={() => openStudent(row)}
                style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontWeight: '800', fontSize: 14 }} numberOfLines={1}>
                    {row.student.name}
                  </Text>
                  <Text style={{ color: theme.secondary, fontSize: 12 }}>{row.student.rollNo}</Text>
                </View>
                <View style={{ alignItems: 'flex-end' }}>
                  <Text style={{ color, fontWeight: '800', fontSize: 12 }}>{t(labelKey)}</Text>
                  {row.status === 'graded' && (
                    <Text style={{ color: theme.text, fontSize: 12, marginTop: 2 }}>
                      {row.sub.marks} / {assignment.totalMarks}
                    </Text>
                  )}
                </View>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <Modal visible={edit !== null} transparent animationType="slide" onRequestClose={() => setEdit(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
            {edit && (
              <>
                <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{edit.student.name}</Text>
                  <Text style={{ color: theme.secondary, marginBottom: 14 }}>{edit.student.rollNo}</Text>
                <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 400 }}>
                  <Text style={[styles.label, { color: theme.secondary }]}>{t('assignment.submission')}</Text>
                  <View style={styles.chipRow}>
                    {chip(t('assignment.notReceived'), !edit.received, () => setEdit({ ...edit, received: false }))}
                    {chip(t('assignment.received'), edit.received, () => setEdit({ ...edit, received: true }))}
                  </View>
                  {edit.received && (
                    <View style={styles.dateRow}>
                      {stepButton('-1', -1)}
                      <Text style={{ flex: 1, textAlign: 'center', color: theme.text, fontWeight: '800', fontSize: 12 }}>
                        {formatDate(edit.receivedOn, locale)}
                      </Text>
                      {stepButton('+1', 1)}
                    </View>
                  )}
                  <Text style={[styles.label, { color: theme.secondary }]}>
                    {t('assignment.marksOutOf', { total: assignment.totalMarks })}
                  </Text>
                  <TextInput
                    style={inputStyle}
                    value={edit.marks}
                    onChangeText={(v) => setEdit({ ...edit, marks: v })}
                    placeholder={t('assignment.marksPlaceholder')}
                    placeholderTextColor={theme.secondary}
                    keyboardType="numeric"
                    maxLength={6}
                  />
                  <Text style={[styles.label, { color: theme.secondary }]}>{t('assignment.feedback')}</Text>
                  <TextInput
                    style={[inputStyle, { height: 90, paddingTop: 12 }]}
                    value={edit.feedback}
                    onChangeText={(v) => setEdit({ ...edit, feedback: v })}
                    placeholder={t('assignment.feedbackPlaceholder')}
                    placeholderTextColor={theme.secondary}
                    multiline
                    textAlignVertical="top"
                    maxLength={500}
                  />
                </ScrollView>
                <View style={styles.sheetButtons}>
                  <TouchableOpacity style={[styles.sheetButton, { borderColor: theme.border }]} onPress={() => setEdit(null)}>
                    <Text style={{ color: theme.text, fontWeight: '700' }}>{t('cancel')}</Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    style={[styles.sheetButton, { backgroundColor: theme.primary, borderColor: theme.primary }]}
                    onPress={save}
                  >
                    <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{t('save')}</Text>
                  </TouchableOpacity>
                </View>
              </>
            )}
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: 20, padding: 20, marginBottom: 14 },
  heroTitle: { color: '#FFFFFF', fontSize: 19, fontWeight: '800', marginBottom: 6 },
  heroText: { color: '#E4E9FF', fontSize: 12, lineHeight: 18 },
  summaryRow: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  summary: { flex: 1, borderRadius: 14, borderWidth: 1, padding: 10, alignItems: 'center' },
  empty: { alignItems: 'center', paddingTop: 30, gap: 10 },
  row: { flexDirection: 'row', alignItems: 'center', borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 8 },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 30 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15, marginBottom: 12 },
  chipRow: { flexDirection: 'row', gap: 8, marginBottom: 12 },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 12 },
  step: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sheetButtons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  sheetButton: { flex: 1, height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});