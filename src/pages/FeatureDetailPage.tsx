import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  ArrowRight,
  CalendarCheck,
  CheckCircle2,
  Lock,
  ShieldCheck,
  UserPlus,
} from 'lucide-react';
import { PublicLayout } from '../layouts/PublicLayout';
import { UGEM_BRAND } from '../utils/constants';

interface FeatureSection {
  heading: string;
  body: string;
  points: string[];
}

interface FeatureContent {
  slug: string;
  title: string;
  subtitle: string;
  summary: string;
  accentBoxClass: string;
  iconColorClass: string;
  badgeLabel: string;
  icon: 'register' | 'calendar' | 'security' | 'identity';
  sections: FeatureSection[];
  ctaLabel: string;
  ctaTo: string;
  secondaryLabel: string;
  secondaryTo: string;
}

const FEATURES_LIST: FeatureContent[] = [
  {
    slug: 'instant-registration',
    title: 'تسجيل ذاتي فوري',
    subtitle: 'إنشاء حساب الطالب وتفعيله مباشرة خلال خطوات بسيطة',
    summary:
      'يُمكّن نظام U.G.E.M | FLSH طلاب كلية الآداب والعلوم الإنسانية من إنشاء حساباتهم بأنفسهم باستخدام رقم الهاتف الموريتاني والرقم الجامعي مع تفعيل فوري، ما يختصر وقت الانتظار ويزيل أعباء التسجيل الورقي التقليدي.',
    accentBoxClass:
      'bg-[#0D4A2E]/10 dark:bg-[#10B981]/16 border-[#0D4A2E]/25 dark:border-[#34D399]/30',
    iconColorClass: 'text-[#0D4A2E] dark:text-[#34D399]',
    badgeLabel: 'الخدمة الأولى · حسابات الطلاب',
    icon: 'register',
    sections: [
      {
        heading: 'خطوات التسجيل والتفعيل',
        body: 'تم تصميم نموذج التسجيل ليكون سريعاً وواضحاً على الهواتف والحواسيب على حد سواء:',
        points: [
          'إدخال الاسم الكامل، رقم الهاتف الموريتاني المكون من 8 أرقام (+222)، والرقم الجامعي.',
          'ربط الكلية تلقائياً بكلية الآداب والعلوم الإنسانية مع تحديد التخصص والمستوى الدراسي.',
          'التفعيل الفوري للحساب والانتقال المباشر إلى لوحة تحكم الطالب دون انتظار موافقة يدوية.',
        ],
      },
      {
        heading: 'مزايا مباشرة بعد إنشاء الحساب',
        body: 'بمجرد إتمام التسجيل يحصل الطالب على مجموعة أدوات رقمية متكاملة:',
        points: [
          'إصدار البطاقة الطلابية الرقمية تلقائياً مع رمز تحقق QR فريد لا يكشف رقم الهاتف الشخصي.',
          'الدخول السريع لاحقاً باستخدام رقم الهاتف الموريتاني المسجل.',
          'إمكانية تسجيل المداومات ومتابعة التذكيرات والإعلانات الرسمية من مكان واحد.',
        ],
      },
      {
        heading: 'التزامات دقة البيانات',
        body: 'لضمان عدالة توزيع الفترات ودقة الكشوف الرسمية، يُرجى الالتزام بما يلي:',
        points: [
          'استخدام رقم الهاتف الشخصي الفعّال والرقم الجامعي الصحيح للطالب نفسه.',
          'عدم إنشاء حسابات مكررة أو استخدام بيانات شخص آخر.',
          'تحديث بيانات الملف الشخصي أو التواصل مع إدارة القسم عند حدوث أي خطأ.',
        ],
      },
    ],
    ctaLabel: 'إنشاء حساب طالب جديد',
    ctaTo: '/student/register',
    secondaryLabel: 'تسجيل دخول الطالب',
    secondaryTo: '/student/login',
  },
  {
    slug: 'interactive-calendar',
    title: 'جداول وتقويم تفاعلي',
    subtitle: 'تنظيم واضح للمداومات الأسبوعية والشهرية ومنع تعارض الأوقات',
    summary:
      'يوفر النظام جدولاً وتقويماً تفاعلياً يغطي أيام الأسبوع من السبت إلى الجمعة، ويساعد الطلاب والإدارة على متابعة الفترات الصباحية والمسائية بوضوح تام مع فحص تلقائي لمنع التداخل الزمني أو تجاوز السعة المقررة لكل فترة.',
    accentBoxClass:
      'bg-sky-700/10 dark:bg-sky-400/16 border-sky-700/25 dark:border-sky-400/30',
    iconColorClass: 'text-sky-800 dark:text-sky-300',
    badgeLabel: 'الخدمة الثانية · تنظيم المداومة',
    icon: 'calendar',
    sections: [
      {
        heading: 'تنظيم الفترات ومنع التعارض',
        body: 'يتحقق النظام آلياً من قواعد الجدولة قبل اعتماد أي فترة مداومة جديدة:',
        points: [
          'عرض الفترات المتاحة عبر تقويم أسبوعي وشهري منظم من السبت إلى الجمعة.',
          'منع تسجيل أكثر من مداومة متداخلة زمنياً للطالب نفسه.',
          'متابعة عدد المقاعد المتبقية في كل فترة لضمان التوازن بين أيام الأسبوع.',
        ],
      },
      {
        heading: 'تأكيد المداومة والأعذار والتبديل',
        body: 'كل مداومة لها مسار متابعة واضح وموثق يربط الطالب بالإدارة:',
        points: [
          'تأكيد المداومات المسندة من الإدارة أو متابعة المداومات الذاتية المسجلة.',
          'تقديم طلب عذر رسمي عند وجود ظرف طارئ مع توضيح السبب ومتابعة حالة الرد.',
          'إرسال طلب تبديل مداومة مع طالب آخر وفق الضوابط التنظيمية للاتحاد.',
        ],
      },
      {
        heading: 'التنبيهات والتذكير التلقائي',
        body: 'لتفادي النسيان أو التأخر عن موعد المناوبة، يدعم النظام إشعارات منظمة:',
        points: [
          'تنبيهات مجدولة قبل موعد المداومة (24 ساعة، ساعة واحدة، و15 دقيقة).',
          'إشعارات فورية عند صدور إعلان جديد أو الرد على طلب عذر أو تبديل.',
          'عرض تفاصيل كل مداومة بوضوح من حيث التاريخ والتوقيت والحالة.',
        ],
      },
    ],
    ctaLabel: 'عرض دليل استخدام النظام',
    ctaTo: '/guide',
    secondaryLabel: 'دخول الطالب للمداومات',
    secondaryTo: '/student/login',
  },
  {
    slug: 'permissions-audit',
    title: 'صلاحيات وتدقيق',
    subtitle: 'فصل واضح بين الأدوار الإدارية وتوثيق العمليات الحساسة',
    summary:
      'يعتمد نظام U.G.E.M | FLSH هيكلة صلاحيات محكمة تفصل بين حسابات الطلبة، والمسؤولين المخولين، والرئيس الأعلى للاتحاد. كما يحتفظ بسجل تدقيق مركزي يوثق الإجراءات الإدارية المهمة لدعم الشفافية وحماية السجلات.',
    accentBoxClass:
      'bg-[#EAB308]/16 dark:bg-[#FACC15]/16 border-[#C9971C]/35 dark:border-[#FACC15]/30',
    iconColorClass: 'text-[#8A6104] dark:text-[#FACC15]',
    badgeLabel: 'الخدمة الثالثة · الحوكمة والأمان',
    icon: 'security',
    sections: [
      {
        heading: 'هرم الصلاحيات المعتمد',
        body: 'لا يمتلك أي مستخدم وصولاً يتجاوز حدود دوره داخل القسم:',
        points: [
          'الرئيس الأعلى: صلاحية الإشراف الشامل وإدارة المسؤولين وإعدادات الأمان والنسخ الاحتياطي والصفحات.',
          'المسؤولون المخولون: صلاحيات محددة ومخصصة حسب المهمة (المداومات، الحضور، الإعلانات، التقارير).',
          'الطلبة المسجلون: إدارة مداوماتهم الشخصية، بطاقتهم الرقمية، الأعذار، التبديلات، والرسائل الداخلية فقط.',
        ],
      },
      {
        heading: 'سجل التدقيق وحماية الجلسات',
        body: 'تُطبق ضوابط تقنية أساسية للحفاظ على سلامة البيانات والعمليات:',
        points: [
          'التحقق من الجلسة والصلاحية على كل مسار إداري وحساس في الخادم قبل تنفيذ أي طلب.',
          'تسجيل العمليات الإدارية المؤثرة داخل سجل تدقيق مركزي يمكن مراجعته من الإدارة العليا.',
          'تحديث الرمز السري للرئيس الأعلى مع إبطال الرمز السابق فور تغييره.',
        ],
      },
      {
        heading: 'النسخ الاحتياطي والتقارير',
        body: 'ضمان استمرارية العمل الطلابي عند تعاقب المكاتب أو مراجعة السجلات:',
        points: [
          'أدوات نسخ احتياطي مخصصة للإدارة لحماية سجلات الطلاب والمداومات من الفقدان.',
          'تصدير تقارير منظمة بصيغة PDF لدعم المتابعة الدورية والاجتماعات الرسمية.',
          'حفظ خصوصية بيانات الاتصال وعدم عرض أرقام الهواتف الشخصية في صفحات التحقق العامة.',
        ],
      },
    ],
    ctaLabel: 'بوابة الرئيس والمسؤولين',
    ctaTo: '/admin/login',
    secondaryLabel: 'سياسة الخصوصية',
    secondaryTo: '/privacy',
  },
  {
    slug: 'official-identity',
    title: 'هوية رسمية متجاوبة',
    subtitle: 'واجهة عربية RTL متكاملة تعكس هوية الاتحاد على جميع الأجهزة',
    summary:
      'صُمّمت منصة U.G.E.M | FLSH بهوية بصرية رسمية تستلهم ألوان الاتحاد العام للطلاب الموريتانيين، مع دعم كامل للغة العربية من اليمين إلى اليسار (RTL)، وتصميم هادئ وخفيف يعمل بسلاسة على الهواتف والأجهزة اللوحية والحواسيب.',
    accentBoxClass:
      'bg-violet-700/10 dark:bg-violet-400/16 border-violet-700/25 dark:border-violet-400/30',
    iconColorClass: 'text-violet-800 dark:text-violet-300',
    badgeLabel: 'الخدمة الرابعة · التجربة والهوية',
    icon: 'identity',
    sections: [
      {
        heading: 'تصميم عربي RTL خفيف وسريع',
        body: 'يُراعى في تصميم النظام راحة العين وسرعة التصفح خاصة على هواتف الأندرويد:',
        points: [
          'اعتماد الزجاج الضبابي الثابت والخلفيات الهادئة دون مؤثرات ثقيلة أو حركات مشتتة.',
          'تباين واضح للنصوص وعناوين منظمة تسهل القراءة والوصول السريع للأزرار الرئيسية.',
          'دعم الوضع النهاري والليلي مع إمكانية التبديل الفوري من الشريط العلوي.',
        ],
      },
      {
        heading: 'قابلية التثبيت كتطبيق (PWA)',
        body: 'يمكن استخدام الموقع مباشرة من المتصفح أو تثبيته على شاشة الهاتف أو الحاسوب:',
        points: [
          'إضافة اختصار رسمي بشعار الاتحاد إلى الشاشة الرئيسية على Android وiPhone والكمبيوتر.',
          'فتح سريع بواجهة تطبيق مستقلة ومريحة للاستخدام اليومي.',
          'توفر صفحة دليل التثبيت والعمل الجزئي لدليل الطالب حتى عند ضعف أو انقطاع الاتصال.',
        ],
      },
      {
        heading: 'تمثيل بصري رسمي وموحد',
        body: 'تحافظ جميع صفحات النظام والبطاقات والتقارير على طابع مؤسسي موحد:',
        points: [
          'عرض الشعار الرسمي للاتحاد العام للطلاب الموريتانيين – قسم كلية الآداب والعلوم الإنسانية.',
          'بطاقات رقمية موحدة وتقارير رسمية متسقة مع ألوان وهوية U.G.E.M.',
          'قسم صفحات تعريفية وقانونية متكامل يشمل سياسة الاستخدام والخصوصية والتواصل والأسئلة الشائعة.',
        ],
      },
    ],
    ctaLabel: 'دليل تثبيت التطبيق',
    ctaTo: '/install',
    secondaryLabel: 'فتح العرض التقديمي',
    secondaryTo: '/presentation',
  },
];

