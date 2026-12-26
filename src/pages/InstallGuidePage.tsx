import { Link } from 'react-router-dom';
import { ArrowLeft, CheckCircle2 } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import { InstallGuidePlayer } from '../pwa/InstallGuidePlayer';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { usePWA } from '../pwa/PWAContext';
import { UGEM_BRAND } from '../utils/constants';
import { GlassCard } from '../components/glass/GlassPrimitives';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';

export function InstallGuidePage() {
  const { studentToken } = useAuth();
  const { isInstalled } = usePWA();

  const content = (
    <div className="space-y-6">
      <GlassCard tone="gold" className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="flex items-start gap-3.5">
          <SectionGlassIcon section="install" size="lg" />
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-bold text-[#0D4A2E] dark:text-[#34D399]">
              <span>U.G.E.M | FLSH · تطبيق الويب التقدمي (PWA)</span>
            </div>
            <h1 className="font-display font-extrabold text-2xl sm:text-3xl text-[#0F2118] dark:text-[#ECF5EF]">
              كيفية تثبيت التطبيق على جهازك؟
            </h1>
            <p className="text-xs sm:text-sm text-[#4B6255] dark:text-[#9AB3A4] max-w-2xl leading-relaxed">
              ثبّت تطبيق <strong>{UGEM_BRAND.shortName} | FLSH</strong> للوصول السريع من الشاشة الرئيسية بواجهة تطبيق مستقلة على Android وiPhone وiPad والكمبيوتر.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <PWAInstallButton variant="hero" showGuideLink={false} />
          <Link
            to={studentToken ? '/dashboard/student' : '/student/login'}
            className="ugem-glass-surface inline-flex items-center gap-1.5 min-h-[44px] px-4 py-2 rounded-xl text-xs font-bold whitespace-nowrap shrink-0"
          >
            <span>{studentToken ? 'العودة إلى لوحة الطالب' : 'تسجيل دخول الطالب'}</span>
            <ArrowLeft className="h-4 w-4" />
          </Link>
        </div>
      </GlassCard>

      {isInstalled && (
        <GlassCard tone="emerald" padding="sm" className="flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#0D4A2E] dark:text-[#34D399]">
          <CheckCircle2 className="h-5 w-5 shrink-0" />
          <span>التطبيق مثبت ويعمل حالياً بوضع مستقل على جهازك.</span>
        </GlassCard>
      )}

      <GlassCard>
        <InstallGuidePlayer />
      </GlassCard>
    </div>
  );

  if (studentToken) {
    return (
      <DashboardLayout role="student" pageTitle="كيفية تثبيت التطبيق">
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
