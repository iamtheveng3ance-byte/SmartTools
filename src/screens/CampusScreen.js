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
import { useCampus, todayKey } from '../services/CampusContext';
import { useLanguage } from '../services/LanguageContext';

const FIELDS = [
  ['name', 'campus.field.name', 'campus.placeholder.name'],
  ['code', 'campus.field.code', 'campus.placeholder.code'],
  ['department', 'campus.field.department', 'campus.placeholder.department'],
  ['semester', 'campus.field.semester', 'campus.placeholder.semester'],
  ['section', 'campus.field.section', 'campus.placeholder.section'],
  ['timing', 'campus.field.timing', 'campus.placeholder.timing'],
  ['room', 'campus.field.room', 'campus.placeholder.room'],
  ['teacher', 'campus.field.teacher', ''],
  ['session', 'campus.field.session', 'campus.placeholder.session'],
];

const EMPTY_FORM = {
  name: '', code: '', department: '', semester: '', section: '',
  timing: '', room: '', teacher: '', session: '',
};

export default function CampusScreen({ theme, navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { subjects, students, attendance, createSubject, updateSubject, deleteSubject, studentsOf } =
    useCampus();
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);

  const today = todayKey();
  const markedToday = attendance.filter((a) => a.date === today).length;

  const openNew = () => {
    setEditId(null);
    setForm({ ...EMPTY_FORM });
  };

  const openEdit = (subject) => {
    setEditId(subject.id);
    setForm({ ...EMPTY_FORM, ...subject });
  };

  const save = () => {
    const name = form.name.trim();
    const code = form.code.trim();
    if (!name || !code) {
      Alert.alert(t('required'), t('campus.subjectRequired'));
      return;
    }
    if (editId) {
      const clash = subjects.some(
        (s) =>
          s.id !== editId &&
          s.code.toLowerCase() === code.toLowerCase() &&
          s.section.toLowerCase() === form.section.trim().toLowerCase()
      );
      if (clash) {
        Alert.alert(t('campus.alreadyExists'), t('campus.subjectDuplicate'));
        return;
      }
      const patch = {};
      FIELDS.forEach(([key]) => {
        patch[key] = String(form[key] || '').trim();
      });
      updateSubject(editId, patch);
    } else {
      const result = createSubject(form);
      if (!result.ok) {
        Alert.alert(t('campus.saveFailed'), t('campus.errorDetail', { error: result.error }));
        return;
      }
    }
    setForm(null);
  };

  const confirmDelete = (subject) =>
    Alert.alert(
      t('campus.deleteSubjectTitle'),
      t('campus.deleteSubjectBody', { name: subject.name }),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('delete'), style: 'destructive', onPress: () => deleteSubject(subject.id) },
      ]
    );

  const showMenu = (subject) =>
    Alert.alert(subject.name, undefined, [
      { text: t('edit'), onPress: () => openEdit(subject) },
      { text: t('delete'), style: 'destructive', onPress: () => confirmDelete(subject) },
      { text: t('cancel'), style: 'cancel' },
    ]);

  const open = (subject) => {
    const names = navigation.getState().routeNames;
    if (names.includes('SubjectDetail')) {
      navigation.navigate('SubjectDetail', { subjectId: subject.id });
    } else {
      Alert.alert(t('campus.comingSoon'), t('campus.dashboardSoon'));
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.background, borderColor: theme.border, color: theme.text },
  ];

  const stat = (label, value) => (
    <View style={[styles.stat, { backgroundColor: theme.surface, borderColor: theme.border }]}>
      <Text style={[styles.statValue, { color: theme.text }]}>{value}</Text>
      <Text style={{ color: theme.secondary, fontSize: 11 }}>{label}</Text>
    </View>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.statRow}>
          {stat(t('campus.subjects'), subjects.length)}
          {stat(t('campus.students'), students.length)}
          {stat(t('campus.markedToday'), markedToday)}
        </View>

        <Text style={[styles.section, { color: theme.secondary }]}>{t('campus.mySubjects')}</Text>

        {subjects.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="school-outline" size={52} color={theme.primary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('campus.noSubjects')}</Text>
            <Text style={{ color: theme.secondary, textAlign: 'center' }}>
              {t('campus.noSubjectsBody')}
            </Text>
          </View>
        ) : (
          subjects.map((subject) => {
            const count = studentsOf(subject.id).length;
            const details = [subject.code, subject.semester && t('campus.semesterShort', { value: subject.semester }), subject.section && t('campus.sectionShort', { value: subject.section })]
              .filter(Boolean)
              .join('  •  ');
            return (
              <TouchableOpacity
                key={subject.id}
                activeOpacity={0.8}
                onPress={() => open(subject)}
                style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <View style={[styles.icon, { backgroundColor: theme.primary + '22' }]}>
                  <Ionicons name="book-outline" size={22} color={theme.primary} />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                    {subject.name}
                  </Text>
                  <Text style={{ color: theme.secondary, fontSize: 12 }} numberOfLines={1}>
                    {details}
                  </Text>
                  <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 3 }}>
                    {t('campus.studentCount', { count })}
                    {subject.timing ? `  •  ${subject.timing}` : ''}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => showMenu(subject)}
                  hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
                >
                  <Ionicons name="ellipsis-vertical" size={20} color={theme.secondary} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          })
        )}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 14 }]}>
        <TouchableOpacity style={[styles.addButton, { backgroundColor: theme.primary }]} onPress={openNew}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.addText}>{t('campus.newSubject')}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={form !== null} transparent animationType="slide" onRequestClose={() => setForm(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>
              {editId ? t('campus.editSubject') : t('campus.newSubject')}
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 420 }}>
              {form &&
                FIELDS.map(([key, labelKey, placeholderKey]) => (
                  <View key={key}>
                    <Text style={[styles.label, { color: theme.secondary }]}>{t(labelKey)}</Text>
                    <TextInput
                      style={inputStyle}
                      value={form[key]}
                      onChangeText={(v) => setForm({ ...form, [key]: v })}
                      placeholder={placeholderKey ? t(placeholderKey) : ''}
                      placeholderTextColor={theme.secondary}
                      maxLength={60}
                    />
                  </View>
                ))}
            </ScrollView>
            <View style={styles.sheetButtons}>
              <TouchableOpacity
                style={[styles.sheetButton, { borderColor: theme.border }]}
                onPress={() => setForm(null)}
              >
                <Text style={{ color: theme.text, fontWeight: '700' }}>{t('cancel')}</Text>
              </TouchableOpacity>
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
  statRow: { flexDirection: 'row', gap: 10, marginBottom: 22 },
  stat: { flex: 1, borderRadius: 16, borderWidth: 1, padding: 14, alignItems: 'center' },
  statValue: { fontSize: 22, fontWeight: '800', marginBottom: 2 },
  section: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 10 },
  empty: { alignItems: 'center', paddingTop: 50, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  card: { flexDirection: 'row', alignItems: 'center', gap: 14, borderRadius: 16, borderWidth: 1, padding: 14, marginBottom: 10 },
  icon: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '800' },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 10 },
  addButton: { height: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  addText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 30 },
  sheetTitle: { fontSize: 19, fontWeight: '800', marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15, marginBottom: 12 },
  sheetButtons: { flexDirection: 'row', gap: 10, marginTop: 8 },
  sheetButton: { flex: 1, height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});