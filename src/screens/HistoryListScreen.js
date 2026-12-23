import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ToolRow from '../components/ToolRow';
import { useTools } from '../services/ToolsContext';
import { useLanguage } from '../services/LanguageContext';
import { tools } from '../data/tools';

export default function HistoryListScreen({ theme, navigation }) {
  const insets = useSafeAreaInsets();
  const { recents, clearRecents } = useTools();
  const { t } = useLanguage();
  const list = recents.map((name) => tools.find((item) => item.name === name)).filter(Boolean);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.headerRow}>
        <View>
          <Text style={[styles.brand, { color: theme.primary }]}>SMARTTOOLS</Text>
          <Text style={[styles.heading, { color: theme.text }]}>{t('history.heading')}</Text>
        </View>
        {list.length > 0 && (
          <TouchableOpacity
            onPress={clearRecents}
            style={[styles.clear, { borderColor: theme.border, backgroundColor: theme.surface }]}
          >
            <Text style={{ color: theme.text, fontWeight: '700', fontSize: 12 }}>{t('settings.clear')}</Text>
          </TouchableOpacity>
        )}
      </View>

      {list.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="time-outline" size={48} color={theme.primary} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('history.emptyTitle')}</Text>
          <Text style={{ color: theme.secondary, textAlign: 'center' }}>{t('history.emptyHint')}</Text>
        </View>
      ) : (
        list.map((tool) => (
          <ToolRow key={tool.name} tool={tool} theme={theme} navigation={navigation} />
        ))
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingBottom: 30 },
  headerRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 22 },
  brand: { fontSize: 11, fontWeight: '800', letterSpacing: 2, marginBottom: 5 },
  heading: { fontSize: 23, fontWeight: '800' },
  clear: { paddingHorizontal: 16, paddingVertical: 9, borderRadius: 12, borderWidth: 1, marginTop: 6 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 6 },
});