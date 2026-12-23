import React from 'react';
import { I18nManager, View, Text, TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTools } from '../services/ToolsContext';
import { useLanguage } from '../services/LanguageContext';

export default function ToolRow({ tool, theme, navigation }) {
  const { favorites, toggleFavorite, addRecent } = useTools();
  const { tx } = useLanguage();
  const isFavorite = favorites.includes(tool.name);

  const open = () => {
    if (!tool.screen) return;
    addRecent(tool.name);
    navigation.navigate(tool.screen);
  };

  return (
    <TouchableOpacity
      activeOpacity={0.7}
      onPress={open}
      style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}
    >
      <Ionicons name={tool.icon} size={23} color={theme.primary} />
      <View style={{ flex: 1 }}>
        <Text style={[styles.name, { color: theme.text }]}>{tx('tool.' + tool.name, tool.name)}</Text>
        <Text style={{ color: theme.secondary, fontSize: 12 }}>
          {tx('cat.' + tool.category, tool.category)}
        </Text>
      </View>
      <TouchableOpacity
        onPress={() => toggleFavorite(tool.name)}
        hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
      >
        <Ionicons
          name={isFavorite ? 'heart' : 'heart-outline'}
          size={22}
          color={isFavorite ? '#E5484D' : theme.secondary}
        />
      </TouchableOpacity>
      <Ionicons
        name={I18nManager.isRTL ? 'chevron-back' : 'chevron-forward'}
        size={18}
        color={theme.secondary}
      />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  row: {
    minHeight: 68,
    borderRadius: 15,
    borderWidth: 1,
    padding: 14,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 13,
  },
  name: { fontSize: 14, fontWeight: '700' },
});