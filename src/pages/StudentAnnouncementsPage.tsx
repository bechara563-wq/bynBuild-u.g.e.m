import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Megaphone, Search } from 'lucide-react';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard, GlassSkeleton } from '../components/glass/GlassPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';

interface PublicAnnouncementItem {
  id: number;
  title: string;
  content: string;
  publishedAt: string;
  authorName: string | null;
}

export function StudentAnnouncementsPage() {
  const navigate = useNavigate();
  const { studentToken, studentProfile, studentFetch, signOutStudent } = useAuth();

  const [items, setItems] = useState<PublicAnnouncementItem[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadAnnouncements = useCallback(async () => {
    if (!studentToken) return;
    try {
      setLoading(true);
      const res = await studentFetch('/api/student/announcements');
      if (res.status === 401) {
        signOutStudent();
        navigate('/student/login', { replace: true });
        return;
      }
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'تعذر تحميل الإعلانات.');
        return;
      }
      setItems(json.announcements || []);
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }, [studentToken, studentFetch, signOutStudent, navigate]);

  useEffect(() => {
    if (!studentToken) {
      navigate('/student/login', { replace: true });
      return;
    }
    void loadAnnouncements();
  }, [studentToken, navigate, loadAnnouncements]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return items;
    return items.filter(
      (i) =>
        i.title.toLowerCase().includes(q) ||
        i.content.toLowerCase().includes(q) ||
        (i.authorName || '').toLowerCase().includes(q)
    );
  }, [items, search]);

  if (!studentToken || !studentProfile) return null;

  return (
    <DashboardLayout role="student" pageTitle="الإعلانات والتعميمات">
      <GlassCard tone="gold" padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <SectionGlassIcon section="announcements" size="md" />
          <div>
            <h2 className="font-display font-bold text-base">إعلانات الاتحاد العام للطلبة الموريتانيين</h2>
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
              التعميمات والقرارات الرسمية الصادرة عن الإدارة
            </p>
          </div>
        </div>

        <div className="relative w-full sm:w-64">
          <Search className="h-4 w-4 absolute right-3 top-3 text-[#4B6255] dark:text-[#9AB3A4]" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="بحث في الإعلانات"
            className="min-h-[40px] w-full rounded-xl ugem-glass-input pr-9 pl-3 py-1.5 text-xs"
          />
        </div>
      </GlassCard>

      {error && (
        <div className="rounded-xl ugem-glass-panel border-rose-500/40 bg-rose-500/10 p-4 flex items-center gap-2 text-sm text-[#B91C1C] dark:text-[#F87171]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <section className="space-y-4">
        {loading ? (
          <div className="space-y-3">
            <GlassSkeleton className="h-32 rounded-2xl" />
            <GlassSkeleton className="h-32 rounded-2xl" />
          </div>
        ) : filtered.length === 0 ? (
          <GlassCard className="py-12 px-4 text-center space-y-2">
            <Megaphone className="h-8 w-8 mx-auto text-[#4B6255] dark:text-[#9AB3A4]" />
            <p className="text-sm font-medium">لا توجد إعلانات منشورة حالياً.</p>
          </GlassCard>
        ) : (
          filtered.map((item) => (
            <GlassCard key={item.id} interactive className="space-y-2">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-emerald-950/10 dark:border-white/10">
                <h3 className="font-display font-bold text-base">{item.title}</h3>
                <span className="text-xs font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                  {new Date(item.publishedAt).toLocaleDateString('ar-MR')}
                </span>
              </div>
              <p className="text-sm text-[#0F2118] dark:text-[#DCE5DF] leading-relaxed whitespace-pre-line">
                {item.content}
              </p>
              <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                صادر عن: {item.authorName || 'إدارة الاتحاد'}
              </p>
            </GlassCard>
          ))
        )}
      </section>
    </DashboardLayout>
  );
}
