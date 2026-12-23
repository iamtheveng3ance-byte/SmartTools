import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ToolRow from '../components/ToolRow';
import { useTools } from '../services/ToolsContext';
import { useLanguage } from '../services/LanguageContext';
import { tools } from '../data/tools';

export default function FavoritesListScreen({ theme, navigation }) {
  const insets = useSafeAreaInsets();
  const { favorites } = useTools();
  const { t } = useLanguage();
  const list = favorites.map((name) => tools.find((item) => item.name === name)).filter(Boolean);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.brand, { color: theme.primary }]}>SMARTTOOLS</Text>
      <Text style={[styles.heading, { color: theme.text }]}>{t('favorites.heading')}</Text>

      {list.length === 0 ? (
        <View style={styles.empty}>
          <Ionicons name="heart-outline" size={48} color={theme.primary} />
          <Text style={[styles.emptyTitle, { color: theme.text }]}>{t('favorites.emptyTitle')}</Text>
          <Text style={{ color: theme.secondary, textAlign: 'center' }}>{t('favorites.emptyHint')}</Text>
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
  brand: { fontSize: 11, fontWeight: '800', letterSpacing: 2, marginBottom: 5 },
  heading: { fontSize: 23, fontWeight: '800', marginBottom: 22 },
  empty: { alignItems: 'center', paddingTop: 80, gap: 10 },
  emptyTitle: { fontSize: 18, fontWeight: '800', marginTop: 6 },
});