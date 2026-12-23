import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ScrollView,
  Image,
  Alert,
  ActivityIndicator,
  StyleSheet,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as ImagePicker from 'expo-image-picker';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { PDFDocument } from 'pdf-lib';
import { useLanguage } from '../services/LanguageContext';

const MAX_PAGES = 30;

// PDF page sizes in points (1 point = 1/72 inch).
const PAGE_SIZES = [
  { id: 'A4', name: 'A4', width: 595, height: 842 },
  { id: 'Letter', name: 'Letter', width: 612, height: 792 },
];

const ORIENTATIONS = ['auto', 'portrait'];

// Every photo is shrunk before it goes into the PDF. This keeps memory low
// and the PDF small. maxSide is the longest edge in pixels.
const QUALITIES = [
  { id: 'small', nameKey: 'pdf.qualitySmall', maxSide: 1000, compress: 0.6 },
  { id: 'balanced', nameKey: 'pdf.qualityBalanced', maxSide: 1400, compress: 0.75 },
  { id: 'high', nameKey: 'pdf.qualityHigh', maxSide: 1800, compress: 0.85 },
];

function errorText(error) {
  if (error && error.message) return error.message;
  return String(error);
}

function safeFileName(raw) {
  const base = (raw || '')
    .replace(/\.pdf$/i, '')
    .replace(/[\\/:*?"<>|]+/g, '')
    .trim()
    .replace(/\s+/g, '_');
  return base || 'Document';
}

function release(obj) {
  try {
    if (obj && typeof obj.release === 'function') obj.release();
  } catch (error) {
    // Nothing to do: releasing is only a memory courtesy.
  }
}

// Rotates and shrinks one photo, then returns it as a base64 JPEG.
// maxWidth/maxHeight make the phone decode a smaller copy of big photos,
// so the full-size picture never sits in memory.
async function prepareImage(page, quality) {
  const context = ImageManipulator.manipulate(page.uri, {
    maxWidth: quality.maxSide,
    maxHeight: quality.maxSide,
  });
  let rendered = null;
  try {
    if (page.rotation) context.rotate(page.rotation);
    rendered = await context.renderAsync();
    const out = await rendered.saveAsync({
      format: SaveFormat.JPEG,
      compress: quality.compress,
      base64: true,
    });
    if (!out.base64) throw new Error('Could not read the processed photo.');
    return out.base64;
  } finally {
    release(rendered);
    release(context);
  }
}

function Chip({ label, active, onPress, theme, disabled }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      style={[
        styles.chip,
        {
          backgroundColor: active ? theme.primary : theme.surface,
          borderColor: active ? theme.primary : theme.border,
        },
      ]}
    >
      <Text style={{ color: active ? '#FFFFFF' : theme.text, fontWeight: '700', fontSize: 13 }}>{label}</Text>
    </TouchableOpacity>
  );
}

function IconButton({ name, onPress, disabled, theme, color }) {
  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      hitSlop={{ top: 4, bottom: 4, left: 2, right: 2 }}
      style={[styles.iconButton, { opacity: disabled ? 0.3 : 1 }]}
    >
      <Ionicons name={name} size={22} color={color || theme.text} />
    </TouchableOpacity>
  );
}

