import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { EyeOff, Loader2 } from 'lucide-react';
import { InstitutionalPageView } from '../components/InstitutionalPageView';
import { useAuth } from '../contexts/AuthContext';
import { buildFallbackPageDto } from '../data/institutionalPagesDefaults';
import { useSitePages } from '../hooks/useSitePages';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { PublicLayout } from '../layouts/PublicLayout';
import type { InstitutionalPageSlug, SiteContactInfoDto, SitePageDto } from '../types';

interface InstitutionalPageProps {
  slug: InstitutionalPageSlug;
}

export function InstitutionalPage({ slug }: InstitutionalPageProps) {
  const { adminProfile, studentToken } = useAuth();
  const { pages, contactInfo: cachedContact } = useSitePages();

  const [page, setPage] = useState<SitePageDto>(() => buildFallbackPageDto(slug));
  const [contactInfo, setContactInfo] = useState<SiteContactInfoDto | null>(cachedContact);
  const [loading, setLoading] = useState(true);
  const [hiddenNotice, setHiddenNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setHiddenNotice(null);
    setPage(buildFallbackPageDto(slug));

    fetch(`/api/pages/${encodeURIComponent(slug)}`)
      .then(async (res) => {
        const json = await res.json().catch(() => ({}));
        if (!active) return;
        if (res.status === 404 && json?.code === 'PAGE_HIDDEN') {
          setHiddenNotice(json.error || 'هذه الصفحة مخفية حالياً من قِبل إدارة الاتحاد.');
          return;
        }
        if (res.ok && json.page) {
          setPage(json.page as SitePageDto);
          if (json.contactInfo) {
            setContactInfo(json.contactInfo as SiteContactInfoDto);
          }
        }
      })
      .catch(() => {
        // Keep graceful default institutional content on transient offline errors
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [slug]);

  useEffect(() => {
    if (slug === 'contact' && !contactInfo && cachedContact) {
      setContactInfo(cachedContact);
    }
  }, [slug, contactInfo, cachedContact]);

  const innerContent = hiddenNotice ? (
    <div className="max-w-3xl mx-auto px-4 sm:px-6 py-16 text-center space-y-5">
      <div className="ugem-glass-panel rounded-3xl p-8 sm:p-10 space-y-4">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center text-[#9A6704] dark:text-[#FACC15]">
          <EyeOff className="h-7 w-7" />
        </div>
        <h1 className="font-display font-bold text-2xl">الصفحة غير متاحة حالياً</h1>
        <p className="text-sm text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed">
          {hiddenNotice}
        </p>
        <div className="pt-2">
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white text-sm font-bold shadow-sm hover:brightness-110 transition-all"
          >
            العودة إلى الصفحة الرئيسية
          </Link>
        </div>
      </div>
    </div>
  ) : loading && !page.id ? (
    <div className="space-y-4">
      <InstitutionalPageView
        page={page}
        contactInfo={contactInfo}
        relatedPages={pages}
      />
      <div className="flex justify-center pb-4">
        <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
          <span>جارٍ مزامنة آخر نسخة من الخادم...</span>
        </span>
      </div>
    </div>
  ) : (
    <InstitutionalPageView
      page={page}
      contactInfo={contactInfo}
      relatedPages={pages}
    />
  );

  if (adminProfile) {
    return (
      <DashboardLayout role="admin" pageTitle={hiddenNotice ? 'صفحة مخفية' : page.titleAr}>
        {innerContent}
      </DashboardLayout>
    );
  }

  if (studentToken) {
    return (
      <DashboardLayout role="student" pageTitle={hiddenNotice ? 'صفحة مخفية' : page.titleAr}>
        {innerContent}
      </DashboardLayout>
    );
  }

  return <PublicLayout>{innerContent}</PublicLayout>;
}
