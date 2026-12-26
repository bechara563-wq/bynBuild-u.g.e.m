import { useEffect, useState } from 'react';
import { Download, CheckCircle2 } from 'lucide-react';
import { usePWA } from '../pwa/PWAContext';
import { UGEM_BRAND } from '../utils/constants';

const SPLASH_SESSION_KEY = 'ugem_pwa_splash_shown_v1';

interface WelcomeSplashScreenProps {
  onFinish?: () => void;
  durationMs?: number;
}

export function WelcomeSplashScreen({
  onFinish,
  durationMs = 600,
}: WelcomeSplashScreenProps) {
  const { canNativeInstall, isInstalled, isIOS, promptInstall, openInstallGuide } = usePWA();

  const [visible, setVisible] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    try {
      return window.sessionStorage.getItem(SPLASH_SESSION_KEY) !== '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    if (!visible) return;
    try {
      window.sessionStorage.setItem(SPLASH_SESSION_KEY, '1');
    } catch {
      // Ignore storage failures cleanly
    }

    const timer = window.setTimeout(() => {
      setVisible(false);
      onFinish?.();
    }, durationMs);
    return () => window.clearTimeout(timer);
  }, [visible, durationMs, onFinish]);

  if (!visible) return null;

  const handleDismissNow = () => {
    setVisible(false);
    onFinish?.();
  };

  return (
    <div
      dir="rtl"
      className="ugem-canvas-bg fixed inset-0 z-50 flex flex-col items-center justify-center text-[#0F2118] dark:text-[#ECF5EF] px-6"
    >
      <div className="fixed top-0 inset-x-0 grid grid-cols-12 h-1" aria-hidden="true">
        <div className="col-span-3 bg-[#DC2626]" />
        <div className="col-span-5 bg-[#EAB308]" />
        <div className="col-span-4 bg-[#0D4A2E]" />
      </div>

      <div className="ugem-glass-panel rounded-2xl p-8 sm:p-10 flex flex-col items-center text-center max-w-md w-full space-y-5">
        <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl bg-white p-2 border border-[#C9971C]/60 flex items-center justify-center">
          <img
            src={UGEM_BRAND.officialLogoPath}
            alt="شعار U.G.E.M الرسمي"
            className="h-full w-full rounded-xl object-contain"
          />
        </div>

        <div className="space-y-1.5">
          <p className="font-display font-extrabold text-2xl sm:text-3xl tracking-tight text-[#0D4A2E] dark:text-[#FACC15]">
            U.G.E.M | FLSH
          </p>
          <h1 className="font-display font-bold text-lg sm:text-xl text-[#0F2118] dark:text-[#ECF5EF]">
            الاتحاد العام للطلاب الموريتانيين
          </h1>
          <p className="text-sm font-semibold text-[#8A6104] dark:text-[#FEF08A]">
            قسم كلية الآداب والعلوم الإنسانية
          </p>
        </div>

        <div className="pt-1 flex flex-wrap items-center justify-center gap-2.5">
          {isInstalled ? (
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D4A2E] dark:text-[#34D399]">
              <CheckCircle2 className="h-4 w-4" />
              <span>تطبيق U.G.E.M | FLSH مثبت ويعمل بوضع مستقل</span>
            </span>
          ) : canNativeInstall ? (
            <button
              type="button"
              onClick={() => void promptInstall()}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0D4A2E] text-white px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 text-[#FACC15]" />
              <span>تنزيل تطبيق U.G.E.M</span>
            </button>
          ) : isIOS ? (
            <button
              type="button"
              onClick={() => {
                handleDismissNow();
                openInstallGuide('ios');
              }}
              className="inline-flex items-center gap-2 rounded-xl bg-[#0D4A2E] text-white px-4 py-2 text-xs font-bold cursor-pointer whitespace-nowrap shrink-0"
            >
              <Download className="h-4 w-4 text-[#FACC15]" />
              <span>تنزيل تطبيق U.G.E.M</span>
            </button>
          ) : null}

          <button
            type="button"
            onClick={handleDismissNow}
            className="ugem-glass-surface rounded-xl text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF] px-3.5 py-2 cursor-pointer"
          >
            متابعة للدخول
          </button>
        </div>
      </div>
    </div>
  );
}

export default WelcomeSplashScreen;
