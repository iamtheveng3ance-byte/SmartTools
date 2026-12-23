import React, { useState } from 'react';
import { View, Text, TouchableOpacity, Linking, Share, Alert, StyleSheet } from 'react-native';
import { CameraView, useCameraPermissions } from 'expo-camera';
import * as Clipboard from 'expo-clipboard';
import { useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { useLanguage } from '../services/LanguageContext';

const BARCODE_TYPES = [
  'qr',
  'ean13',
  'ean8',
  'upc_a',
  'upc_e',
  'code128',
  'code39',
  'code93',
  'itf14',
  'codabar',
  'pdf417',
  'datamatrix',
  'aztec',
];

const isUrl = (text) => /^https?:\/\//i.test(text.trim());

export default function ScannerScreen({ theme }) {
  const { t } = useLanguage();
  const insets = useSafeAreaInsets();
  const isFocused = useIsFocused();
  const [permission, requestPermission] = useCameraPermissions();
  const [torch, setTorch] = useState(false);
  const [facing, setFacing] = useState('back');
  const [result, setResult] = useState(null);
  const [copied, setCopied] = useState(false);

  if (!permission) {
    return <View style={{ flex: 1, backgroundColor: theme.background }} />;
  }

  if (!permission.granted) {
    return (
      <View style={[styles.center, { backgroundColor: theme.background }]}>
        <Ionicons name="camera-outline" size={56} color={theme.primary} />
        <Text style={[styles.permTitle, { color: theme.text }]}>{t('scan.need')}</Text>
        <Text style={{ color: theme.secondary, textAlign: 'center', marginBottom: 20 }}>
          {t('scan.why')}
        </Text>
        {permission.canAskAgain ? (
          <TouchableOpacity style={[styles.bigButton, { backgroundColor: theme.primary }]} onPress={requestPermission}>
            <Text style={styles.bigButtonText}>{t('scan.allow')}</Text>
          </TouchableOpacity>
        ) : (
          <TouchableOpacity style={[styles.bigButton, { backgroundColor: theme.primary }]} onPress={() => Linking.openSettings()}>
            <Text style={styles.bigButtonText}>{t('scan.settings')}</Text>
          </TouchableOpacity>
        )}
      </View>
    );
  }

  const onScanned = ({ type, data }) => {
    setResult({ type, data });
    setCopied(false);
  };

  const copy = async () => {
    await Clipboard.setStringAsync(result.data);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };

  const share = async () => {
    try {
      await Share.share({ message: result.data });
    } catch (error) {
      console.log('Share error:', error);
    }
  };

  const openLink = async () => {
    try {
      await Linking.openURL(result.data.trim());
    } catch (error) {
      Alert.alert(t('scan.noLink'), t('scan.noLinkMsg'));
    }
  };

  const searchOnline = async () => {
    try {
      await Linking.openURL('https://www.google.com/search?q=' + encodeURIComponent(result.data));
    } catch (error) {
      Alert.alert(t('scan.noBrowser'), t('scan.noSearch'));
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.cameraArea}>
        {isFocused && (
          <CameraView
            style={StyleSheet.absoluteFill}
            facing={facing}
            enableTorch={torch}
            barcodeScannerSettings={{ barcodeTypes: BARCODE_TYPES }}
            onBarcodeScanned={result ? undefined : onScanned}
          />
        )}

        <View style={styles.frameWrap} pointerEvents="none">
          <View style={[styles.frame, { borderColor: result ? '#13A88A' : 'rgba(255,255,255,0.85)' }]} />
        </View>

        <View style={styles.controls}>
          <TouchableOpacity style={styles.control} onPress={() => setTorch(!torch)}>
            <Ionicons name={torch ? 'flash' : 'flash-off'} size={22} color="#FFFFFF" />
          </TouchableOpacity>
          <TouchableOpacity style={styles.control} onPress={() => setFacing(facing === 'back' ? 'front' : 'back')}>
            <Ionicons name="camera-reverse-outline" size={22} color="#FFFFFF" />
          </TouchableOpacity>
        </View>
      </View>

      <View style={[styles.panel, { backgroundColor: theme.surface, paddingBottom: insets.bottom + 16 }]}>
        {result ? (
          <>
            <Text style={{ color: theme.secondary, fontSize: 11, fontWeight: '800', letterSpacing: 1.5 }}>
              {t('scan.scanned', { type: result.type.toUpperCase().replace('_', '-') })}
            </Text>
            <Text selectable style={[styles.value, { color: theme.text }]} numberOfLines={4}>
              {result.data}
            </Text>

            <View style={styles.row}>
              {isUrl(result.data) ? (
                <TouchableOpacity style={[styles.action, { backgroundColor: theme.primary }]} onPress={openLink}>
                  <Ionicons name="open-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.actionTextLight}>{t('scan.openLink')}</Text>
                </TouchableOpacity>
              ) : (
                <TouchableOpacity style={[styles.action, { backgroundColor: theme.primary }]} onPress={searchOnline}>
                  <Ionicons name="search-outline" size={18} color="#FFFFFF" />
                  <Text style={styles.actionTextLight}>{t('scan.search')}</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity style={[styles.action, { borderColor: theme.border, borderWidth: 1 }]} onPress={copy}>
                <Ionicons name="copy-outline" size={18} color={theme.text} />
                <Text style={{ color: theme.text, fontWeight: '700' }}>{copied ? t('scan.copied') : t('scan.copy')}</Text>
              </TouchableOpacity>
              <TouchableOpacity style={[styles.action, { borderColor: theme.border, borderWidth: 1 }]} onPress={share}>
                <Ionicons name="share-outline" size={18} color={theme.text} />
                <Text style={{ color: theme.text, fontWeight: '700' }}>{t('scan.share')}</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity style={[styles.again, { borderColor: theme.border }]} onPress={() => setResult(null)}>
              <Text style={{ color: theme.text, fontWeight: '800' }}>{t('scan.again')}</Text>
            </TouchableOpacity>
          </>
        ) : (
          <Text style={{ color: theme.secondary, textAlign: 'center', lineHeight: 21 }}>
            {t('scan.hint')}
          </Text>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#000000' },
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', padding: 30 },
  permTitle: { fontSize: 20, fontWeight: '800', marginTop: 14, marginBottom: 8 },
  bigButton: { height: 52, borderRadius: 16, paddingHorizontal: 30, alignItems: 'center', justifyContent: 'center' },
  bigButtonText: { color: '#FFFFFF', fontWeight: '800', fontSize: 15 },
  cameraArea: { flex: 1, overflow: 'hidden' },
  frameWrap: { ...StyleSheet.absoluteFillObject, alignItems: 'center', justifyContent: 'center' },
  frame: { width: 250, height: 250, borderWidth: 3, borderRadius: 24 },
  controls: { position: 'absolute', top: 14, right: 14, gap: 10 },
  control: {
    width: 46,
    height: 46,
    borderRadius: 23,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  panel: { borderTopLeftRadius: 24, borderTopRightRadius: 24, padding: 20, minHeight: 120 },
  value: { fontSize: 17, fontWeight: '700', marginTop: 8, marginBottom: 16 },
  row: { flexDirection: 'row', gap: 8, marginBottom: 10 },
  action: {
    flex: 1,
    height: 46,
    borderRadius: 13,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  actionTextLight: { color: '#FFFFFF', fontWeight: '700' },
  again: { height: 46, borderRadius: 13, borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
});