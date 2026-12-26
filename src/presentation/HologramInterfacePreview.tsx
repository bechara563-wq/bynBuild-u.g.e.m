import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Crown,
  FileDown,
  FileText,
  IdCard,
  Mail,
  Megaphone,
  QrCode,
  Search,
  ShieldCheck,
  UserCheck,
  Users,
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import type { HologramNodeId } from './hologramData';

interface HologramInterfacePreviewProps {
  nodeId: HologramNodeId;
  mode: 'compact' | 'expanded';
}

export function HologramInterfacePreview({ nodeId, mode }: HologramInterfacePreviewProps) {
  const isExpanded = mode === 'expanded';

  switch (nodeId) {
    case 'president-dashboard':
      return isExpanded ? (
        <div className="space-y-4">
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {[
              { icon: Users, label: 'الطلبة والمسؤولون', sub: 'إدارة وصلاحيات' },
              { icon: ClipboardCheck, label: 'جدول المداومات', sub: 'تنظيم الفترات' },
              { icon: UserCheck, label: 'سجل الحضور', sub: 'حاضر · غائب · معذور' },
              { icon: Megaphone, label: 'الإعلانات الرسمية', sub: 'نشر ومسودات' },
              { icon: BarChart3, label: 'التقارير و PDF', sub: 'إحصائيات وتصدير' },
              { icon: FileText, label: 'إدارة الصفحات', sub: 'معاينة قبل النشر' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-amber-300/25 bg-white/[0.05] p-3.5 space-y-1.5"
              >
                <item.icon className="h-5 w-5 text-[#FACC15]" />
                <p className="font-display font-bold text-xs sm:text-sm text-white">{item.label}</p>
                <p className="text-[11px] text-emerald-100/75">{item.sub}</p>
              </div>
            ))}
          </div>
          <div className="rounded-2xl border border-emerald-300/20 bg-emerald-500/[0.08] px-4 py-3 flex items-center gap-3 text-xs text-emerald-50/90">
            <Crown className="h-4 w-4 text-[#FACC15] shrink-0" />
            <span>بوابة محصورة برئيس الاتحاد والمسؤولين حسب الصلاحيات المعتمدة.</span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-3 gap-1.5 pt-1">
          {[Users, ClipboardCheck, BarChart3, Megaphone, ShieldCheck, FileText].map((Ico, i) => (
            <div
              key={i}
              className="h-7 rounded-lg border border-amber-300/25 bg-white/[0.05] flex items-center justify-center"
            >
              <Ico className="h-3.5 w-3.5 text-[#FDE047]" />
            </div>
          ))}
        </div>
      );

    case 'student-card':
      return isExpanded ? (
        <div className="rounded-3xl border border-emerald-300/30 bg-[#0A2E1E] p-5 sm:p-6 space-y-5">
          <div className="flex items-center justify-between gap-3 border-b border-white/15 pb-4">
            <div className="flex items-center gap-3">
              <AnimatedLogo size="sm" animated={false} showHalo={false} />
              <div>
                <p className="font-display font-bold text-sm text-[#FDE047]">U.G.E.M FLSH</p>
                <p className="text-[11px] text-emerald-100/80">البطاقة الطلابية الرقمية (نموذج)</p>
              </div>
            </div>
            <IdCard className="h-5 w-5 text-[#34D399]" />
          </div>
          <div className="flex items-center justify-between gap-4">
            <div className="space-y-1.5 text-xs">
              <p className="font-display font-bold text-base text-white">طالب نموذجي</p>
              <p className="text-emerald-100/80">كلية الآداب والعلوم الإنسانية</p>
              <p className="font-mono-num text-[11px] text-amber-200/90">
                الرقم الجامعي: 000000 (للعرض)
              </p>
              <p className="text-[11px] text-emerald-200/80">
                لا تعرض البطاقة العامة رقم الهاتف الشخصي
              </p>
            </div>
            <div className="h-20 w-20 rounded-2xl bg-white p-2 flex items-center justify-center shrink-0">
              <QrCode className="h-14 w-14 text-[#092417]" />
            </div>
          </div>
        </div>
      ) : (
        <div className="flex items-center justify-between gap-2 pt-1">
          <div className="space-y-1">
            <div className="h-2 w-16 rounded-full bg-emerald-200/45" />
            <div className="h-1.5 w-12 rounded-full bg-white/25" />
            <div className="h-1.5 w-14 rounded-full bg-amber-300/40" />
          </div>
          <div className="h-9 w-9 rounded-lg bg-white flex items-center justify-center shrink-0">
            <QrCode className="h-6 w-6 text-[#092417]" />
          </div>
        </div>
      );

    case 'duty-schedule':
      return isExpanded ? (
        <div className="space-y-3">
          {[
            { day: 'السبت', slot: '08:00 - 12:00', status: 'مؤكدة', color: 'text-emerald-300' },
            { day: 'الاثنين', slot: '14:00 - 18:00', status: 'بانتظار التأكيد', color: 'text-amber-300' },
            { day: 'الأربعاء', slot: '08:00 - 12:00', status: 'مؤكدة', color: 'text-emerald-300' },
          ].map((row) => (
            <div
              key={row.day}
              className="rounded-2xl border border-emerald-300/20 bg-white/[0.05] px-4 py-3 flex items-center justify-between gap-3 text-xs sm:text-sm"
            >
              <span className="font-display font-bold text-white">{row.day}</span>
              <span dir="ltr" className="font-mono-num text-emerald-100/80">
                {row.slot}
              </span>
              <span className={`font-semibold ${row.color}`}>{row.status}</span>
            </div>
          ))}
          <div className="rounded-xl border border-emerald-300/25 bg-emerald-500/12 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-100">
            <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0" />
            <span>فحص تلقائي للتعارض الزمني قبل اعتماد أي فترة جديدة.</span>
          </div>
        </div>
      ) : (
        <div className="space-y-1.5 pt-1">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="flex items-center justify-between gap-2 px-2 py-1 rounded-md bg-white/[0.05] border border-emerald-300/15"
            >
              <span className="h-1.5 w-8 rounded-full bg-emerald-300/60" />
              <span className="h-1.5 w-10 rounded-full bg-white/30" />
            </div>
          ))}
        </div>
      );

    case 'calendar':
      return isExpanded ? (
        <div className="space-y-4">
          <div className="grid grid-cols-7 gap-2 text-center">
            {['السبت', 'الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة'].map(
              (day, i) => (
                <div
                  key={day}
                  className={`rounded-xl border py-3 px-1 text-[11px] font-semibold ${
                    i === 0 || i === 2 || i === 4
                      ? 'border-emerald-300/45 bg-emerald-400/20 text-white'
                      : 'border-white/10 bg-white/[0.04] text-white/70'
                  }`}
                >
                  {day}
                </div>
              )
            )}
          </div>
          <div className="flex flex-wrap items-center gap-4 text-xs text-emerald-100/85 pt-2 border-t border-white/10">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="h-4 w-4 text-emerald-300" />
              عرض أسبوعي وشهري تفاعلي
            </span>
            <span className="inline-flex items-center gap-1.5">
              <ArrowLeftRight className="h-4 w-4 text-[#FACC15]" />
              ربط بطلبات التبديل والأعذار
            </span>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1 pt-1">
          {Array.from({ length: 14 }).map((_, i) => (
            <span
              key={i}
              className={`h-3 rounded-[4px] ${
                i === 2 || i === 5 || i === 9 || i === 11
                  ? 'bg-emerald-400/65'
                  : 'bg-white/12'
              }`}
            />
          ))}
        </div>
      );

    case 'attendance-stats':
      return isExpanded ? (
        <div className="space-y-4">
          <div className="h-32 flex items-end justify-between gap-2.5 px-2 pt-3 border-b border-white/20">
            {[58, 82, 66, 92, 74, 86, 70].map((h, i) => (
              <div
                key={i}
                style={{ height: `${h}%` }}
                className="flex-1 rounded-t-xl bg-[#34D399]/80"
              />
            ))}
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-3 text-emerald-50/85">
              <span>حاضر</span>
              <span aria-hidden="true">·</span>
              <span>متأخر</span>
              <span aria-hidden="true">·</span>
              <span>معذور</span>
              <span aria-hidden="true">·</span>
              <span>غائب</span>
            </div>
            <span className="inline-flex items-center gap-1.5 font-bold text-[#092417] bg-[#FACC15] px-3 py-1.5 rounded-xl">
              <FileDown className="h-3.5 w-3.5" />
              تصدير PDF (نموذج)
            </span>
          </div>
        </div>
      ) : (
        <div className="h-10 flex items-end justify-between gap-1 pt-1 px-1">
          {[45, 78, 56, 92, 68, 84].map((h, i) => (
            <span
              key={i}
              style={{ height: `${h}%` }}
              className="flex-1 rounded-t-sm bg-[#34D399]/75"
            />
          ))}
        </div>
      );

    case 'notifications':
      return isExpanded ? (
        <div className="space-y-2.5">
          {[
            { icon: Clock, title: 'تذكير قبل 24 ساعة', sub: 'تنبيه مبكر بموعد المداومة القادمة' },
            { icon: Clock, title: 'تذكير قبل ساعة و15 دقيقة', sub: 'تنبيه مباشر قبل بداية الفترة' },
            { icon: Megaphone, title: 'إعلان رسمي من الاتحاد', sub: 'تحديثات تنظيمية تظهر في الرئيسية ولوحة الطالب' },
            { icon: Mail, title: 'رسالة داخلية جديدة', sub: 'قناة تواصل موثقة مع الإدارة' },
          ].map((item) => (
            <div
              key={item.title}
              className="rounded-2xl border border-white/15 bg-white/[0.05] px-4 py-3 flex items-center gap-3"
            >
              <span className="h-9 w-9 rounded-xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center text-[#FDE047] shrink-0">
                <item.icon className="h-4 w-4" />
              </span>
              <div>
                <p className="text-xs sm:text-sm font-bold text-white">{item.title}</p>
                <p className="text-[11px] text-emerald-100/75">{item.sub}</p>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1.5 pt-1">
          {[Bell, Megaphone, Mail].map((Ico, i) => (
            <div key={i} className="flex items-center gap-2">
              <Ico className="h-3 w-3 text-[#FACC15] shrink-0" />
              <span className="h-1.5 flex-1 rounded-full bg-white/25" />
            </div>
          ))}
        </div>
      );

    case 'students-admin':
    default:
      return isExpanded ? (
        <div className="space-y-3">
          <div className="rounded-xl border border-white/15 bg-black/25 px-3.5 py-2.5 flex items-center gap-2 text-xs text-white/65">
            <Search className="h-4 w-4 text-emerald-300 shrink-0" />
            <span>البحث بالاسم أو الرقم الجامعي أو الهاتف...</span>
          </div>
          {[
            { name: 'سجل طالب (نموذج أ)', meta: 'كلية الآداب · مداومة مؤكدة' },
            { name: 'سجل طالب (نموذج ب)', meta: 'كلية الآداب · بانتظار التأكيد' },
            { name: 'سجل طالب (نموذج ج)', meta: 'كلية الآداب · عذر قيد المراجعة' },
          ].map((row) => (
            <div
              key={row.name}
              className="rounded-2xl border border-emerald-300/20 bg-white/[0.05] px-4 py-3 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <span className="h-8 w-8 rounded-full bg-emerald-500/20 border border-emerald-300/30 flex items-center justify-center text-emerald-200">
                  <Users className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs sm:text-sm font-bold text-white">{row.name}</p>
                  <p className="text-[11px] text-emerald-100/75">{row.meta}</p>
                </div>
              </div>
              <ShieldCheck className="h-4 w-4 text-[#FACC15] shrink-0" />
            </div>
          ))}
        </div>
      ) : (
        <div className="space-y-1.5 pt-1">
          {[1, 2, 3].map((i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="h-3.5 w-3.5 rounded-full bg-emerald-400/35 shrink-0" />
              <span className="h-1.5 flex-1 rounded-full bg-white/25" />
            </div>
          ))}
        </div>
      );
  }
}
