import React, { useEffect, useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useNotebooks } from '../services/NotebookContext';
import { useLanguage } from '../services/LanguageContext';

const FILTERS = [
  ['active', 'notebookNotes.filter.notes'],
  ['favorites', 'notebookNotes.filter.favorites'],
  ['archived', 'notebookNotes.filter.archived'],
];

function formatDate(ts, locale) {
  const d = new Date(ts);
  return new Intl.DateTimeFormat(locale, { dateStyle: 'short', timeStyle: 'short' }).format(d);
}

export default function NotebookNotesScreen({ theme, navigation, route }) {
  const insets = useSafeAreaInsets();
  const { t, lang } = useLanguage();
  const locale = lang === 'ur' ? 'ur-PK' : lang === 'ar' ? 'ar' : 'en-US';
  const { notebookId } = route.params;
  const { notebooks, notes, createNote } = useNotebooks();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('active');
  const [sort, setSort] = useState('new');

  const notebook = notebooks.find((n) => n.id === notebookId);
  const notebookName = notebook ? notebook.name : '';

  useEffect(() => {
    if (notebookName) navigation.setOptions({ title: notebookName });
  }, [notebookName]);

  if (!notebook) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Text style={{ color: theme.secondary }}>{t('notebookNotes.missing')}</Text>
      </View>
    );
  }

  const q = query.trim().toLowerCase();
  let list = notes.filter((n) => n.notebookId === notebookId);
  if (filter === 'active') list = list.filter((n) => !n.archived);
  if (filter === 'favorites') list = list.filter((n) => n.favorite && !n.archived);
  if (filter === 'archived') list = list.filter((n) => n.archived);
  if (q) list = list.filter((n) => (n.title + ' ' + n.body).toLowerCase().includes(q));

  list = [...list].sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    if (sort === 'az') {
      return (a.title || 'Untitled').localeCompare(b.title || 'Untitled');
    }
    return b.updatedAt - a.updatedAt;
  });

  const addNote = () => {
    const id = createNote(notebookId);
    navigation.navigate('NoteEditor', { noteId: id });
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 100 }]}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
      >
        <View style={[styles.searchBox, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="search-outline" size={19} color={theme.secondary} />
          <TextInput
            style={[styles.searchInput, { color: theme.text }]}
            value={query}
            onChangeText={setQuery}
            placeholder={t('notebookNotes.search')}
            placeholderTextColor={theme.secondary}
          />
        </View>

        <View style={styles.filterRow}>
          {FILTERS.map(([id, labelKey]) => {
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
                <Text style={{ color: active ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 12 }}>
                  {t(labelKey)}
                </Text>
              </TouchableOpacity>
            );
          })}
          <View style={{ flex: 1 }} />
          <TouchableOpacity
            onPress={() => setSort(sort === 'new' ? 'az' : 'new')}
            style={[styles.chip, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12 }}>
              {sort === 'new' ? t('notebookNotes.newest') : t('notebookNotes.az')}
            </Text>
          </TouchableOpacity>
        </View>

        {list.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="document-text-outline" size={48} color={theme.primary} />
            <Text style={[styles.emptyTitle, { color: theme.text }]}>
              {q ? t('notebookNotes.noMatch') : filter === 'active' ? t('notebookNotes.noNotes') : t('notebookNotes.nothingHere')}
            </Text>
            {!q && filter === 'active' && (
              <Text style={{ color: theme.secondary, textAlign: 'center' }}>
                {t('notebookNotes.firstNoteHint')}
              </Text>
            )}
          </View>
        ) : (
          list.map((note) => (
            <TouchableOpacity
              key={note.id}
              activeOpacity={0.7}
              onPress={() => navigation.navigate('NoteEditor', { noteId: note.id })}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={styles.cardTop}>
                <Text style={[styles.title, { color: theme.text }]} numberOfLines={1}>
                  {note.title.trim() || t('notebookNotes.untitled')}
                </Text>
                {note.pinned && <Ionicons name="pin" size={15} color={theme.primary} />}
                {note.favorite && <Ionicons name="heart" size={15} color="#E5484D" />}
              </View>
              {note.body.trim() ? (
                <Text style={{ color: theme.secondary, fontSize: 13, marginTop: 4 }} numberOfLines={2}>
                  {note.body.trim()}
                </Text>
              ) : null}
              <Text style={{ color: theme.secondary, fontSize: 11, marginTop: 8 }}>
                {formatDate(note.updatedAt, locale)}
              </Text>
            </TouchableOpacity>
          ))
        )}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 14 }]}>
        <TouchableOpacity style={[styles.addButton, { backgroundColor: notebook.color }]} onPress={addNote}>
          <Ionicons name="add" size={22} color="#FFFFFF" />
          <Text style={styles.addText}>{t('notebookNotes.newNote')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  content: { padding: 18 },
  searchBox: {
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    flexDirection: 'row',
    alignItems: 'center',
    marginBottom: 12,
  },
  searchInput: { flex: 1, marginLeft: 10, fontSize: 14 },
  filterRow: { flexDirection: 'row', gap: 8, marginBottom: 16, alignItems: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 8, borderRadius: 12, borderWidth: 1 },
  empty: { alignItems: 'center', paddingTop: 70, gap: 10 },
  emptyTitle: { fontSize: 17, fontWeight: '800', marginTop: 6 },
  card: { borderRadius: 16, borderWidth: 1, padding: 15, marginBottom: 10 },
  cardTop: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  title: { flex: 1, fontSize: 15, fontWeight: '800' },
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
});