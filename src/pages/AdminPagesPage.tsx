import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  ArrowDown,
  ArrowUp,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  FileEdit,
  Loader2,
  Mail,
  Plus,
  RotateCcw,
  Save,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { InstitutionalPageView, resolveSitePageIcon } from '../components/InstitutionalPageView';
import { GlassIcon3D, type GlassIconTone } from '../components/glass/GlassIcon3D';
import { useAuth } from '../contexts/AuthContext';
import { refreshSitePagesCache } from '../hooks/useSitePages';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { adminAuthFetch } from '../lib/firebase';
import type {
  SiteContactInfoDto,
  SitePageDto,
  SitePageSection,
  SitePageSectionKind,
} from '../types';

const TONE_OPTIONS: Array<{ value: GlassIconTone; label: string }> = [
  { value: 'emerald', label: 'زمردي (U.G.E.M)' },
  { value: 'gold', label: 'ذهبي ملكي' },
  { value: 'teal', label: 'أخضر بحري' },
  { value: 'sky', label: 'سماوي' },
  { value: 'violet', label: 'بنفسجي' },
  { value: 'neutral', label: 'محايد زجاجي' },
];

const SECTION_KIND_OPTIONS: Array<{ value: SitePageSectionKind; label: string }> = [
  { value: 'article', label: 'فقرة / بند رسمي' },
  { value: 'card', label: 'بطاقة خدمة / توضيح' },
  { value: 'faq', label: 'سؤال وجواب (FAQ)' },
  { value: 'pillar', label: 'ركيزة تعريفية (شريط العلوي)' },
  { value: 'highlight', label: 'تنبيه مميز' },
];

const EMPTY_CONTACT: SiteContactInfoDto = {
  organizationNameAr: 'الاتحاد العام للطلبة الموريتانيين (U.G.E.M)',
  facultyOfficeAr: 'قسم كلية الآداب والعلوم الإنسانية (FLSH)',
  email: '',
  phone: '',
  whatsapp: '',
  addressAr: '',
  workingHoursAr: '',
  facebookUrl: '',
  instagramUrl: '',
  telegramUrl: '',
  xUrl: '',
  additionalNoteAr: '',
  updatedAt: new Date().toISOString(),
};

