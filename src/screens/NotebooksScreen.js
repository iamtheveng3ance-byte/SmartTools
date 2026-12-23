import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  Modal,
  ScrollView,
  Alert,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNotebooks, NOTEBOOK_COLORS } from '../services/NotebookContext';
import { useLanguage } from '../services/LanguageContext';

export default function NotebooksScreen({ theme, navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { notebooks, notes, createNotebook, updateNotebook, deleteNotebook } = useNotebooks();
  const [editor, setEditor] = useState(null);

  const openNew = () =>
    setEditor({ id: null, name: '', description: '', color: NOTEBOOK_COLORS[0] });

  const openEdit = (nb) =>
    setEditor({ id: nb.id, name: nb.name, description: nb.description, color: nb.color });

  const save = () => {
    if (!editor.name.trim()) {
      Alert.alert(t('notebook.nameRequired'), t('notebook.nameRequiredBody'));
      return;
    }
    if (editor.id) {
      updateNotebook(editor.id, {
        name: editor.name.trim(),
        description: editor.description.trim(),
        color: editor.color,
      });
    } else {
      createNotebook(editor);
    }
    setEditor(null);
  };

  const confirmDelete = (nb) => {
    Alert.alert(
      t('notebook.deleteTitle'),
      t('notebook.deleteBody', { name: nb.name }),
      [
        { text: t('cancel'), style: 'cancel' },
        { text: t('delete'), style: 'destructive', onPress: () => deleteNotebook(nb.id) },
      ]
    );
  };

  const showMenu = (nb) => {
    Alert.alert(nb.name, undefined, [
      { text: t('notebook.renameEdit'), onPress: () => openEdit(nb) },
      { text: t('delete'), style: 'destructive', onPress: () => confirmDelete(nb) },
      { text: t('cancel'), style: 'cancel' },
    ]);
  };

  const open = (nb) => {
    const names = navigation.getState().routeNames;
    if (names.includes('NotebookNotes')) {
      navigation.navigate('NotebookNotes', { notebookId: nb.id });
    } else {
      Alert.alert(t('campus.comingSoon'), t('notebook.notesSoon'));
    }
  };

  const inputStyle = [
    styles.input,
    { backgroundColor: theme.background, borderColor: theme.border, color: theme.text },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        showsVerticalScrollIndicator={false}
      >
        {notebooks.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="book-outline" size={52} color={theme.primary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('notebook.emptyTitle')}</Text>
            <Text style={{ color: theme.secondary, textAlign: 'center' }}>
              {t('notebook.emptyBody')}
            </Text>
          </View>
        ) : (
          notebooks.map((nb) => {
            const count = notes.filter((n) => n.notebookId === nb.id && !n.archived).length;
            return (
              <TouchableOpacity
                key={nb.id}
                activeOpacity={0.7}
                onPress={() => open(nb)}
                style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <View style={[styles.cover, { backgroundColor: nb.color }]}>
                  <Ionicons name="book" size={22} color="#FFFFFF" />
                </View>
                <View style={{ flex: 1 }}>
                  <Text style={[styles.name, { color: theme.text }]} numberOfLines={1}>
                    {nb.name}
                  </Text>
                  {nb.description ? (
                    <Text style={{ color: theme.secondary, fontSize: 12 }} numberOfLines={1}>
                      {nb.description}
                    </Text>
                  ) : null}
                  <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 3 }}>
                    {t('notebook.noteCount', { count })}
                  </Text>
                </View>
                <TouchableOpacity
                  onPress={() => showMenu(nb)}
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
          <Text style={styles.addText}>{t('notebook.new')}</Text>
        </TouchableOpacity>
      </View>

      <Modal visible={editor !== null} transparent animationType="slide" onRequestClose={() => setEditor(null)}>
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.overlay}
        >
          <View style={[styles.sheet, { backgroundColor: theme.surface }]}>
            <Text style={[styles.sheetTitle, { color: theme.text }]}>
              {editor && editor.id ? t('notebook.edit') : t('notebook.new')}
            </Text>

            <Text style={[styles.label, { color: theme.secondary }]}>{t('notebook.name')}</Text>
            <TextInput
              style={inputStyle}
              value={editor ? editor.name : ''}
              onChangeText={(v) => setEditor({ ...editor, name: v })}
              placeholder={t('notebook.namePlaceholder')}
              placeholderTextColor={theme.secondary}
              maxLength={40}
            />

            <Text style={[styles.label, { color: theme.secondary }]}>{t('notebook.description')}</Text>
            <TextInput
              style={inputStyle}
              value={editor ? editor.description : ''}
              onChangeText={(v) => setEditor({ ...editor, description: v })}
              placeholder={t('notebook.descriptionPlaceholder')}
              placeholderTextColor={theme.secondary}
              maxLength={80}
            />

            <Text style={[styles.label, { color: theme.secondary }]}>{t('notebook.color')}</Text>
            <View style={styles.colors}>
              {NOTEBOOK_COLORS.map((c) => (
                <TouchableOpacity
                  key={c}
                  onPress={() => setEditor({ ...editor, color: c })}
                  style={[
                    styles.colorDot,
                    {
                      backgroundColor: c,
                      borderColor: editor && editor.color === c ? theme.text : 'transparent',
                    },
                  ]}
                />
              ))}
            </View>

            <View style={styles.sheetButtons}>
              <TouchableOpacity
                style={[styles.sheetButton, { borderColor: theme.border }]}
                onPress={() => setEditor(null)}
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
  content: { padding: 18 },
  empty: { alignItems: 'center', paddingTop: 90, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 6 },
  card: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 14,
  },
  cover: { width: 48, height: 58, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 15, fontWeight: '800' },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 10 },
  addButton: {
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  addText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
  overlay: { flex: 1, justifyContent: 'flex-end', backgroundColor: 'rgba(0,0,0,0.45)' },
  sheet: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 22, paddingBottom: 34 },
  sheetTitle: { fontSize: 19, fontWeight: '800', marginBottom: 16 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 7 },
  input: { height: 50, borderRadius: 14, borderWidth: 1, paddingHorizontal: 14, fontSize: 15, marginBottom: 14 },
  colors: { flexDirection: 'row', gap: 12, marginBottom: 20 },
  colorDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 3 },
  sheetButtons: { flexDirection: 'row', gap: 10 },
  sheetButton: { flex: 1, height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});