import React, { useState } from 'react';
import { Alert, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTools } from '../services/ToolsContext';

const PRIVACY = [
  'SmartTools does not require an account.',
  'Your theme, favorites, tool history, notes and onboarding status are saved on your device.',
  'You can clear your tool history from this screen. Uninstalling the app normally removes its local data, although device backups may keep a copy.',
  'This policy will be updated before ads or analytics are added.',
];

export default function SettingsScreen({ theme, isDark, toggleTheme }) {
  const insets = useSafeAreaInsets();
  const { recents, clearRecents } = useTools();
  const [open, setOpen] = useState(null);

  const card = [styles.card, { backgroundColor: theme.surface, borderColor: theme.border }];
  const title = [styles.title, { color: theme.text }];
  const sub = [styles.sub, { color: theme.secondary }];

  const confirmClear = () => {
    Alert.alert('Clear history?', 'Your recently used tools will be removed.', [
      { text: 'Cancel', style: 'cancel' },
      { text: 'Clear', style: 'destructive', onPress: clearRecents },
    ]);
  };

  const toggle = (key) => setOpen(open === key ? null : key);

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 20, paddingTop: insets.top + 16 }}
    >
      <Text style={[styles.brand, { color: theme.primary }]}>SMARTTOOLS</Text>
      <Text style={[styles.heading, { color: theme.text }]}>Settings</Text>

      <View style={[card, styles.row]}>
        <View style={{ flex: 1 }}>
          <Text style={title}>Dark Mode</Text>
          <Text style={sub}>Switch between light and dark appearance.</Text>
        </View>
        <Switch
          value={isDark}
          onValueChange={toggleTheme}
          trackColor={{ false: '#C5CBD8', true: theme.primary }}
        />
      </View>

      <TouchableOpacity style={card} onPress={confirmClear} disabled={recents.length === 0}>
        <Text style={title}>Clear History</Text>
        <Text style={sub}>
          {recents.length === 0 ? 'History is empty.' : `${recents.length} recently used tools`}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity style={card} onPress={() => toggle('about')}>
        <Text style={title}>About</Text>
        {open === 'about' && (
          <Text style={sub}>SmartTools 1.0.0{'\n'}Everyday Tools, One Simple App.</Text>
        )}
      </TouchableOpacity>

      <TouchableOpacity style={card} onPress={() => toggle('privacy')}>
        <Text style={title}>Privacy Policy</Text>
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
});