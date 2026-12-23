import React, { useEffect, useRef } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, Alert, Share, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNotebooks } from '../services/NotebookContext';
import { useLanguage } from '../services/LanguageContext';

function formatDate(ts, locale) {
  const d = new Date(ts);
  return new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(d);
}

export default function NoteEditorScreen({ theme, navigation, route }) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLanguage();
  const locale = lang === 'ur' ? 'ur-PK' : lang === 'ar' ? 'ar' : 'en-US';
  const { noteId } = route.params;
  const { notes, saving, updateNote, deleteNote } = useNotebooks();

  const note = notes.find((n) => n.id === noteId);
  const noteRef = useRef(note);
  noteRef.current = note;

  // Empty notes are removed automatically when you leave the screen.
  useEffect(
    () => () => {
      const n = noteRef.current;
      if (n && !n.title.trim() && !n.body.trim()) deleteNote(n.id);
    },
    []
  );

  if (!note) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.secondary }}>{t('noteEditor.missing')}</Text>
      </View>
    );
  }

  const confirmDelete = () => {
    Alert.alert(t('noteEditor.deleteTitle'), t('noteEditor.deleteBody'), [
      { text: t('cancel'), style: 'cancel' },
      {
        text: t('delete'),
        style: 'destructive',
        onPress: () => {
          deleteNote(note.id);
          navigation.goBack();
        },
      },
    ]);
  };

  const share = async () => {
    const text = (note.title.trim() ? note.title.trim() + '\n\n' : '') + note.body;
    if (!text.trim()) return;
    try {
      await Share.share({ message: text });
    } catch (error) {
      console.log('Share error:', error);
    }
  };

  const toggleArchive = () => {
    updateNote(note.id, { archived: !note.archived });
    if (!note.archived) navigation.goBack();
  };

  const Action = ({ icon, color, onPress, label }) => (
    <TouchableOpacity
      onPress={onPress}
      accessibilityLabel={label}
      style={[styles.action, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <Ionicons name={icon} size={20} color={color || theme.text} />
    </TouchableOpacity>
  );

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
        keyboardShouldPersistTaps="handled"
      >
        <View style={styles.actions}>
          <Action
            icon={note.pinned ? 'pin' : 'pin-outline'}
            color={note.pinned ? theme.primary : undefined}
            onPress={() => updateNote(note.id, { pinned: !note.pinned })}
            label={t('noteEditor.pin')}
          />
          <Action
            icon={note.favorite ? 'heart' : 'heart-outline'}
            color={note.favorite ? '#E5484D' : undefined}
            onPress={() => updateNote(note.id, { favorite: !note.favorite })}
            label={t('noteEditor.favorite')}
          />
          <Action
            icon={note.archived ? 'arrow-undo-outline' : 'archive-outline'}
            onPress={toggleArchive}
            label={note.archived ? t('noteEditor.unarchive') : t('noteEditor.archive')}
          />
          <Action icon="share-outline" onPress={share} label={t('noteEditor.share')} />
          <Action icon="trash-outline" color="#E5484D" onPress={confirmDelete} label={t('delete')} />
        </View>

        <TextInput
          style={[styles.titleInput, { color: theme.text }]}
          value={note.title}
          onChangeText={(v) => updateNote(note.id, { title: v })}
          placeholder={t('noteEditor.title')}
          placeholderTextColor={theme.secondary}
          maxLength={120}
        />

        <TextInput
          style={[styles.bodyInput, { color: theme.text }]}
          value={note.body}
          onChangeText={(v) => updateNote(note.id, { body: v })}
          placeholder={t('noteEditor.body')}
          placeholderTextColor={theme.secondary}
          multiline
          textAlignVertical="top"
        />
      </ScrollView>

      <View style={[styles.statusBar, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom + 8 }]}>
        <Text style={{ color: saving ? theme.secondary : '#13A88A', fontWeight: '700', fontSize: 12 }}>
          {saving ? t('noteEditor.saving') : t('noteEditor.saved')}
        </Text>
        <Text style={{ color: theme.secondary, fontSize: 12 }}>{t('noteEditor.lastEdited', { date: formatDate(note.updatedAt, locale) })}</Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 18 },
  actions: { flexDirection: 'row', gap: 10, marginBottom: 16 },
  action: { width: 44, height: 44, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  titleInput: { fontSize: 24, fontWeight: '800', paddingVertical: 6, marginBottom: 8 },
  bodyInput: { fontSize: 16, lineHeight: 25, minHeight: 320 },
  statusBar: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 18,
    paddingTop: 10,
    borderTopWidth: 1,
  },
});