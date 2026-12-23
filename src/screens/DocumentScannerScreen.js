import React, { useState } from 'react';
import {
  Alert,
  Image,
  PermissionsAndroid,
  Platform,
  ScrollView,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { ImageManipulator, SaveFormat } from 'expo-image-manipulator';
import { useLanguage } from '../services/LanguageContext';

const MAX_WIDTH = 1240;

// Loaded only when needed, so the rest of the app still works in Expo Go
// or in a build that does not include the scanner yet.
const loadScanner = () => {
  try {
    return require('react-native-document-scanner-plugin').default;
  } catch {
    return null;
  }
};

const imageWidth = (uri) =>
  new Promise((resolve, reject) => Image.getSize(uri, (width) => resolve(width), reject));

const pageHtml = async (uri) => {
  const context = ImageManipulator.manipulate(uri);
  if ((await imageWidth(uri)) > MAX_WIDTH) context.resize({ width: MAX_WIDTH });
  const rendered = await context.renderAsync();
  const saved = await rendered.saveAsync({ base64: true, compress: 0.7, format: SaveFormat.JPEG });
  return `<div class="page"><img src="data:image/jpeg;base64,${saved.base64}" /></div>`;
};

export default function DocumentScannerScreen({ theme }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [pages, setPages] = useState([]);
  const [busy, setBusy] = useState(false);

  const scan = async () => {
    const DocumentScanner = loadScanner();
    if (!DocumentScanner || typeof DocumentScanner.scanDocument !== 'function') {
      Alert.alert(
        t('doc.buildNeeded'),
        t('doc.buildNeededBody')
      );
      return;
    }
    try {
      if (Platform.OS === 'android') {
        const result = await PermissionsAndroid.request(PermissionsAndroid.PERMISSIONS.CAMERA);
        if (result !== PermissionsAndroid.RESULTS.GRANTED) {
          Alert.alert(t('doc.permissionNeeded'), t('doc.permissionBody'));
          return;
        }
      }
      const { scannedImages, status } = await DocumentScanner.scanDocument({ maxNumDocuments: 20 });
      if (status === 'success' && scannedImages && scannedImages.length > 0) {
        setPages((old) => [...old, ...scannedImages]);
      }
    } catch (error) {
      Alert.alert(t('doc.scanFailed'), t('doc.errorBody', { error: String((error && error.message) || error) }));
    }
  };

  const remove = (index) => setPages(pages.filter((_, i) => i !== index));

  const moveUp = (index) => {
    const next = [...pages];
    [next[index - 1], next[index]] = [next[index], next[index - 1]];
    setPages(next);
  };

  const clearAll = () =>
    Alert.alert(t('doc.clearTitle'), t('doc.clearBody'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('doc.clear'), style: 'destructive', onPress: () => setPages([]) },
    ]);

  const createPdf = async () => {
    setBusy(true);
    try {
      let body = '';
      for (const uri of pages) body += await pageHtml(uri);
      const html = `<html><head><style>
        @page { margin: 0; }
        body { margin: 0; }
        .page { height: 100vh; display: flex; align-items: center; justify-content: center; page-break-after: always; overflow: hidden; }
        .page:last-child { page-break-after: auto; }
        img { max-width: 100%; max-height: 100%; }
      </style></head><body>${body}</body></html>`;
      const { uri } = await Print.printToFileAsync({ html });
      const target = new File(Paths.document, `Scan-${Date.now()}.pdf`);
      await new File(uri).copy(target);
      await Sharing.shareAsync(target.uri, { mimeType: 'application/pdf' });
    } catch (error) {
      Alert.alert(t('doc.pdfFailed'), t('doc.errorBody', { error: String((error && error.message) || error) }));
    } finally {
      setBusy(false);
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.background }}>
      <ScrollView
        contentContainerStyle={{ padding: 18, paddingBottom: insets.bottom + 110 }}
        showsVerticalScrollIndicator={false}
      >
        {pages.length === 0 ? (
          <View style={styles.empty}>
            <Ionicons name="scan-outline" size={64} color={theme.primary} />
            <Text style={{ color: theme.text, fontSize: 18, fontWeight: '800' }}>{t('doc.emptyTitle')}</Text>
            <Text style={{ color: theme.secondary, textAlign: 'center' }}>
              {t('doc.emptyBody')}
            </Text>
          </View>
        ) : (
          <>
            <Text style={{ color: theme.secondary, fontSize: 12, marginBottom: 12 }}>
              {t('doc.pageCount', { count: pages.length })}
            </Text>
            {pages.map((uri, index) => (
              <View
                key={`${uri}-${index}`}
                style={[styles.row, { backgroundColor: theme.surface, borderColor: theme.border }]}
              >
                <Image source={{ uri }} style={styles.thumb} />
                <Text style={{ flex: 1, color: theme.text, fontWeight: '700' }}>{t('doc.pageNumber', { number: index + 1 })}</Text>
                {index > 0 && (
                  <TouchableOpacity onPress={() => moveUp(index)}>
                    <Text style={[styles.action, { color: theme.primary }]}>{t('doc.up')}</Text>
                  </TouchableOpacity>
                )}
                <TouchableOpacity onPress={() => remove(index)}>
                  <Text style={[styles.action, { color: '#E5484D' }]}>{t('remove')}</Text>
                </TouchableOpacity>
              </View>
            ))}
            <TouchableOpacity onPress={clearAll}>
              <Text style={{ color: theme.secondary, textAlign: 'center', marginTop: 8 }}>{t('doc.clearAll')}</Text>
            </TouchableOpacity>
          </>
        )}
      </ScrollView>

      <View style={[styles.bottomBar, { paddingBottom: insets.bottom + 14 }]}>
        <TouchableOpacity
          style={[
            styles.button,
            pages.length > 0
              ? { backgroundColor: theme.surface, borderColor: theme.border, borderWidth: 1 }
              : { backgroundColor: theme.primary },
          ]}
          onPress={scan}
          disabled={busy}
        >
          <Ionicons name="scan-outline" size={20} color={pages.length > 0 ? theme.primary : '#FFFFFF'} />
          <Text style={{ color: pages.length > 0 ? theme.text : '#FFFFFF', fontWeight: '800' }}>
            {pages.length > 0 ? t('doc.scanMore') : t('doc.startScanning')}
          </Text>
        </TouchableOpacity>
        {pages.length > 0 && (
          <TouchableOpacity
            style={[styles.button, { backgroundColor: theme.primary, opacity: busy ? 0.6 : 1 }]}
            onPress={createPdf}
            disabled={busy}
          >
            <Ionicons name="document-text-outline" size={20} color="#FFFFFF" />
            <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{busy ? t('doc.creating') : t('doc.createPdf')}</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  empty: { alignItems: 'center', paddingTop: 70, gap: 12, paddingHorizontal: 20 },
  row: { flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderRadius: 14, padding: 10, marginBottom: 10 },
  thumb: { width: 56, height: 72, borderRadius: 8, marginRight: 12, backgroundColor: '#00000010' },
  action: { marginLeft: 14, fontWeight: '700' },
  bottomBar: { position: 'absolute', left: 0, right: 0, bottom: 0, flexDirection: 'row', gap: 10, paddingHorizontal: 18, paddingTop: 10 },
  button: { flex: 1, height: 54, borderRadius: 16, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 },
});