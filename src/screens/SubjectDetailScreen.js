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
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';
import { useCampus } from '../services/CampusContext';

const FIELDS = [
  ['name', 'Full name *', ''],
  ['rollNo', 'University roll number *', 'e.g. CS-101'],
  ['regNo', 'Registration number', ''],
  ['department', 'Department', ''],
  ['semester', 'Semester', ''],
  ['section', 'Section', ''],
  ['email', 'Email', ''],
  ['phone', 'Phone number', ''],
];

const HEADER_MAP = {
  name: 'name', fullname: 'name', studentname: 'name',
  roll: 'rollNo', rollno: 'rollNo', rollnumber: 'rollNo', universityrollnumber: 'rollNo',
  reg: 'regNo', regno: 'regNo', registration: 'regNo', registrationnumber: 'regNo',
  department: 'department', dept: 'department',
  semester: 'semester', sem: 'semester',
  section: 'section', sec: 'section',
  email: 'email', emailaddress: 'email',
  phone: 'phone', phonenumber: 'phone', mobile: 'phone',
};

function parseCsv(text) {
  const clean = text.replace(/^\uFEFF/, '');
  const firstLine = clean.split(/\r?\n/)[0] || '';
  const delimiter = firstLine.includes(';') && !firstLine.includes(',') ? ';' : ',';
  const rows = [];
  let row = [];
  let cell = '';
  let quoted = false;
  for (let i = 0; i < clean.length; i += 1) {
    const ch = clean[i];
    if (quoted) {
      if (ch === '"' && clean[i + 1] === '"') {
        cell += '"';
        i += 1;
      } else if (ch === '"') quoted = false;
      else cell += ch;
    } else if (ch === '"') quoted = true;
    else if (ch === delimiter) {
      row.push(cell);
      cell = '';
    } else if (ch === '\n' || ch === '\r') {
      if (ch === '\r' && clean[i + 1] === '\n') i += 1;
      row.push(cell);
      cell = '';
      if (row.some((c) => c.trim())) rows.push(row);
      row = [];
    } else cell += ch;
  }
  row.push(cell);
  if (row.some((c) => c.trim())) rows.push(row);
  return rows;
}

function csvToStudents(text) {
  const rows = parseCsv(text);
  if (rows.length < 2) return null;
  const keys = rows[0].map((h) => HEADER_MAP[h.toLowerCase().replace(/[^a-z]/g, '')] || null);
  if (!keys.includes('name') || !keys.includes('rollNo')) return null;
  return rows.slice(1).map((cells) => {
    const student = {};
    keys.forEach((key, i) => {
      if (key) student[key] = (cells[i] || '').trim();
    });
    return student;
  });
}

