import React, { useEffect, useState } from 'react';
import { Alert, ScrollView, StyleSheet, Text, TextInput, TouchableOpacity, View } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useLanguage } from '../services/LanguageContext';

const KEY = 'smarttools-notes';

export default function NotesScreen({ theme }) {
  const { t } = useLanguage();
  const [items, setItems] = useState([]);
  const [text, setText] = useState('');
  const [ready, setReady] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        if (raw) setItems(JSON.parse(raw));
        setReady(true);
      })
      .catch(() => Alert.alert(t('error'), t('notes.load')));
  }, []);

  const update = (next) => {
    setItems(next);
    AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() =>
      Alert.alert(t('error'), t('notes.saveFail'))
    );
  };

  const add = () => {
    if (!ready || !text.trim()) return;
    update([{ id: Date.now().toString(), text: text.trim(), done: false }, ...items]);
    setText('');
  };

  const toggle = (id) => update(items.map((i) => (i.id === id ? { ...i, done: !i.done } : i)));

  const remove = (id) =>
    Alert.alert(t('notes.del'), t('notes.undo'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: () => update(items.filter((i) => i.id !== id)) },
    ]);

  const card = { backgroundColor: theme.surface, borderColor: theme.border };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 20 }}
      keyboardShouldPersistTaps="handled"
    >
      <TextInput
        value={text}
        onChangeText={setText}
        placeholder={t('notes.ph')}
        placeholderTextColor={theme.secondary}
        multiline
        style={[styles.box, card, { color: theme.text }]}
      />
      <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={add}>
        <Text style={styles.buttonText}>{t('add')}</Text>
      </TouchableOpacity>

      {items.map((item) => (
        <View key={item.id} style={[styles.box, styles.row, card]}>
          <TouchableOpacity style={{ flex: 1 }} onPress={() => toggle(item.id)}>
            <Text
              style={{
                color: item.done ? theme.secondary : theme.text,
                textDecorationLine: item.done ? 'line-through' : 'none',
              }}
            >
              {item.text}
            </Text>
          </TouchableOpacity>
          <TouchableOpacity onPress={() => remove(item.id)}>
            <Text style={{ color: '#E5484D', marginLeft: 12 }}>{t('delete')}</Text>
          </TouchableOpacity>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  box: { borderWidth: 1, borderRadius: 14, padding: 15, marginBottom: 12, fontSize: 15 },
  row: { flexDirection: 'row', alignItems: 'center' },
  button: { borderRadius: 14, padding: 15, alignItems: 'center', marginBottom: 20 },
  buttonText: { color: '#FFFFFF', fontWeight: '700' },
});