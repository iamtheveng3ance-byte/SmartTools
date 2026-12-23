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

const formatDate = (key, locale) => new Intl.DateTimeFormat(locale, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }).format(new Date(`${key}T12:00:00`));

export default function AssignmentsScreen({ theme, navigation, route }) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLanguage();
  const locale = lang === 'ur' ? 'ur-PK' : lang === 'ar' ? 'ar' : 'en-US';
  const { subjectId } = route.params;
  const { subjects, studentsOf, assignmentsOf, submissionFor, createAssignment, updateAssignment, deleteAssignment } = useCampus();
  const subject = subjects.find((s) => s.id === subjectId);
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);

  if (!subject) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.secondary }}>{t('campus.subjectMissing')}</Text>
      </View>
    );
  }

  const today = todayKey();
  const list = assignmentsOf(subjectId);
  const students = studentsOf(subjectId);

  const openNew = () => {
    setEditId(null);
    setForm({ title: '', instructions: '', totalMarks: '', deadline: shiftDate(today, 7) });
  };

  const openEdit = (a) => {
    setEditId(a.id);
    setForm({ title: a.title, instructions: a.instructions, totalMarks: String(a.totalMarks), deadline: a.deadline });
  };

  const save = () => {
    if (editId) {
      const marks = parseFloat(form.totalMarks);
      if (!form.title.trim() || !(marks > 0)) {
        Alert.alert(t('assign.checkDetails'), t('assign.titleMarksRequired'));
        return;
      }
      updateAssignment(editId, {
        title: form.title.trim(),
        instructions: form.instructions.trim(),
        totalMarks: marks,
        deadline: form.deadline,
      });
    } else {
      const result = createAssignment(subjectId, form);
      if (!result.ok) {
        Alert.alert(t('campus.saveFailed'), t('campus.errorDetail', { error: result.error }));
        return;
      }
    }
    setForm(null);
  };

  const stepDate = (days) => setForm({ ...form, deadline: shiftDate(form.deadline, days) });

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.background, borderColor: theme.border, color: theme.text },
  ];

  const stepButton = (label, days) => (
    <TouchableOpacity
      style={[styles.step, { borderColor: theme.border, backgroundColor: theme.background }]}
      onPress={() => stepDate(days)}
    >
      <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        <Text style={{ color: theme.text, fontSize: 17, fontWeight: '800' }} numberOfLines={1}>
          {subject.name}
        </Text>
        <Text style={{ color: theme.secondary, fontSize: 12, marginBottom: 14 }}>
          {[subject.code, subject.section && t('campus.sectionShort', { value: subject.section })].filter(Boolean).join('  •  ')}
        </Text>

        {list.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="create-outline" size={48} color={theme.primary} />
            <Text style={{ color: theme.text, fontWeight: '800', fontSize: 17 }}>{t('assign.emptyTitle')}</Text>
            <Text style={{ color: theme.secondary, textAlign: 'center' }}>
              {t('assign.emptyBody')}
            </Text>
          </View>
        ) : (
          list.map((a) => {
            const statuses = students.map((st) => submissionStatus(a, submissionFor(a.id, st.id)));
            const received = statuses.filter((x) => x !== 'pending').length;
            const graded = statuses.filter((x) => x === 'graded').length;
            const overdue = a.deadline < today && received < students.length;
            return (
              <TouchableOpacity
                key={a.id}
                activeOpacity={0.8}
                onPress={() => navigation.navigate('AssignmentDetail', { assignmentId: a.id })}
                onLongPress={() => openEdit(a)}
                style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <View style={{ flex: 1 }}>
                  <Text style={{ color: theme.text, fontWeight: '800', fontSize: 15 }} numberOfLines={1}>
                    {a.title}
                  </Text>
                  <Text style={{ color: overdue ? '#E5484D' : theme.secondary, fontSize: 12, marginTop: 3 }}>
                    {t('assign.dueDate', { date: formatDate(a.deadline, locale) })}
                    {overdue ? `  •  ${t('assign.overdue')}` : ''}
                  </Text>
                  <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 3 }}>
                    {t('assign.summary', { marks: a.totalMarks, received, students: students.length, graded })}
                  </Text>
                </View>
                <TouchableOpacity onPress={() => openEdit(a)} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
                  <Ionicons name="create-outline" size={20} color={theme.secondary} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 14 }]}>
        <TouchableOpacity style={[styles.addButton, { backgroundColor: theme.primary }]} onPress={openNew}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.addText}>{t('assign.new')}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={form !== null} transparent animationType="slide" onRequestClose={() => setForm(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>
              {editId ? t('assign.edit') : t('assign.new')}
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 420 }}>
              {form && (
                <>
                  <Text style={[styles.label, { color: theme.secondary }]}>{t('assign.title')}</Text>
                  <TextInput
                    style={inputStyle}
                    value={form.title}
                    onChangeText={(v) => setForm({ ...form, title: v })}
                    placeholder={t('assign.titlePlaceholder')}
                    placeholderTextColor={theme.secondary}
                    maxLength={100}
                  />
                  <Text style={[styles.label, { color: theme.secondary }]}>{t('assign.instructions')}</Text>
                  <TextInput
                    style={[inputStyle, { height: 100, paddingTop: 12 }]}
                    value={form.instructions}
                    onChangeText={(v) => setForm({ ...form, instructions: v })}
                    placeholder={t('assign.instructionsPlaceholder')}
                    placeholderTextColor={theme.secondary}
                    multiline
                    textAlignVertical="top"
                    maxLength={1000}
                  />
                  <Text style={[styles.label, { color: theme.secondary }]}>{t('assign.totalMarks')}</Text>
                  <TextInput
                    style={inputStyle}
                    value={form.totalMarks}
                    onChangeText={(v) => setForm({ ...form, totalMarks: v })}
                    placeholder={t('assign.marksPlaceholder')}
                    placeholderTextColor={theme.secondary}
                    keyboardType="numeric"
                    maxLength={5}
                  />
                  <Text style={[styles.label, { color: theme.secondary }]}>{t('assign.deadline')}</Text>
                  <View style={styles.dateRow}>
                    {stepButton('-7', -7)}
                    {stepButton('-1', -1)}
                    <Text style={{ flex: 1, textAlign: 'center', color: theme.text, fontWeight: '800', fontSize: 12 }}>
                      {formatDate(form.deadline, locale)}
                    </Text>
                    {stepButton('+1', 1)}
                    {stepButton('+7', 7)}
                  </View>
                </>
              )}
            </ScrollView>
            <View style={styles.sheetButtons}>
              <TouchableOpacity style={[styles.sheetButton, { borderColor: theme.border }]} onPress={() => setForm(null)}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>{t('cancel')}</Text>
              </TouchableOpacity>
              {editId && (
                <TouchableOpacity
                  style={[styles.sheetButton, { borderColor: '#E5484D' }]}
                  onPress={() => {
                    const target = editId;
                    Alert.alert(t('assign.deleteTitle'), t('assign.deleteBody'), [
                      { text: t('cancel'), style: 'cancel' },
                      {
                        text: t('delete'),
                        style: 'destructive',
                        onPress: () => {
                          setForm(null);
                          deleteAssignment(target);
                        },
                      },
                    ]);
                  }}
                >
                  <Text style={{ color: '#E5484D', fontWeight: '700' }}>{t('delete')}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity
                style={[styles.sheetButton, { backgroundColor: theme.primary, borderColor: theme.primary }]}
                onPress={save}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{t('save')}</Text>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  empty: { alignItems: 'center', paddingTop: 50, gap: 10 },
  card: { flexDirection: 'row', alignItems: 'center', borderRadius: 16, borderWidth: 1, padding: 15, marginBottom: 10 },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 10 },
  addButton: { height: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  addText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 30 },
  sheetTitle: { fontSize: 19, fontWeight: '800', marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15, marginBottom: 12 },
  dateRow: { flexDirection: 'row', alignItems: 'center', gap: 6, marginBottom: 8 },
  step: { width: 38, height: 38, borderRadius: 10, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  sheetButtons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  sheetButton: { flex: 1, height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});