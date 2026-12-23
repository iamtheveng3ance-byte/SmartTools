import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import { Alert, I18nManager } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { PACKS } from '../i18n/packs';
import { LANGUAGES } from '../i18n/languages';
import { translate } from '../i18n/translate';

const KEY = 'smarttools-language';
const LanguageContext = createContext(null);

// Only languages that actually have a translation file.
const AVAILABLE = LANGUAGES.filter((l) => PACKS[l.code]);

export function LanguageProvider({ children }) {
  const [lang, setLang] = useState('en');

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        if (saved && PACKS[saved]) setLang(saved);
      })
      .catch((error) => console.log('Language load error:', error));
  }, []);

  const t = useCallback((key, params) => translate(PACKS[lang], PACKS.en, key, params), [lang]);
  // For names that live in data files: shows the translation, or the original text if none exists.
  const tx = useCallback(
    (key, fallback) => (PACKS[lang] && PACKS[lang][key]) || PACKS.en[key] || fallback,
    [lang]
  );

  const setLanguage = async (code) => {
    if (!PACKS[code] || code === lang) return;
    const meta = LANGUAGES.find((l) => l.code === code);
    const rtl = !!(meta && meta.rtl);
    setLang(code);
    try {
      await AsyncStorage.setItem(KEY, code);
    } catch (error) {
      console.log('Language save error:', error);
    }
    // Layout direction only changes after the app is restarted.
    if (rtl !== I18nManager.isRTL) {
      I18nManager.allowRTL(rtl);
      I18nManager.forceRTL(rtl);
      Alert.alert(translate(PACKS[code], PACKS.en, 'restartTitle'), translate(PACKS[code], PACKS.en, 'restartBody'));
    }
  };

  return (
    <LanguageContext.Provider value={{ t, tx, lang, setLanguage, languages: AVAILABLE }}>
      {children}
    </LanguageContext.Provider>
  );
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error('useLanguage must be used inside LanguageProvider');
  return context;
}