export default function ImageToPdfScreen({ theme }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [pages, setPages] = useState([]);
  const [pageSizeId, setPageSizeId] = useState('A4');
  const [orientationId, setOrientationId] = useState('auto');
  const [qualityId, setQualityId] = useState('balanced');
  const [fileName, setFileName] = useState(() => `Images_${new Date().toISOString().slice(0, 10)}`);
  const [busy, setBusy] = useState(null);
  const [result, setResult] = useState(null);

  const working = busy !== null;

  function addAssets(assets) {
    const room = MAX_PAGES - pages.length;
    const fresh = assets.slice(0, room).map((asset, index) => ({
      id: `${Date.now()}-${index}-${Math.random().toString(36).slice(2, 7)}`,
      uri: asset.uri,
      rotation: 0,
    }));
    if (assets.length > room) {
      Alert.alert(t('pdf.pageLimit'), t('pdf.pageLimitSkipped', { count: MAX_PAGES }));
    }
    setPages((prev) => [...prev, ...fresh]);
    setResult(null);
  }

  async function pickFromGallery() {
    const room = MAX_PAGES - pages.length;
    if (room <= 0) {
      Alert.alert(t('pdf.pageLimit'), t('pdf.pageLimitBody', { count: MAX_PAGES }));
      return;
    }
    try {
      const picked = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ['images'],
        allowsMultipleSelection: true,
        selectionLimit: room,
        quality: 1,
      });
      if (!picked.canceled) addAssets(picked.assets);
    } catch (error) {
      Alert.alert(t('pdf.galleryFailed'), t('pdf.errorBody', { error: errorText(error) }));
    }
  }

  async function takePhoto() {
    if (pages.length >= MAX_PAGES) {
      Alert.alert(t('pdf.pageLimit'), t('pdf.pageLimitBody', { count: MAX_PAGES }));
      return;
    }
    try {
      const permission = await ImagePicker.requestCameraPermissionsAsync();
      if (!permission.granted) {
        Alert.alert(t('pdf.cameraPermission'), t('pdf.cameraPermissionBody'));
        return;
      }
      const shot = await ImagePicker.launchCameraAsync({ mediaTypes: ['images'], quality: 1 });
      if (!shot.canceled) addAssets(shot.assets);
    } catch (error) {
      Alert.alert(t('pdf.cameraFailed'), t('pdf.errorBody', { error: errorText(error) }));
    }
  }

  function movePage(index, direction) {
    const target = index + direction;
    if (target < 0 || target >= pages.length) return;
    setPages((prev) => {
      const next = [...prev];
      [next[index], next[target]] = [next[target], next[index]];
      return next;
    });
    setResult(null);
  }

  function rotatePage(id) {
    setPages((prev) => prev.map((p) => (p.id === id ? { ...p, rotation: (p.rotation + 90) % 360 } : p)));
    setResult(null);
  }

  function removePage(id) {
    setPages((prev) => prev.filter((p) => p.id !== id));
    setResult(null);
  }

  function clearAll() {
    setPages([]);
    setResult(null);
  }

  async function createPdf() {
    if (pages.length === 0 || working) return;
    const size = PAGE_SIZES.find((s) => s.id === pageSizeId);
    const quality = QUALITIES.find((q) => q.id === qualityId);
    const name = safeFileName(fileName);

    setResult(null);
    try {
      const pdf = await PDFDocument.create();
      pdf.setTitle(name);
      pdf.setCreator('SmartTools');
      pdf.setProducer('SmartTools');

      for (let i = 0; i < pages.length; i += 1) {
        setBusy(t('pdf.preparingPage', { current: i + 1, total: pages.length }));
        const base64 = await prepareImage(pages[i], quality);
        const image = await pdf.embedJpg(base64);

        // Auto orientation turns the page sideways for wide photos.
        const wide = orientationId === 'auto' && image.width > image.height;
        const pageWidth = wide ? size.height : size.width;
        const pageHeight = wide ? size.width : size.height;

        // Fit the photo inside the page, centred, without stretching it.
        const scale = Math.min(pageWidth / image.width, pageHeight / image.height);
        const drawWidth = image.width * scale;
        const drawHeight = image.height * scale;

        const pdfPage = pdf.addPage([pageWidth, pageHeight]);
        pdfPage.drawImage(image, {
          x: (pageWidth - drawWidth) / 2,
          y: (pageHeight - drawHeight) / 2,
          width: drawWidth,
          height: drawHeight,
        });
      }

      setBusy(t('pdf.saving'));
      const bytes = await pdf.save({ useObjectStreams: false });

      // Save into the app's own documents folder, with a readable name.
      let destination = new File(Paths.document, `${name}.pdf`);
      if (destination.exists) {
        destination = new File(Paths.document, `${name}_${Date.now()}.pdf`);
      }
      destination.create();
      await destination.write(bytes);

      setResult({
        uri: destination.uri,
        name: destination.name,
        pages: pages.length,
        sizeKb: Math.max(1, Math.round(bytes.length / 1024)),
      });
    } catch (error) {
      Alert.alert(
        t('pdf.createFailed'),
        t('pdf.createFailedBody', { error: errorText(error) })
      );
    } finally {
      setBusy(null);
    }
  }

  async function sharePdf() {
    if (!result) return;
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(t('pdf.shareUnavailable'), t('pdf.shareUnavailableBody'));
        return;
      }
      await Sharing.shareAsync(result.uri, {
        mimeType: 'application/pdf',
        UTI: 'com.adobe.pdf',
        dialogTitle: t('pdf.shareTitle'),
      });
    } catch (error) {
      Alert.alert(t('pdf.shareFailed'), t('pdf.errorBody', { error: errorText(error) }));
    }
  }

  async function openPdf() {
    if (!result) return;
    try {
      const file = new File(result.uri);
      if (await file.canPreview()) {
        await file.preview({ title: result.name });
        return;
      }
    } catch (error) {
      // Fall back to the share menu below.
    }
    await sharePdf();
  }

  return (
    <ScrollView
      style={{ backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 24 }]}
      keyboardShouldPersistTaps="handled"
    >
      <View style={styles.row}>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.primary, borderColor: theme.primary }]}
          onPress={pickFromGallery}
          disabled={working}
        >
          <Ionicons name="images-outline" size={20} color="#FFFFFF" />
          <Text style={styles.addButtonTextOn}>{t('pdf.fromGallery')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.addButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
          onPress={takePhoto}
          disabled={working}
        >
          <Ionicons name="camera-outline" size={20} color={theme.text} />
          <Text style={[styles.addButtonText, { color: theme.text }]}>{t('pdf.takePhoto')}</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.listHeader}>
        <Text style={[styles.sectionTitle, { color: theme.text }]}>
          {t('pdf.pagesCount', { count: pages.length, max: MAX_PAGES })}
        </Text>
        {pages.length > 0 ? (
          <TouchableOpacity onPress={clearAll} disabled={working}>
            <Text style={{ color: theme.primary, fontWeight: '700' }}>{t('pdf.clearAll')}</Text>
          </TouchableOpacity>
        ) : null}
      </View>

      {pages.length === 0 ? (
        <View style={[styles.empty, { borderColor: theme.border, backgroundColor: theme.surface }]}>
          <Ionicons name="document-outline" size={34} color={theme.secondary} />
          <Text style={{ color: theme.text, fontWeight: '700', marginTop: 10 }}>{t('pdf.noPages')}</Text>
          <Text style={{ color: theme.secondary, textAlign: 'center', marginTop: 4 }}>
            {t('pdf.noPagesBody')}
          </Text>
        </View>
      ) : (
        pages.map((page, index) => (
          <View
            key={page.id}
            style={[styles.pageCard, { backgroundColor: theme.surface, borderColor: theme.border }]}
          >
            <View style={[styles.thumbBox, { backgroundColor: theme.background, borderColor: theme.border }]}>
              <Image
                source={{ uri: page.uri }}
                style={[styles.thumb, { transform: [{ rotate: `${page.rotation}deg` }] }]}
                resizeMode="contain"
              />
            </View>
            <View style={styles.pageInfo}>
              <Text style={{ color: theme.text, fontWeight: '700' }}>{t('pdf.pageNumber', { number: index + 1 })}</Text>
              <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 2 }}>
                {page.rotation === 0 ? t('pdf.originalOrientation') : t('pdf.rotated', { degrees: page.rotation })}
              </Text>
            </View>
            <View style={styles.pageActions}>
              <IconButton
                name="chevron-up"
                theme={theme}
                onPress={() => movePage(index, -1)}
                disabled={working || index === 0}
              />
              <IconButton
                name="chevron-down"
                theme={theme}
                onPress={() => movePage(index, 1)}
                disabled={working || index === pages.length - 1}
              />
              <IconButton name="refresh-outline" theme={theme} onPress={() => rotatePage(page.id)} disabled={working} />
              <IconButton
                name="trash-outline"
                theme={theme}
                color="#E5484D"
                onPress={() => removePage(page.id)}
                disabled={working}
              />
            </View>
          </View>
        ))
      )}

      <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border }]}>
        <Text style={[styles.cardLabel, { color: theme.secondary }]}>{t('pdf.fileName')}</Text>
        <TextInput
          style={[styles.input, { borderColor: theme.border, color: theme.text, backgroundColor: theme.background }]}
          value={fileName}
          onChangeText={setFileName}
          editable={!working}
          placeholder={t('pdf.fileNamePlaceholder')}
          placeholderTextColor={theme.secondary}
          autoCapitalize="none"
        />

        <Text style={[styles.cardLabel, { color: theme.secondary, marginTop: 16 }]}>{t('pdf.pageSize')}</Text>
        <View style={styles.chips}>
          {PAGE_SIZES.map((s) => (
            <Chip
              key={s.id}
              label={s.name}
              active={s.id === pageSizeId}
              onPress={() => setPageSizeId(s.id)}
              theme={theme}
              disabled={working}
            />
          ))}
        </View>

        <Text style={[styles.cardLabel, { color: theme.secondary, marginTop: 16 }]}>{t('pdf.orientation')}</Text>
        <View style={styles.chips}>
          {ORIENTATIONS.map((orientation) => (
            <Chip
              key={orientation}
              label={t(`pdf.orientation.${orientation}`)}
              active={orientation === orientationId}
              onPress={() => setOrientationId(orientation)}
              theme={theme}
              disabled={working}
            />
          ))}
        </View>
        <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 10 }}>
          {t('pdf.orientationHint')}
        </Text>

        <Text style={[styles.cardLabel, { color: theme.secondary, marginTop: 16 }]}>{t('pdf.quality')}</Text>
        <View style={styles.chips}>
          {QUALITIES.map((q) => (
            <Chip
              key={q.id}
              label={t(q.nameKey)}
              active={q.id === qualityId}
              onPress={() => setQualityId(q.id)}
              theme={theme}
              disabled={working}
            />
          ))}
        </View>
        <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 10 }}>
          {t('pdf.qualityHint')}
        </Text>
      </View>

      <TouchableOpacity
        style={[
          styles.createButton,
          { backgroundColor: theme.primary, opacity: pages.length === 0 || working ? 0.5 : 1 },
        ]}
        onPress={createPdf}
        disabled={pages.length === 0 || working}
      >
        {working ? <ActivityIndicator color="#FFFFFF" style={{ marginRight: 10 }} /> : null}
        <Text style={styles.createButtonText}>{working ? busy : t('pdf.create')}</Text>
      </TouchableOpacity>

      {result ? (
        <View style={[styles.card, { backgroundColor: theme.surface, borderColor: theme.border, marginTop: 16 }]}>
          <View style={styles.resultHeader}>
            <Ionicons name="checkmark-circle" size={28} color="#13A88A" />
            <View style={{ marginLeft: 10, flex: 1 }}>
              <Text style={{ color: theme.text, fontWeight: '800', fontSize: 16 }}>{t('pdf.ready')}</Text>
              <Text selectable style={{ color: theme.secondary, marginTop: 2 }}>
                {result.name}
              </Text>
              <Text style={{ color: theme.secondary, fontSize: 12, marginTop: 2 }}>
                {t('pdf.resultSummary', { count: result.pages, size: result.sizeKb })}
              </Text>
            </View>
          </View>
          <View style={[styles.row, { marginTop: 14, marginBottom: 0 }]}>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: theme.primary, borderColor: theme.primary }]}
              onPress={sharePdf}
            >
              <Ionicons name="share-outline" size={20} color="#FFFFFF" />
              <Text style={styles.addButtonTextOn}>{t('pdf.share')}</Text>
            </TouchableOpacity>
            <TouchableOpacity
              style={[styles.addButton, { backgroundColor: theme.surface, borderColor: theme.border }]}
              onPress={openPdf}
            >
              <Ionicons name="open-outline" size={20} color={theme.text} />
              <Text style={[styles.addButtonText, { color: theme.text }]}>{t('pdf.open')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  row: { flexDirection: 'row', gap: 12, marginBottom: 18 },
  addButton: {
    flex: 1,
    height: 50,
    borderRadius: 14,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  addButtonText: { fontWeight: '700', fontSize: 15 },
  addButtonTextOn: { fontWeight: '700', fontSize: 15, color: '#FFFFFF' },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 },
  sectionTitle: { fontSize: 16, fontWeight: '800' },
  empty: {
    borderRadius: 18,
    borderWidth: 1,
    borderStyle: 'dashed',
    padding: 28,
    alignItems: 'center',
    marginBottom: 16,
  },
  pageCard: {
    borderRadius: 16,
    borderWidth: 1,
    padding: 10,
    marginBottom: 10,
    flexDirection: 'row',
    alignItems: 'center',
  },
  thumbBox: { width: 64, height: 64, borderRadius: 10, borderWidth: 1, overflow: 'hidden' },
  thumb: { width: 64, height: 64 },
  pageInfo: { flex: 1, marginLeft: 12 },
  pageActions: { flexDirection: 'row', alignItems: 'center' },
  iconButton: { width: 36, height: 40, alignItems: 'center', justifyContent: 'center' },
  card: { borderRadius: 18, borderWidth: 1, padding: 18, marginTop: 6, marginBottom: 16 },
  cardLabel: { fontSize: 12, fontWeight: '700', marginBottom: 8 },
  input: { height: 48, borderRadius: 12, borderWidth: 1, paddingHorizontal: 14, fontSize: 16 },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  chip: { paddingHorizontal: 14, paddingVertical: 10, borderRadius: 12, borderWidth: 1 },
  createButton: {
    height: 54,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 16,
  },
  createButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 16 },
  resultHeader: { flexDirection: 'row', alignItems: 'center' },
});