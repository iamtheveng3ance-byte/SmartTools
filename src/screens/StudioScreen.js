import React from 'react';
import { View, Text, TouchableOpacity, ScrollView, Alert, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../services/LanguageContext';

const CARDS = [
  { key: 'measurement', icon: 'resize-outline', color: '#E5484D', screen: null },
  { key: 'scanner', icon: 'scan-outline', color: '#4777FF', screen: 'DocScanner' },
  { key: 'imagePdf', icon: 'document-outline', color: '#E69B37', screen: 'ImageToPdf' },
  { key: 'pdfManager', icon: 'documents-outline', color: '#A16BF5', screen: 'PdfManager' },
  { key: 'collage', icon: 'grid-outline', color: '#13A88A', screen: 'Collage' },
  { key: 'notebook', icon: 'book-outline', color: '#25A6C7', screen: 'Notebooks' },
];

const CARD_TRANSLATIONS = {
  measurement: ['studio.measurement.title', 'studio.measurement.subtitle'],
  scanner: ['studio.scanner.title', 'studio.scanner.subtitle'],
  imagePdf: ['studio.imagePdf.title', 'studio.imagePdf.subtitle'],
  pdfManager: ['studio.pdfManager.title', 'studio.pdfManager.subtitle'],
  collage: ['studio.collage.title', 'studio.collage.subtitle'],
  notebook: ['studio.notebook.title', 'studio.notebook.subtitle'],
};

export default function StudioScreen({ theme, navigation }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();

  const open = (card) => {
    if (card.screen) {
      navigation.navigate(card.screen);
    } else {
      const [titleKey] = CARD_TRANSLATIONS[card.key];
      Alert.alert(
        t('studio.comingSoon'),
        t('studio.comingSoonBody', { title: t(titleKey) })
      );
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 30 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={[styles.hero, { backgroundColor: theme.primary }]}>
        <Text style={styles.heroLabel}>{t('studio.label')}</Text>
        <Text style={styles.heroTitle}>{t('studio.hero')}</Text>
      </View>

      <View style={styles.grid}>
        {CARDS.map((card) => {
          const [titleKey, subtitleKey] = CARD_TRANSLATIONS[card.key];
          return (
            <TouchableOpacity
              key={card.key}
              activeOpacity={0.8}
              onPress={() => open(card)}
              style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}
            >
              <View style={[styles.iconBox, { backgroundColor: card.color + '22' }]}>
                <Ionicons name={card.icon} size={24} color={card.color} />
              </View>
              <Text style={[styles.cardTitle, { color: theme.text }]}>{t(titleKey)}</Text>
              <Text style={{ color: theme.secondary, fontSize: 12, lineHeight: 17 }}>{t(subtitleKey)}</Text>
              {!card.screen && (
                <View style={[styles.badge, { backgroundColor: theme.border }]}>
                  <Text style={{ color: theme.secondary, fontSize: 10, fontWeight: '800' }}>{t('studio.soon')}</Text>
                </View>
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  hero: { borderRadius: 22, padding: 22, marginBottom: 18 },
  heroLabel: { color: '#DCE5FF', fontSize: 10, fontWeight: '800', letterSpacing: 1.5 },
  heroTitle: { color: '#FFFFFF', fontSize: 22, lineHeight: 30, fontWeight: '800', marginTop: 10 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', justifyContent: 'space-between' },
  card: { width: '48%', borderRadius: 18, borderWidth: 1, padding: 16, marginBottom: 12, minHeight: 150 },
  iconBox: { width: 46, height: 46, borderRadius: 14, alignItems: 'center', justifyContent: 'center', marginBottom: 12 },
  cardTitle: { fontSize: 14, fontWeight: '800', marginBottom: 4 },
  badge: { position: 'absolute', top: 12, right: 12, paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8 },
});