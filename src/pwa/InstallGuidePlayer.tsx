import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Download,
  Globe,
  Laptop,
  MoreVertical,
  PlusSquare,
  RotateCcw,
  Share,
  Smartphone,
  Tablet,
} from 'lucide-react';
import type { PlatformKind } from './PWAContext';
import { usePWA } from './PWAContext';
import { UGEM_BRAND } from '../utils/constants';

interface InstallStepItem {
  number: number;
  title: string;
  description: string;
  badge: string;
}

const PLATFORM_TABS: Array<{
  id: PlatformKind;
  label: string;
  sub: string;
  icon: typeof Smartphone;
}> = [
  { id: 'android', label: 'Android', sub: 'متصفح Chrome', icon: Smartphone },
  { id: 'ios', label: 'iPhone و iPad', sub: 'متصفح Safari', icon: Tablet },
  { id: 'desktop', label: 'الكمبيوتر', sub: 'Chrome / Edge', icon: Laptop },
];

const PLATFORM_STEPS: Record<PlatformKind, InstallStepItem[]> = {
  android: [
    {
      number: 1,
      title: 'فتح الموقع باستخدام Chrome',
      description: 'افتح رابط منصة U.G.E.M | FLSH في متصفح Google Chrome على هاتف الأندرويد.',
      badge: 'Chrome Android',
    },
    {
      number: 2,
      title: 'الضغط على تنزيل التطبيق أو قائمة المتصفح',
      description: 'اضغط على زر «تنزيل تطبيق U.G.E.M» الظاهر في الصفحة، أو افتح قائمة الثلاث نقاط (⋮) بالأعلى.',
      badge: 'قائمة Chrome (⋮)',
    },
    {
      number: 3,
      title: 'اختيار تثبيت التطبيق',
      description: 'اختر «تثبيت التطبيق» (Install App) ثم وافق على التثبيت في النافذة المنبثقة.',
      badge: 'تثبيت فوري',
    },
    {
      number: 4,
      title: 'ظهور أيقونة U.G.E.M على الهاتف',
      description: 'تضاف أيقونة التطبيق الرسمية مباشرة إلى شاشتك الرئيسية ويعمل التطبيق بوضع مستقل كامل.',
      badge: 'جاهز للاستخدام',
    },
  ],
  ios: [
    {
      number: 1,
      title: 'فتح الموقع باستخدام Safari',
      description: 'تأكد من فتح رابط منصة U.G.E.M | FLSH عبر متصفح Safari الرسمي على iPhone أو iPad.',
      badge: 'Safari iOS',
    },
    {
      number: 2,
      title: 'الضغط على زر المشاركة',
      description: 'اضغط على أيقونة المشاركة (المربع الذي يخرج منه سهم للأعلى) في شريط أدوات Safari.',
      badge: 'زر المشاركة',
    },
    {
      number: 3,
      title: 'اختيار إضافة إلى الشاشة الرئيسية',
      description: 'اسحب القائمة للأسفل واضغط على «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).',
      badge: 'Add to Home Screen',
    },
    {
      number: 4,
      title: 'تأكيد الإضافة',
      description: 'اضغط «إضافة» (Add) بالأعلى لتظهر أيقونة U.G.E.M FLSH على شاشة جهازك وتُفتح كتطبيق مستقل.',
      badge: 'تمت الإضافة',
    },
  ],
  desktop: [
    {
      number: 1,
      title: 'فتح الموقع باستخدام متصفح يدعم PWA',
      description: 'افتح منصة U.G.E.M | FLSH في متصفح Google Chrome أو Microsoft Edge على الحاسوب.',
      badge: 'Chrome / Edge',
    },
    {
      number: 2,
      title: 'الضغط على رمز التثبيت في شريط العنوان',
      description: 'اضغط على أيقونة التثبيت (+) يمين شريط العنوان أو على زر «تنزيل تطبيق U.G.E.M» داخل الموقع.',
      badge: 'شريط العنوان',
    },
    {
      number: 3,
      title: 'تأكيد تثبيت التطبيق',
      description: 'اضغط «تثبيت» (Install) ليُفتح التطبيق في نافذة مستقلة مع اختصار سريع على سطح المكتب.',
      badge: 'تطبيق سطح المكتب',
    },
  ],
};