function FeatureIcon({
  icon,
  className,
}: {
  icon: FeatureContent['icon'];
  className?: string;
}) {
  switch (icon) {
    case 'register':
      return <UserPlus className={className} />;
    case 'calendar':
      return <CalendarCheck className={className} />;
    case 'security':
      return <ShieldCheck className={className} />;
    case 'identity':
    default:
      return <Lock className={className} />;
  }
}

export function FeatureDetailPage() {
  const { slug } = useParams<{ slug: string }>();
  const feature = FEATURES_LIST.find((item) => item.slug === slug);

  if (!feature) {
    return (
      <PublicLayout>
        <div className="max-w-3xl mx-auto px-4 sm:px-6 py-12 text-center space-y-5">
          <div className="rounded-2xl bg-[#FEFCE8] dark:bg-[#1A180C] border border-[#EAB308]/30 p-8 space-y-4">
            <h1 className="font-display font-extrabold text-2xl text-[#0D4A2E] dark:text-[#FACC15]">
              الصفحة المطلوبة غير موجودة
            </h1>
            <p className="text-sm text-[#42594D] dark:text-[#9EB6A8]">
              يمكنك العودة إلى الصفحة الرئيسية واستعراض جميع خدمات نظام U.G.E.M | FLSH.
            </p>
            <Link
              to="/"
              className="inline-flex items-center gap-2 min-h-[42px] px-5 py-2 rounded-xl bg-[#0D4A2E] hover:bg-[#145C3A] text-white text-sm font-bold"
            >
              <ArrowRight className="h-4 w-4 text-[#FACC15]" />
              <span>العودة إلى الرئيسية</span>
            </Link>
          </div>
        </div>
      </PublicLayout>
    );
  }

  const otherFeatures = FEATURES_LIST.filter((item) => item.slug !== feature.slug);

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12 space-y-8 rounded-2xl bg-[#FEFCE8] dark:bg-[#1A180C]">
        {/* Back link */}
        <div>
          <Link
            to="/"
            className="ugem-glass-surface inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl text-xs sm:text-sm font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:border-[#0D4A2E]/35"
          >
            <ArrowRight className="h-4 w-4" />
            <span>العودة إلى الصفحة الرئيسية</span>
          </Link>
        </div>

        {/* Hero Card */}
        <header className="rounded-2xl bg-[#FEF9C3]/75 dark:bg-[#24200E]/85 border border-[#EAB308]/30 dark:border-[#C9971C]/30 p-6 sm:p-8 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center gap-4">
            <div
              className={`shrink-0 inline-flex h-14 w-14 items-center justify-center rounded-2xl border ${feature.accentBoxClass}`}
            >
              <FeatureIcon icon={feature.icon} className={`h-7 w-7 ${feature.iconColorClass}`} />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-[#8A6104] dark:text-[#FACC15]">
                {feature.badgeLabel} · {UGEM_BRAND.shortName} FLSH
              </p>
              <h1 className="font-display font-extrabold text-2xl sm:text-4xl text-[#0D4A2E] dark:text-[#ECF5EF]">
                {feature.title}
              </h1>
              <p className="text-sm sm:text-base font-semibold text-[#42594D] dark:text-[#CBE0D3]">
                {feature.subtitle}
              </p>
            </div>
          </div>

          <p className="text-sm sm:text-base text-[#1E3B2B] dark:text-[#DCEAE1] leading-relaxed max-w-3xl">
            {feature.summary}
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <Link
              to={feature.ctaTo}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-6 py-2.5 rounded-xl bg-[#0D4A2E] hover:bg-[#145C3A] text-white font-bold text-sm"
            >
              <span>{feature.ctaLabel}</span>
              <ArrowLeft className="h-4 w-4 text-[#FACC15]" />
            </Link>
            <Link
              to={feature.secondaryTo}
              className="ugem-glass-surface inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl border border-[#0D4A2E]/25 dark:border-[#FACC15]/30 text-[#0D4A2E] dark:text-[#FEF08A] font-bold text-sm hover:border-[#0D4A2E]/45"
            >
              <span>{feature.secondaryLabel}</span>
            </Link>
          </div>
        </header>

        {/* Detailed Content Sections */}
        <section className="grid grid-cols-1 gap-5">
          {feature.sections.map((section, idx) => (
            <article
              key={section.heading}
              className="ugem-glass-panel rounded-2xl p-6 sm:p-7 space-y-4"
            >
              <div className="flex items-center gap-3 pb-3 border-b border-[#EAB308]/25 dark:border-white/10">
                <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0D4A2E] text-[#FACC15] font-mono-num text-xs font-extrabold shrink-0">
                  0{idx + 1}
                </span>
                <h2 className="font-display font-bold text-lg sm:text-xl text-[#0F2118] dark:text-[#ECF5EF]">
                  {section.heading}
                </h2>
              </div>

              <p className="text-sm text-[#42594D] dark:text-[#9EB6A8] leading-relaxed">
                {section.body}
              </p>

              <ul className="space-y-2.5">
                {section.points.map((point) => (
                  <li
                    key={point}
                    className="flex items-start gap-2.5 text-sm text-[#1E3B2B] dark:text-[#DCEAE1] leading-relaxed"
                  >
                    <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-[#34D399] shrink-0 mt-1" />
                    <span>{point}</span>
                  </li>
                ))}
              </ul>
            </article>
          ))}
        </section>

        {/* Other Feature Links */}
        <section className="space-y-4 pt-2 border-t border-[#EAB308]/25 dark:border-white/10">
          <h2 className="font-display font-bold text-lg text-[#0D4A2E] dark:text-[#FACC15]">
            استكشف بقية مميزات النظام
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {otherFeatures.map((item) => (
              <Link
                key={item.slug}
                to={`/features/${item.slug}`}
                className="ugem-glass-panel rounded-2xl p-5 space-y-2 hover:border-[#0D4A2E]/40 dark:hover:border-[#FACC15]/45 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div
                    className={`inline-flex h-10 w-10 items-center justify-center rounded-xl border ${item.accentBoxClass}`}
                  >
                    <FeatureIcon icon={item.icon} className={`h-5 w-5 ${item.iconColorClass}`} />
                  </div>
                  <h3 className="font-display font-bold text-base text-[#0F2118] dark:text-[#ECF5EF]">
                    {item.title}
                  </h3>
                  <p className="text-xs text-[#42594D] dark:text-[#9EB6A8] leading-relaxed">
                    {item.subtitle}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#0D4A2E] dark:text-[#FACC15] pt-2">
                  <span>عرض التفاصيل</span>
                  <ArrowLeft className="h-3.5 w-3.5" />
                </span>
              </Link>
            ))}
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
