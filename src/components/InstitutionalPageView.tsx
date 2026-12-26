import React, { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  ChevronDown,
  Clock,
  Cookie,
  Copyright,
  ExternalLink,
  FileText,
  HelpCircle,
  Info,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
  Scale,
  Search,
  Send,
  ShieldCheck,
  Sparkles,
} from 'lucide-react';
import { AnimatedLogo } from './AnimatedLogo';
import { GlassIcon3D, type GlassIconTone } from './glass/GlassIcon3D';
import { UGEM_BRAND } from '../utils/constants';
import type { SiteContactInfoDto, SitePageDto, SitePageSummaryDto } from '../types';

export function resolveSitePageIcon(
  iconKey: string
): React.ComponentType<{ className?: string }> {
  switch (iconKey) {
    case 'sparkles':
      return Sparkles;
    case 'scale':
      return Scale;
    case 'shield':
      return ShieldCheck;
    case 'mail':
      return Mail;
    case 'help':
      return HelpCircle;
    case 'copyright':
      return Copyright;
    case 'cookie':
      return Cookie;
    case 'file':
      return FileText;
    case 'info':
    default:
      return Info;
  }
}

function getSafeExternalUrl(raw: string | null | undefined): string | null {
  if (!raw) return null;
  try {
    const parsed = new URL(raw);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function getToneBorderClass(tone: GlassIconTone): string {
  switch (tone) {
    case 'gold':
      return 'border-[#C9971C]/35 dark:border-[#FACC15]/28';
    case 'teal':
      return 'border-teal-700/22 dark:border-teal-400/28';
    case 'sky':
      return 'border-sky-700/22 dark:border-sky-400/28';
    case 'violet':
      return 'border-violet-700/22 dark:border-violet-400/28';
    case 'crimson':
      return 'border-rose-700/22 dark:border-rose-400/28';
    case 'neutral':
      return 'border-[#D8E2DC] dark:border-white/14';
    case 'emerald':
    default:
      return 'border-[#0D4A2E]/20 dark:border-[#34D399]/25';
  }
}

interface InstitutionalPageViewProps {
  page: SitePageDto;
  contactInfo?: SiteContactInfoDto | null;
  relatedPages?: SitePageSummaryDto[];
  isPreview?: boolean;
}

export function InstitutionalPageView({
  page,
  contactInfo = null,
  relatedPages = [],
  isPreview = false,
}: InstitutionalPageViewProps) {
  const Icon = resolveSitePageIcon(page.iconKey);
  const [faqQuery, setFaqQuery] = useState('');
  const [openFaqId, setOpenFaqId] = useState<string | null>(
    () => page.sections.find((s) => s.kind === 'faq')?.id || null
  );

  const pillars = useMemo(
    () => page.sections.filter((s) => s.kind === 'pillar'),
    [page.sections]
  );
  const cards = useMemo(
    () => page.sections.filter((s) => s.kind === 'card'),
    [page.sections]
  );
  const faqs = useMemo(
    () => page.sections.filter((s) => s.kind === 'faq'),
    [page.sections]
  );
  const articles = useMemo(
    () =>
      page.sections.filter(
        (s) => !s.kind || s.kind === 'article' || s.kind === 'highlight'
      ),
    [page.sections]
  );

  const filteredFaqs = useMemo(() => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return faqs;
    return faqs.filter(
      (item) =>
        item.heading.toLowerCase().includes(q) ||
        item.body.toLowerCase().includes(q)
    );
  }, [faqs, faqQuery]);

  const otherPages = useMemo(
    () => relatedPages.filter((p) => p.slug !== page.slug && p.isPublished),
    [relatedPages, page.slug]
  );

  const contactChannels = useMemo(() => {
    if (page.slug !== 'contact' || !contactInfo) return [];
    const list: Array<{
      id: string;
      label: string;
      value: string;
      icon: React.ComponentType<{ className?: string }>;
      tone: GlassIconTone;
      href?: string;
      dir?: 'ltr' | 'rtl';
    }> = [];

    if (contactInfo.email) {
      list.push({
        id: 'email',
        label: 'البريد الإلكتروني الرسمي',
        value: contactInfo.email,
        icon: Mail,
        tone: 'emerald',
        href: `mailto:${contactInfo.email}`,
        dir: 'ltr',
      });
    }
    if (contactInfo.phone) {
      const telClean = contactInfo.phone.replace(/[^\d+]/g, '');
      list.push({
        id: 'phone',
        label: 'رقم الهاتف الرسمي',
        value: contactInfo.phone,
        icon: Phone,
        tone: 'gold',
        href: telClean ? `tel:${telClean}` : undefined,
        dir: 'ltr',
      });
    }
    if (contactInfo.whatsapp) {
      const waDigits = contactInfo.whatsapp.replace(/\D/g, '');
      list.push({
        id: 'whatsapp',
        label: 'واتساب الرسمي',
        value: contactInfo.whatsapp,
        icon: MessageSquare,
        tone: 'teal',
        href: waDigits ? `https://wa.me/${waDigits}` : undefined,
        dir: 'ltr',
      });
    }
    if (contactInfo.addressAr) {
      list.push({
        id: 'address',
        label: 'المقر / العنوان',
        value: contactInfo.addressAr,
        icon: MapPin,
        tone: 'sky',
        dir: 'rtl',
      });
    }
    if (contactInfo.workingHoursAr) {
      list.push({
        id: 'hours',
        label: 'أوقات التواصل والعمل',
        value: contactInfo.workingHoursAr,
        icon: Clock,
        tone: 'violet',
        dir: 'rtl',
      });
    }
    return list;
  }, [page.slug, contactInfo]);

  const socialLinks = useMemo(() => {
    if (page.slug !== 'contact' || !contactInfo) return [];
    const raw = [
      { id: 'facebook', label: 'Facebook', url: getSafeExternalUrl(contactInfo.facebookUrl) },
      { id: 'instagram', label: 'Instagram', url: getSafeExternalUrl(contactInfo.instagramUrl) },
      { id: 'telegram', label: 'Telegram', url: getSafeExternalUrl(contactInfo.telegramUrl) },
      { id: 'x', label: 'X (Twitter)', url: getSafeExternalUrl(contactInfo.xUrl) },
    ];
    return raw.filter((s): s is { id: string; label: string; url: string } => Boolean(s.url));
  }, [page.slug, contactInfo]);

  const formattedDate = useMemo(() => {
    try {
      return new Date(page.updatedAt).toLocaleDateString('ar-MR', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      });
    } catch {
      return '';
    }
  }, [page.updatedAt]);

  return (
    <div
      className={`${
        isPreview ? 'px-2 sm:px-4 py-4' : 'max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10'
      } space-y-6`}
    >
      {!isPreview && (
        <nav
          aria-label="مسار الصفحة"
          className="flex items-center gap-2 text-xs font-semibold text-[#42594D] dark:text-[#9EB6A8]"
        >
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 hover:text-[#0D4A2E] dark:hover:text-[#FACC15]"
          >
            <ArrowRight className="h-3.5 w-3.5" />
            <span>الرئيسية</span>
          </Link>
          <span aria-hidden="true">/</span>
          <span className="text-[#0D4A2E] dark:text-[#FACC15]">{page.titleAr}</span>
        </nav>
      )}

      {/* Hero Static Frosted Panel */}
      <section className={`ugem-glass-panel rounded-2xl p-6 sm:p-8 lg:p-10 ${getToneBorderClass(page.tone)}`}>
        <div className="flex flex-col sm:flex-row items-center sm:items-start text-center sm:text-right gap-5 sm:gap-6">
          <div className="shrink-0 rounded-full p-1 ugem-glass-surface border border-[#C9971C]/45">
            <AnimatedLogo size={page.slug === 'about' ? 'xl' : 'lg'} showHalo={false} />
          </div>

          <div className="space-y-3 min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 text-xs font-bold text-[#0D4A2E] dark:text-[#FACC15]">
              <span>الاتحاد العام للطلاب الموريتانيين</span>
              {page.slug === 'about' ? (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">ترخيص 058 _ 2006</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">تأسس في 15/07/2005</span>
                </>
              ) : (
                <>
                  <span aria-hidden="true">·</span>
                  <span>{UGEM_BRAND.shortName} FLSH</span>
                </>
              )}
            </div>

            <h1
              className="font-display font-extrabold text-2xl sm:text-4xl leading-tight text-[#0F2118] dark:text-[#ECF5EF]"
              style={{ textWrap: 'balance' }}
            >
              {page.titleAr}
            </h1>

            <p className="font-display font-semibold text-base sm:text-lg text-[#0D4A2E] dark:text-[#FACC15]">
              {page.subtitleAr}
            </p>

            <p className="text-sm sm:text-base text-[#314B3C] dark:text-[#DCE8DF] leading-relaxed max-w-3xl">
              {page.heroSummaryAr}
            </p>

            {formattedDate && (
              <p className="text-[11px] font-medium text-[#42594D] dark:text-[#9EB6A8] pt-1">
                آخر تحديث: <span className="font-mono-num">{formattedDate}</span>
              </p>
            )}
          </div>
        </div>

        {pillars.length > 0 && (
          <div className="mt-8 pt-6 border-t border-[#C9971C]/20 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {pillars.map((pillar) => (
              <div
                key={pillar.id}
                className="ugem-glass-surface rounded-2xl p-4 space-y-2.5"
              >
                <div className="flex items-center gap-2.5 text-[#8A6104] dark:text-[#FACC15]">
                  <GlassIcon3D icon={Icon} tone="gold" size="sm" />
                  <h3 className="font-display font-bold text-sm">{pillar.heading}</h3>
                </div>
                <p className="text-xs leading-relaxed text-[#314B3C] dark:text-[#DCE8DF]">
                  {pillar.body}
                </p>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Contact Info Official Channels (only on contact page) */}
      {page.slug === 'contact' && (
        <section className="ugem-glass-panel rounded-2xl p-6 sm:p-8 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-emerald-950/10 dark:border-white/10">
            <div className="flex items-center gap-3">
              <GlassIcon3D icon={Mail} tone="sky" size="md" />
              <div>
                <h2 className="font-display font-bold text-lg sm:text-xl">
                  {contactInfo?.organizationNameAr || UGEM_BRAND.fullNameAr}
                </h2>
                <p className="text-xs text-[#42594D] dark:text-[#9EB6A8]">
                  {contactInfo?.facultyOfficeAr || 'قسم كلية الآداب والعلوم الإنسانية (FLSH)'}
                </p>
              </div>
            </div>
            {!isPreview && (
              <Link
                to="/student/messages"
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-[#0D4A2E] text-white text-xs font-bold"
              >
                <Send className="h-3.5 w-3.5 text-[#FACC15]" />
                <span>الرسائل الداخلية للطلبة</span>
              </Link>
            )}
          </div>

          {contactChannels.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {contactChannels.map((ch) => {
                const ChIcon = ch.icon;
                const inner = (
                  <div className="h-full rounded-2xl ugem-glass-surface p-4 flex items-start gap-3">
                    <GlassIcon3D icon={ChIcon} tone={ch.tone} size="sm" />
                    <div className="min-w-0 space-y-1">
                      <p className="text-[11px] font-bold text-[#42594D] dark:text-[#9EB6A8]">
                        {ch.label}
                      </p>
                      <p
                        dir={ch.dir || 'rtl'}
                        className="text-sm font-bold text-[#0F2118] dark:text-[#ECF5EF] break-words"
                      >
                        {ch.value}
                      </p>
                    </div>
                  </div>
                );
                if (ch.href) {
                  return (
                    <a
                      key={ch.id}
                      href={ch.href}
                      target={ch.href.startsWith('http') ? '_blank' : undefined}
                      rel={ch.href.startsWith('http') ? 'noopener noreferrer' : undefined}
                      className="block rounded-2xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4A2E]"
                    >
                      {inner}
                    </a>
                  );
                }
                return <div key={ch.id}>{inner}</div>;
              })}
            </div>
          ) : (
            <div className="rounded-2xl border border-[#C9971C]/35 bg-[#EAB308]/10 p-4 text-sm text-[#714E05] dark:text-[#FDE047] leading-relaxed">
              لم تُنشر أرقام هاتف أو بريد إلكتروني خارجي بعد من لوحة «إدارة الصفحات». يمكن للطلبة المسجلين التواصل حالياً عبر خدمة الرسائل الداخلية داخل المنصة.
            </div>
          )}

          {socialLinks.length > 0 && (
            <div className="pt-2 space-y-2.5">
              <p className="text-xs font-bold text-[#42594D] dark:text-[#9EB6A8]">
                الحسابات والروابط الرسمية
              </p>
              <div className="flex flex-wrap gap-2.5">
                {socialLinks.map((social) => (
                  <a
                    key={social.id}
                    href={social.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl ugem-glass-surface text-xs font-bold"
                  >
                    <span>{social.label}</span>
                    <ExternalLink className="h-3.5 w-3.5 text-[#0D4A2E] dark:text-[#FACC15]" />
                  </a>
                ))}
              </div>
            </div>
          )}

          {contactInfo?.additionalNoteAr && (
            <div className="rounded-2xl ugem-glass-surface p-4 text-xs sm:text-sm text-[#314B3C] dark:text-[#DCE8DF] leading-relaxed">
              {contactInfo.additionalNoteAr}
            </div>
          )}
        </section>
      )}

      {/* Feature / Service Cards Grid */}
      {cards.length > 0 && (
        <section className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {cards.map((card, idx) => (
            <article
              key={card.id}
              className="ugem-glass-panel rounded-2xl p-5 sm:p-6 space-y-3"
            >
              <div className="flex items-start gap-3">
                <AnimatedLogo size="sm" showHalo={false} />
                <div className="min-w-0">
                  <span className="text-[11px] font-mono-num font-bold text-[#0D4A2E] dark:text-[#FACC15]">
                    {String(idx + 1).padStart(2, '0')}
                  </span>
                  <h2 className="font-display font-bold text-base sm:text-lg text-[#0F2118] dark:text-[#ECF5EF]">
                    {card.heading}
                  </h2>
                </div>
              </div>
              <p className="text-sm leading-relaxed text-[#314B3C] dark:text-[#DCE8DF]">
                {card.body}
              </p>
              {card.items && card.items.length > 0 && (
                <ul className="space-y-1.5 pt-1">
                  {card.items.map((line, i) => (
                    <li
                      key={`${card.id}-item-${i}`}
                      className="flex items-start gap-2 text-xs sm:text-[13px] text-[#314B3C] dark:text-[#CBE0D3] leading-relaxed"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 rounded-full bg-[#0D4A2E] dark:bg-[#FACC15] shrink-0"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              )}
            </article>
          ))}
        </section>
      )}

      {/* Interactive FAQ Accordion (Zero Animation) */}
      {faqs.length > 0 && (
        <section className="ugem-glass-panel rounded-2xl p-5 sm:p-8 space-y-5">
          <div className="relative">
            <Search className="h-4 w-4 text-[#42594D] dark:text-[#9EB6A8] absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              value={faqQuery}
              onChange={(e) => setFaqQuery(e.target.value)}
              placeholder="ابحث داخل الأسئلة الشائعة..."
              aria-label="ابحث داخل الأسئلة الشائعة"
              className="ugem-glass-input w-full min-h-[44px] rounded-xl pr-10 pl-4 py-2 text-sm"
            />
          </div>

          {filteredFaqs.length === 0 ? (
            <p className="text-sm text-center text-[#42594D] dark:text-[#9EB6A8] py-8">
              لا توجد أسئلة مطابقة لبحثك.
            </p>
          ) : (
            <div className="space-y-3">
              {filteredFaqs.map((faq) => {
                const isOpen = openFaqId === faq.id;
                return (
                  <div
                    key={faq.id}
                    className={`rounded-2xl ugem-glass-surface overflow-hidden ${
                      isOpen ? 'border-[#0D4A2E]/35 dark:border-[#FACC15]/35' : ''
                    }`}
                  >
                    <button
                      type="button"
                      onClick={() => setOpenFaqId(isOpen ? null : faq.id)}
                      aria-expanded={isOpen}
                      className="w-full px-4 sm:px-5 py-4 flex items-center justify-between gap-3 text-right cursor-pointer"
                    >
                      <span className="font-display font-bold text-sm sm:text-base text-[#0F2118] dark:text-[#ECF5EF]">
                        {faq.heading}
                      </span>
                      <ChevronDown
                        className={`h-5 w-5 shrink-0 text-[#0D4A2E] dark:text-[#FACC15] ${
                          isOpen ? 'rotate-180' : ''
                        }`}
                      />
                    </button>
                    {isOpen && (
                      <div className="px-4 sm:px-5 pb-4 pt-2 border-t border-emerald-950/8 dark:border-white/8 text-sm leading-relaxed text-[#314B3C] dark:text-[#DCE8DF]">
                        {faq.body}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Official Article Sections */}
      {articles.length > 0 && (
        <article className="ugem-glass-panel rounded-2xl p-6 sm:p-8 lg:p-10 space-y-6">
          {articles.map((sec, idx) => (
            <section
              key={sec.id}
              className={`pb-6 border-b border-emerald-950/10 dark:border-white/10 last:border-b-0 last:pb-0 space-y-2.5 ${
                sec.kind === 'highlight'
                  ? 'rounded-2xl bg-[#0D4A2E]/6 dark:bg-[#10B981]/10 p-4 border border-[#0D4A2E]/20'
                  : ''
              }`}
            >
              <div className="flex items-center gap-2.5 text-sm sm:text-base font-display font-bold text-[#0D4A2E] dark:text-[#FACC15]">
                <span className="font-mono-num text-xs">
                  {String(idx + 1).padStart(2, '0')}.
                </span>
                <h2>{sec.heading}</h2>
              </div>
              {sec.body && (
                <p className="text-sm sm:text-[15.5px] leading-[1.95] text-[#0F2118] dark:text-[#ECF5EF]">
                  {sec.body}
                </p>
              )}
              {sec.items && sec.items.length > 0 && (
                <ul className="space-y-2 pt-1 pr-1">
                  {sec.items.map((line, i) => (
                    <li
                      key={`${sec.id}-item-${i}`}
                      className="flex items-start gap-2.5 text-sm leading-relaxed text-[#1F3A2B] dark:text-[#DCE8DF]"
                    >
                      <span
                        aria-hidden="true"
                        className="mt-2 h-1.5 w-1.5 rounded-full bg-[#0D4A2E] dark:bg-[#FACC15] shrink-0"
                      />
                      <span>{line}</span>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}

          {page.closingNoteAr && (
            <div className="pt-2">
              <div className="ugem-glass-surface rounded-2xl border-[#C9971C]/35 px-5 py-4 flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
                <GlassIcon3D icon={Sparkles} tone="gold" size="sm" />
                <p className="font-display font-bold text-sm sm:text-base text-[#0F2118] dark:text-[#FEF9C3]">
                  {page.closingNoteAr}
                </p>
              </div>
            </div>
          )}
        </article>
      )}

      {/* Closing note when there are no article sections */}
      {articles.length === 0 && page.closingNoteAr && (
        <div className="ugem-glass-surface rounded-2xl border-[#C9971C]/35 px-5 py-4 flex flex-col sm:flex-row items-center justify-center gap-3 text-center">
          <AnimatedLogo size="sm" showHalo={false} />
          <p className="font-display font-bold text-sm sm:text-base text-[#0F2118] dark:text-[#FEF9C3]">
            {page.closingNoteAr}
          </p>
        </div>
      )}

      {/* Related institutional & legal pages navigation */}
      {!isPreview && otherPages.length > 0 && (
        <section className="ugem-glass-panel rounded-2xl p-5 sm:p-6 space-y-3">
          <h2 className="font-display font-bold text-sm sm:text-base text-[#0D4A2E] dark:text-[#FACC15]">
            تصفح بقية الصفحات التعريفية والقانونية
          </h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-2.5">
            {otherPages.map((item) => {
              const ItemIcon = resolveSitePageIcon(item.iconKey);
              return (
                <Link
                  key={item.slug}
                  to={item.routePath}
                  className="ugem-glass-surface rounded-xl px-3 py-2.5 flex items-center gap-2.5 text-xs font-bold hover:border-[#0D4A2E]/35"
                >
                  <ItemIcon className="h-4 w-4 text-[#0D4A2E] dark:text-[#FACC15] shrink-0" />
                  <span className="truncate">{item.titleAr}</span>
                </Link>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
}
