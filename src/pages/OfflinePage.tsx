import { useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowRight, RefreshCw, ShieldAlert, Wifi, WifiOff } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { usePWA } from '../pwa/PWAContext';
import { UGEM_BRAND } from '../utils/constants';
import { GlassCard } from '../components/glass/GlassPrimitives';

export function OfflinePage() {
  const navigate = useNavigate();
  const { isOnline } = usePWA();

  useEffect(() => {
    if (isOnline) {
      const timer = window.setTimeout(() => {
        navigate('/', { replace: true });
      }, 1500);
      return () => window.clearTimeout(timer);
    }
  }, [isOnline, navigate]);

  return (
    <PublicLayout>
      <div className="max-w-xl mx-auto px-4 py-12 sm:py-16">
        <GlassCard tone="gold" padding="lg" className="text-center space-y-5">
          <div className="mx-auto h-20 w-20 rounded-2xl bg-white/95 p-1.5 border border-[#EAB308] flex items-center justify-center">
            <img
              src={UGEM_BRAND.officialLogoPath}
              alt="شعار U.G.E.M"
              className="h-full w-full rounded-xl object-contain"
            />
          </div>

          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#B91C1C] dark:text-[#FCA5A5]">
              {isOnline ? (
                <>
                  <Wifi className="h-4 w-4 text-[#15803D]" />
                  <span className="text-[#15803D] dark:text-[#34D399]">عاد الاتصال! جارٍ العودة تلقائياً...</span>
                </>
              ) : (
                <>
                  <WifiOff className="h-4 w-4" />
                  <span>انقطع الاتصال بالإنترنت</span>
                </>
              )}
            </div>
            <h1 className="font-display font-extrabold text-2xl text-[#0F2118] dark:text-[#ECF5EF]">
              وضع عدم الاتصال في U.G.E.M | FLSH
            </h1>
            <p className="text-xs sm:text-sm text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed">
              تعمل واجهة التطبيق الأساسية ودليل الطالب دون إنترنت، بينما تتطلب العمليات الحساسة اتصالا مباشراً بالخادم.
            </p>
          </div>

          <div className="rounded-2xl border border-amber-400/45 bg-amber-400/12 p-4 text-right space-y-1.5 text-xs text-[#714E05] dark:text-[#FEF08A]">
            <p className="font-bold flex items-center gap-1.5">
              <ShieldAlert className="h-4 w-4 shrink-0" />
              <span>ضمان سلامة الجلسات والمداومات</span>
            </p>
            <p className="leading-relaxed">
              لا يتم حفظ كلمات المرور أو البيانات الحساسة في ذاكرة التخزين المؤقت، ولا يُسمح بتسجيل أو اعتماد مداومات جديدة إلا عند اتصال التطبيق بالخادم لضمان دقة المقاعد ومنع التعارض.
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white text-xs font-bold shadow-md cursor-pointer whitespace-nowrap shrink-0"
            >
              <RefreshCw className="h-4 w-4 text-[#FACC15]" />
              <span>إعادة الاتصال الآن</span>
            </button>

            <Link
              to="/install"
              className="ugem-glass-surface inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl text-xs font-bold"
            >
              <ArrowRight className="h-4 w-4" />
              <span>دليل التثبيت</span>
            </Link>
          </div>
        </GlassCard>
      </div>
    </PublicLayout>
  );
}
