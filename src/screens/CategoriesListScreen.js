import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

export default function CategoriesListScreen({ theme, navigation, categories, tools }) {
  const insets = useSafeAreaInsets();

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + 16 }]}
      showsVerticalScrollIndicator={false}
    >
      <Text style={[styles.brand, { color: theme.primary }]}>SMARTTOOLS</Text>
      <Text style={[styles.heading, { color: theme.text }]}>Explore categories</Text>

      {categories.map((category) => {
        const list = tools.filter((t) => t.category === category.name);
        return (
          <View key={category.name} style={styles.section}>
            <View style={styles.sectionHeader}>
              <View style={[styles.iconBox, { backgroundColor: category.color + '20' }]}>
                <Ionicons name={category.icon} size={22} color={category.color} />
              </View>
              <Text style={[styles.sectionTitle, { color: theme.text }]}>{category.name}</Text>
              <Text style={{ color: theme.secondary, fontSize: 12 }}>
                {list.length} {list.length === 1 ? 'tool' : 'tools'}
              </Text>
            </View>

            {list.length === 0 ? (
              <Text style={[styles.empty, { color: theme.secondary }]}>
                More tools coming soon.
              </Text>
            ) : (
              list.map((tool) => (
                <TouchableOpacity
                  key={tool.name}
                  activeOpacity={0.7}
                  style={[styles.toolRow, { backgroundColor: theme.surface, borderColor: theme.border }]}
                  onPress={() => tool.screen && navigation.navigate(tool.screen)}
                >
                  <Ionicons name={tool.icon} size={22} color={theme.primary} />
                  <Text style={[styles.toolName, { color: theme.text }]}>{tool.name}</Text>
                  <Ionicons name="chevron-forward" size={18} color={theme.secondary} />
                </TouchableOpacity>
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
  toolRow: {
    minHeight: 58,
    borderRadius: 14,
    borderWidth: 1,
    paddingHorizontal: 14,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  toolName: { flex: 1, fontSize: 14, fontWeight: '700' },
});