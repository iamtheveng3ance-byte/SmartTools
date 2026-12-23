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
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { useCampus } from '../services/CampusContext';
import { useLanguage } from '../services/LanguageContext';

const EMPTY = { week: '', title: '', details: '' };

export default function SyllabusScreen({ theme, route }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { subjectId } = route.params;
  const { subjects, topicsOf, addTopic, updateTopic, deleteTopic, updateSubject } = useCampus();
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

  const topics = topicsOf(subjectId);
  const done = topics.filter((topic) => topic.done).length;
  const percent = topics.length ? Math.round((done / topics.length) * 100) : 0;
  const file = subject.syllabusFile;

  const openNew = () => {
    setEditId(null);
    setForm({ ...EMPTY });
  };

  const openEdit = (topic) => {
    setEditId(topic.id);
    setForm({ week: topic.week, title: topic.title, details: topic.details });
  };

  const save = () => {
    if (!form.title.trim()) {
      Alert.alert(t('required'), t('syllabus.topicRequired'));
      return;
    }
    if (editId) {
      updateTopic(editId, {
        week: form.week.trim(),
        title: form.title.trim(),
        details: form.details.trim(),
      });
    } else {
      addTopic(subjectId, form);
    }
    setForm(null);
  };

  const confirmDelete = () =>
    Alert.alert(t('syllabus.deleteTitle'), t('syllabus.deleteBody'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteTopic(editId);
          setForm(null);
        },
      },
    ]);

  const removeStoredFile = () => {
    try {
      if (file) new File(file.uri).delete();
    } catch (error) {
      console.log('Syllabus file delete error:', error);
    }
  };

  const attachPdf = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        copyToCacheDirectory: true,
      });
      if (picked.canceled || !picked.assets || picked.assets.length === 0) return;
      const asset = picked.assets[0];
      const safeName = String(asset.name || 'syllabus.pdf').replace(/[^\w.-]/g, '_');
      const target = new File(Paths.document, `syllabus-${Date.now()}-${safeName}`);
      await new File(asset.uri).copy(target);
      removeStoredFile();
      updateSubject(subjectId, { syllabusFile: { name: asset.name || 'syllabus.pdf', uri: target.uri } });
    } catch (error) {
      Alert.alert(t('syllabus.attachFailed'), t('campus.errorDetail', { error: String((error && error.message) || error) }));
    }
  };

  const openPdf = async () => {
    try {
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(file.uri, { mimeType: 'application/pdf' });
      } else {
        Alert.alert(t('syllabus.unavailable'), t('syllabus.openUnsupported'));
      }
    } catch (error) {
      Alert.alert(t('syllabus.openFailed'), t('syllabus.openFailedBody'));
    }
  };

  const detachPdf = () =>
    Alert.alert(t('syllabus.removePdfTitle'), t('syllabus.removePdfBody'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('remove'),
        style: 'destructive',
        onPress: () => {
          removeStoredFile();
          updateSubject(subjectId, { syllabusFile: null });
        },
      },
    ]);

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.background, borderColor: theme.border, color: theme.text },
  ];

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

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <View style={styles.progressTop}>
            <Text style={{ color: theme.text, fontWeight: '800' }}>{t('syllabus.progress')}</Text>
            <Text style={{ color: theme.primary, fontWeight: '800' }}>{percent}%</Text>
          </View>
          <View style={[styles.track, { backgroundColor: theme.border }]}>
            <View style={[styles.fill, { width: `${percent}%`, backgroundColor: '#13A88A' }]} />
          </View>
          <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 8 }}>
            {t('syllabus.topicsDone', { done, total: topics.length })}
          </Text>
        </View>

        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={[styles.cardTitle, { color: theme.secondary }]}>{t('syllabus.pdf')}</Text>
          {file ? (
            <>
              <Text style={{ color: theme.text, fontWeight: '700', marginBottom: 10 }} numberOfLines={1}>
                {file.name}
              </Text>
              <View style={styles.row}>
                <TouchableOpacity style={[styles.smallButton, { backgroundColor: theme.primary }]} onPress={openPdf}>
                  <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>{t('syllabus.openShare')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.smallButton, { borderColor: theme.border, borderWidth: 1 }]} onPress={attachPdf}>
                  <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12 }}>{t('syllabus.replace')}</Text>
                </TouchableOpacity>
                <TouchableOpacity style={[styles.smallButton, { borderColor: '#E5484D', borderWidth: 1 }]} onPress={detachPdf}>
                  <Text style={{ color: '#E5484D', fontWeight: '700', fontSize: 12 }}>{t('remove')}</Text>
                </TouchableOpacity>
              </View>
            </>
          ) : (
            <TouchableOpacity style={[styles.smallButton, { backgroundColor: theme.primary }]} onPress={attachPdf}>
              <Ionicons name="attach-outline" size={16} color="#FFFFFF" />
              <Text style={{ color: '#FFFFFF', fontWeight: '700', fontSize: 12 }}>{t('syllabus.attachPdf')}</Text>
            </TouchableOpacity>
          )}
        </View>

        <Text style={[styles.section, { color: theme.secondary }]}>{t('syllabus.weeklyTopics')}</Text>

        {topics.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="list-outline" size={48} color={theme.primary} />
            <Text style={{ color: theme.text, fontWeight: '800', fontSize: 17 }}>{t('syllabus.noTopics')}</Text>
            <Text style={{ color: theme.secondary, textAlign: 'center' }}>
              {t('syllabus.noTopicsBody')}
            </Text>
          </View>
        ) : (
          topics.map((topic) => (
            <View
              key={topic.id}
              style={[styles.topic, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <TouchableOpacity
                onPress={() => updateTopic(topic.id, { done: !topic.done })}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
              >
                <Ionicons
                  name={topic.done ? 'checkmark-circle' : 'ellipse-outline'}
                  size={26}
                  color={topic.done ? '#13A88A' : theme.secondary}
                />
              </TouchableOpacity>
              <TouchableOpacity style={{ flex: 1 }} onPress={() => openEdit(topic)}>
                {topic.week ? (
                  <Text style={{ color: theme.primary, fontSize: 11, fontWeight: '800' }}>{t('syllabus.week', { week: topic.week })}</Text>
                ) : null}
                <Text
                  style={{
                    color: topic.done ? theme.secondary : theme.text,
                    fontWeight: '700',
                    fontSize: 14,
                    textDecorationLine: topic.done ? 'line-through' : 'none',
                  }}
                >
                  {topic.title}
                </Text>
                {topic.details ? (
                  <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 3 }} numberOfLines={2}>
                    {topic.details}
                  </Text>
                ) : null}
              </TouchableOpacity>
            </View>
          ))
        )}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 14 }]}>
        <TouchableOpacity style={[styles.addButton, { backgroundColor: theme.primary }]} onPress={openNew}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.addText}>{t('syllabus.addTopic')}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={form !== null} transparent animationType="slide" onRequestClose={() => setForm(null)}>
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={styles.overlay}>
          <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>{editId ? t('syllabus.editTopic') : t('syllabus.addTopic')}</Text>
            <ScrollView keyboardShouldPersistTaps="handled" style={{ maxHeight: 380 }}>
              {form && (
                <>
                  <Text style={[styles.label, { color: theme.secondary }]}>{t('syllabus.weekLabel')}</Text>
                  <TextInput
                    style={inputStyle}
                    value={form.week}
                    onChangeText={(v) => setForm({ ...form, week: v })}
                    placeholder={t('syllabus.weekPlaceholder')}
                    placeholderTextColor={theme.secondary}
                    keyboardType="numeric"
                    maxLength={3}
                  />
                  <Text style={[styles.label, { color: theme.secondary }]}>{t('syllabus.topicTitle')}</Text>
                  <TextInput
                    style={inputStyle}
                    value={form.title}
                    onChangeText={(v) => setForm({ ...form, title: v })}
                    placeholder={t('syllabus.topicPlaceholder')}
                    placeholderTextColor={theme.secondary}
                    maxLength={100}
                  />
                  <Text style={[styles.label, { color: theme.secondary }]}>{t('syllabus.details')}</Text>
                  <TextInput
                    style={[inputStyle, { height: 110, paddingTop: 12 }]}
                    value={form.details}
                    onChangeText={(v) => setForm({ ...form, details: v })}
                    placeholder={t('syllabus.detailsPlaceholder')}
                    placeholderTextColor={theme.secondary}
                    multiline
                    textAlignVertical="top"
                    maxLength={600}
                  />
                </>
              )}
            </ScrollView>
            <View style={styles.sheetButtons}>
              <TouchableOpacity style={[styles.sheetButton, { borderColor: theme.border }]} onPress={() => setForm(null)}>
                <Text style={{ color: theme.text, fontWeight: '700' }}>{t('cancel')}</Text>
              </TouchableOpacity>
              {editId && (
                <TouchableOpacity style={[styles.sheetButton, { borderColor: '#E5484D' }]} onPress={confirmDelete}>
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
  card: { borderRadius: 16, borderWidth: 1, padding: 16, marginBottom: 14 },
  cardTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 10 },
  progressTop: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 },
  track: { height: 10, borderRadius: 5, overflow: 'hidden' },
  fill: { height: 10, borderRadius: 5 },
  row: { flexDirection: 'row', gap: 8 },
  smallButton: { height: 38, borderRadius: 12, paddingHorizontal: 14, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 4, alignSelf: 'flex-start' },
  section: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 10 },
  empty: { alignItems: 'center', paddingTop: 30, gap: 10 },
  topic: { flexDirection: 'row', alignItems: 'center', gap: 12, borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 8 },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 10 },
  addButton: { height: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
  addText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 30 },
  sheetTitle: { fontSize: 19, fontWeight: '800', marginBottom: 12 },
  label: { fontSize: 12, fontWeight: '700', marginBottom: 6 },
  input: { height: 48, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15, marginBottom: 12 },
  sheetButtons: { flexDirection: 'row', gap: 8, marginTop: 8 },
  sheetButton: { flex: 1, height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});