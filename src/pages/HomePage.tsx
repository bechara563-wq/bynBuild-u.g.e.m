import { Suspense, lazy, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  CalendarCheck,
  Crown,
  HeartHandshake,
  Lock,
  PlayCircle,
  Presentation,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { AssetNotice } from '../components/AssetNotice';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { useAuth } from '../contexts/AuthContext';
import { PublicLayout } from '../layouts/PublicLayout';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { UGEM_BRAND } from '../utils/constants';

const StudentTutorialModal = lazy(() =>
  import('../tutorial/StudentTutorialModal').then((m) => ({ default: m.StudentTutorialModal }))
);

interface PublicAnnouncement {
  id: number;
  title: string;
  content: string;
  publishedAt: string;
  authorName: string | null;
}

export function HomePage() {
  const navigate = useNavigate();
  const { studentToken } = useAuth();
  const [heroImgFailed, setHeroImgFailed] = useState(false);
  const [announcements, setAnnouncements] = useState<PublicAnnouncement[]>([]);
  const [tutorialOpen, setTutorialOpen] = useState(false);

  useEffect(() => {
    let active = true;
    fetch('/api/announcements')
      .then((res) => (res.ok ? res.json() : { announcements: [] }))
      .then((json) => {
        if (active && Array.isArray(json.announcements)) {
          setAnnouncements(json.announcements.slice(0, 3));
        }
      })
      .catch(() => {
        // Silent fallback if no announcements
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 rounded-2xl bg-[#FEFCE8] dark:bg-[#1A180C]">
        <AssetNotice />

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <div className="lg:col-span-7 flex flex-col justify-center space-y-6 py-2">
            <div className="space-y-4 rounded-2xl bg-[#FEF9C3]/75 dark:bg-[#24200E]/80 border border-[#EAB308]/25 dark:border-[#C9971C]/25 p-5 sm:p-6">
              <p className="inline-flex items-center gap-2 text-sm font-semibold text-[#0D4A2E] dark:text-[#34D399]">
                <span
                  aria-hidden="true"
                  className="inline-block h-1 w-6 rounded-full bg-[#C9971C] dark:bg-[#FACC15]"
                />
                <span className="ugem-glass-surface inline-flex items-center px-4 py-1.5 rounded-xl font-display font-extrabold text-base sm:text-lg text-[#0D4A2E] dark:text-[#6EE7B7]">
                  الاتحاد العام للطلاب الموريتانيين
                </span>
              </p>
              <h1
                className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl leading-tight text-[#B4820C] dark:text-[#FACC15]"
                style={{ textWrap: 'balance' }}
              >
                النظام الإلكتروني المتكامل لإدارة المداومة والحضور
              </h1>
              <p className="text-base sm:text-lg text-[#42594D] dark:text-[#9EB6A8] leading-relaxed max-w-2xl">
                منصة موحدة لتنظيم جداول المداومة الأسبوعية والشهرية، وتأكيد حضور الطلبة المكلفين، ومتابعة الأعذار وطلبات التبديل، وإصدار البطاقات الرقمية والتقارير الرسمية.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3 pt-1">
              <Link
                to="/student/register"
                className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0D4A2E] hover:bg-[#145C3A] dark:bg-[#16653E] dark:hover:bg-[#1F7A4C] text-white font-semibold text-sm whitespace-nowrap shrink-0"
              >
                <UserPlus className="h-4 w-4 text-[#FACC15]" />
                <span>إنشاء حساب طالب جديد</span>
              </Link>

              <Link
                to="/student/login"
                className="ugem-glass-surface inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl hover:border-[#0D4A2E]/35 text-[#0F2118] dark:text-[#ECF5EF] font-semibold text-sm whitespace-nowrap shrink-0"
              >
                <span>تسجيل دخول الطالب</span>
                <ArrowLeft className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
              </Link>

              <Link
                to="/admin/login"
                className="inline-flex items-center justify-center gap-2.5 min-h-[46px] px-5 py-2.5 rounded-xl bg-[#EAB308] hover:bg-[#CA8A04] text-[#0B2E1C] border border-[#B4820C]/50 font-bold text-sm whitespace-nowrap shrink-0"
              >
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-full bg-[#0D4A2E] text-[#FACC15]">
                  <Crown className="h-3.5 w-3.5" />
                </span>
                <span>دخول الرئيس والمسؤولين</span>
                <Lock className="h-3.5 w-3.5 opacity-80" />
              </Link>

              <button
                type="button"
                onClick={() => setTutorialOpen(true)}
                className="ugem-glass-surface inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl border-[#C9971C]/45 text-[#0D4A2E] dark:text-[#FACC15] font-bold text-sm cursor-pointer whitespace-nowrap shrink-0"
              >
                <PlayCircle className="h-5 w-5 text-[#C9971C] dark:text-[#FACC15]" />
                <span>كيف أستخدم النظام؟</span>
              </button>

              <Link
                to="/presentation"
                className="ugem-glass-surface inline-flex items-center justify-center gap-2 min-h-[46px] px-5 py-2.5 rounded-xl border-[#0D4A2E]/30 dark:border-[#FACC15]/35 text-[#0D4A2E] dark:text-[#FEF08A] font-bold text-sm whitespace-nowrap shrink-0"
              >
                <Presentation className="h-4 w-4 text-[#0D4A2E] dark:text-[#FACC15]" />
                <span>عرض تقديمي</span>
              </Link>
            </div>

            <div className="pt-4 border-t border-[#D8E2DC] dark:border-[#21372C] flex flex-wrap items-center gap-x-4 gap-y-2.5 text-xs text-[#42594D] dark:text-[#9EB6A8]">
              <PWAInstallButton variant="compact" />
              <Link
                to="/guide"
                className="font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline"
              >
                دليل الطالب المتحرك
              </Link>
              <span aria-hidden="true">·</span>
              <Link
                to="/student/register"
                className="font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline"
              >
                تفعيل فوري لحسابات الطلبة
              </Link>
              <span aria-hidden="true">·</span>
              <Link
                to="/admin/login"
                className="font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline"
              >
                إدارة الصلاحيات والمسؤولين
              </Link>
            </div>
          </div>

          <div className="lg:col-span-5 rounded-2xl ugem-glass-panel overflow-hidden flex flex-col justify-between">
            {!heroImgFailed ? (
              <div className="flex flex-col flex-1">
                <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A3A24] border-b border-white/40 dark:border-white/15">
                  <img
                    src={UGEM_BRAND.heroImagePath}
                    alt={`طلبة ${UGEM_BRAND.fullNameAr} أمام الحرم الجامعي`}
                    referrerPolicy="no-referrer"
                    decoding="async"
                    fetchPriority="high"
                    onError={() => {
                      console.error(`[U.G.E.M Hero] تعذر تحميل الصورة: ${UGEM_BRAND.heroImagePath}`);
                      setHeroImgFailed(true);
                    }}
                    className="h-full w-full object-cover object-center"
                  />
                </div>
                <div className="flex-1 flex items-center gap-3.5 p-4 sm:p-5 bg-[#FEF9C3]/45 dark:bg-[#0D2318]/65 backdrop-blur-sm border-t border-white/60 dark:border-white/15 shadow-[inset_0_1px_0_rgba(255,255,255,0.65)] dark:shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]">
                  <AnimatedLogo size="md" showHalo={false} />
                  <div className="min-w-0">
                    <p className="font-display font-bold text-lg text-[#0D4A2E] dark:text-[#FACC15]">
                      {UGEM_BRAND.shortName} FLSH
                    </p>
                    <p className="text-xs font-medium text-[#1E3B2B] dark:text-white/95">
                      الاتحاد العام للطلاب الموريتانيين
                    </p>
                    <p className="text-xs font-bold text-[#8A6104] dark:text-[#FEF08A] mt-0.5">
                      قسم كلية الآداب والعلوم الإنسانية
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 min-h-[360px] p-8 flex flex-col items-center justify-center text-center bg-[#0D4A2E] text-white">
                <AnimatedLogo size="xl" showHalo={false} />
                <div className="mt-6 space-y-2 max-w-sm">
                  <h2 className="font-display font-bold text-xl">{UGEM_BRAND.fullNameAr}</h2>
                  <p className="text-sm text-white/85 leading-relaxed">
                    بوابة تنظيم المداومة والالتزام الطلابي — الشعار الرسمي المعتمد في النظام.
                  </p>
                </div>
              </div>
            )}
          </div>
        </section>

        <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link
            to="/features/instant-registration"
            className="ugem-glass-panel rounded-2xl p-5 space-y-2.5 flex flex-col justify-between hover:bg-[#FEF9C3]/75 dark:hover:bg-[#24200E]/85 hover:border-[#0D4A2E]/40 dark:hover:border-[#34D399]/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4A2E] cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#0D4A2E]/10 dark:bg-[#10B981]/16 border border-[#0D4A2E]/20 dark:border-[#34D399]/25">
                <UserPlus className="h-5 w-5 text-[#0D4A2E] dark:text-[#34D399]" />
              </div>
              <h3 className="font-display font-bold text-base text-[#0F2118] dark:text-[#ECF5EF]">
                تسجيل ذاتي فوري
              </h3>
              <p className="text-xs text-[#42594D] dark:text-[#9EB6A8] leading-relaxed">
                ينشئ الطالب حسابه برقم الهاتف الموريتاني والرقم الجامعي مع تفعيل فوري دون انتظار موافقة.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0D4A2E] dark:text-[#34D399] pt-1">
              <span>اقرأ التفاصيل</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            to="/features/interactive-calendar"
            className="ugem-glass-panel rounded-2xl p-5 space-y-2.5 flex flex-col justify-between hover:bg-[#FEF9C3]/75 dark:hover:bg-[#24200E]/85 hover:border-sky-700/40 dark:hover:border-sky-400/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-700 cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-sky-700/10 dark:bg-sky-400/16 border border-sky-700/20 dark:border-sky-400/25">
                <CalendarCheck className="h-5 w-5 text-sky-800 dark:text-sky-300" />
              </div>
              <h3 className="font-display font-bold text-base text-[#0F2118] dark:text-[#ECF5EF]">
                جداول وتقويم تفاعلي
              </h3>
              <p className="text-xs text-[#42594D] dark:text-[#9EB6A8] leading-relaxed">
                تنظيم المداومات من السبت إلى الجمعة مع منع تعارض الأوقات وتأكيد المداومة من الطالب.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-sky-800 dark:text-sky-300 pt-1">
              <span>اقرأ التفاصيل</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            to="/features/permissions-audit"
            className="ugem-glass-panel rounded-2xl p-5 space-y-2.5 flex flex-col justify-between hover:bg-[#FEF9C3]/75 dark:hover:bg-[#24200E]/85 hover:border-[#C9971C]/50 dark:hover:border-[#FACC15]/50 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#C9971C] cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#EAB308]/14 dark:bg-[#FACC15]/16 border border-[#C9971C]/30 dark:border-[#FACC15]/30">
                <ShieldCheck className="h-5 w-5 text-[#8A6104] dark:text-[#FACC15]" />
              </div>
              <h3 className="font-display font-bold text-base text-[#0F2118] dark:text-[#ECF5EF]">
                صلاحيات وتدقيق
              </h3>
              <p className="text-xs text-[#42594D] dark:text-[#9EB6A8] leading-relaxed">
                فصل صارم بين صلاحيات الرئيس الأعلى والمسؤولين والطلبة مع سجل مركزي للعمليات الإدارية.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-[#8A6104] dark:text-[#FACC15] pt-1">
              <span>اقرأ التفاصيل</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            to="/features/official-identity"
            className="ugem-glass-panel rounded-2xl p-5 space-y-2.5 flex flex-col justify-between hover:bg-[#FEF9C3]/75 dark:hover:bg-[#24200E]/85 hover:border-violet-700/40 dark:hover:border-violet-400/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-violet-700 cursor-pointer"
          >
            <div className="space-y-2.5">
              <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-violet-700/10 dark:bg-violet-400/16 border border-violet-700/20 dark:border-violet-400/25">
                <Lock className="h-5 w-5 text-violet-800 dark:text-violet-300" />
              </div>
              <h3 className="font-display font-bold text-base text-[#0F2118] dark:text-[#ECF5EF]">
                هوية رسمية متجاوبة
              </h3>
              <p className="text-xs text-[#42594D] dark:text-[#9EB6A8] leading-relaxed">
                واجهة عربية RTL كاملة تدعم الوضع الليلي والنهاري وتعمل بسلاسة على الهاتف والحاسوب.
              </p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-bold text-violet-800 dark:text-violet-300 pt-1">
              <span>اقرأ التفاصيل</span>
              <ArrowLeft className="h-3.5 w-3.5" />
            </span>
          </Link>

          <Link
            to="/support-developer"
            className="sm:col-span-2 lg:col-span-4 ugem-glass-panel rounded-2xl border-[#C9971C]/35 dark:border-[#FACC15]/25 p-5 sm:p-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4"
          >
            <div className="flex items-center gap-4 min-w-0">
              <div className="shrink-0 h-14 w-14 rounded-2xl bg-[#0D4A2E] text-white flex items-center justify-center">
                <HeartHandshake className="h-7 w-7 text-[#FACC15]" />
              </div>

              <div className="space-y-1 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-display font-extrabold text-lg sm:text-xl text-[#0D4A2E] dark:text-[#FACC15]">
                    ادعم مطوّر U.G.E.M
                  </h3>
                  <span className="ugem-glass-surface text-[11px] font-bold px-2.5 py-0.5 rounded-lg text-[#8A6104] dark:text-[#FACC15]">
                    تبرع اختياري · بنكيلي / مصرفي / السداد / باينانس
                  </span>
                </div>
                <p className="text-xs sm:text-sm text-[#42594D] dark:text-[#9EB6A8] leading-relaxed">
                  «مساهمتك تساعدني على مواصلة تطوير النظام، وتحسين أدائه، وإضافة ميزات جديدة لخدمة الطلاب».
                </p>
              </div>
            </div>

            <div className="shrink-0 inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0D4A2E] text-white font-bold text-xs sm:text-sm">
              <span>تبرع الآن</span>
              <ArrowLeft className="h-4 w-4 text-[#FACC15]" />
            </div>
          </Link>
        </section>

        {announcements.length > 0 && (
          <section className="space-y-4">
            <div className="flex items-center gap-3">
              <SectionGlassIcon section="announcements" size="sm" />
              <h2 className="font-display font-bold text-xl">أحدث الإعلانات الرسمية</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {announcements.map((item) => (
                <article
                  key={item.id}
                  className="ugem-glass-panel rounded-2xl p-5 space-y-2"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-[#42594D] dark:text-[#9EB6A8]">
                    <span className="font-semibold text-[#0D4A2E] dark:text-[#34D399]">
                      {item.authorName || 'إدارة الاتحاد'}
                    </span>
                    <span className="font-mono-num">
                      {new Date(item.publishedAt).toLocaleDateString('ar-MR')}
                    </span>
                  </div>
                  <h3 className="font-display font-bold text-base text-[#0F2118] dark:text-[#ECF5EF]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#42594D] dark:text-[#9EB6A8] leading-relaxed line-clamp-4">
                    {item.content}
                  </p>
                </article>
              ))}
            </div>
          </section>
        )}
      </div>

      {tutorialOpen && (
        <Suspense fallback={null}>
          <StudentTutorialModal
            open={tutorialOpen}
            onClose={() => setTutorialOpen(false)}
            onStartSystem={() => {
              setTutorialOpen(false);
              navigate(studentToken ? '/dashboard/student' : '/student/login');
            }}
          />
        </Suspense>
      )}
    </PublicLayout>
  );
}
