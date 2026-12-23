import React, { useState } from 'react';
import { View, Text, TextInput, TouchableOpacity, ScrollView, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import QRCode from 'react-native-qrcode-svg';
import { useLanguage } from '../services/LanguageContext';

const MAX_LENGTH = 800;

export default function QRGeneratorScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const [text, setText] = useState('');
  const value = text.trim();

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <Text style={[styles.label, { color: theme.secondary }]}>{t('qr.label')}</Text>
      <TextInput
        style={[styles.input, { backgroundColor: theme.surface, borderColor: theme.border, color: theme.text }]}
        value={text}
        onChangeText={setText}
        multiline
        maxLength={MAX_LENGTH}
        textAlignVertical="top"
        placeholder={t('qr.ph')}
        placeholderTextColor={theme.secondary}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Text style={{ color: theme.secondary, fontSize: 12, marginBottom: 18 }}>
        {text.length}/{MAX_LENGTH} {t('qr.chars')}
      </Text>

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        {value ? (
          <View style={styles.qrBox}>
            <QRCode value={value} size={220} color="#000000" backgroundColor="#FFFFFF" />
          </View>
        ) : (
          <Text style={{ color: theme.secondary, textAlign: 'center', paddingVertical: 60 }}>
            {t('qr.empty')}
          </Text>
        )}
      </View>

      <TouchableOpacity style={[styles.button, { borderColor: theme.border }]} onPress={() => setText('')}>
        <Text style={{ color: theme.text, fontWeight: '700' }}>{t('qr.clear')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  label: { fontSize: 12, fontWeight: '600', marginBottom: 7 },
  input: { minHeight: 110, borderRadius: 16, borderWidth: 1, padding: 16, fontSize: 16, marginBottom: 6 },
  card: { borderRadius: 18, borderWidth: 1, padding: 20, marginBottom: 16, alignItems: 'center', justifyContent: 'center' },
  qrBox: { backgroundColor: '#FFFFFF', padding: 14, borderRadius: 12 },
  button: { height: 50, borderRadius: 14, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});