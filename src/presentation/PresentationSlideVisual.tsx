import { useState } from 'react';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Calendar,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Crown,
  DatabaseBackup,
  FileDown,
  FileText,
  History,
  IdCard,
  KeyRound,
  Lock,
  Mail,
  Megaphone,
  QrCode,
  ShieldCheck,
  Smartphone,
  Target,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { UGEM_BRAND } from '../utils/constants';
import type { SlideVisualKey } from './presentationTypes';

interface PresentationSlideVisualProps {
  visualKey: SlideVisualKey;
}

export function PresentationSlideVisual({ visualKey }: PresentationSlideVisualProps) {
  const [heroImgError, setHeroImgError] = useState(false);

  switch (visualKey) {
    case 'opening':
      return (
        <div className="relative w-full max-w-md mx-auto flex items-center justify-center">
          <div className="relative w-full aspect-square max-w-[380px] rounded-[2rem] overflow-hidden border border-amber-300/40 bg-[#0A2E1E] flex flex-col items-center justify-center p-8 text-center">
            {!heroImgError && (
              <>
                <img
                  src={UGEM_BRAND.heroImagePath}
                  alt="صورة واجهة الاتحاد العام للطلبة الموريتانيين"
                  referrerPolicy="no-referrer"
                  onError={() => setHeroImgError(true)}
                  className="absolute inset-0 h-full w-full object-cover object-center opacity-20"
                />
                <div className="absolute inset-0 bg-[#071D13]/75" />
              </>
            )}
            <div className="relative z-10 rounded-full p-2.5 bg-white/10 border border-amber-300/45">
              <AnimatedLogo size="xl" animated={false} showHalo={false} />
            </div>
            <div className="relative z-10 mt-6 space-y-1.5">
              <p className="font-display font-bold text-xl text-[#FDE047] tracking-wide">
                U.G.E.M · FLSH
              </p>
              <p className="text-xs text-emerald-100/85">
                الاتحاد العام للطلبة الموريتانيين
              </p>
              <p className="text-[11px] font-mono-num text-white/60 pt-1">
                تأسس 15/07/2005 · ترخيص 058 _ 2006
              </p>
            </div>
          </div>
        </div>
      );

    case 'overview':
      return (
        <div className="w-full max-w-lg mx-auto rounded-3xl border border-white/15 bg-white/[0.06] overflow-hidden">
          <div className="relative aspect-[4/3] overflow-hidden bg-[#0A3A24] border-b border-white/10">
            {!heroImgError ? (
              <img
                src={UGEM_BRAND.heroImagePath}
                alt="الواجهة الرسمية للنظام"
                referrerPolicy="no-referrer"
                onError={() => setHeroImgError(true)}
                className="h-full w-full object-cover object-center"
              />
            ) : (
              <div className="h-full w-full bg-[#0D4A2E] flex items-center justify-center">
                <AnimatedLogo size="lg" animated={false} showHalo={false} />
              </div>
            )}
          </div>
          <div className="px-5 py-3.5 bg-[#071A11]/90 flex items-center gap-3 border-b border-white/10">
            <AnimatedLogo size="sm" animated={false} showHalo={false} />
            <div>
              <p className="font-display font-bold text-sm text-white">
                الواجهة الرسمية لنظام U.G.E.M
              </p>
              <p className="text-xs text-emerald-200/85">
                كلية الآداب والعلوم الإنسانية
              </p>
            </div>
          </div>
          <div className="p-5 grid grid-cols-3 gap-3 text-center">
            {[
              { icon: Smartphone, label: 'تطبيق ويب PWA' },
              { icon: IdCard, label: 'بطاقة QR رقمية' },
              { icon: ShieldCheck, label: 'صلاحيات مفصولة' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-white/[0.05] p-3 flex flex-col items-center gap-2"
              >
                <item.icon className="h-5 w-5 text-[#FACC15]" />
                <span className="text-[11px] font-medium text-emerald-50/90 leading-snug">
                  {item.label}
                </span>
              </div>
            ))}
          </div>
        </div>
      );

    case 'vision':
      return (
        <div className="w-full max-w-md mx-auto rounded-3xl border border-amber-300/25 bg-white/[0.06] p-7 space-y-6">
          <div className="flex items-center gap-3 pb-4 border-b border-white/10">
            <div className="h-11 w-11 rounded-2xl bg-amber-400/15 border border-amber-300/35 flex items-center justify-center text-[#FDE047]">
              <Target className="h-5 w-5" />
            </div>
            <div>
              <p className="font-display font-bold text-base text-white">محاور التطوير</p>
              <p className="text-xs text-emerald-200/75">أربع ركائز لعمل طلابي مستدام</p>
            </div>
          </div>
          <div className="space-y-4">
            {[
              { step: '01', title: 'تنظيم واضح للمداومات', sub: 'تقويم موحد ومواعيد محددة' },
              { step: '02', title: 'سهولة الوصول للطالب', sub: 'دخول سريع بالهاتف من أي جهاز' },
              { step: '03', title: 'شفافية في المتابعة', sub: 'توثيق الحضور والأعذار والتبديلات' },
              { step: '04', title: 'تواصل مؤسسي فعّال', sub: 'إعلانات وتذكيرات ورسائل داخلية' },
            ].map((row) => (
              <div
                key={row.step}
                className="flex items-start gap-4 pb-3.5 border-b border-white/10 last:border-b-0 last:pb-0"
              >
                <span className="font-mono-num text-sm font-bold text-[#FACC15] pt-0.5">
                  {row.step}
                </span>
                <div>
                  <p className="font-display font-semibold text-sm text-white">{row.title}</p>
                  <p className="text-xs text-emerald-100/75 mt-0.5">{row.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'problems':
      return (
        <div className="w-full max-w-lg mx-auto rounded-3xl border border-white/15 bg-white/[0.06] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10 text-xs font-semibold">
            <span className="text-rose-200/85">التنظيم اليدوي السابق</span>
            <span className="text-emerald-300">مع نظام U.G.E.M</span>
          </div>
          {[
            { icon: Clock, old: 'تداخل الأوقات يدوياً', now: 'فحص تعارض تلقائي' },
            { icon: FileText, old: 'ضياع القوائم الورقية', now: 'أرشفة رقمية منظمة' },
            { icon: Bell, old: 'تأخر التذكير بالموعد', now: 'تنبيهات مجدولة تلقائياً' },
            { icon: BarChart3, old: 'إحصاء يدوي متعب', now: 'تقارير PDF فورية' },
          ].map((item) => (
            <div
              key={item.now}
              className="grid grid-cols-[1fr_auto_1fr] items-center gap-3 py-2.5 border-b border-white/10 last:border-b-0"
            >
              <span className="text-xs text-white/65 leading-relaxed">{item.old}</span>
              <span className="h-8 w-8 rounded-xl bg-emerald-400/15 border border-emerald-300/30 flex items-center justify-center text-[#34D399]">
                <item.icon className="h-4 w-4" />
              </span>
              <span className="text-xs font-semibold text-emerald-100 leading-relaxed text-left">
                {item.now}
              </span>
            </div>
          ))}
        </div>
      );

    case 'registration':
      return (
        <div className="w-full max-w-md mx-auto rounded-3xl border border-emerald-300/25 bg-white/[0.06] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <UserPlus className="h-5 w-5 text-[#34D399]" />
              <span className="font-display font-bold text-sm text-white">
                معاينة بوابة تسجيل الطالب
              </span>
            </div>
            <span className="text-[11px] font-mono-num text-emerald-200/75">/student/register</span>
          </div>
          <div className="space-y-3 text-xs">
            {[
              { label: 'الاسم الكامل', placeholder: 'نموذج بيانات الطالب' },
              { label: 'رقم الهاتف الموريتاني', placeholder: '+222 · 8 أرقام', dir: 'ltr' as const },
              { label: 'الرقم الجامعي', placeholder: 'يُربط بسجل الطالب' },
              { label: 'الكلية المعتمدة', placeholder: 'كلية الآداب والعلوم الإنسانية' },
            ].map((field) => (
              <div key={field.label} className="space-y-1">
                <span className="text-emerald-100/80 block">{field.label}</span>
                <div
                  dir={field.dir || 'rtl'}
                  className="h-10 rounded-xl border border-white/12 bg-black/25 px-3.5 flex items-center text-white/75"
                >
                  {field.placeholder}
                </div>
              </div>
            ))}
          </div>
          <div className="pt-2 flex items-center justify-between gap-3 border-t border-white/10">
            <div className="flex items-center gap-2 text-xs text-emerald-200/85">
              <QrCode className="h-4 w-4 text-[#FACC15]" />
              <span>توليد البطاقة الرقمية تلقائياً</span>
            </div>
            <span className="text-xs font-bold text-[#092417] bg-[#34D399] px-4 py-2 rounded-xl">
              إنشاء الحساب
            </span>
          </div>
        </div>
      );

    case 'add-duty':
      return (
        <div className="w-full max-w-md mx-auto rounded-3xl border border-sky-300/25 bg-white/[0.06] p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <ClipboardCheck className="h-5 w-5 text-sky-300" />
              <span className="font-display font-bold text-sm text-white">
                اختيار يوم وفترة المداومة
              </span>
            </div>
            <span className="text-[11px] text-sky-200/75">مثال واجهة</span>
          </div>
          <div className="grid grid-cols-7 gap-1.5 text-center">
            {['س', 'ح', 'ن', 'ث', 'ر', 'خ', 'ج'].map((day, idx) => (
              <div
                key={`${day}-${idx}`}
                className={`py-2.5 rounded-xl text-xs font-bold border ${
                  idx === 2
                    ? 'bg-emerald-500/30 border-emerald-300/60 text-white'
                    : 'bg-white/[0.04] border-white/10 text-white/70'
                }`}
              >
                {day}
              </div>
            ))}
          </div>
          <div className="space-y-2.5">
            {[
              { label: 'الفترة الصباحية', time: '08:00 - 12:00', selected: true },
              { label: 'الفترة المسائية', time: '14:00 - 18:00', selected: false },
            ].map((slot) => (
              <div
                key={slot.label}
                className={`rounded-2xl border p-3.5 flex items-center justify-between ${
                  slot.selected
                    ? 'bg-emerald-500/20 border-emerald-300/50 text-white'
                    : 'bg-white/[0.04] border-white/10 text-white/75'
                }`}
              >
                <span className="text-xs font-semibold">{slot.label}</span>
                <span dir="ltr" className="font-mono-num text-xs">
                  {slot.time}
                </span>
              </div>
            ))}
          </div>
          <div className="rounded-xl border border-emerald-300/30 bg-emerald-500/12 px-3.5 py-2.5 flex items-center gap-2 text-xs text-emerald-100">
            <CheckCircle2 className="h-4 w-4 text-[#34D399] shrink-0" />
            <span>فحص تلقائي: لا يوجد تعارض زمني والمقعد متاح</span>
          </div>
        </div>
      );

    case 'schedule':
      return (
        <div className="w-full max-w-lg mx-auto rounded-3xl border border-teal-300/25 bg-white/[0.06] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <Calendar className="h-5 w-5 text-teal-300" />
              <span className="font-display font-bold text-sm text-white">
                التقويم الأسبوعي والطلبات المرتبطة
              </span>
            </div>
            <span className="text-[11px] font-mono-num text-teal-200/75">/calendar</span>
          </div>
          <div className="space-y-2.5">
            {[
              { day: 'السبت', shift: 'الفترة الصباحية', status: 'مؤكدة', tone: 'text-emerald-300' },
              { day: 'الاثنين', shift: 'الفترة المسائية', status: 'بانتظار التأكيد', tone: 'text-amber-300' },
              { day: 'الأربعاء', shift: 'الفترة الصباحية', status: 'طلب تبديل قيد المراجعة', tone: 'text-sky-300' },
              { day: 'الخميس', shift: 'الفترة المسائية', status: 'عذر مقدم', tone: 'text-rose-200' },
            ].map((row) => (
              <div
                key={row.day}
                className="flex items-center justify-between gap-3 py-3 border-b border-white/10 last:border-b-0 text-xs"
              >
                <div className="flex items-center gap-3">
                  <span className="font-display font-bold text-white w-16">{row.day}</span>
                  <span className="text-white/70">{row.shift}</span>
                </div>
                <span className={`font-semibold ${row.tone}`}>{row.status}</span>
              </div>
            ))}
          </div>
          <div className="pt-2 flex flex-wrap items-center gap-x-5 gap-y-2 text-xs text-emerald-100/80 border-t border-white/10">
            <span className="inline-flex items-center gap-1.5">
              <ArrowLeftRight className="h-3.5 w-3.5 text-sky-300" />
              طلبات التبديل
            </span>
            <span className="inline-flex items-center gap-1.5">
              <FileText className="h-3.5 w-3.5 text-amber-300" />
              متابعة الأعذار
            </span>
          </div>
        </div>
      );

    case 'president-dashboard':
      return (
        <div className="w-full max-w-lg mx-auto rounded-3xl border border-amber-300/30 bg-white/[0.06] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <Crown className="h-5 w-5 text-[#FACC15]" />
              <span className="font-display font-bold text-sm text-white">
                أقسام لوحة الرئيس والمسؤولين
              </span>
            </div>
            <span className="text-[11px] font-mono-num text-amber-200/80">/dashboard/admin</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { icon: Users, label: 'الطلبة والمسؤولون' },
              { icon: ClipboardCheck, label: 'إدارة المداومات' },
              { icon: UserCheck, label: 'الحضور والأعذار' },
              { icon: Megaphone, label: 'الإعلانات والرسائل' },
              { icon: BarChart3, label: 'التقارير و PDF' },
              { icon: FileText, label: 'إدارة الصفحات' },
            ].map((item) => (
              <div
                key={item.label}
                className="rounded-2xl border border-white/10 bg-white/[0.04] p-3.5 flex items-center gap-3"
              >
                <span className="h-9 w-9 rounded-xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center text-[#FDE047] shrink-0">
                  <item.icon className="h-4 w-4" />
                </span>
                <span className="text-xs font-semibold text-white leading-snug">{item.label}</span>
              </div>
            ))}
          </div>
        </div>
      );

    case 'permissions':
      return (
        <div className="w-full max-w-md mx-auto rounded-3xl border border-emerald-300/25 bg-white/[0.06] p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
            <ShieldCheck className="h-5 w-5 text-[#34D399]" />
            <span className="font-display font-bold text-sm text-white">
              هرم الصلاحيات المعتمد في النظام
            </span>
          </div>
          <div className="space-y-3">
            {[
              {
                role: 'الرئيس الأعلى',
                scope: 'إدارة المسؤولين · الأمان · إدارة الصفحات · النسخ الاحتياطي',
                icon: Crown,
                color: 'border-amber-300/40 bg-amber-400/12 text-[#FDE047]',
              },
              {
                role: 'المسؤولون المخولون',
                scope: 'صلاحيات محددة لكل مسؤول (مداومات، حضور، تقارير، إعلانات)',
                icon: Users,
                color: 'border-emerald-300/35 bg-emerald-500/12 text-emerald-200',
              },
              {
                role: 'الطلبة المسجلون',
                scope: 'إدارة مداوماتهم · البطاقة الرقمية · الأعذار والتبديل · الرسائل',
                icon: IdCard,
                color: 'border-sky-300/30 bg-sky-400/10 text-sky-200',
              },
            ].map((tier) => (
              <div
                key={tier.role}
                className={`rounded-2xl border p-4 space-y-1 ${tier.color}`}
              >
                <div className="flex items-center gap-2 font-display font-bold text-sm">
                  <tier.icon className="h-4 w-4 shrink-0" />
                  <span>{tier.role}</span>
                </div>
                <p className="text-xs text-white/85 leading-relaxed">{tier.scope}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'attendance':
      return (
        <div className="w-full max-w-md mx-auto rounded-3xl border border-emerald-300/25 bg-white/[0.06] p-6 space-y-4">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <UserCheck className="h-5 w-5 text-[#34D399]" />
              <span className="font-display font-bold text-sm text-white">
                تصنيف حالات الحضور والغياب
              </span>
            </div>
            <span className="text-[11px] font-mono-num text-emerald-200/75">/admin/attendance</span>
          </div>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: 'حاضر', desc: 'أتم المداومة في موعدها', cls: 'border-emerald-400/40 bg-emerald-500/15 text-emerald-200' },
              { label: 'متأخر', desc: 'وصل بعد بداية الفترة', cls: 'border-amber-400/40 bg-amber-400/15 text-amber-200' },
              { label: 'معذور', desc: 'عذر مقبول من الإدارة', cls: 'border-sky-400/40 bg-sky-400/15 text-sky-200' },
              { label: 'غائب', desc: 'لم يحضر دون عذر معتمد', cls: 'border-rose-400/40 bg-rose-400/15 text-rose-200' },
            ].map((st) => (
              <div
                key={st.label}
                className={`rounded-2xl border p-4 space-y-1.5 ${st.cls}`}
              >
                <p className="font-display font-bold text-base">{st.label}</p>
                <p className="text-[11px] text-white/80 leading-relaxed">{st.desc}</p>
              </div>
            ))}
          </div>
        </div>
      );

    case 'notifications':
      return (
        <div className="w-full max-w-md mx-auto rounded-3xl border border-amber-300/25 bg-white/[0.06] p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
            <Bell className="h-5 w-5 text-[#FACC15]" />
            <span className="font-display font-bold text-sm text-white">
              منظومة التنبيهات والتواصل
            </span>
          </div>
          <div className="space-y-3">
            {[
              { icon: Megaphone, title: 'إعلان رسمي جديد', detail: 'يظهر في الرئيسية ولوحة الطالب' },
              { icon: Clock, title: 'تذكير قبل 24 ساعة', detail: 'تنبيه مبكر للاستعداد للموعد' },
              { icon: Clock, title: 'تذكير قبل ساعة و15 دقيقة', detail: 'متابعة دقيقة قبل بداية الفترة' },
              { icon: Mail, title: 'رسالة داخلية مباشرة', detail: 'تواصل موثق بين الطالب والإدارة' },
            ].map((n) => (
              <div
                key={n.title}
                className="flex items-center gap-3.5 py-2.5 border-b border-white/10 last:border-b-0"
              >
                <span className="h-9 w-9 rounded-xl bg-amber-400/15 border border-amber-300/30 flex items-center justify-center text-[#FDE047] shrink-0">
                  <n.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">{n.title}</p>
                  <p className="text-[11px] text-emerald-100/75">{n.detail}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'reports-pdf':
      return (
        <div className="w-full max-w-lg mx-auto rounded-3xl border border-sky-300/25 bg-white/[0.06] p-6 space-y-5">
          <div className="flex items-center justify-between pb-3 border-b border-white/10">
            <div className="flex items-center gap-2.5">
              <BarChart3 className="h-5 w-5 text-sky-300" />
              <span className="font-display font-bold text-sm text-white">
                نموذج رسومي للتقارير التحليلية
              </span>
            </div>
            <span className="text-[11px] text-sky-200/75">رسم توضيحي</span>
          </div>
          <div className="h-36 flex items-end justify-between gap-2.5 px-2 pt-4 border-b border-white/15">
            {[55, 78, 64, 90, 72, 85, 68].map((h, i) => (
              <div
                key={i}
                style={{ height: `${h}%` }}
                className="flex-1 rounded-t-xl bg-[#34D399]/80"
              />
            ))}
          </div>
          <div className="flex items-center justify-between text-[11px] text-white/65 px-2">
            <span>السبت</span>
            <span>الأحد</span>
            <span>الاثنين</span>
            <span>الثلاثاء</span>
            <span>الأربعاء</span>
            <span>الخميس</span>
            <span>الجمعة</span>
          </div>
          <div className="flex items-center justify-between gap-3 pt-2 border-t border-white/10">
            <span className="text-xs text-emerald-100/80">تصفية حسب التاريخ أو الطالب</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#092417] bg-[#FACC15] px-3.5 py-2 rounded-xl">
              <FileDown className="h-3.5 w-3.5" />
              تصدير PDF عربي
            </span>
          </div>
        </div>
      );

    case 'security':
      return (
        <div className="w-full max-w-md mx-auto rounded-3xl border border-emerald-300/25 bg-white/[0.06] p-6 space-y-4">
          <div className="flex items-center gap-2.5 pb-3 border-b border-white/10">
            <Lock className="h-5 w-5 text-[#34D399]" />
            <span className="font-display font-bold text-sm text-white">
              طبقات الحماية المطبقة فعلياً
            </span>
          </div>
          <div className="space-y-3">
            {[
              { icon: ShieldCheck, title: 'تحقق من الجلسة والصلاحيات', sub: 'على كل مسار إداري وحساس' },
              { icon: KeyRound, title: 'تحديث الكود السري للرئيس', sub: 'إبطال الكود السابق فوراً عند التغيير' },
              { icon: History, title: 'سجل تدقيق مركزي', sub: 'توثيق العمليات الإدارية المهمة' },
              { icon: DatabaseBackup, title: 'أدوات النسخ الاحتياطي', sub: 'حماية السجلات من الفقدان' },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-center gap-3.5 py-2.5 border-b border-white/10 last:border-b-0"
              >
                <span className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-300/30 flex items-center justify-center text-[#34D399] shrink-0">
                  <item.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-xs font-bold text-white">{item.title}</p>
                  <p className="text-[11px] text-emerald-100/75">{item.sub}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      );

    case 'impact':
      return (
        <div className="w-full max-w-md mx-auto rounded-3xl border border-teal-300/25 bg-white/[0.06] p-7 text-center space-y-5">
          <div className="flex justify-center">
            <AnimatedLogo size="lg" animated={false} showHalo={false} />
          </div>
          <div className="space-y-3">
            <p className="font-display font-bold text-lg text-[#FDE047]">
              خطوة رقمية تخدم الطالب والاتحاد
            </p>
            <div className="space-y-2.5 text-xs text-emerald-50/85 pt-2 border-t border-white/10">
              <p>تنظيم موحد للمداومات الأسبوعية والشهرية</p>
              <p>أرشفة مستمرة تسهّل نقل المهام بين المكاتب</p>
              <p>صفحات تعريفية وقانونية متاحة لجميع الزوار</p>
            </div>
          </div>
        </div>
      );

    case 'finale':
    default:
      return (
        <div className="relative w-full max-w-md mx-auto flex flex-col items-center justify-center text-center p-8 rounded-[2rem] border border-amber-300/40 bg-[#0A2E1E] space-y-5">
          <div className="rounded-full p-2.5 bg-white/10 border border-amber-300/50">
            <AnimatedLogo size="xl" animated={false} showHalo={false} />
          </div>
          <div className="space-y-1.5">
            <p className="font-display font-extrabold text-2xl text-[#FDE047]">
              معاً من أجل جامعة أفضل
            </p>
            <p className="text-xs text-emerald-100/85">
              الاتحاد العام للطلبة الموريتانيين · U.G.E.M FLSH
            </p>
          </div>
        </div>
      );
  }
}
