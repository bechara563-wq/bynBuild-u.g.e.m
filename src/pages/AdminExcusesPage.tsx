import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FileText,
  Search,
  ThumbsDown,
  ThumbsUp,
  X,
} from 'lucide-react';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard, GlassSkeleton } from '../components/glass/GlassPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { adminAuthFetch } from '../lib/firebase';

interface AdminExcuseItem {
  id: number;
  dutyId: number;
  dutyTitle: string;
  dutyDate: string;
  weekdayAr: string;
  startTime: string;
  endTime: string;
  studentId: number;
  studentName: string;
  universityId: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string | null;
  submittedAt: string;
  reviewedAt: string | null;
}

type ExcuseFilter = 'all' | 'pending' | 'approved' | 'rejected';

const STATUS_LABELS: Record<string, string> = {
  pending: 'قيد المراجعة',
  approved: 'مقبول',
  rejected: 'مرفوض',
};

export function AdminExcusesPage() {
  const navigate = useNavigate();
  const { adminProfile, adminLoading } = useAuth();

  const [excuses, setExcuses] = useState<AdminExcuseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<ExcuseFilter>('pending');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [reviewingItem, setReviewingItem] = useState<AdminExcuseItem | null>(null);
  const [adminNote, setAdminNote] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);

  const canReview =
    adminProfile?.isSuperAdmin || adminProfile?.permissions.includes('review_excuses');

  useEffect(() => {
    if (!adminLoading && !adminProfile) {
      navigate('/admin/login', { replace: true });
      return;
    }
    if (!adminLoading && adminProfile && !canReview) {
      navigate('/forbidden', { replace: true });
    }
  }, [adminLoading, adminProfile, canReview, navigate]);

  const loadExcuses = useCallback(async () => {
    try {
      setLoading(true);
      const res = await adminAuthFetch('/api/admin/excuses');
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر تحميل طلبات الأعذار.' });
        return;
      }
      setExcuses(json.excuses || []);
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (adminProfile && canReview) {
      void loadExcuses();
    }
  }, [adminProfile, canReview, loadExcuses]);

  const excuseCounts = useMemo(() => {
    return {
      all: excuses.length,
      pending: excuses.filter((e) => e.status === 'pending').length,
      approved: excuses.filter((e) => e.status === 'approved').length,
      rejected: excuses.filter((e) => e.status === 'rejected').length,
    };
  }, [excuses]);

  const filteredExcuses = useMemo(() => {
    const q = search.trim().toLowerCase();
    return excuses.filter((item) => {
      if (filter !== 'all' && item.status !== filter) return false;
      if (!q) return true;
      return (
        item.studentName.toLowerCase().includes(q) ||
        item.universityId.toLowerCase().includes(q) ||
        item.dutyTitle.toLowerCase().includes(q) ||
        item.reason.toLowerCase().includes(q)
      );
    });
  }, [excuses, filter, search]);

  const openReviewModal = (item: AdminExcuseItem) => {
    setReviewingItem(item);
    setAdminNote(item.adminNote || '');
    setModalError(null);
  };

  const handleDecision = async (decision: 'approved' | 'rejected') => {
    if (!reviewingItem) return;
    setSubmitting(true);
    setModalError(null);
    setFeedback(null);

    try {
      const res = await adminAuthFetch(`/api/admin/excuses/${reviewingItem.id}`, {
        method: 'PATCH',
        body: JSON.stringify({
          decision,
          adminNote: adminNote.trim() || null,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setModalError(json.error || 'تعذر حفظ القرار.');
        return;
      }
      setFeedback({ type: 'ok', text: json.message });
      setReviewingItem(null);
      await loadExcuses();
    } catch {
      setModalError('تعذر الاتصال بالخادم.');
    } finally {
      setSubmitting(false);
    }
  };

  if (adminLoading || !adminProfile || !canReview) return null;

  return (
    <DashboardLayout role="admin" pageTitle="مراجعة طلبات الأعذار">
      {feedback && (
        <div
          role="status"
          className={`rounded-xl ugem-glass-panel p-4 flex items-center gap-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-[#0D4A2E] dark:text-[#34D399]'
              : 'border-rose-500/40 bg-rose-500/10 text-[#B91C1C] dark:text-[#F87171]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      <GlassCard padding="sm" className="space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <SectionGlassIcon section="excuses" size="sm" />
            <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl ugem-glass-surface">
              {(
                [
                  { id: 'pending', label: `قيد المراجعة (${excuseCounts.pending})` },
                  { id: 'approved', label: `المقبولة (${excuseCounts.approved})` },
                  { id: 'rejected', label: `المرفوضة (${excuseCounts.rejected})` },
                  { id: 'all', label: `الكل (${excuseCounts.all})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setFilter(tab.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all font-mono-num ${
                    filter === tab.id
                      ? 'bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white shadow-xs'
                      : 'text-[#4B6255] dark:text-[#9AB3A4]'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          <div className="relative w-full md:w-64">
            <Search className="h-4 w-4 absolute right-3 top-3 text-[#4B6255] dark:text-[#9AB3A4]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="بحث باسم الطالب أو المداومة"
              className="min-h-[40px] w-full rounded-xl ugem-glass-input pr-9 pl-3 py-1.5 text-xs"
            />
          </div>
        </div>
      </GlassCard>

      <GlassCard padding="none" className="overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            <GlassSkeleton className="h-24 rounded-xl" />
            <GlassSkeleton className="h-24 rounded-xl" />
          </div>
        ) : filteredExcuses.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <FileText className="h-8 w-8 mx-auto text-[#4B6255] dark:text-[#9AB3A4]" />
            <p className="text-sm font-medium">لا توجد طلبات اعتذار مطابقة للتصفية الحالية.</p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {filteredExcuses.map((item) => (
              <div
                key={item.id}
                className="rounded-xl ugem-glass-surface p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-bold text-base">{item.studentName}</h3>
                    <span className="text-xs font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                      ({item.universityId})
                    </span>
                    <span
                      className={`text-xs font-semibold ${
                        item.status === 'approved'
                          ? 'text-[#0D4A2E] dark:text-[#34D399]'
                          : item.status === 'rejected'
                          ? 'text-[#B91C1C] dark:text-[#F87171]'
                          : 'text-[#9A6704] dark:text-[#FACC15]'
                      }`}
                    >
                      · {STATUS_LABELS[item.status] || item.status}
                    </span>
                  </div>

                  <p className="text-xs font-semibold text-[#0F2118] dark:text-[#ECF5EF]">
                    المداومة: {item.dutyTitle}
                  </p>

                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] font-mono-num">
                    {item.weekdayAr} · {item.dutyDate} · {item.startTime} — {item.endTime}
                  </p>

                  <p className="text-xs text-[#0F2118] dark:text-[#DCE5DF] leading-relaxed">
                    سبب الاعتذار: {item.reason}
                  </p>

                  <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] font-mono-num">
                    تاريخ التقديم: {new Date(item.submittedAt).toLocaleString('ar-MR')}
                    {item.reviewedAt
                      ? ` · تاريخ المراجعة: ${new Date(item.reviewedAt).toLocaleString('ar-MR')}`
                      : ''}
                  </p>

                  {item.adminNote && (
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                      ملاحظة الإدارة: {item.adminNote}
                    </p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => openReviewModal(item)}
                    className="min-h-[40px] px-4 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#15803D] hover:brightness-110 text-white text-xs font-semibold shadow-sm cursor-pointer"
                  >
                    {item.status === 'pending' ? 'مراجعة واتخاذ قرار' : 'تحديث المراجعة'}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {reviewingItem && (
        <div className="fixed inset-0 z-50 bg-[#06120C]/65 flex items-center justify-center p-4">
          <div className="w-full max-w-lg rounded-2xl ugem-glass-panel p-6 space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-950/10 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <SectionGlassIcon section="excuses" size="sm" />
                <h3 className="font-display font-bold text-base">مراجعة طلب الاعتذار</h3>
              </div>
              <button
                type="button"
                onClick={() => setReviewingItem(null)}
                className="h-8 w-8 rounded-lg ugem-glass-surface inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/12 p-3 text-xs text-[#B91C1C] dark:text-[#F87171]"
              >
                {modalError}
              </div>
            )}

            <div className="space-y-1.5 text-xs">
              <p className="font-bold text-sm">
                {reviewingItem.studentName} ({reviewingItem.universityId})
              </p>
              <p className="text-[#4B6255] dark:text-[#9AB3A4]">
                المداومة: {reviewingItem.dutyTitle} — {reviewingItem.dutyDate}
              </p>
              <p className="pt-1 leading-relaxed">السبب: {reviewingItem.reason}</p>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">
                ملاحظة الإدارة (اختياري)
              </label>
              <textarea
                rows={3}
                value={adminNote}
                onChange={(e) => setAdminNote(e.target.value)}
                placeholder="أضف سبباً للرفض أو توجيهاً للطالب..."
                className="w-full rounded-xl ugem-glass-input px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('rejected')}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-[#B91C1C] dark:text-[#F87171] hover:bg-rose-500/20 text-xs font-semibold disabled:opacity-60 cursor-pointer"
              >
                <ThumbsDown className="h-3.5 w-3.5" />
                <span>رفض الاعتذار</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleDecision('approved')}
                className="inline-flex items-center gap-1.5 min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#15803D] hover:brightness-110 text-white text-xs font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
              >
                <ThumbsUp className="h-3.5 w-3.5" />
                <span>{submitting ? 'جارٍ الحفظ...' : 'قبول الاعتذار'}</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
