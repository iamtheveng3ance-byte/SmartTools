import React, { useRef, useState } from 'react';
import {
  View,
  Text,
  Image,
  TouchableOpacity,
  ScrollView,
  Alert,
  useWindowDimensions,
  StyleSheet,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Sharing from 'expo-sharing';
import { captureRef } from 'react-native-view-shot';
import { useLanguage } from '../services/LanguageContext';

function grid(cols, rows) {
  const cells = [];
  for (let r = 0; r < rows; r += 1) {
    for (let c = 0; c < cols; c += 1) {
      cells.push({ x: c / cols, y: r / rows, w: 1 / cols, h: 1 / rows });
    }
  }
  return cells;
}

const LAYOUTS = [
  { id: '2v', name: '2 Stack', cells: grid(1, 2) },
  { id: '2h', name: '2 Side', cells: grid(2, 1) },
  {
    id: '3l',
    name: '3 Left',
    cells: [
      { x: 0, y: 0, w: 0.5, h: 1 },
      { x: 0.5, y: 0, w: 0.5, h: 0.5 },
      { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
    ],
  },
  {
    id: '3t',
    name: '3 Top',
    cells: [
      { x: 0, y: 0, w: 1, h: 0.5 },
      { x: 0, y: 0.5, w: 0.5, h: 0.5 },
      { x: 0.5, y: 0.5, w: 0.5, h: 0.5 },
    ],
  },
  { id: '3v', name: '3 Rows', cells: grid(1, 3) },
  { id: '3h', name: '3 Columns', cells: grid(3, 1) },
  { id: '4', name: '4 Grid', cells: grid(2, 2) },
  { id: '6', name: '6 Grid', cells: grid(2, 3) },
  { id: '9', name: '9 Grid', cells: grid(3, 3) },
];

const RATIOS = [
  { id: 'sq', name: '1:1', value: 1 },
  { id: 'post', name: '4:5', value: 4 / 5 },
  { id: 'story', name: '9:16', value: 9 / 16 },
  { id: 'wide', name: '16:9', value: 16 / 9 },
];

const BACKGROUNDS = ['#FFFFFF', '#000000', '#3457F5', '#E36D8D', '#13A88A', '#E69B37', '#F5F7FB'];
const RADII = [
  { name: 'Square', value: 0 },
  { name: 'Soft', value: 12 },
  { name: 'Round', value: 26 },
];

function Chip({ label, active, onPress, theme }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      style={[
        styles.chip,
        {
          backgroundColor: active ? theme.primary : theme.surface,
          borderColor: active ? theme.primary : theme.border,
        },
      ]}
    >
      <Text style={{ color: active ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 12 }}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

function Section({ title, theme, children }) {
  return (
    <View style={{ marginBottom: 16 }}>
      <Text style={[styles.sectionTitle, { color: theme.secondary }]}>{title}</Text>
      {children}
    </View>
  );
}

export default function CollageScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const { width } = useWindowDimensions();
  const canvasRef = useRef(null);

  const [layoutId, setLayoutId] = useState('4');
  const [ratioId, setRatioId] = useState('sq');
  const [photos, setPhotos] = useState(Array(9).fill(null));
  const [gap, setGap] = useState(8);
  const [radius, setRadius] = useState(12);
  const [background, setBackground] = useState('#FFFFFF');
  const [format, setFormat] = useState('jpg');
  const [quality, setQuality] = useState('standard');
  const [exporting, setExporting] = useState(false);

  const layout = LAYOUTS.find((l) => l.id === layoutId);
  const ratio = RATIOS.find((r) => r.id === ratioId);
  const count = layout.cells.length;

  const maxWidth = Math.min(width - 36, 520);
  const canvasW = ratio.value < 1 ? Math.min(maxWidth, (width - 36) * 0.78) : maxWidth;
  const canvasH = canvasW / ratio.value;

  const pickOne = async (index) => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      quality: 0.9,
    });
    if (result.canceled || !result.assets || result.assets.length === 0) return;
    setPhotos((prev) => {
      const next = [...prev];
      next[index] = result.assets[0].uri;
      return next;
    });
  };

  const pickAll = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: count,
      quality: 0.9,
    });
    if (result.canceled || !result.assets) return;
    setPhotos((prev) => {
      const next = [...prev];
      result.assets.slice(0, count).forEach((asset, i) => {
        next[i] = asset.uri;
      });
      return next;
    });
  };

  const clearAll = () => setPhotos(Array(9).fill(null));

  const exportCollage = async () => {
    const filled = photos.slice(0, count).filter(Boolean).length;
    if (filled === 0) {
      Alert.alert(t('collage.none'), t('collage.first'));
      return;
    }
    try {
      setExporting(true);
      await new Promise((resolve) => setTimeout(resolve, 150));
      const outWidth = quality === 'high' ? 2048 : 1080;
      const uri = await captureRef(canvasRef, {
        format,
        quality: 0.95,
        result: 'tmpfile',
        width: outWidth,
        height: Math.round(outWidth / ratio.value),
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(uri, {
          mimeType: format === 'png' ? 'image/png' : 'image/jpeg',
          dialogTitle: t('collage.shareTitle'),
        });
      } else {
        Alert.alert(t('collage.saved'), t('collage.noShare'));
      }
    } catch (error) {
      Alert.alert(t('collage.fail'), String((error && error.message) || error));
    } finally {
      setExporting(false);
    }
  };

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 30 }]}
      showsVerticalScrollIndicator={false}
    >
      <View style={styles.canvasWrap}>
        <View
          ref={canvasRef}
          collapsable={false}
          style={{ width: canvasW, height: canvasH, backgroundColor: background }}
        >
          {layout.cells.map((cell, i) => {
            const uri = photos[i];
            return (
              <TouchableOpacity
                key={`${layout.id}-${i}`}
                activeOpacity={0.85}
                onPress={() => pickOne(i)}
                style={{
                  position: 'absolute',
                  left: cell.x * canvasW + gap / 2,
                  top: cell.y * canvasH + gap / 2,
                  width: cell.w * canvasW - gap,
                  height: cell.h * canvasH - gap,
                  borderRadius: radius,
                  overflow: 'hidden',
                  backgroundColor: uri || exporting ? 'transparent' : 'rgba(128,128,128,0.2)',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
              >
                {uri ? (
                  <Image source={{ uri }} style={StyleSheet.absoluteFill} resizeMode="cover" />
                ) : !exporting ? (
                  <Ionicons name="add" size={28} color="rgba(128,128,128,0.9)" />
                ) : null}
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      <View style={styles.actionRow}>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={pickAll}
        >
          <Ionicons name="images-outline" size={18} color={theme.primary} />
          <Text style={{ color: theme.text, fontWeight: '700' }}>{t('collage.pick')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={clearAll}
        >
          <Ionicons name="trash-outline" size={18} color="#E5484D" />
          <Text style={{ color: theme.text, fontWeight: '700' }}>{t('collage.clear')}</Text>
        </TouchableOpacity>
      </View>

      <Section title={t('collage.layout')} theme={theme}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {LAYOUTS.map((l) => (
            <View key={l.id} style={{ marginRight: 8 }}>
              <Chip label={t('collage.' + l.name)} active={l.id === layoutId} onPress={() => setLayoutId(l.id)} theme={theme} />
            </View>
          ))}
        </ScrollView>
      </Section>

      <Section title={t('collage.size')} theme={theme}>
        <View style={styles.row}>
          {RATIOS.map((r) => (
            <Chip key={r.id} label={r.name} active={r.id === ratioId} onPress={() => setRatioId(r.id)} theme={theme} />
          ))}
        </View>
      </Section>

      <Section title={t('collage.spacing')} theme={theme}>
        <View style={styles.row}>
          <TouchableOpacity
            style={[styles.step, { borderColor: theme.border, backgroundColor: theme.surface }]}
            onPress={() => setGap(Math.max(0, gap - 2))}
          >
            <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>−</Text>
          </TouchableOpacity>
          <Text style={{ color: theme.text, fontWeight: '800', width: 36, textAlign: 'center' }}>{gap}</Text>
          <TouchableOpacity
            style={[styles.step, { borderColor: theme.border, backgroundColor: theme.surface }]}
            onPress={() => setGap(Math.min(30, gap + 2))}
          >
            <Text style={{ color: theme.text, fontSize: 20, fontWeight: '800' }}>+</Text>
          </TouchableOpacity>
        </View>
      </Section>

      <Section title={t('collage.corners')} theme={theme}>
        <View style={styles.row}>
          {RADII.map((r) => (
            <Chip key={r.name} label={t('collage.' + r.name)} active={r.value === radius} onPress={() => setRadius(r.value)} theme={theme} />
          ))}
        </View>
      </Section>

      <Section title={t('collage.bg')} theme={theme}>
        <View style={styles.row}>
          {BACKGROUNDS.map((c) => (
            <TouchableOpacity
              key={c}
              onPress={() => setBackground(c)}
              style={[
                styles.colorDot,
                { backgroundColor: c, borderColor: background === c ? theme.primary : theme.border },
              ]}
            />
          ))}
        </View>
      </Section>

      <Section title={t('collage.export')} theme={theme}>
        <View style={styles.row}>
          <Chip label="JPG" active={format === 'jpg'} onPress={() => setFormat('jpg')} theme={theme} />
          <Chip label="PNG" active={format === 'png'} onPress={() => setFormat('png')} theme={theme} />
          <Chip label={t('collage.std')} active={quality === 'standard'} onPress={() => setQuality('standard')} theme={theme} />
          <Chip label={t('collage.high')} active={quality === 'high'} onPress={() => setQuality('high')} theme={theme} />
        </View>
      </Section>

      <TouchableOpacity
        style={[styles.exportButton, { backgroundColor: theme.primary, opacity: exporting ? 0.6 : 1 }]}
        onPress={exportCollage}
        disabled={exporting}
      >
        <Ionicons name="share-outline" size={20} color="#FFFFFF" />
        <Text style={styles.exportText}>{exporting ? t('collage.creating') : t('collage.save')}</Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  canvasWrap: { alignItems: 'center', marginBottom: 16 },
  actionRow: { flexDirection: 'row', gap: 10, marginBottom: 20 },
  actionButton: {
    flex: 1,
    height: 48,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sectionTitle: { fontSize: 11, fontWeight: '800', letterSpacing: 1.5, marginBottom: 9 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, alignItems: 'center' },
  chip: { paddingHorizontal: 14, paddingVertical: 9, borderRadius: 12, borderWidth: 1 },
  step: { width: 44, height: 40, borderRadius: 12, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  colorDot: { width: 34, height: 34, borderRadius: 17, borderWidth: 3 },
  exportButton: {
    height: 56,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 4,
  },
  exportText: { color: '#FFFFFF', fontSize: 15, fontWeight: '800' },
});