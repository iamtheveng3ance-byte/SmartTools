import React from 'react';
import { View, Text, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import ToolRow from '../components/ToolRow';
import { categories, tools } from '../data/tools';
import { useLanguage } from '../services/LanguageContext';

export default function CategoriesListScreen({ theme, navigation }) {
  const insets = useSafeAreaInsets();
  const { t, tx } = useLanguage();

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.brand, { color: theme.primary }]}>SMARTTOOLS</Text>
      <Text style={[styles.heading, { color: theme.text }]}>{t('categories.heading')}</Text>

      {categories.map((category) => {
        const list = tools.filter((item) => item.category === category.name);
        return (
          <View key={category.name} style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconBox, { backgroundColor: category.color + '20' }]}>
                <Ionicons name={category.icon} size={22} color={category.color} />
              </View>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>
                {tx('cat.' + category.name, category.name)}
              </Text>
              <Text style={{ color: theme.secondary, fontSize: 12 }}>
                {list.length === 1 ? t('categories.oneTool') : t('home.toolsCount', { count: list.length })}
              </Text>
            </View>

            {list.length === 0 ? (
              <Text style={[styles.empty, { color: theme.secondary }]}>{t('categories.soon')}</Text>
            ) : (
              list.map((tool) => (
                <ToolRow key={tool.name} tool={tool} theme={theme} navigation={navigation} />
              ))
            )}
          </View>
        );
      })}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { paddingHorizontal: 18, paddingBottom: 30 },
  brand: { fontSize: 11, fontWeight: '800', letterSpacing: 2, marginBottom: 5 },
  heading: { fontSize: 23, fontWeight: '800', marginBottom: 22 },
  section: { marginBottom: 22 },
  sectionHeader: { flexDirection: 'row', alignItems: 'center', gap: 12, marginBottom: 12 },
  iconBox: { width: 38, height: 38, borderRadius: 12, alignItems: 'center', justifyContent: 'center' },
  sectionTitle: { flex: 1, fontSize: 17, fontWeight: '800' },
  empty: { fontSize: 13, marginLeft: 4, marginBottom: 4 },
});