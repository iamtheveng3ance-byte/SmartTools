import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTools } from '../services/ToolsContext';
import { useLanguage } from '../services/LanguageContext';

// The policy text will be translated once its final wording is ready.
const PRIVACY = [
  'SmartTools does not require an account.',
  'Your theme, favorites, tool history, notes and onboarding status are saved on your device.',
  'You can clear your tool history from this screen. Uninstalling the app normally removes its local data, although device backups may keep a copy.',
  'This policy will be updated before ads or analytics are added.',
];

export default function SettingsScreen({ theme, isDark, toggleTheme }) {
  const insets = useSafeAreaInsets();
  const { recents, clearRecents } = useTools();
  const { t, lang, setLanguage, languages } = useLanguage();
  const [open, setOpen] = useState(null);

  const card = [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }];
  const title = [styles.title, { color: theme.text }];
  const sub = [styles.sub, { color: theme.secondary }];
  const current = languages.find((l) => l.code === lang);

  const confirmClear = () => {
    Alert.alert(t('settings.clearTitle'), t('settings.clearBody'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('settings.clear'), style: 'destructive', onPress: clearRecents },
    ]);
  };

  const toggle = (key) => setOpen(open === key ? null : key);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16 }}
    >
      <Text style={[styles.brand, { color: theme.primary }]}>SMARTTOOLS</Text>
      <Text style={[styles.heading, { color: theme.text }]}>{t('settings')}</Text>

      <View style={[card, styles.row]}>
        <View style={{ flex: 1 }}>
          <Text style={title}>{t('settings.darkMode')}</Text>
          <Text style={sub}>{t('settings.darkModeHint')}</Text>
        </View>
        <Switch
          value={isDark}
          onValueChange={toggleTheme}
          trackColor={{ false: '#C5CBD8', true: theme.primary }}
        />
      </View>

      <TouchableOpacity style={card} onPress={() => toggle('language')}>
        <Text style={title}>{t('language')}</Text>
        <Text style={sub}>{current ? current.native : ''}</Text>
        {open === 'language' && (
          <View style={{ marginTop: 10 }}>
            <Text style={sub}>{t('languageHint')}</Text>
            {languages.map((item) => (
              <TouchableOpacity
                key={item.code}
                style={[styles.langRow, { borderColor: theme.border }]}
                onPress={() => setLanguage(item.code)}
              >
                <Text style={{ flex: 1, color: theme.text, fontSize: 15 }}>
                  {item.native}
                  {item.native !== item.name ? `  (${item.name})` : ''}
                </Text>
                {item.code === lang && <Ionicons name="checkmark-circle" size={22} color="#13A88A" />}
              </TouchableOpacity>
            ))}
          </View>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={card} onPress={confirmClear} disabled={recents.length === 0}>
        <Text style={title}>{t('settings.clearHistory')}</Text>
        <Text style={sub}>
          {recents.length === 0
            ? t('settings.historyEmpty')
            : t('settings.recentCount', { count: recents.length })}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={card} onPress={() => toggle('about')}>
        <Text style={title}>{t('settings.about')}</Text>
        {open === 'about' && <Text style={sub}>{t('settings.aboutText')}</Text>}
      </TouchableOpacity>

      <TouchableOpacity style={card} onPress={() => toggle('privacy')}>
        <Text style={title}>{t('settings.privacy')}</Text>
        {open === 'privacy' &&
          PRIVACY.map((line) => (
            <Text key={line} style={sub}>{line}</Text>
          ))}
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  brand: { fontSize: 12, fontWeight: '800', letterSpacing: 1.5 },
  heading: { fontSize: 26, fontWeight: '800', marginTop: 4, marginBottom: 20 },
  card: { borderWidth: 1, borderRadius: 16, padding: 16, marginBottom: 12 },
  row: { flexDirection: 'row', alignItems: 'center' },
  title: { fontSize: 15, fontWeight: '700' },
  sub: { fontSize: 13, lineHeight: 19, marginTop: 6 },
  langRow: { flexDirection: 'row', alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1 },
});