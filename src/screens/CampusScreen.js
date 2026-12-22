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

const FIELDS = [
  ['name', 'Subject name *', 'e.g. Programming Fundamentals'],
  ['code', 'Subject code *', 'e.g. CS101'],
  ['department', 'Department', 'e.g. Computer Science'],
  ['semester', 'Semester', 'e.g. 1st'],
  ['section', 'Section', 'e.g. A'],
  ['timing', 'Class timing', 'e.g. Mon 9:00 - 10:30'],
  ['room', 'Classroom', 'e.g. Room 12'],
  ['teacher', 'Teacher name', ''],
  ['session', 'Academic session', 'e.g. Fall 2026'],
];

const EMPTY_FORM = {
  name: '', code: '', department: '', semester: '', section: '',
  timing: '', room: '', teacher: '', session: '',
};

export default function CampusScreen({ theme, navigation }) {
  const insets = useSafeAreaInsets();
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
      Alert.alert('Required', 'Please enter the subject name and code.');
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
        Alert.alert('Already exists', 'Another subject has this code and section.');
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
        Alert.alert('Could not save', result.error);
        return;
      }
    }
    setForm(null);
  };

  const confirmDelete = (subject) =>
    Alert.alert(
      'Delete subject?',
      `"${subject.name}" and its attendance records will be deleted. Students are kept. This cannot be undone.`,
      [
        { text: 'Cancel', style: 'cancel' },
        { text: 'Delete', style: 'destructive', onPress: () => deleteSubject(subject.id) },
      ]
    );

  const showMenu = (subject) =>
    Alert.alert(subject.name, undefined, [
      { text: 'Edit', onPress: () => openEdit(subject) },
      { text: 'Delete', style: 'destructive', onPress: () => confirmDelete(subject) },
      { text: 'Cancel', style: 'cancel' },
    ]);

  const open = (subject) => {
    const names = navigation.getState().routeNames;
    if (names.includes('SubjectDetail')) {
      navigation.navigate('SubjectDetail', { subjectId: subject.id });
    } else {
      Alert.alert('Coming next', 'The subject dashboard will be added in the next step.');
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
          {stat('Subjects', subjects.length)}
          {stat('Students', students.length)}
          {stat('Marked today', markedToday)}
        </View>

        <Text style={[styles.section, { color: theme.secondary }]}>MY SUBJECTS</Text>

        {subjects.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="school-outline" size={52} color={theme.primary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>No subjects yet</Text>
            <Text style={{ color: theme.secondary, textAlign: 'center' }}>
              Create your first subject, then add students and take attendance.
            </Text>
          </View>
        ) : (
          subjects.map((subject) => {
            const count = studentsOf(subject.id).length;
            const details = [subject.code, subject.semester && `Sem ${subject.semester}`, subject.section && `Sec ${subject.section}`]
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
                    {count} {count === 1 ? 'student' : 'students'}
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
          <Text style={styles.addText}>New subject</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={form !== null} transparent animationType="slide" onRequestClose={() => setForm(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>
              {editId ? 'Edit subject' : 'New subject'}
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 420 }}>
              {form &&
                FIELDS.map(([key, label, placeholder]) => (
                  <View key={key}>
                    <Text style={[styles.label, { color: theme.secondary }]}>{label}</Text>
                    <TextInput
                      style={inputStyle}
                      value={form[key]}
                      onChangeText={(v) => setForm({ ...form, [key]: v })}
                      placeholder={placeholder}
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
                <Text style={{ color: theme.text, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.sheetButton, { backgroundColor: theme.primary, borderColor: theme.primary }]}
                onPress={save}
              >
                <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>Save</Text>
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