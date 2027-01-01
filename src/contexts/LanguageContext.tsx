import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';
import { toBnNum } from '../utils/bangla';

export type Language = 'bn' | 'en';

const STORAGE_KEY = 'mindtrap_lang';

interface LanguageContextValue {
  lang: Language;
  isEn: boolean;
  setLang: (next: Language) => void;
  toggleLang: () => void;
  fmtNum: (value: number | string) => string;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'bn',
  isEn: false,
  setLang: () => {},
  toggleLang: () => {},
  fmtNum: (v) => toBnNum(v),
});

function loadSavedLanguage(): Language {
  if (typeof window === 'undefined') return 'bn';
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    return saved === 'en' ? 'en' : 'bn';
  } catch {
    return 'bn';
  }
}

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<Language>(loadSavedLanguage);

  useEffect(() => {
    try {
      window.localStorage.setItem(STORAGE_KEY, lang);
    } catch {
      // ignore storage quota / privacy mode errors
    }
    if (typeof document !== 'undefined') {
      document.documentElement.lang = lang;
    }
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
  }, []);

  const toggleLang = useCallback(() => {
    setLangState((prev) => (prev === 'bn' ? 'en' : 'bn'));
  }, []);

  const fmtNum = useCallback(
    (value: number | string) => (lang === 'en' ? String(value) : toBnNum(value)),
    [lang]
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      isEn: lang === 'en',
      setLang,
      toggleLang,
      fmtNum,
    }),
    [fmtNum, lang, setLang, toggleLang]
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage(): LanguageContextValue {
  return useContext(LanguageContext);
}
