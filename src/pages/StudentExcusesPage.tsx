import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  FilePlus2,
  FileText,
  Info,
} from 'lucide-react';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard, GlassSkeleton } from '../components/glass/GlassPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';

interface AssignedDutyOption {
  dutyId: number;
  title: string;
  dutyDate: string;
  weekdayAr: string;
  startTime: string;
  endTime: string;
  status: string;
}

interface StudentExcuseItem {
  id: number;
  dutyId: number;
  dutyTitle: string;
  dutyDate: string;
  weekdayAr: string;
  startTime: string;
  endTime: string;
  reason: string;
  status: 'pending' | 'approved' | 'rejected';
  adminNote: string | null;
  submittedAt: string;
  reviewedAt: string | null;
}

const EXCUSE_STATUS_LABELS: Record<string, string> = {
  pending: 'قيد المراجعة',
  approved: 'مقبول',
  rejected: 'مرفوض',
};

export function StudentExcusesPage() {
  const navigate = useNavigate();
  const { studentToken, studentProfile, studentFetch, signOutStudent } = useAuth();

  const [duties, setDuties] = useState<AssignedDutyOption[]>([]);
  const [excuses, setExcuses] = useState<StudentExcuseItem[]>([]);
  const [loading, setLoading] = useState(true);

  const [dutyId, setDutyId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadData = useCallback(async () => {
    if (!studentToken) return;
    try {
      setLoading(true);
      const [meRes, excusesRes] = await Promise.all([
        studentFetch('/api/student/me'),
        studentFetch('/api/student/excuses'),
      ]);
      if (meRes.status === 401 || excusesRes.status === 401) {
        signOutStudent();
        navigate('/student/login', { replace: true });
        return;
      }
      const meJson = await meRes.json();
      const excusesJson = await excusesRes.json();

      if (meRes.ok) {
        const activeDuties: AssignedDutyOption[] = (meJson.assignments || []).filter(
          (a: AssignedDutyOption) => a.status !== 'cancelled'
        );
        setDuties(activeDuties);
        setDutyId((prev) =>
          prev && activeDuties.some((d) => String(d.dutyId) === prev)
            ? prev
            : activeDuties[0]
            ? String(activeDuties[0].dutyId)
            : ''
        );
      }
      if (excusesRes.ok) {
        setExcuses(excusesJson.excuses || []);
      }
    } catch {
      setFeedback({ type: 'err', text: 'تعذر تحميل بيانات الأعذار.' });
    } finally {
      setLoading(false);
    }
  }, [studentToken, studentFetch, signOutStudent, navigate]);

  useEffect(() => {
    if (!studentToken) {
      navigate('/student/login', { replace: true });
      return;
    }
    void loadData();
  }, [studentToken, navigate, loadData]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setSubmitting(true);

    try {
      const res = await studentFetch('/api/student/excuses', {
        method: 'POST',
        body: JSON.stringify({
          dutyId: Number(dutyId),
          reason,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر إرسال طلب الاعتذار.' });
        return;
      }
      setFeedback({ type: 'ok', text: json.message });
      setReason('');
      await loadData();
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setSubmitting(false);
    }
  };

  if (!studentToken || !studentProfile) return null;

  return (
    <DashboardLayout role="student" pageTitle="تقديم اعتذار عن مداومة">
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

      <GlassCard className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-emerald-950/10 dark:border-white/10">
          <SectionGlassIcon section="excuses" size="sm" />
          <div className="flex items-center gap-2">
            <FilePlus2 className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
            <h2 className="font-display font-bold text-base">تقديم طلب اعتذار جديد</h2>
          </div>
        </div>

        {loading ? (
          <GlassSkeleton className="h-40 rounded-xl" />
        ) : duties.length === 0 ? (
          <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] py-3">
            لا توجد مداومات مسندة إليك حالياً لتقديم اعتذار عنها.
          </p>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-xs font-semibold mb-1.5">المداومة</label>
              <select
                required
                value={dutyId}
                onChange={(e) => setDutyId(e.target.value)}
                className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3.5 py-2 text-sm"
              >
                {duties.map((d) => (
                  <option key={d.dutyId} value={d.dutyId}>
                    {d.title} — {d.weekdayAr} {d.dutyDate} ({d.startTime} - {d.endTime})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-semibold mb-1.5">سبب الاعتذار</label>
              <textarea
                required
                rows={3}
                minLength={5}
                value={reason}
                onChange={(e) => setReason(e.target.value)}
                placeholder="اكتب السبب بوضوح لإحالته إلى الإدارة المختصة..."
                className="w-full rounded-xl ugem-glass-input px-3.5 py-2 text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3">
              <p className="flex items-center gap-1.5 text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                <Info className="h-3.5 w-3.5 shrink-0 text-[#C9971C]" />
                <span>لا يتغير جدول المداومة تلقائياً إلا بعد موافقة الإدارة على الاعتذار.</span>
              </p>

              <button
                type="submit"
                disabled={submitting}
                className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] hover:brightness-110 text-white text-xs font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'جارٍ الإرسال...' : 'إرسال طلب الاعتذار'}
              </button>
            </div>
          </form>
        )}
      </GlassCard>

      <GlassCard padding="none" className="overflow-hidden">
        <div className="p-5 border-b border-emerald-950/10 dark:border-white/10 flex items-center gap-2.5">
          <FileText className="h-4 w-4 text-[#C9971C]" />
          <h3 className="font-display font-bold text-sm">سجل طلبات الاعتذار السابقة</h3>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            <GlassSkeleton className="h-20 rounded-xl" />
            <GlassSkeleton className="h-20 rounded-xl" />
          </div>
        ) : excuses.length === 0 ? (
          <div className="py-10 px-4 text-center text-xs text-[#4B6255] dark:text-[#9AB3A4]">
            لم تقم بتقديم أي طلبات اعتذار حتى الآن.
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {excuses.map((item) => (
              <div key={item.id} className="rounded-xl ugem-glass-surface p-4 space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <h4 className="font-bold text-sm">{item.dutyTitle}</h4>
                  <span
                    className={`text-xs font-semibold ${
                      item.status === 'approved'
                        ? 'text-[#0D4A2E] dark:text-[#34D399]'
                        : item.status === 'rejected'
                        ? 'text-[#B91C1C] dark:text-[#F87171]'
                        : 'text-[#A37408] dark:text-[#E0B034]'
                    }`}
                  >
                    {EXCUSE_STATUS_LABELS[item.status] || item.status}
                  </span>
                </div>
                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] font-mono-num">
                  {item.weekdayAr} · {item.dutyDate} · {item.startTime} — {item.endTime}
                </p>
                <p className="text-xs leading-relaxed">السبب: {item.reason}</p>
                {item.adminNote && (
                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                    ملاحظة الإدارة: {item.adminNote}
                  </p>
                )}
                <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] font-mono-num">
                  تاريخ التقديم: {new Date(item.submittedAt).toLocaleString('ar-MR')}
                </p>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </DashboardLayout>
  );
}
