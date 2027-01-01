import { useLanguage } from '../contexts/LanguageContext';

interface LangToggleProps {
  compact?: boolean;
  onAfterChange?: () => void;
}

export function LangToggle({ compact = false, onAfterChange }: LangToggleProps) {
  const { lang, setLang } = useLanguage();

  const pick = (next: 'bn' | 'en') => {
    if (next === lang) return;
    setLang(next);
    onAfterChange?.();
  };

  return (
    <div
      role="group"
      aria-label={lang === 'en' ? 'Choose language' : 'ভাষা বাছো'}
      className={`inline-flex items-center rounded-xl bg-[#1F2937] border border-white/[0.08] p-0.5 shrink-0 ${
        compact ? 'h-9' : 'h-12 rounded-2xl p-1'
      }`}
    >
      <button
        type="button"
        onClick={() => pick('bn')}
        aria-pressed={lang === 'bn'}
        className={`h-full font-bold transition active:scale-95 flex items-center justify-center whitespace-nowrap ${
          compact ? 'px-2.5 text-[11px] rounded-[9px]' : 'px-3.5 text-xs rounded-xl'
        } ${
          lang === 'bn'
            ? 'bg-[#8B5CF6] text-white shadow-sm'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        বাং
      </button>
      <button
        type="button"
        onClick={() => pick('en')}
        aria-pressed={lang === 'en'}
        className={`h-full font-bold transition active:scale-95 flex items-center justify-center whitespace-nowrap ${
          compact ? 'px-2.5 text-[11px] rounded-[9px]' : 'px-3.5 text-xs rounded-xl'
        } ${
          lang === 'en'
            ? 'bg-[#8B5CF6] text-white shadow-sm'
            : 'text-slate-400 hover:text-slate-200'
        }`}
      >
        EN
      </button>
    </div>
  );
}
