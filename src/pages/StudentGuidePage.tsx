import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, RotateCcw, ShieldCheck, UserPlus } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { StudentTutorialPlayer } from '../tutorial/StudentTutorialPlayer';
import { TUTORIAL_SCENES } from '../tutorial/tutorialData';
import { resetTutorialProgress, saveTutorialProgress } from '../tutorial/tutorialStorage';
import { UGEM_BRAND } from '../utils/constants';
import { GlassCard } from '../components/glass/GlassPrimitives';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';

export function StudentGuidePage() {
  const navigate = useNavigate();
  const { studentToken } = useAuth();
  const [playerInstanceKey, setPlayerInstanceKey] = useState(0);

  const handleStartSystem = () => {
    saveTutorialProgress({ completed: true });
    navigate(studentToken ? '/dashboard/student' : '/student/login');
  };

  const handleSkipToSystem = () => {
    saveTutorialProgress({ skipped: true });
    navigate(studentToken ? '/dashboard/student' : '/student/login');
  };

  const handleReplayFull = () => {
    resetTutorialProgress();
    setPlayerInstanceKey((k) => k + 1);
  };

  const content = (
    <div className="space-y-6">
      {/* Header Banner */}
      <GlassCard tone="gold" className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <SectionGlassIcon section="guide" size="lg" />
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0D4A2E] dark:text-[#34D399]">
              <span>{UGEM_BRAND.fullNameAr} · دليل الطالب التفاعلي</span>
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#0F2118] dark:text-[#ECF5EF]">
              كيف تستخدم نظام المداومات {UGEM_BRAND.shortName}؟
            </h1>
            <p className="text-xs sm:text-sm text-[#4B6255] dark:text-[#9AB3A4] max-w-2xl leading-relaxed">
              شرح متحرك وتفاعلي بالصوت والنص العربي يوضح لك خطوة بخطوة كيفية فتح الموقع، تسجيل الدخول برقم الهاتف الموريتاني، التعرف على لوحة الطالب، وإضافة ومتابعة مداوماتك.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handleReplayFull}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-4 py-2 rounded-xl border border-amber-400/60 bg-amber-400/15 hover:bg-amber-400/25 text-xs font-bold text-[#0D4A2E] dark:text-[#FEF08A] transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-4 w-4" />
            <span>إعادة الشرح الكامل</span>
          </button>

          <button
            type="button"
            onClick={handleStartSystem}
            className="inline-flex items-center gap-1.5 min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white text-xs font-bold shadow-md transition-all cursor-pointer whitespace-nowrap shrink-0"
          >
            <ShieldCheck className="h-4 w-4 text-[#FACC15]" />
            <span>{studentToken ? 'الانتقال إلى لوحة الطالب' : 'ابدأ استخدام النظام'}</span>
            <ArrowLeft className="h-4 w-4" />
          </button>
        </div>
      </GlassCard>

      {/* Main Animated Player */}
      <StudentTutorialPlayer
        key={playerInstanceKey}
        autoPlay
        onSkip={handleSkipToSystem}
        onStartSystem={handleStartSystem}
      />

      {/* Quick Chapter Summary Grid */}
      <GlassCard className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-emerald-950/10 dark:border-white/10">
          <h2 className="font-display font-bold text-base sm:text-lg text-[#0F2118] dark:text-[#ECF5EF]">
            محتويات الدليل المتحرك (7 مشاهد تعليمية)
          </h2>
          {!studentToken && (
            <Link
              to="/student/register"
              className="inline-flex items-center gap-1.5 text-xs font-bold text-[#0D4A2E] dark:text-[#34D399] hover:underline"
            >
              <UserPlus className="h-3.5 w-3.5" />
              <span>طالب جديد؟ أنشئ حسابك الآن</span>
            </Link>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          {TUTORIAL_SCENES.map((scene) => (
            <div
              key={scene.id}
              className="ugem-glass-surface rounded-2xl p-3.5 space-y-1.5"
            >
              <div className="flex items-center gap-2">
                <span className="inline-flex h-6 w-6 items-center justify-center rounded-lg bg-[#0D4A2E] text-[11px] font-mono-num font-bold text-[#FACC15] shrink-0">
                  {scene.id}
                </span>
                <h3 className="font-display font-bold text-xs sm:text-sm text-[#0F2118] dark:text-[#ECF5EF]">
                  {scene.chapterLabel}
                </h3>
              </div>
              <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed">
                {scene.subtitle}
              </p>
            </div>
          ))}
        </div>
      </GlassCard>
    </div>
  );

  if (studentToken) {
    return (
      <DashboardLayout role="student" pageTitle="دليل الطالب التفاعلي">
        {content}
      </DashboardLayout>
    );
  }

  return (
    <PublicLayout>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10">
        {content}
      </div>
    </PublicLayout>
  );
}
