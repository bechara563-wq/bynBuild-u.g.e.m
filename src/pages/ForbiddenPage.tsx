import { Link } from 'react-router-dom';
import { ShieldAlert, Home } from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { GlassCard } from '../components/glass/GlassPrimitives';
import { GlassIcon3D } from '../components/glass/GlassIcon3D';

export function ForbiddenPage() {
  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 py-16">
        <GlassCard tone="crimson" padding="lg" className="text-center space-y-5">
          <div className="flex justify-center">
            <GlassIcon3D icon={ShieldAlert} tone="crimson" size="xl" floating />
          </div>
          <p className="font-mono-num text-4xl font-bold text-[#B91C1C] dark:text-[#FCA5A5]">403</p>
          <h1 className="font-display font-bold text-2xl">منع الوصول</h1>
          <p className="text-sm text-[#4B6255] dark:text-[#9AB3A4]">
            ليس لديك الصلاحية المطلوبة للوصول إلى هذه الصفحة أو تنفيذ هذا الإجراء.
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white text-sm font-bold shadow-md transition-all"
          >
            <Home className="h-4 w-4 text-[#FACC15]" />
            <span>العودة إلى الصفحة الرئيسية</span>
          </Link>
        </GlassCard>
      </div>
    </PublicLayout>
  );
}
