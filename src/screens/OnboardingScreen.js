import React, { useRef, useState } from 'react';
import { View, Text, FlatList, TouchableOpacity, StyleSheet, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';

const SLIDES = [
  {
    key: 'tools',
    icon: 'apps-outline',
    color: '#4777FF',
    title: 'All your tools in one app',
    text: 'Calculators, converters, text tools, QR codes and more. Everything you need every day, in one simple place.',
  },
  {
    key: 'favorites',
    icon: 'heart-outline',
    color: '#E36D8D',
    title: 'Save your favorites',
    text: 'Tap the heart on any tool to keep it handy. Your recently used tools are always one tap away.',
  },
  {
    key: 'private',
    icon: 'shield-checkmark-outline',
    color: '#13A88A',
    title: 'Fast, private and offline',
    text: 'Most tools work without internet, and your data stays on your device.',
  },
];

export default function OnboardingScreen({ theme, onFinish }) {
  const insets = useSafeAreaInsets();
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
            <Text style={{ color: theme.secondary, fontWeight: '700', fontSize: 15 }}>Skip</Text>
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
            <Text style={[styles.title, { color: theme.text }]}>{item.title}</Text>
            <Text style={[styles.text, { color: theme.secondary }]}>{item.text}</Text>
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
          <Text style={styles.buttonText}>{isLast ? 'Get Started' : 'Next'}</Text>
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