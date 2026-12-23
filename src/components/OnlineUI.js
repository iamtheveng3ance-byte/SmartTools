import { useFocusEffect } from '@react-navigation/native';
import React, { useCallback, useState } from 'react';
import { RefreshControl, ScrollView, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useLanguage } from '../services/LanguageContext';

// Screen samne aate hi server se data lao
export function useServer(fetcher) {
  const [data, setData] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      setData(await fetcher());
    } catch (e) {
      setError(e.message);
    }
    setLoading(false);
  }, [fetcher]);

  useFocusEffect(useCallback(() => { reload(); }, [reload]));
  return { data, error, loading, reload };
}

export function Page({ theme, server, children }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={{ padding: 16, paddingBottom: insets.bottom + 40 }}
      keyboardShouldPersistTaps="handled"
      automaticallyAdjustKeyboardInsets
      refreshControl={<RefreshControl refreshing={server.loading} onRefresh={server.reload} />}
    >
      {!!server.error && (
        <Text style={{ color: theme.text, marginBottom: 12 }}>
          {t('online.loadError', { error: server.error })} {t('online.retryHint')}
        </Text>
      )}
      {children}
    </ScrollView>
  );
}

export const Card = ({ theme, children }) => (
  <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
    {children}
  </View>
);

export const Button = ({ theme, label, onPress, disabled, outline }) => (
  <TouchableOpacity
    onPress={onPress}
    disabled={disabled}
    style={[styles.button, { borderColor: theme.primary, backgroundColor: outline ? 'transparent' : theme.primary, opacity: disabled ? 0.5 : 1 }]}
  >
    <Text style={{ color: outline ? theme.primary : '#fff', fontWeight: '600' }}>{label}</Text>
  </TouchableOpacity>
);

export const styles = StyleSheet.create({
  card: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  title: { fontSize: 16, fontWeight: '700', marginBottom: 6 },
  button: { borderWidth: 1, borderRadius: 10, padding: 12, alignItems: 'center', marginTop: 8 },
  input: { borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 8 },
  choice: { borderWidth: 1, borderRadius: 10, padding: 12, marginTop: 8 },
});