export function AdminPagesPage() {
  const { adminProfile } = useAuth();
  const [activeTab, setActiveTab] = useState<'pages' | 'contact'>('pages');
  const [pages, setPages] = useState<SitePageDto[]>([]);
  const [selectedSlug, setSelectedSlug] = useState<string>('about');
  const [draft, setDraft] = useState<SitePageDto | null>(null);
  const [contactDraft, setContactDraft] = useState<SiteContactInfoDto>(EMPTY_CONTACT);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [togglingSlug, setTogglingSlug] = useState<string | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);
  const [previewOpen, setPreviewOpen] = useState(false);
  const [feedback, setFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  const loadPages = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminAuthFetch('/api/admin/pages');
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ ok: false, text: json.error || 'تعذر تحميل الصفحات التعريفية.' });
        return;
      }
      const list = Array.isArray(json.pages) ? (json.pages as SitePageDto[]) : [];
      setPages(list);
      if (json.contactInfo) {
        const ci = json.contactInfo as SiteContactInfoDto;
        setContactDraft({
          ...EMPTY_CONTACT,
          ...ci,
          email: ci.email || '',
          phone: ci.phone || '',
          whatsapp: ci.whatsapp || '',
          addressAr: ci.addressAr || '',
          workingHoursAr: ci.workingHoursAr || '',
          facebookUrl: ci.facebookUrl || '',
          instagramUrl: ci.instagramUrl || '',
          telegramUrl: ci.telegramUrl || '',
          xUrl: ci.xUrl || '',
          additionalNoteAr: ci.additionalNoteAr || '',
        });
      }
      if (list.length > 0) {
        setSelectedSlug((prev) => (list.some((p) => p.slug === prev) ? prev : list[0].slug));
      }
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بالخادم لتحميل الصفحات.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminProfile?.isSuperAdmin) {
      void loadPages();
    } else {
      setLoading(false);
    }
  }, [adminProfile, loadPages]);

  useEffect(() => {
    const found = pages.find((p) => p.slug === selectedSlug);
    if (found) {
      setDraft({
        ...found,
        sections: found.sections.map((s) => ({
          ...s,
          items: s.items ? [...s.items] : undefined,
        })),
      });
      setConfirmReset(false);
    }
  }, [selectedSlug, pages]);

  const handleSavePage = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await adminAuthFetch(`/api/admin/pages/${encodeURIComponent(draft.slug)}`, {
        method: 'PUT',
        body: JSON.stringify({
          titleAr: draft.titleAr,
          subtitleAr: draft.subtitleAr,
          heroSummaryAr: draft.heroSummaryAr,
          closingNoteAr: draft.closingNoteAr || '',
          tone: draft.tone,
          displayOrder: draft.displayOrder,
          isPublished: draft.isPublished,
          showInNav: draft.showInNav,
          showInFooter: draft.showInFooter,
          sections: draft.sections,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ ok: false, text: json.error || 'تعذر حفظ تعديلات الصفحة.' });
        return;
      }
      const updated = json.page as SitePageDto;
      setPages((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
      setFeedback({ ok: true, text: json.message || 'تم حفظ ونشر التعديلات بنجاح.' });
      void refreshSitePagesCache();
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بالخادم أثناء الحفظ.' });
    } finally {
      setSaving(false);
    }
  };

  const handleToggleVisibility = async (target: SitePageDto) => {
    setTogglingSlug(target.slug);
    setFeedback(null);
    try {
      const res = await adminAuthFetch(
        `/api/admin/pages/${encodeURIComponent(target.slug)}/visibility`,
        {
          method: 'PATCH',
          body: JSON.stringify({
            isPublished: !target.isPublished,
            showInNav: target.showInNav,
            showInFooter: target.showInFooter,
          }),
        }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ ok: false, text: json.error || 'تعذر تحديث حالة إظهار الصفحة.' });
        return;
      }
      const updated = json.page as SitePageDto;
      setPages((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
      setFeedback({ ok: true, text: json.message || 'تم تحديث حالة الصفحة.' });
      void refreshSitePagesCache();
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setTogglingSlug(null);
    }
  };

  const handleResetDefault = async () => {
    if (!draft) return;
    setSaving(true);
    setFeedback(null);
    try {
      const res = await adminAuthFetch(
        `/api/admin/pages/${encodeURIComponent(draft.slug)}/reset`,
        { method: 'POST' }
      );
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ ok: false, text: json.error || 'تعذر استعادة النص الافتراضي.' });
        return;
      }
      const updated = json.page as SitePageDto;
      setPages((prev) => prev.map((p) => (p.slug === updated.slug ? updated : p)));
      setConfirmReset(false);
      setFeedback({ ok: true, text: json.message || 'تمت استعادة النص الرسمي الافتراضي.' });
      void refreshSitePagesCache();
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveContact = async (event: React.FormEvent) => {
    event.preventDefault();
    setSaving(true);
    setFeedback(null);
    try {
      const res = await adminAuthFetch('/api/admin/contact-info', {
        method: 'PUT',
        body: JSON.stringify(contactDraft),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ ok: false, text: json.error || 'تعذر حفظ معلومات التواصل.' });
        return;
      }
      if (json.contactInfo) {
        const ci = json.contactInfo as SiteContactInfoDto;
        setContactDraft({
          ...EMPTY_CONTACT,
          ...ci,
          email: ci.email || '',
          phone: ci.phone || '',
          whatsapp: ci.whatsapp || '',
          addressAr: ci.addressAr || '',
          workingHoursAr: ci.workingHoursAr || '',
          facebookUrl: ci.facebookUrl || '',
          instagramUrl: ci.instagramUrl || '',
          telegramUrl: ci.telegramUrl || '',
          xUrl: ci.xUrl || '',
          additionalNoteAr: ci.additionalNoteAr || '',
        });
      }
      setFeedback({ ok: true, text: json.message || 'تم حفظ معلومات التواصل بنجاح.' });
      void refreshSitePagesCache();
    } catch {
      setFeedback({ ok: false, text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setSaving(false);
    }
  };

  const updateSection = (idx: number, patch: Partial<SitePageSection>) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const next = [...prev.sections];
      next[idx] = { ...next[idx], ...patch };
      return { ...prev, sections: next };
    });
  };

  const addSection = () => {
    setDraft((prev) => {
      if (!prev) return prev;
      const defaultKind: SitePageSection['kind'] =
        prev.slug === 'faq' ? 'faq' : prev.slug === 'what-we-offer' ? 'card' : 'article';
      return {
        ...prev,
        sections: [
          ...prev.sections,
          {
            id: `sec-${Date.now()}`,
            heading: defaultKind === 'faq' ? 'سؤال جديد' : 'عنوان القسم الجديد',
            body: '',
            kind: defaultKind,
          },
        ],
      };
    });
  };

  const removeSection = (idx: number) => {
    setDraft((prev) => {
      if (!prev) return prev;
      return { ...prev, sections: prev.sections.filter((_, i) => i !== idx) };
    });
  };

  const moveSection = (idx: number, direction: -1 | 1) => {
    setDraft((prev) => {
      if (!prev) return prev;
      const targetIdx = idx + direction;
      if (targetIdx < 0 || targetIdx >= prev.sections.length) return prev;
      const next = [...prev.sections];
      const temp = next[idx];
      next[idx] = next[targetIdx];
      next[targetIdx] = temp;
      return { ...prev, sections: next };
    });
  };

  if (!adminProfile?.isSuperAdmin) {
    return (
      <DashboardLayout role="admin" pageTitle="إدارة الصفحات">
        <div className="ugem-glass-panel rounded-3xl p-8 text-center space-y-3">
          <div className="mx-auto h-12 w-12 rounded-2xl bg-rose-500/15 text-[#B91C1C] dark:text-[#FCA5A5] flex items-center justify-center">
            <ShieldAlert className="h-6 w-6" />
          </div>
          <h2 className="font-display font-bold text-lg">صلاحية حصرية لرئيس الاتحاد</h2>
          <p className="text-sm text-[#4B6255] dark:text-[#9AB3A4]">
            تعديل الصفحات التعريفية والقانونية ومعلومات التواصل متاح لحساب الرئيس الأعلى فقط.
          </p>
        </div>
      </DashboardLayout>
    );
  }

  return (
    <DashboardLayout role="admin" pageTitle="إدارة الصفحات">
      {/* Header Banner */}
      <div className="ugem-glass-panel rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <GlassIcon3D icon={FileEdit} tone="gold" size="md" floating />
          <div>
            <h2 className="font-display font-extrabold text-lg sm:text-xl">
              إدارة الصفحات التعريفية والقانونية
            </h2>
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5">
              عدّل العناوين والنصوص، أظهر أو أخفِ الصفحات، وحدّث معلومات التواصل الرسمية مباشرة.
            </p>
          </div>
        </div>

        <div className="inline-flex items-center gap-1.5 p-1 rounded-2xl ugem-glass-surface shrink-0">
          <button
            type="button"
            onClick={() => setActiveTab('pages')}
            className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'pages'
                ? 'bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white shadow-sm'
                : 'text-[#4B6255] dark:text-[#9AB3A4] hover:text-[#0F2118] dark:hover:text-white'
            }`}
          >
            <FileEdit className="h-3.5 w-3.5" />
            <span>الصفحات ({pages.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contact')}
            className={`min-h-[38px] px-4 py-1.5 rounded-xl text-xs font-bold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'contact'
                ? 'bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white shadow-sm'
                : 'text-[#4B6255] dark:text-[#9AB3A4] hover:text-[#0F2118] dark:hover:text-white'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            <span>معلومات التواصل</span>
          </button>
        </div>
      </div>

      {feedback && (
        <div
          role={feedback.ok ? 'status' : 'alert'}
          className={`rounded-2xl border p-4 flex items-center justify-between gap-3 text-sm font-semibold ${
            feedback.ok
              ? 'border-emerald-500/40 bg-emerald-500/12 text-[#0D4A2E] dark:text-[#34D399]'
              : 'border-rose-500/40 bg-rose-500/12 text-[#B91C1C] dark:text-[#FCA5A5]'
          }`}
        >
          <span className="inline-flex items-center gap-2">
            {feedback.ok ? (
              <CheckCircle2 className="h-4 w-4 shrink-0" />
            ) : (
              <AlertCircle className="h-4 w-4 shrink-0" />
            )}
            <span>{feedback.text}</span>
          </span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="إغلاق التنبيه"
            className="cursor-pointer opacity-75 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {loading ? (
        <div className="ugem-glass-panel rounded-3xl py-16 flex flex-col items-center justify-center gap-3">
          <Loader2 className="h-8 w-8 animate-spin text-[#0D4A2E] dark:text-[#FACC15]" />
          <p className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
            جارٍ تحميل بيانات الصفحات...
          </p>
        </div>
      ) : activeTab === 'contact' ? (
        <form onSubmit={handleSaveContact} className="ugem-glass-panel rounded-3xl p-5 sm:p-7 space-y-5">
          <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-emerald-950/10 dark:border-white/10">
            <div>
              <h3 className="font-display font-bold text-base sm:text-lg">
                بيانات التواصل الرسمية المعروضة في صفحة «اتصل بنا»
              </h3>
              <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5">
                اترك أي حقل فارغاً إذا لم ترغب في عرضه للزوار حالياً.
              </p>
            </div>
            <Link
              to="/contact"
              target="_blank"
              className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl ugem-glass-surface text-xs font-bold hover:border-emerald-500/40"
            >
              <ExternalLink className="h-3.5 w-3.5" />
              <span>فتح صفحة اتصل بنا</span>
            </Link>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold mb-1.5">اسم المؤسسة</label>
              <input
                type="text"
                required
                value={contactDraft.organizationNameAr}
                onChange={(e) =>
                  setContactDraft((p) => ({ ...p, organizationNameAr: e.target.value }))
                }
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">القسم / المكتب الطلابي</label>
              <input
                type="text"
                required
                value={contactDraft.facultyOfficeAr}
                onChange={(e) =>
                  setContactDraft((p) => ({ ...p, facultyOfficeAr: e.target.value }))
                }
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">البريد الإلكتروني الرسمي</label>
              <input
                type="email"
                dir="ltr"
                value={contactDraft.email || ''}
                onChange={(e) => setContactDraft((p) => ({ ...p, email: e.target.value }))}
                placeholder="contact@example.com"
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">رقم الهاتف الرسمي</label>
              <input
                type="text"
                dir="ltr"
                value={contactDraft.phone || ''}
                onChange={(e) => setContactDraft((p) => ({ ...p, phone: e.target.value }))}
                placeholder="+222 XXXXXXXX"
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">رقم واتساب (اختياري)</label>
              <input
                type="text"
                dir="ltr"
                value={contactDraft.whatsapp || ''}
                onChange={(e) => setContactDraft((p) => ({ ...p, whatsapp: e.target.value }))}
                placeholder="+222 XXXXXXXX"
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">أوقات العمل والتواصل</label>
              <input
                type="text"
                value={contactDraft.workingHoursAr || ''}
                onChange={(e) =>
                  setContactDraft((p) => ({ ...p, workingHoursAr: e.target.value }))
                }
                placeholder="مثال: من السبت إلى الخميس، 09:00 – 16:00"
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1.5">المقر / العنوان</label>
              <input
                type="text"
                value={contactDraft.addressAr || ''}
                onChange={(e) => setContactDraft((p) => ({ ...p, addressAr: e.target.value }))}
                placeholder="مثال: كلية الآداب والعلوم الإنسانية – جامعة نواكشوط"
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">رابط Facebook (اختياري)</label>
              <input
                type="url"
                dir="ltr"
                value={contactDraft.facebookUrl || ''}
                onChange={(e) => setContactDraft((p) => ({ ...p, facebookUrl: e.target.value }))}
                placeholder="https://facebook.com/..."
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">رابط Instagram (اختياري)</label>
              <input
                type="url"
                dir="ltr"
                value={contactDraft.instagramUrl || ''}
                onChange={(e) => setContactDraft((p) => ({ ...p, instagramUrl: e.target.value }))}
                placeholder="https://instagram.com/..."
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">رابط Telegram (اختياري)</label>
              <input
                type="url"
                dir="ltr"
                value={contactDraft.telegramUrl || ''}
                onChange={(e) => setContactDraft((p) => ({ ...p, telegramUrl: e.target.value }))}
                placeholder="https://t.me/..."
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-mono-num"
              />
            </div>

            <div>
              <label className="block text-xs font-bold mb-1.5">رابط X / Twitter (اختياري)</label>
              <input
                type="url"
                dir="ltr"
                value={contactDraft.xUrl || ''}
                onChange={(e) => setContactDraft((p) => ({ ...p, xUrl: e.target.value }))}
                placeholder="https://x.com/..."
                className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-xs font-mono-num"
              />
            </div>

            <div className="sm:col-span-2">
              <label className="block text-xs font-bold mb-1.5">ملاحظة إضافية للزوار والطلبة</label>
              <textarea
                rows={3}
                value={contactDraft.additionalNoteAr || ''}
                onChange={(e) =>
                  setContactDraft((p) => ({ ...p, additionalNoteAr: e.target.value }))
                }
                className="ugem-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm resize-y"
              />
            </div>
          </div>

          <div className="pt-2 flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white text-sm font-bold shadow-md hover:brightness-110 disabled:opacity-60 cursor-pointer"
            >
              {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4 text-[#FACC15]" />}
              <span>حفظ ونشر معلومات التواصل</span>
            </button>
          </div>
        </form>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Pages List Column */}
          <aside className="lg:col-span-4 space-y-2.5">
            {pages.map((p) => {
              const Icon = resolveSitePageIcon(p.iconKey);
              const isSelected = p.slug === selectedSlug;
              return (
                <div
                  key={p.slug}
                  className={`rounded-2xl border p-3.5 transition-all ${
                    isSelected
                      ? 'ugem-glass-panel border-emerald-500/55 dark:border-amber-400/50 ring-1 ring-emerald-500/20'
                      : 'ugem-glass-surface hover:border-emerald-500/35'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2.5">
                    <button
                      type="button"
                      onClick={() => setSelectedSlug(p.slug)}
                      className="flex-1 flex items-center gap-3 text-right min-w-0 cursor-pointer"
                    >
                      <GlassIcon3D
                        icon={Icon}
                        tone={isSelected ? 'gold' : p.tone}
                        size="sm"
                        interactive={false}
                      />
                      <div className="min-w-0">
                        <p className="font-display font-bold text-sm truncate">{p.titleAr}</p>
                        <p className="text-[11px] font-mono-num text-[#4B6255] dark:text-[#9AB3A4] truncate" dir="ltr">
                          {p.routePath}
                        </p>
                      </div>
                    </button>

                    <button
                      type="button"
                      disabled={togglingSlug === p.slug}
                      onClick={() => handleToggleVisibility(p)}
                      title={p.isPublished ? 'إخفاء الصفحة عن الزوار' : 'إظهار الصفحة للزوار'}
                      className={`inline-flex items-center gap-1 min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-bold border cursor-pointer shrink-0 transition-colors ${
                        p.isPublished
                          ? 'bg-emerald-500/12 border-emerald-500/35 text-[#0D4A2E] dark:text-[#34D399]'
                          : 'bg-amber-500/12 border-amber-500/35 text-[#9A6704] dark:text-[#FACC15]'
                      }`}
                    >
                      {togglingSlug === p.slug ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : p.isPublished ? (
                        <Eye className="h-3 w-3" />
                      ) : (
                        <EyeOff className="h-3 w-3" />
                      )}
                      <span>{p.isPublished ? 'ظاهرة' : 'مخفية'}</span>
                    </button>
                  </div>
                </div>
              );
            })}
          </aside>

          {/* Editor Column */}
          <div className="lg:col-span-8">
            {draft ? (
              <form onSubmit={handleSavePage} className="ugem-glass-panel rounded-3xl p-5 sm:p-7 space-y-5">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-emerald-950/10 dark:border-white/10">
                  <div>
                    <h3 className="font-display font-extrabold text-lg">{draft.titleAr}</h3>
                    <p className="text-[11px] font-mono-num text-[#4B6255] dark:text-[#9AB3A4]" dir="ltr">
                      {draft.routePath}
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => setPreviewOpen(true)}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl ugem-glass-surface text-xs font-bold hover:border-amber-400/50 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5 text-[#0D4A2E] dark:text-[#FACC15]" />
                      <span>معاينة قبل النشر</span>
                    </button>
                    <Link
                      to={draft.routePath}
                      target="_blank"
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl ugem-glass-surface text-xs font-bold hover:border-emerald-500/40"
                    >
                      <ExternalLink className="h-3.5 w-3.5" />
                      <span>عرض مباشر</span>
                    </Link>
                  </div>
                </div>

                {/* Basic fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-bold mb-1.5">عنوان الصفحة</label>
                    <input
                      type="text"
                      required
                      maxLength={140}
                      value={draft.titleAr}
                      onChange={(e) => setDraft({ ...draft, titleAr: e.target.value })}
                      className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm font-bold"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="block text-xs font-bold mb-1.5">الطابع اللوني</label>
                      <select
                        value={draft.tone}
                        onChange={(e) =>
                          setDraft({ ...draft, tone: e.target.value as GlassIconTone })
                        }
                        className="ugem-glass-input w-full min-h-[42px] rounded-xl px-2.5 py-2 text-xs font-semibold"
                      >
                        {TONE_OPTIONS.map((t) => (
                          <option key={t.value} value={t.value}>
                            {t.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className="block text-xs font-bold mb-1.5">الترتيب</label>
                      <input
                        type="number"
                        min={1}
                        max={50}
                        value={draft.displayOrder}
                        onChange={(e) =>
                          setDraft({
                            ...draft,
                            displayOrder: Math.max(1, Math.min(50, Number(e.target.value) || 1)),
                          })
                        }
                        className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3 py-2 text-sm font-mono-num"
                      />
                    </div>
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1.5">العنوان الفرعي</label>
                    <input
                      type="text"
                      maxLength={260}
                      value={draft.subtitleAr}
                      onChange={(e) => setDraft({ ...draft, subtitleAr: e.target.value })}
                      className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <label className="block text-xs font-bold mb-1.5">المقدمة / الملخص التعريفي</label>
                    <textarea
                      rows={3}
                      maxLength={1200}
                      value={draft.heroSummaryAr}
                      onChange={(e) => setDraft({ ...draft, heroSummaryAr: e.target.value })}
                      className="ugem-glass-input w-full rounded-xl px-3.5 py-2.5 text-sm resize-y"
                    />
                  </div>
                </div>

                {/* Visibility flags */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  <label className="ugem-glass-surface rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer">
                    <span>إظهار الصفحة للزوار</span>
                    <input
                      type="checkbox"
                      checked={draft.isPublished}
                      onChange={(e) => setDraft({ ...draft, isPublished: e.target.checked })}
                      className="h-4 w-4 accent-[#0D4A2E]"
                    />
                  </label>
                  <label className="ugem-glass-surface rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer">
                    <span>في قائمة «عن النظام»</span>
                    <input
                      type="checkbox"
                      checked={draft.showInNav}
                      onChange={(e) => setDraft({ ...draft, showInNav: e.target.checked })}
                      className="h-4 w-4 accent-[#0D4A2E]"
                    />
                  </label>
                  <label className="ugem-glass-surface rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2 text-xs font-bold cursor-pointer">
                    <span>في تذييل الموقع Footer</span>
                    <input
                      type="checkbox"
                      checked={draft.showInFooter}
                      onChange={(e) => setDraft({ ...draft, showInFooter: e.target.checked })}
                      className="h-4 w-4 accent-[#0D4A2E]"
                    />
                  </label>
                </div>

                {/* Sections Editor */}
                <div className="space-y-3 pt-2 border-t border-emerald-950/10 dark:border-white/10">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h4 className="font-display font-bold text-sm sm:text-base">
                      أقسام ومحتوى الصفحة ({draft.sections.length})
                    </h4>
                    <button
                      type="button"
                      onClick={addSection}
                      className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/35 text-[#0D4A2E] dark:text-[#34D399] text-xs font-bold cursor-pointer hover:bg-emerald-500/22"
                    >
                      <Plus className="h-3.5 w-3.5" />
                      <span>إضافة قسم جديد</span>
                    </button>
                  </div>

                  {draft.sections.length === 0 ? (
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] text-center py-6 ugem-glass-surface rounded-2xl">
                      لا توجد أقسام بعد. اضغط «إضافة قسم جديد» لإضافة نص أو سؤال أو بطاقة.
                    </p>
                  ) : (
                    <div className="space-y-3">
                      {draft.sections.map((sec, idx) => (
                        <div
                          key={sec.id}
                          className="ugem-glass-surface rounded-2xl p-4 space-y-3 border"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono-num text-xs font-bold text-[#0D4A2E] dark:text-[#FACC15]">
                                #{idx + 1}
                              </span>
                              <select
                                value={sec.kind || 'article'}
                                onChange={(e) =>
                                  updateSection(idx, {
                                    kind: e.target.value as SitePageSectionKind,
                                  })
                                }
                                className="ugem-glass-input rounded-lg px-2.5 py-1 text-[11px] font-bold"
                              >
                                {SECTION_KIND_OPTIONS.map((opt) => (
                                  <option key={opt.value} value={opt.value}>
                                    {opt.label}
                                  </option>
                                ))}
                              </select>
                            </div>
                            <div className="flex items-center gap-1">
                              <button
                                type="button"
                                disabled={idx === 0}
                                onClick={() => moveSection(idx, -1)}
                                aria-label="تحريك لأعلى"
                                className="h-7 w-7 rounded-lg ugem-glass-surface inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowUp className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                disabled={idx === draft.sections.length - 1}
                                onClick={() => moveSection(idx, 1)}
                                aria-label="تحريك لأسفل"
                                className="h-7 w-7 rounded-lg ugem-glass-surface inline-flex items-center justify-center disabled:opacity-35 cursor-pointer"
                              >
                                <ArrowDown className="h-3.5 w-3.5" />
                              </button>
                              <button
                                type="button"
                                onClick={() => removeSection(idx)}
                                aria-label="حذف القسم"
                                className="h-7 w-7 rounded-lg bg-rose-500/10 text-[#B91C1C] dark:text-[#FCA5A5] inline-flex items-center justify-center cursor-pointer hover:bg-rose-500/20"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </div>

                          <input
                            type="text"
                            value={sec.heading}
                            onChange={(e) => updateSection(idx, { heading: e.target.value })}
                            placeholder={sec.kind === 'faq' ? 'نص السؤال' : 'عنوان القسم'}
                            className="ugem-glass-input w-full min-h-[40px] rounded-xl px-3 py-1.5 text-sm font-bold"
                          />

                          <textarea
                            rows={sec.kind === 'pillar' ? 2 : 3}
                            value={sec.body}
                            onChange={(e) => updateSection(idx, { body: e.target.value })}
                            placeholder={sec.kind === 'faq' ? 'نص الإجابة' : 'محتوى القسم'}
                            className="ugem-glass-input w-full rounded-xl px-3 py-2 text-xs sm:text-sm resize-y"
                          />

                          {sec.kind !== 'faq' && sec.kind !== 'pillar' && (
                            <div>
                              <label className="block text-[11px] font-semibold text-[#4B6255] dark:text-[#9AB3A4] mb-1">
                                نقاط فرعية اختيارية (كل سطر يمثل نقطة مستقلة)
                              </label>
                              <textarea
                                rows={2}
                                value={(sec.items || []).join('\n')}
                                onChange={(e) => {
                                  const lines = e.target.value.split('\n');
                                  updateSection(idx, {
                                    items: lines.some((l) => l.trim().length > 0)
                                      ? lines
                                      : undefined,
                                  });
                                }}
                                placeholder="النقطة الأولى&#10;النقطة الثانية"
                                className="ugem-glass-input w-full rounded-xl px-3 py-2 text-xs resize-y"
                              />
                            </div>
                          )}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Closing note */}
                <div>
                  <label className="block text-xs font-bold mb-1.5">
                    ملاحظة ختامية في أسفل الصفحة (اختياري)
                  </label>
                  <input
                    type="text"
                    maxLength={600}
                    value={draft.closingNoteAr || ''}
                    onChange={(e) => setDraft({ ...draft, closingNoteAr: e.target.value })}
                    className="ugem-glass-input w-full min-h-[42px] rounded-xl px-3.5 py-2 text-sm"
                  />
                </div>

                {/* Actions */}
                <div className="pt-3 border-t border-emerald-950/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    {confirmReset ? (
                      <div className="inline-flex items-center gap-2 rounded-xl border border-amber-500/45 bg-amber-500/12 px-3 py-1.5 text-xs">
                        <span className="font-bold text-[#9A6704] dark:text-[#FACC15]">
                          استعادة النص الافتراضي؟
                        </span>
                        <button
                          type="button"
                          onClick={handleResetDefault}
                          disabled={saving}
                          className="font-extrabold text-[#B91C1C] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                        >
                          نعم، استعادة
                        </button>
                        <button
                          type="button"
                          onClick={() => setConfirmReset(false)}
                          className="font-bold text-[#4B6255] dark:text-[#9AB3A4] hover:underline cursor-pointer"
                        >
                          إلغاء
                        </button>
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => setConfirmReset(true)}
                        className="inline-flex items-center gap-1.5 min-h-[40px] px-3.5 py-2 rounded-xl ugem-glass-surface text-xs font-bold text-[#4B6255] dark:text-[#9AB3A4] hover:text-[#9A6704] dark:hover:text-[#FACC15] cursor-pointer"
                      >
                        <RotateCcw className="h-3.5 w-3.5" />
                        <span>استعادة النص الرسمي الافتراضي</span>
                      </button>
                    )}
                  </div>

                  <button
                    type="submit"
                    disabled={saving}
                    className="inline-flex items-center gap-2 min-h-[44px] px-6 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white text-sm font-bold shadow-md hover:brightness-110 disabled:opacity-60 cursor-pointer"
                  >
                    {saving ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Save className="h-4 w-4 text-[#FACC15]" />
                    )}
                    <span>حفظ ونشر مباشرة</span>
                  </button>
                </div>
              </form>
            ) : null}
          </div>
        </div>
      )}

      {/* Live Preview Modal */}
      {previewOpen && draft && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-[#06120C]/75"
          role="dialog"
          aria-modal="true"
          aria-label="معاينة الصفحة قبل النشر"
        >
          <div className="w-full max-w-5xl max-h-[90vh] flex flex-col rounded-3xl ugem-glass-panel overflow-hidden border border-amber-400/45">
            <div className="px-5 py-3.5 ugem-glass-bar border-b border-emerald-950/10 dark:border-white/10 flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-sm font-bold text-[#0D4A2E] dark:text-[#FACC15]">
                <Eye className="h-4 w-4" />
                <span>معاينة قبل النشر: {draft.titleAr}</span>
              </div>
              <button
                type="button"
                onClick={() => setPreviewOpen(false)}
                aria-label="إغلاق المعاينة"
                className="h-9 w-9 rounded-xl ugem-glass-surface inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-2 sm:p-4 bg-gradient-to-b from-emerald-500/5 to-transparent">
              <InstitutionalPageView
                page={draft}
                contactInfo={draft.slug === 'contact' ? contactDraft : null}
                isPreview
              />
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
