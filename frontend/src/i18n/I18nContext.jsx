import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { LANGUAGES, TRANSLATIONS } from './translations';
import { core } from './coreTranslations';
import { languages } from './farmTranslations';

const I18nContext = createContext(null);
const STORAGE_KEY = 'agrivision-language';

export function I18nProvider({ children }) {
  const [language, setLanguage] = useState(() => {
    let saved = null;
    try { saved = window.localStorage?.getItem(STORAGE_KEY); } catch { /* Storage is optional. */ }
    return Object.prototype.hasOwnProperty.call(LANGUAGES, saved) ? saved : 'en';
  });

  useEffect(() => {
    document.documentElement.lang = language === 'tanglish' ? 'en' : language;
  }, [language]);

  const value = useMemo(() => ({
    language,
    locale: language === 'tanglish' ? 'en-IN' : `${language}-IN`,
    languages: LANGUAGES,
    setLanguage: (nextLanguage) => {
      if (!Object.prototype.hasOwnProperty.call(LANGUAGES, nextLanguage)) {
        throw new Error(`Unsupported language: ${nextLanguage}`);
      }
      try { window.localStorage?.setItem(STORAGE_KEY, nextLanguage); } catch { /* Storage is optional. */ }
      setLanguage(nextLanguage);
    },
    t: (key, values = {}) => {
      const template = core[key]?.[languages.indexOf(language)] ?? TRANSLATIONS[language][key] ?? TRANSLATIONS.en[key] ?? key;
      return Object.entries(values).reduce(
        (text, [name, replacement]) => text.replaceAll(`{${name}}`, String(replacement)),
        template,
      );
    },
  }), [language]);

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used within I18nProvider.');
  return context;
}
