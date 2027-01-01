import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../contexts/LanguageContext';

export function OfflineBanner() {
  const { isEn } = useLanguage();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const onOnline = () => setIsOnline(true);
    const onOffline = () => setIsOnline(false);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40 max-w-[380px] w-[calc(100%-2rem)] rounded-2xl bg-[#F59E0B] text-[#111827] px-4 py-2.5 text-xs font-bold flex items-center justify-center gap-2 shadow-lg">
      <WifiOff className="w-4 h-4 shrink-0" />
      <span>
        {isEn
          ? 'Offline mode active — Pass & Play works anytime'
          : 'অফলাইন মোড চালু — পাস অ্যান্ড প্লে এখনই খেলতে পারবে'}
      </span>
    </div>
  );
}
