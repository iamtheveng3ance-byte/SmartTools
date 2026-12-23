import React, { useRef, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../services/LanguageContext';

const SLIDES = [
  {
    key: 'tools',
    icon: 'apps-outline',
    color: '#4777FF',
    titleKey: 'onboarding.tools.title',
    textKey: 'onboarding.tools.body',
  },
  {
    key: 'favorites',
    icon: 'heart-outline',
    color: '#E36D8D',
    titleKey: 'onboarding.favorites.title',
    textKey: 'onboarding.favorites.body',
  },
  {
    key: 'private',
    icon: 'shield-checkmark-outline',
    color: '#13A88A',
    titleKey: 'onboarding.private.title',
    textKey: 'onboarding.private.body',
  },
];

export default function OnboardingScreen({ theme, onFinish }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const { width } = useWindowDimensions();
  const listRef = useRef(null);
  const [index, setIndex] = useState(0);
  const isLast = index === SLIDES.length - 1;

  const onScrollEnd = (e) => {
    setIndex(Math.round(e.nativeEvent.contentOffset.x / width));
  };

  const next = () => {
    if (isLast) {
      onFinish();
      return;
    }
    listRef.current?.scrollToIndex({ index: index + 1, animated: true });
  };

  return (
    <View style={[styles.container, { backgroundColor: theme.background, paddingTop: insets.top }]}>
      <View style={styles.topRow}>
        {!isLast ? (
          <TouchableOpacity onPress={onFinish} hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
            <Text style={{ color: theme.secondary, fontWeight: '700', fontSize: 15 }}>{t('onboarding.skip')}</Text>
          </TouchableOpacity>
        ) : (
          <Text style={{ fontSize: 15 }}> </Text>
        )}
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.key}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={onScrollEnd}
        getItemLayout={(_, i) => ({ length: width, offset: width * i, index: i })}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width }]}>
            <View style={[styles.iconCircle, { backgroundColor: item.color + '22' }]}>
              <Ionicons name={item.icon} size={84} color={item.color} />
            </View>
            <Text style={[styles.title, { color: theme.text }]}>{t(item.titleKey)}</Text>
            <Text style={[styles.text, { color: theme.secondary }]}>{t(item.textKey)}</Text>
          </View>
        )}
      />

      <View style={[styles.bottom, { paddingBottom: insets.bottom + 24 }]}>
        <View style={styles.dots}>
          {SLIDES.map((s, i) => (
            <View
              key={s.key}
              style={[
                styles.dot,
                {
                  width: i === index ? 24 : 8,
                  backgroundColor: i === index ? theme.primary : theme.border,
                },
              ]}
            />
          ))}
        </View>

        <TouchableOpacity style={[styles.button, { backgroundColor: theme.primary }]} onPress={next}>
          <Text style={styles.buttonText}>{isLast ? t('onboarding.start') : t('onboarding.next')}</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  topRow: { height: 48, alignItems: 'flex-end', justifyContent: 'center', paddingHorizontal: 22 },
  slide: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  iconCircle: { width: 180, height: 180, borderRadius: 90, alignItems: 'center', justifyContent: 'center', marginBottom: 38 },
  title: { fontSize: 26, fontWeight: '800', textAlign: 'center', marginBottom: 14 },
  text: { fontSize: 15, lineHeight: 23, textAlign: 'center' },
  bottom: { paddingHorizontal: 22 },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginBottom: 22 },
  dot: { height: 8, borderRadius: 4 },
  button: { height: 56, borderRadius: 16, alignItems: 'center', justifyContent: 'center' },
  buttonText: { color: '#FFFFFF', fontSize: 16, fontWeight: '800' },
});