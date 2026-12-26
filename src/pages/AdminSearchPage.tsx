import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeftRight,
  Calendar,
  FileText,
  Loader2,
  Megaphone,
  Search,
  Users,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { adminAuthFetch } from '../lib/firebase';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard } from '../components/glass/GlassPrimitives';

interface SearchResponse {
  query: string;
  students: Array<{
    id: number;
    fullName: string;
    universityId: string;
    faculty: string;
    major: string;
    isActive: boolean;
  }>;
  duties: Array<{
    id: number;
    title: string;
    dutyDate: string;
    weekdayAr: string;
    startTime: string;
    endTime: string;
    status: string;
  }>;
  excuses: Array<{
    id: number;
    dutyId: number;
    dutyTitle: string;
    dutyDate: string;
    studentName: string;
    reason: string;
    status: string;
  }>;
  swaps: Array<{
    id: number;
    dutyTitle: string;
    dutyDate: string;
    reason: string;
    status: string;
  }>;
  announcements: Array<{
    id: number;
    title: string;
    content: string;
    isPublished: boolean;
  }>;
}

export function AdminSearchPage() {
  const navigate = useNavigate();
  const { adminProfile, adminLoading } = useAuth();
  const [query, setQuery] = useState('');
  const [results, setResults] = useState<SearchResponse | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!adminLoading && !adminProfile) {
      navigate('/admin/login', { replace: true });
    }
  }, [adminLoading, adminProfile, navigate]);

  const handleSearch = async (event: React.FormEvent) => {
    event.preventDefault();
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      setError('يرجى إدخال كلمتين أو حرفين على الأقل للبحث.');
      return;
    }

    try {
      setLoading(true);
      setError(null);
      const res = await adminAuthFetch(`/api/admin/search?q=${encodeURIComponent(trimmed)}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'تعذر تنفيذ البحث.');
        return;
      }
      setResults(json);
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  };

  if (adminLoading || !adminProfile) return null;

  const totalMatches = results
    ? results.students.length +
      results.duties.length +
      results.excuses.length +
      results.swaps.length +
      results.announcements.length
    : 0;

  return (
    <DashboardLayout role="admin" pageTitle="البحث المتقدم">
      <GlassCard padding="md" className="space-y-4">
        <div className="flex items-center gap-3.5">
          <SectionGlassIcon section="search" size="md" />
          <div>
            <h2 className="font-display font-bold text-base">البحث الشامل في النظام</h2>
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
              ابحث عن الطلبة بالاسم أو الرقم الجامعي أو الهاتف، أو ابحث في المداومات والأعذار والتبديلات والإعلانات.
            </p>
          </div>
        </div>

        <form onSubmit={handleSearch} className="flex flex-col sm:flex-row gap-3">
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="اكتب اسم الطالب، الرقم الجامعي، عنوان المداومة، أو كلمة مفتاحية..."
            className="flex-1 min-h-[44px] rounded-xl ugem-glass-input px-4 text-sm focus:outline-none"
          />
          <button
            type="submit"
            disabled={loading}
            className="min-h-[44px] px-6 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#145C3A] hover:from-[#125B39] hover:to-[#1B7349] text-white text-xs font-semibold inline-flex items-center justify-center gap-2 shadow-[0_10px_24px_-10px_rgba(13,74,46,0.55)] disabled:opacity-60 cursor-pointer shrink-0 transition-all whitespace-nowrap"
          >
            {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Search className="h-4 w-4" />}
            <span>بحث متقدم</span>
          </button>
        </form>

        {error && (
          <div className="rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 flex items-center gap-2 text-xs text-[#B91C1C] dark:text-[#F87171]">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}
      </GlassCard>

      {results && (
        <section className="space-y-4">
          <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
            نتائج البحث عن «{results.query}»: <strong className="font-mono-num">{totalMatches}</strong> نتيجة
          </p>

          {totalMatches === 0 ? (
            <GlassCard padding="lg" className="text-center text-xs text-[#4B6255] dark:text-[#9AB3A4]">
              لم يتم العثور على نتائج مطابقة لكلمة البحث.
            </GlassCard>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {results.students.length > 0 && (
                <GlassCard padding="md" className="space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                    <div className="flex items-center gap-2.5 font-display font-bold text-sm">
                      <SectionGlassIcon section="students" size="xs" floating={false} />
                      <span>الطلبة ({results.students.length})</span>
                    </div>
                    <Link to="/admin/students" className="text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline">
                      فتح إدارة الطلبة
                    </Link>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {results.students.map((st) => (
                      <li key={st.id} className="pb-2 border-b border-emerald-950/10 dark:border-white/10 last:border-b-0">
                        <p className="font-bold">{st.fullName}</p>
                        <p className="text-[#4B6255] dark:text-[#9AB3A4] font-mono-num">
                          {st.universityId} · {st.faculty} · {st.major}
                        </p>
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              )}

              {results.duties.length > 0 && (
                <GlassCard padding="md" className="space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                    <div className="flex items-center gap-2.5 font-display font-bold text-sm">
                      <SectionGlassIcon section="duties" size="xs" floating={false} />
                      <span>المداومات ({results.duties.length})</span>
                    </div>
                    <Link to="/admin/duties" className="text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline">
                      فتح المداومات
                    </Link>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {results.duties.map((d) => (
                      <li key={d.id} className="pb-2 border-b border-emerald-950/10 dark:border-white/10 last:border-b-0">
                        <Link to={`/duties/${d.id}`} className="font-bold hover:underline">
                          {d.title}
                        </Link>
                        <p className="text-[#4B6255] dark:text-[#9AB3A4] font-mono-num">
                          {d.weekdayAr} · {d.dutyDate} · {d.startTime} - {d.endTime}
                        </p>
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              )}

              {results.excuses.length > 0 && (
                <GlassCard padding="md" className="space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                    <div className="flex items-center gap-2.5 font-display font-bold text-sm">
                      <SectionGlassIcon section="excuses" size="xs" floating={false} />
                      <span>طلبات الأعذار ({results.excuses.length})</span>
                    </div>
                    <Link to="/admin/excuses" className="text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline">
                      مراجعة الأعذار
                    </Link>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {results.excuses.map((ex) => (
                      <li key={ex.id} className="pb-2 border-b border-emerald-950/10 dark:border-white/10 last:border-b-0">
                        <p className="font-bold">
                          {ex.studentName} · {ex.dutyTitle}
                        </p>
                        <p className="text-[#4B6255] dark:text-[#9AB3A4]">{ex.reason}</p>
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              )}

              {results.swaps.length > 0 && (
                <GlassCard padding="md" className="space-y-3">
                  <div className="flex items-center justify-between pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                    <div className="flex items-center gap-2.5 font-display font-bold text-sm">
                      <SectionGlassIcon section="swaps" size="xs" floating={false} />
                      <span>طلبات التبديل ({results.swaps.length})</span>
                    </div>
                    <Link to="/admin/swaps" className="text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline">
                      مراجعة التبديلات
                    </Link>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {results.swaps.map((sw) => (
                      <li key={sw.id} className="pb-2 border-b border-emerald-950/10 dark:border-white/10 last:border-b-0">
                        <p className="font-bold">
                          {sw.dutyTitle} ({sw.dutyDate})
                        </p>
                        <p className="text-[#4B6255] dark:text-[#9AB3A4]">{sw.reason}</p>
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              )}

              {results.announcements.length > 0 && (
                <GlassCard padding="md" className="space-y-3 lg:col-span-2">
                  <div className="flex items-center justify-between pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                    <div className="flex items-center gap-2.5 font-display font-bold text-sm">
                      <SectionGlassIcon section="announcements" size="xs" floating={false} />
                      <span>الإعلانات ({results.announcements.length})</span>
                    </div>
                    <Link to="/admin/announcements" className="text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline">
                      إدارة الإعلانات
                    </Link>
                  </div>
                  <ul className="space-y-2 text-xs">
                    {results.announcements.map((an) => (
                      <li key={an.id} className="pb-2 border-b border-emerald-950/10 dark:border-white/10 last:border-b-0">
                        <p className="font-bold">{an.title}</p>
                        <p className="text-[#4B6255] dark:text-[#9AB3A4] line-clamp-2">{an.content}</p>
                      </li>
                    ))}
                  </ul>
                </GlassCard>
              )}
            </div>
          )}
        </section>
      )}
    </DashboardLayout>
  );
}