function InstallIllustration({
  platform,
  stepIndex,
}: {
  platform: PlatformKind;
  stepIndex: number;
}) {
  const isFinalStep =
    (platform === 'desktop' && stepIndex === 2) ||
    (platform !== 'desktop' && stepIndex === 3);

  return (
    <div className="relative h-64 sm:h-72 rounded-2xl ugem-glass-surface flex items-center justify-center p-4 overflow-hidden">
      <div
        className={`relative rounded-2xl border-2 border-[#0D4A2E] dark:border-[#34D399]/70 bg-white/95 dark:bg-[#0D1E16]/95 overflow-hidden ${
          platform === 'desktop' ? 'w-full max-w-sm h-52' : 'w-48 sm:w-52 h-56'
        }`}
      >
        <div className="bg-[#0D4A2E] text-white px-3 py-2 flex items-center justify-between text-[10px] font-bold">
          <span className="truncate">U.G.E.M | FLSH</span>
          {platform === 'android' && stepIndex === 1 && (
            <span className="rounded-full bg-[#FACC15] text-[#0D4A2E] p-0.5">
              <MoreVertical className="h-3.5 w-3.5" />
            </span>
          )}
          {platform === 'desktop' && stepIndex === 1 && (
            <span className="inline-flex items-center gap-1 rounded-md bg-[#FACC15] text-[#0D4A2E] px-1.5 py-0.5">
              <Download className="h-3 w-3" />
              <span>تثبيت</span>
            </span>
          )}
        </div>

        <div className="p-3.5 flex flex-col items-center justify-center h-[calc(100%-34px)] text-center space-y-2.5">
          {stepIndex === 0 && (
            <>
              <div className="w-full rounded-lg border border-[#E2DDD0] dark:border-[#23382D] bg-[#FAF8F2] dark:bg-[#0B1310] px-2.5 py-1.5 flex items-center gap-1.5 text-[10px] font-mono-num" dir="ltr">
                <Globe className="h-3.5 w-3.5 text-[#15803D] shrink-0" />
                <span className="truncate">ugem-flsh.app</span>
              </div>
              <img
                src={UGEM_BRAND.officialLogoPath}
                alt="U.G.E.M Logo"
                className="h-16 w-16 rounded-full border border-[#EAB308] bg-white p-1 object-contain"
              />
              <p className="text-[11px] font-bold text-[#0D4A2E] dark:text-[#34D399]">
                {platform === 'ios' ? 'مفتوح في متصفح Safari' : 'مفتوح في المتصفح'}
              </p>
            </>
          )}

          {platform === 'android' && stepIndex === 1 && (
            <>
              <div className="w-full rounded-xl bg-[#0D4A2E] text-white px-3 py-2 flex items-center justify-center gap-1.5 text-[11px] font-bold">
                <Download className="h-3.5 w-3.5 text-[#FACC15]" />
                <span>تنزيل تطبيق U.G.E.M</span>
              </div>
              <p className="text-[10px] text-[#526158] dark:text-[#98AB9F]">
                أو اضغط القائمة (⋮) بالأعلى
              </p>
            </>
          )}

          {platform === 'android' && stepIndex === 2 && (
            <div className="w-full rounded-xl border-2 border-[#EAB308] bg-[#FEFCE8] dark:bg-[#1D1A0B] p-2.5 space-y-2">
              <div className="flex items-center gap-2">
                <img
                  src="/pwa-192x192.png"
                  alt="U.G.E.M"
                  className="h-9 w-9 rounded-lg border border-[#EAB308]"
                />
                <div className="text-right">
                  <p className="text-[11px] font-bold text-[#142019] dark:text-[#FEF08A]">
                    U.G.E.M | FLSH
                  </p>
                  <p className="text-[9px] text-[#526158] dark:text-[#98AB9F]">تثبيت التطبيق</p>
                </div>
              </div>
              <div className="rounded-lg bg-[#0D4A2E] text-[#FACC15] py-1 text-[11px] font-extrabold">
                تثبيت (Install)
              </div>
            </div>
          )}

          {platform === 'ios' && stepIndex === 1 && (
            <>
              <p className="text-[11px] font-semibold text-[#526158] dark:text-[#98AB9F]">
                في شريط Safari بالأسفل:
              </p>
              <div className="inline-flex items-center gap-2 rounded-xl border-2 border-[#EAB308] bg-[#FEFCE8] dark:bg-[#1D1A0B] px-4 py-2.5 text-[#0D4A2E] dark:text-[#FACC15] font-bold text-xs">
                <Share className="h-5 w-5" />
                <span>زر المشاركة</span>
              </div>
            </>
          )}

          {platform === 'ios' && stepIndex === 2 && (
            <div className="w-full rounded-xl border-2 border-[#0D4A2E] bg-[#F2FBF6] dark:bg-[#11261B] px-3 py-2.5 flex items-center justify-between text-xs font-bold text-[#0D4A2E] dark:text-[#34D399]">
              <span>إضافة إلى الشاشة الرئيسية</span>
              <PlusSquare className="h-4 w-4 shrink-0" />
            </div>
          )}

          {platform === 'desktop' && stepIndex === 1 && (
            <>
              <div className="w-full rounded-xl border border-[#E2DDD0] dark:border-[#23382D] bg-[#FAF8F2] dark:bg-[#0B1310] p-2.5 flex items-center justify-between text-xs">
                <span className="font-mono-num text-[10px]">https://...</span>
                <span className="rounded-lg bg-[#0D4A2E] text-[#FACC15] px-2 py-1 text-[10px] font-bold flex items-center gap-1">
                  <Download className="h-3 w-3" />
                  تثبيت التطبيق
                </span>
              </div>
              <p className="text-[11px] text-[#526158] dark:text-[#98AB9F]">
                اختر رمز التثبيت في شريط العنوان أو زر التنزيل
              </p>
            </>
          )}

          {isFinalStep && (
            <div className="flex flex-col items-center space-y-2">
              <div className="relative">
                <img
                  src="/pwa-maskable-512x512.png"
                  alt="أيقونة تطبيق U.G.E.M FLSH"
                  className="h-16 w-16 rounded-2xl border-2 border-[#EAB308]"
                />
                <span className="absolute -top-1.5 -right-1.5 h-6 w-6 rounded-full bg-[#15803D] text-white flex items-center justify-center">
                  <CheckCircle2 className="h-4 w-4" />
                </span>
              </div>
              <p className="font-display font-extrabold text-xs text-[#0D4A2E] dark:text-[#FACC15]">
                U.G.E.M | FLSH
              </p>
              <span className="text-[10px] font-semibold text-[#15803D] dark:text-[#34D399]">
                يفتح الآن كتطبيق مستقل بالكامل
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

export function InstallGuidePlayer({
  initialPlatform,
}: {
  initialPlatform?: PlatformKind;
}) {
  const { recommendedPlatform, canNativeInstall, isInstalled, promptInstall } = usePWA();
  const [platform, setPlatform] = useState<PlatformKind>(
    initialPlatform || recommendedPlatform
  );
  const [stepIndex, setStepIndex] = useState(0);

  useEffect(() => {
    if (initialPlatform) {
      setPlatform(initialPlatform);
      setStepIndex(0);
    }
  }, [initialPlatform]);

  const steps = PLATFORM_STEPS[platform];
  const activeStep = steps[stepIndex] || steps[0];

  const handleChangePlatform = (nextPlatform: PlatformKind) => {
    setPlatform(nextPlatform);
    setStepIndex(0);
  };

  return (
    <div dir="rtl" className="space-y-5">
      <div className="grid grid-cols-3 gap-2">
        {PLATFORM_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = platform === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => handleChangePlatform(tab.id)}
              className={`rounded-xl border-2 p-2.5 sm:p-3 text-right cursor-pointer ${
                active
                  ? 'border-[#0D4A2E] bg-[#0D4A2E] text-white dark:border-[#FACC15]'
                  : 'border-[#E2DDD0] dark:border-[#23382D] bg-[#FAF8F2] dark:bg-[#0B1310] hover:border-[#0D4A2E]/45'
              }`}
            >
              <div className="flex items-center gap-2">
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FACC15]' : 'text-[#0D4A2E] dark:text-[#34D399]'}`} />
                <span className="font-display font-bold text-xs sm:text-sm truncate">
                  {tab.label}
                </span>
              </div>
              <p className={`text-[10px] mt-0.5 truncate ${active ? 'text-white/80' : 'text-[#526158] dark:text-[#98AB9F]'}`}>
                {tab.sub}
              </p>
            </button>
          );
        })}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-6">
          <InstallIllustration platform={platform} stepIndex={stepIndex} />
        </div>

        <div className="md:col-span-6 space-y-4">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-bold">
              <span className="inline-flex h-6 px-2.5 items-center justify-center rounded-lg bg-[#EAB308] text-[#0D4A2E] font-mono-num">
                خطوة {activeStep.number} / {steps.length}
              </span>
              <span className="text-[#526158] dark:text-[#98AB9F]">{activeStep.badge}</span>
            </div>
            <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#142019] dark:text-[#ECF2EE]">
              {activeStep.title}
            </h3>
            <p className="text-xs sm:text-sm text-[#526158] dark:text-[#98AB9F] leading-relaxed">
              {activeStep.description}
            </p>
          </div>

          <ol className="space-y-1.5">
            {steps.map((step, idx) => (
              <li key={step.number}>
                <button
                  type="button"
                  onClick={() => setStepIndex(idx)}
                  className={`w-full text-right rounded-xl border px-3 py-2 text-xs flex items-center gap-2.5 cursor-pointer ${
                    idx === stepIndex
                      ? 'border-[#0D4A2E] bg-[#F2FBF6] dark:bg-[#11261B] font-bold text-[#0D4A2E] dark:text-[#34D399]'
                      : 'border-[#E2DDD0] dark:border-[#23382D] bg-white dark:bg-[#111D17] text-[#526158] dark:text-[#98AB9F] hover:border-[#0D4A2E]/40'
                  }`}
                >
                  <span className="h-5 w-5 rounded-full bg-[#0D4A2E]/10 dark:bg-[#34D399]/15 font-mono-num text-[11px] flex items-center justify-center shrink-0">
                    {step.number}
                  </span>
                  <span className="truncate">{step.title}</span>
                </button>
              </li>
            ))}
          </ol>

          <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-[#F0ECE2] dark:border-[#1B2D24]">
            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={stepIndex === 0}
                onClick={() => setStepIndex((prev) => Math.max(0, prev - 1))}
                className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E2DDD0] dark:border-[#23382D] text-xs font-semibold disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <ChevronRight className="h-4 w-4" />
                <span>السابق</span>
              </button>

              <button
                type="button"
                disabled={stepIndex === steps.length - 1}
                onClick={() => setStepIndex((prev) => Math.min(steps.length - 1, prev + 1))}
                className="inline-flex items-center gap-1 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#0D4A2E] hover:bg-[#145C3A] text-white text-xs font-bold disabled:opacity-40 cursor-pointer whitespace-nowrap"
              >
                <span>التالي</span>
                <ChevronLeft className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={() => setStepIndex(0)}
                className="inline-flex items-center gap-1 min-h-[38px] px-3 py-1.5 rounded-xl border border-[#EAB308]/70 bg-[#FEFCE8] dark:bg-[#1D1A0B] text-[#0D4A2E] dark:text-[#FEF08A] text-xs font-bold cursor-pointer whitespace-nowrap"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                <span>إعادة الشرح</span>
              </button>
            </div>

            {canNativeInstall && !isInstalled && (
              <button
                type="button"
                onClick={() => void promptInstall()}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-xl bg-[#EAB308] hover:bg-[#FACC15] text-[#0D4A2E] text-xs font-extrabold cursor-pointer whitespace-nowrap"
              >
                <Download className="h-3.5 w-3.5" />
                <span>تنزيل تطبيق U.G.E.M</span>
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
