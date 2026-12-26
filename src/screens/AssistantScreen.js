import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  FlatList,
  KeyboardAvoidingView,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import { askAssistant } from '../services/aiClient';

const SUGGESTIONS = [
  'Explain percentage in simple words',
  'Give me 5 study tips',
  'Mujhe aik chhoti email likh do',
  'How many km is 5 miles?',
];

export default function AssistantScreen({ theme }) {
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedId, setCopiedId] = useState(null);

  const run = async (list) => {
    setError('');
    setLoading(true);
    try {
      const reply = await askAssistant(list.map((m) => ({ role: m.role, text: m.text })));
      setMessages((cur) => [...cur, { id: String(Date.now()) + 'm', role: 'model', text: reply }]);
    } catch (e) {
      setError((e && e.message) || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const send = (textArg) => {
    const text = (typeof textArg === 'string' ? textArg : input).trim();
    if (!text || loading) return;
    const next = [...messages, { id: String(Date.now()) + 'u', role: 'user', text }];
    setMessages(next);
    setInput('');
    run(next);
  };

  const retry = () => {
    if (!loading && messages.length > 0) run(messages);
  };

  const clearChat = () => {
    setMessages([]);
    setError('');
  };

  const copy = async (msg) => {
    await Clipboard.setStringAsync(msg.text);
    setCopiedId(msg.id);
    setTimeout(() => setCopiedId(null), 1200);
  };

  const renderItem = ({ item }) => {
    const mine = item.role === 'user';
    return (
      <View style={[styles.row, { justifyContent: mine ? 'flex-end' : 'flex-start' }]}>
        <TouchableOpacity
          activeOpacity={0.85}
          onLongPress={() => copy(item)}
          style={[
            styles.bubble,
            mine
              ? { backgroundColor: theme.primary, borderBottomRightRadius: 6 }
              : { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1, borderBottomLeftRadius: 6 },
          ]}
        >
          <Text selectable={!mine} style={{ color: mine ? '#FFFFFF' : theme.text, fontSize: 15, lineHeight: 22 }}>
            {item.text}
          </Text>
          {copiedId === item.id && (
            <Text style={{ color: theme.secondary, fontSize: 11, marginTop: 4 }}>Copied</Text>
          )}
        </TouchableOpacity>
      </View>
    );
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1, backgroundColor: theme.background }}
      behavior="padding"
      keyboardVerticalOffset={0}
    >
      {messages.length === 0 ? (
        <View style={styles.empty}>
          <View style={[styles.emptyIcon, { backgroundColor: theme.primary + '22' }]}>
            <Ionicons name="chatbubbles-outline" size={42} color={theme.primary} />
          </View>
          <Text style={[styles.emptyTitle, { color: theme.text }]}>SmartTools Assistant</Text>
          <Text style={{ color: theme.secondary, textAlign: 'center', marginBottom: 18 }}>
            Ask anything. You can write in English, Urdu or Roman Urdu.
          </Text>
          {SUGGESTIONS.map((s) => (
            <TouchableOpacity
              key={s}
              onPress={() => send(s)}
              style={[styles.suggestion, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <Text style={{ color: theme.text, fontWeight: '600' }}>{s}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ) : (
        <FlatList
          ref={listRef}
          data={messages}
          keyExtractor={(m) => m.id}
          renderItem={renderItem}
          contentContainerStyle={styles.list}
          onContentSizeChange={() => listRef.current && listRef.current.scrollToEnd({ animated: true })}
          ListFooterComponent={
            loading ? (
              <View style={[styles.row, { justifyContent: 'flex-start' }]}>
                <View style={[styles.bubble, { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 }]}>
                  <ActivityIndicator size="small" color={theme.primary} />
                </View>
              </View>
            ) : null
          }
        />
      )}

      {error ? (
        <View style={[styles.errorBar, { backgroundColor: '#E5484D22' }]}>
          <Text style={{ color: '#E5484D', flex: 1, fontWeight: '600' }}>{error}</Text>
          {messages.length > 0 && (
            <TouchableOpacity onPress={retry}>
              <Text style={{ color: theme.primary, fontWeight: '800' }}>Retry</Text>
            </TouchableOpacity>
          )}
        </View>
      ) : null}

      <View style={[styles.inputBar, { backgroundColor: theme.surface, borderTopColor: theme.border, paddingBottom: insets.bottom + 10 }]}>
        {messages.length > 0 && (
          <TouchableOpacity onPress={clearChat} style={styles.clear}>
            <Ionicons name="trash-outline" size={20} color={theme.secondary} />
          </TouchableOpacity>
        )}
        <TextInput
          style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
          value={input}
          onChangeText={setInput}
          placeholder="Type your message..."
          placeholderTextColor={theme.secondary}
          multiline
          maxLength={1000}
        />
        <TouchableOpacity
          onPress={() => send()}
          disabled={loading || !input.trim()}
          style={[styles.send, { backgroundColor: theme.primary, opacity: loading || !input.trim() ? 0.4 : 1 }]}
        >
          <Ionicons name="arrow-up" size={22} color="#FFFFFF" />
        </TouchableOpacity>
      </View>
      <Text style={[styles.note, { color: theme.secondary, backgroundColor: theme.surface }]}>
        AI can make mistakes. Do not share private information. Messages are processed by Google Gemini.
      </Text>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  empty: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 24 },
  emptyIcon: { width: 84, height: 84, borderRadius: 42, alignItems: 'center', justifyContent: 'center', marginBottom: 14 },
  emptyTitle: { fontSize: 22, fontWeight: '800', marginBottom: 6 },
  suggestion: { width: '100%', borderRadius: 14, borderWidth: 1, padding: 14, marginBottom: 8 },
  list: { padding: 16, paddingBottom: 8 },
  row: { flexDirection: 'row', marginBottom: 10 },
  bubble: { maxWidth: '85%', borderRadius: 18, paddingHorizontal: 14, paddingVertical: 10 },
  errorBar: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 16, paddingVertical: 10 },
  inputBar: { flexDirection: 'row', alignItems: 'flex-end', gap: 8, paddingHorizontal: 12, paddingTop: 10, borderTopWidth: 1 },
  clear: { width: 40, height: 46, alignItems: 'center', justifyContent: 'center' },
  input: { flex: 1, minHeight: 46, maxHeight: 120, borderRadius: 23, borderWidth: 1, paddingHorizontal: 16, paddingTop: 12, paddingBottom: 12, fontSize: 15 },
  send: { width: 46, height: 46, borderRadius: 23, alignItems: 'center', justifyContent: 'center' },
  note: { fontSize: 10, textAlign: 'center', paddingBottom: 4 },
});