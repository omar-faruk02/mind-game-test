import { useState } from 'react';
import { Download } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton() {
  const { isEn } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIOSGuide, setShowIOSGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className="w-full min-h-[48px] rounded-2xl bg-[#1F2937] hover:bg-[#273244] border border-[#8B5CF6]/40 text-slate-200 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
      >
        <Download className="w-4 h-4 text-[#8B5CF6]" />
        <span>{isEn ? 'Install app on phone' : 'ফোনে ইনস্টল করো'}</span>
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIOSGuide(true)}
          className="w-full min-h-[48px] rounded-2xl bg-[#1F2937] hover:bg-[#273244] border border-white/[0.08] text-slate-200 font-medium text-sm flex items-center justify-center gap-2 active:scale-[0.98] transition"
        >
          <Download className="w-4 h-4 text-[#8B5CF6]" />
          <span>{isEn ? 'Add to Home Screen (iPhone)' : 'আইফোনে হোম স্ক্রিনে যোগ করো'}</span>
        </button>

        {showIOSGuide && (
          <div
            className="fixed inset-0 z-50 bg-black/70 backdrop-blur-xs flex items-end sm:items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
          >
            <div className="w-full max-w-[400px] bg-[#1F2937] rounded-3xl p-5 border border-white/[0.08] flex flex-col gap-3 animate-pop-in">
              <h3 className="text-lg font-bold text-white">
                {isEn ? 'Add to Home Screen' : 'হোম স্ক্রিনে যোগ করো'}
              </h3>
              <p className="text-sm text-slate-300 leading-relaxed">
                {isEn ? (
                  <>
                    1. Tap the <strong>Share</strong> button at the bottom of Safari.
                    <br />
                    2. Scroll down and pick <strong>Add to Home Screen</strong>.
                  </>
                ) : (
                  <>
                    ১. Safari-এর নিচে <strong>Share</strong> বাটনে ট্যাপ করো।
                    <br />
                    ২. একটু নিচে গিয়ে <strong>Add to Home Screen</strong> বাছো।
                  </>
                )}
              </p>
              <button
                type="button"
                onClick={() => setShowIOSGuide(false)}
                className="w-full min-h-[48px] rounded-xl bg-[#8B5CF6] text-white font-semibold text-sm mt-1"
              >
                {isEn ? 'Got it' : 'বুঝেছি'}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