export default function SubjectDetailScreen({ theme, navigation, route }) {
  const insets = useSafeAreaInsets();
  const { subjectId } = route.params;
  const { subjects, students, studentsOf, addStudent, updateStudent, removeStudent, importStudents } =
    useCampus();
  const subject = subjects.find((s) => s.id === subjectId);
  const [query, setQuery] = useState('');
  const [form, setForm] = useState(null);
  const [editId, setEditId] = useState(null);

  if (!subject) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.secondary }}>This subject no longer exists.</Text>
      </View>
    );
  }

  const list = studentsOf(subjectId);
  const q = query.trim().toLowerCase();
  const shown = q
    ? list.filter((st) => (st.name + ' ' + st.rollNo + ' ' + st.regNo).toLowerCase().includes(q))
    : list;

  const blank = () => ({
    name: '', rollNo: '', regNo: '', email: '', phone: '',
    department: subject.department, semester: subject.semester, section: subject.section,
  });

  const openNew = () => {
    setEditId(null);
    setForm(blank());
  };

  const openEdit = (st) => {
    setEditId(st.id);
    setForm({ ...blank(), ...st });
  };

  const save = () => {
    const name = form.name.trim();
    const rollNo = form.rollNo.trim();
    if (!name || !rollNo) {
      Alert.alert('Required', 'Please enter the name and roll number.');
      return;
    }
    if (editId) {
      const clash = students.some(
        (st) => st.id !== editId && st.rollNo.toLowerCase() === rollNo.toLowerCase()
      );
      if (clash) {
        Alert.alert('Already exists', 'Another student has this roll number.');
        return;
      }
      const patch = {};
      FIELDS.forEach(([key]) => {
        patch[key] = String(form[key] || '').trim();
      });
      updateStudent(editId, patch);
    } else {
      const result = addStudent(form, subjectId);
      if (!result.ok) {
        Alert.alert('Could not add', result.error);
        return;
      }
    }
    setForm(null);
  };

  const confirmRemove = () => {
    const st = students.find((x) => x.id === editId);
    Alert.alert('Remove student?', `${st ? st.name : 'This student'} will be removed from this subject.`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          removeStudent(editId, subjectId);
          setForm(null);
        },
      },
    ]);
  };

  const importCsv = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({ type: '*/*', copyToCacheDirectory: true });
      if (picked.canceled || !picked.assets || picked.assets.length === 0) return;
      const text = await new File(picked.assets[0].uri).text();
      const rows = csvToStudents(text);
      if (!rows) {
        Alert.alert(
          'Unsupported file',
          'Use a CSV file whose first row has the headers name and roll number, for example:\n\nname,rollno,department\nAli Ahmed,CS-101,Computer Science\n\nIn Excel, choose Save As > CSV.'
        );
        return;
      }
      const filled = rows.map((r) => ({
        ...r,
        department: r.department || subject.department,
        semester: r.semester || subject.semester,
        section: r.section || subject.section,
      }));
      const { added, skipped } = importStudents(filled, subjectId);
      Alert.alert('Import finished', `${added} added, ${skipped} skipped (duplicates or missing name/roll number).`);
    } catch (error) {
      Alert.alert('Could not import', String((error && error.message) || error));
    }
  };

  const takeAttendance = () => {
    const names = navigation.getState().routeNames;
    if (names.includes('Attendance')) navigation.navigate('Attendance', { subjectId });
    else Alert.alert('Coming next', 'The attendance register will be added in the next step.');
  };

  const openReports = () => {
    const names = navigation.getState().routeNames;
    if (names.includes('Reports')) navigation.navigate('Reports', { subjectId });
    else Alert.alert('Coming next', 'Reports will be added in the next step.');
  };

  const openSyllabus = () => {
    const names = navigation.getState().routeNames;
    if (names.includes('Syllabus')) navigation.navigate('Syllabus', { subjectId });
    else Alert.alert('Coming next', 'Syllabus will be added in the next step.');
  };

  const openAssignments = () => {
    const names = navigation.getState().routeNames;
    if (names.includes('Assignments')) navigation.navigate('Assignments', { subjectId });
    else Alert.alert('Coming next', 'Assignments will be added in the next step.');
  };

  const openQuizzes = () => {
    const names = navigation.getState().routeNames;
    if (names.includes('Quizzes')) navigation.navigate('Quizzes', { subjectId });
    else Alert.alert('Coming next', 'Quizzes will be added in the next step.');
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.background, borderColor: theme.border, color: theme.text },
  ];
  const info = [subject.code, subject.department, subject.semester && `Sem ${subject.semester}`, subject.section && `Sec ${subject.section}`]
    .filter(Boolean)
    .join('  •  ');
  const extra = [subject.timing, subject.room, subject.teacher].filter(Boolean).join('  •  ');

  const button = (icon, label, onPress, filled) => (
    <TouchableOpacity
      style={[
        styles.action,
        filled
          ? { backgroundColor: theme.primary }
          : { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 },
      ]}
      onPress={onPress}
    >
      <Ionicons name={icon} size={18} color={filled ? '#FFFFFF' : theme.primary} />
      <Text style={{ color: filled ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 12 }}>{label}</Text>
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 30 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.hero, { backgroundColor: theme.primary }]}>
          <Text style={styles.heroTitle}>{subject.name}</Text>
          <Text style={styles.heroText}>{info}</Text>
          {extra ? <Text style={styles.heroText}>{extra}</Text> : null}
          <Text style={[styles.heroText, { marginTop: 8, fontWeight: '800' }]}>
            {list.length} {list.length === 1 ? 'student' : 'students'}
          </Text>
        </View>

        <View style={styles.actions}>
          {button('checkbox-outline', 'Attendance', takeAttendance, true)}
          {button('person-add-outline', 'Add student', openNew)}
          {button('cloud-upload-outline', 'Import CSV', importCsv)}
        </View>

        <View style={styles.actions}>
          {button('stats-chart-outline', 'Reports', openReports)}
          {button('list-outline', 'Syllabus', openSyllabus)}
          {button('create-outline', 'Assignments', openAssignments)}
        </View>

        <View style={styles.actions}>
          {button('help-circle-outline', 'Quizzes', openQuizzes)}
        </View>

        <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="search-outline" size={19} color={theme.secondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            value={query}
            onChangeText={setQuery}
            placeholder="Search by name or roll number..."
            placeholderTextColor={theme.secondary}
          />
        </View>

        {shown.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="people-outline" size={48} color={theme.primary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {q ? 'No matching students' : 'No students yet'}
            </Text>
            {!q && (
              <Text style={{ color: theme.secondary, textAlign: 'center' }}>
                Add students one by one or import a CSV file.
              </Text>
            )}
          </View>
        ) : (
          shown.map((st) => (
            <TouchableOpacity
              key={st.id}
              activeOpacity={0.8}
              onPress={() => openEdit(st)}
              style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={[styles.avatar, { backgroundColor: theme.primary + '22' }]}>
                <Text style={{ color: theme.primary, fontWeight: '800' }}>
                  {st.name.trim().charAt(0).toUpperCase()}
                </Text>
              </View>
              <View style={{ flex: 1 }}>
                <Text style={{ color: theme.text, fontWeight: '800', fontSize: 14 }} numberOfLines={1}>
                  {st.name}
                </Text>
                <Text style={{ color: theme.secondary, fontSize: 12 }} numberOfLines={1}>
                  {[st.rollNo, st.department].filter(Boolean).join('  •  ')}
                </Text>
              </View>
              <Ionicons name="chevron-forward" size={18} color={theme.secondary} />
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <Modal visible={form !== null} transparent animationType="slide" onRequestClose={() => setForm(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>
              {editId ? 'Edit student' : 'Add student'}
            </Text>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 400 }}>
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
                      keyboardType={key === 'phone' ? 'phone-pad' : key === 'email' ? 'email-address' : 'default'}
                      autoCapitalize={key === 'email' ? 'none' : 'words'}
                    />
                  </View>
                ))}
            </ScrollView>
            <View style={styles.sheetButtons}>
              <TouchableOpacity style={[styles.sheetButton, { borderColor: theme.border }]} onPress={() => setForm(null)}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>Cancel</Text>
              </TouchableOpacity>
              {editId && (
                <TouchableOpacity style={[styles.sheetButton, { borderColor: '#E5484D' }]} onPress={confirmRemove}>
                  <Text style={{ color: '#E5484D', fontWeight: '700' }}>Remove</Text>
                </TouchableOpacity>
              )}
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
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  hero: { borderRadius: 20, padding: 20, marginBottom: 14 },
  heroTitle: { color: '#FFFFFF', fontSize: 20, fontWeight: '800', marginBottom: 6 },
  heroText: { color: '#E4E9FF', fontSize: 12, lineHeight: 18 },
  actions: { flexDirection: 'row', gap: 8, marginBottom: 14 },
  action: { flex: 1, height: 58, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: 3 },
  searchBox: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', marginBottom: 14 },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14 },
  empty: { alignItems: 'center', paddingTop: 40, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, padding: 12, marginBottom: 8 },
  avatar: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 30 },
  sheetTitle: { fontSize: 19, fontWeight: '800', marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15, marginBottom: 12 },
  sheetButtons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  sheetButton: { flex: 1, height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});