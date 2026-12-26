import React, { useState } from 'react';
import {
  Alert,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as DocumentPicker from 'expo-document-picker';
import * as Sharing from 'expo-sharing';
import { File, Paths } from 'expo-file-system';
import { useLanguage } from '../services/LanguageContext';
import {
  addPdfPageNumbers,
  extractPdfPages,
  inspectPdf,
  mergePdfs,
  rotatePdfPages,
} from '../services/pdfManager';

const OPERATIONS = ['merge', 'extract', 'rotate', 'number'];

export default function PdfManagerScreen({ theme }) {
  const insets = useSafeAreaInsets();
  const { t } = useLanguage();
  const [files, setFiles] = useState([]);
  const [activeIndex, setActiveIndex] = useState(0);
  const [operation, setOperation] = useState('merge');
  const [range, setRange] = useState('1-1');
  const [rotation, setRotation] = useState(90);
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState(null);

  const addPdfs = async () => {
    try {
      const picked = await DocumentPicker.getDocumentAsync({
        type: 'application/pdf',
        multiple: true,
        copyToCacheDirectory: true,
      });
      if (picked.canceled) return;
      const additions = await Promise.all(picked.assets.map(async (asset) => {
        const info = await inspectPdf(await new File(asset.uri).bytes());
        return { uri: asset.uri, name: asset.name, pageCount: info.pageCount };
      }));
      setFiles((current) => [...current, ...additions]);
      setResult(null);
      if (!files.length && additions.length) setActiveIndex(0);
    } catch (error) {
      Alert.alert(t('pdfManager.pickFailed'), t('pdf.errorBody', { error: error.message || String(error) }));
    }
  };

  const runOperation = async () => {
    if (!files.length || busy) return;
    if (operation === 'merge' && files.length < 2) {
      Alert.alert(t('pdfManager.needTwoTitle'), t('pdfManager.needTwoBody'));
      return;
    }
    const active = files[activeIndex];
    if (!active && operation !== 'merge') return;

    setBusy(true);
    try {
      let bytes;
      let outputName;
      if (operation === 'merge') {
        bytes = await mergePdfs(await Promise.all(files.map((item) => new File(item.uri).bytes())));
        outputName = `Merged-${Date.now()}.pdf`;
      } else {
        const source = await new File(active.uri).bytes();
        if (operation === 'extract') {
          bytes = await extractPdfPages(source, range);
          outputName = `Extracted-${Date.now()}.pdf`;
        } else if (operation === 'rotate') {
          bytes = await rotatePdfPages(source, rotation);
          outputName = `Rotated-${Date.now()}.pdf`;
        } else {
          bytes = await addPdfPageNumbers(source);
          outputName = `Numbered-${Date.now()}.pdf`;
        }
      }

      const output = new File(Paths.document, outputName);
      output.create({ overwrite: true, intermediates: true });
      await output.write(bytes);
      setResult({ uri: output.uri, name: output.name });
    } catch (error) {
      Alert.alert(t('pdfManager.operationFailed'), t('pdf.errorBody', { error: error.message || String(error) }));
    } finally {
      setBusy(false);
    }
  };

  const shareResult = async () => {
    if (!result) return;
    try {
      if (!(await Sharing.isAvailableAsync())) {
        Alert.alert(t('pdf.shareUnavailable'), t('pdf.shareUnavailableBody'));
        return;
      }
      await Sharing.shareAsync(result.uri, { mimeType: 'application/pdf', dialogTitle: t('pdfManager.shareResult') });
    } catch (error) {
      Alert.alert(t('pdf.shareFailed'), t('pdf.errorBody', { error: error.message || String(error) }));
    }
  };

  const openResult = async () => {
    if (!result) return;
    try {
      const output = new File(result.uri);
      if (await output.canPreview()) await output.preview({ title: result.name });
      else await shareResult();
    } catch {
      await shareResult();
    }
  };

  const removeFile = (index) => {
    setFiles((current) => current.filter((_, fileIndex) => fileIndex !== index));
    setActiveIndex((current) => Math.max(0, current > index ? current - 1 : Math.min(current, files.length - 2)));
    setResult(null);
  };

  return (
    <ScrollView
      style={{ flex: 1, backgroundColor: theme.background }}
      contentContainerStyle={[styles.content, { paddingBottom: insets.bottom + 28 }]}
      keyboardShouldPersistTaps="handled"
    >
      <TouchableOpacity style={[styles.pickButton, { backgroundColor: theme.primary }]} onPress={addPdfs} disabled={busy}>
        <Ionicons name="document-attach-outline" size={20} color="#FFFFFF" />
        <Text style={styles.pickText}>{t('pdfManager.addFiles')}</Text>
      </TouchableOpacity>

      {files.length === 0 ? (
        <View style={[styles.empty, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Ionicons name="documents-outline" size={42} color={theme.primary} />
          <Text style={{ color: theme.text, fontSize: 16, fontWeight: '800' }}>{t('pdfManager.emptyTitle')}</Text>
          <Text style={{ color: theme.secondary, textAlign: 'center' }}>{t('pdfManager.emptyBody')}</Text>
        </View>
      ) : (
        <View style={styles.fileList}>
          {files.map((item, index) => (
            <TouchableOpacity
              key={`${item.uri}-${index}`}
              onPress={() => setActiveIndex(index)}
              style={[
                styles.fileRow,
                { backgroundColor: theme.surface, borderColor: index === activeIndex ? theme.primary : theme.border },
              ]}
            >
              <Ionicons name="document-text-outline" size={22} color={theme.primary} />
              <View style={{ flex: 1 }}>
                <Text numberOfLines={1} style={{ color: theme.text, fontWeight: '700' }}>{item.name}</Text>
                <Text style={{ color: theme.secondary, fontSize: 12 }}>{t('pdfManager.pageCount', { count: item.pageCount })}</Text>
              </View>
              <TouchableOpacity accessibilityLabel={t('pdfManager.removeFile')} onPress={() => removeFile(index)} hitSlop={8}>
                <Ionicons name="close-circle-outline" size={22} color="#E5484D" />
              </TouchableOpacity>
            </TouchableOpacity>
          ))}
        </View>
      )}

      <Text style={[styles.section, { color: theme.text }]}>{t('pdfManager.operation')}</Text>
      <View style={styles.operationGrid}>
        {OPERATIONS.map((item) => {
          const selected = operation === item;
          return (
            <TouchableOpacity
              key={item}
              onPress={() => setOperation(item)}
              style={[
                styles.operation,
                { backgroundColor: selected ? theme.primary : theme.surface, borderColor: selected ? theme.primary : theme.border },
              ]}
            >
              <Text style={{ color: selected ? '#FFFFFF' : theme.text, fontWeight: '700', textAlign: 'center' }}>
                {t(`pdfManager.op.${item}`)}
              </Text>
            </TouchableOpacity>
          );
        })}
      </View>

      {operation !== 'merge' && files.length > 0 && (
        <View style={[styles.options, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ color: theme.secondary, fontWeight: '700', marginBottom: 8 }}>
            {t('pdfManager.activeFile', { name: files[activeIndex]?.name || '' })}
          </Text>
          {operation === 'extract' && (
            <>
              <Text style={{ color: theme.text, marginBottom: 6 }}>{t('pdfManager.rangeLabel')}</Text>
              <TextInput
                value={range}
                onChangeText={setRange}
                placeholder={t('pdfManager.rangePlaceholder')}
                placeholderTextColor={theme.secondary}
                autoCapitalize="none"
                style={[styles.input, { backgroundColor: theme.background, borderColor: theme.border, color: theme.text }]}
              />
            </>
          )}
          {operation === 'rotate' && (
            <View style={styles.rotationRow}>
              {[90, 180, 270].map((value) => (
                <TouchableOpacity
                  key={value}
                  onPress={() => setRotation(value)}
                  style={[styles.rotation, { borderColor: rotation === value ? theme.primary : theme.border, backgroundColor: rotation === value ? theme.primary : theme.background }]}
                >
                  <Text style={{ color: rotation === value ? '#FFFFFF' : theme.text, fontWeight: '700' }}>{value}°</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
          {operation === 'number' && <Text style={{ color: theme.secondary }}>{t('pdfManager.numbersHint')}</Text>}
          {operation === 'merge' && <Text style={{ color: theme.secondary }}>{t('pdfManager.mergeHint')}</Text>}
        </View>
      )}
      {operation === 'merge' && <Text style={{ color: theme.secondary, marginBottom: 12 }}>{t('pdfManager.mergeHint')}</Text>}

      <TouchableOpacity
        style={[styles.runButton, { backgroundColor: theme.primary, opacity: files.length && !busy ? 1 : 0.5 }]}
        onPress={runOperation}
        disabled={!files.length || busy}
      >
        <Ionicons name="construct-outline" size={19} color="#FFFFFF" />
        <Text style={{ color: '#FFFFFF', fontWeight: '800' }}>{busy ? t('pdfManager.processing') : t('pdfManager.run')}</Text>
      </TouchableOpacity>

      {result && (
        <View style={[styles.result, { backgroundColor: theme.surface, borderColor: theme.border }]}>
          <Text style={{ flex: 1, color: theme.text, fontWeight: '700' }} numberOfLines={1}>{result.name}</Text>
          <TouchableOpacity onPress={openResult} accessibilityLabel={t('pdfManager.openResult')}>
            <Ionicons name="open-outline" size={22} color={theme.primary} />
          </TouchableOpacity>
          <TouchableOpacity onPress={shareResult} accessibilityLabel={t('pdfManager.shareResult')}>
            <Ionicons name="share-outline" size={22} color={theme.primary} />
          </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: 18 },
  pickButton: { height: 52, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8, marginBottom: 16 },
  pickText: { color: '#FFFFFF', fontWeight: '800' },
  empty: { borderWidth: 1, borderRadius: 18, borderStyle: 'dashed', padding: 24, alignItems: 'center', gap: 10, marginBottom: 20 },
  fileList: { marginBottom: 18 },
  fileRow: { borderWidth: 1, borderRadius: 14, padding: 12, marginBottom: 8, flexDirection: 'row', alignItems: 'center', gap: 10 },
  section: { fontSize: 16, fontWeight: '800', marginBottom: 10 },
  operationGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginBottom: 12 },
  operation: { width: '48%', minHeight: 44, borderWidth: 1, borderRadius: 12, alignItems: 'center', justifyContent: 'center', padding: 8 },
  options: { borderWidth: 1, borderRadius: 14, padding: 14, marginBottom: 12 },
  input: { borderWidth: 1, borderRadius: 12, minHeight: 46, paddingHorizontal: 12 },
  rotationRow: { flexDirection: 'row', gap: 8 },
  rotation: { flex: 1, height: 42, borderRadius: 11, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
  runButton: { height: 54, borderRadius: 15, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  result: { borderWidth: 1, borderRadius: 14, marginTop: 16, padding: 14, flexDirection: 'row', alignItems: 'center', gap: 16 },
});
