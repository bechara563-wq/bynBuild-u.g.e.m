import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Ban,
  CalendarClock,
  CheckCircle2,
  Edit3,
  Eye,
  Plus,
  Search,
  Trash2,
  X,
} from 'lucide-react';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard, GlassSkeleton } from '../components/glass/GlassPrimitives';
import { LiveSelfDutiesManager } from '../components/LiveSelfDutiesManager';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { adminAuthFetch } from '../lib/firebase';

interface ActiveStudentOption {
  id: number;
  fullName: string;
  universityId: string;
  faculty: string;
  major: string;
}

interface DutyAssignmentItem {
  studentId: number;
  fullName: string;
  universityId: string;
  confirmationStatus: string | null;
  attendanceStatus: string | null;
}

interface DutyRow {
  id: number;
  title: string;
  dutyDate: string;
  weekdayAr: string;
  startTime: string;
  endTime: string;
  notes: string | null;
  status: 'scheduled' | 'completed' | 'cancelled';
  assignments: DutyAssignmentItem[];
}

type DutyScope = 'upcoming' | 'past' | 'cancelled' | 'all';

const STATUS_LABELS: Record<string, string> = {
  scheduled: 'مجدولة',
  completed: 'مكتملة',
  cancelled: 'ملغاة',
};

export function AdminDutiesPage() {
  const navigate = useNavigate();
  const { adminProfile, adminLoading } = useAuth();

  const [dutiesList, setDutiesList] = useState<DutyRow[]>([]);
  const [studentOptions, setStudentOptions] = useState<ActiveStudentOption[]>([]);
  const [loading, setLoading] = useState(true);
  const [scope, setScope] = useState<DutyScope>('upcoming');
  const [search, setSearch] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const [showModal, setShowModal] = useState(false);
  const [editingDuty, setEditingDuty] = useState<DutyRow | null>(null);
  const [title, setTitle] = useState('');
  const [dutyDate, setDutyDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [startTime, setStartTime] = useState('08:00');
  const [endTime, setEndTime] = useState('12:00');
  const [notes, setNotes] = useState('');
  const [selectedStudentIds, setSelectedStudentIds] = useState<number[]>([]);
  const [saving, setSaving] = useState(false);
  const [conflictAlert, setConflictAlert] = useState<string | null>(null);

  const canCreate =
    adminProfile?.isSuperAdmin || adminProfile?.permissions.includes('create_duties');
  const canEdit =
    adminProfile?.isSuperAdmin || adminProfile?.permissions.includes('edit_duties');

  useEffect(() => {
    if (!adminLoading && !adminProfile) {
      navigate('/admin/login', { replace: true });
    }
  }, [adminLoading, adminProfile, navigate]);

  const loadAll = useCallback(async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams({ scope });
      if (search.trim()) params.set('q', search.trim());

      const [dutiesRes, studentsRes] = await Promise.all([
        adminAuthFetch(`/api/admin/duties?${params.toString()}`),
        adminAuthFetch('/api/admin/students/active-options'),
      ]);
      const dutiesJson = await dutiesRes.json();
      const studentsJson = await studentsRes.json();

      if (dutiesRes.ok) setDutiesList(dutiesJson.duties || []);
      if (studentsRes.ok) setStudentOptions(studentsJson.students || []);
    } catch {
      setFeedback({ type: 'err', text: 'تعذر تحميل المداومات.' });
    } finally {
      setLoading(false);
    }
  }, [scope, search]);

  useEffect(() => {
    if (adminProfile) {
      void loadAll();
    }
  }, [adminProfile, loadAll]);

  const openCreateModal = () => {
    setEditingDuty(null);
    setTitle('');
    setDutyDate(new Date().toISOString().slice(0, 10));
    setStartTime('08:00');
    setEndTime('12:00');
    setNotes('');
    setSelectedStudentIds([]);
    setConflictAlert(null);
    setShowModal(true);
  };

  const openEditModal = (duty: DutyRow) => {
    setEditingDuty(duty);
    setTitle(duty.title);
    setDutyDate(duty.dutyDate);
    setStartTime(duty.startTime);
    setEndTime(duty.endTime);
    setNotes(duty.notes || '');
    setSelectedStudentIds(duty.assignments.map((a) => a.studentId));
    setConflictAlert(null);
    setShowModal(true);
  };

  const toggleStudentSelection = (id: number) => {
    setSelectedStudentIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
    if (conflictAlert) setConflictAlert(null);
  };

  const handleSaveDuty = async (event: React.FormEvent) => {
    event.preventDefault();
    setConflictAlert(null);
    setFeedback(null);
    setSaving(true);

    try {
      const url = editingDuty ? `/api/admin/duties/${editingDuty.id}` : '/api/admin/duties';
      const method = editingDuty ? 'PATCH' : 'POST';

      const res = await adminAuthFetch(url, {
        method,
        body: JSON.stringify({
          title,
          dutyDate,
          startTime,
          endTime,
          notes,
          studentIds: selectedStudentIds,
        }),
      });
      const json = await res.json();

      if (!res.ok) {
        if (res.status === 409) {
          setConflictAlert(json.error || 'يوجد تعارض زمني مع مداومة أخرى.');
        } else {
          setConflictAlert(json.error || 'تعذر حفظ المداومة.');
        }
        return;
      }

      setFeedback({ type: 'ok', text: json.message });
      setShowModal(false);
      await loadAll();
    } catch {
      setConflictAlert('تعذر الاتصال بالخادم.');
    } finally {
      setSaving(false);
    }
  };

  const handleCancelDuty = async (dutyId: number) => {
    setFeedback(null);
    const res = await adminAuthFetch(`/api/admin/duties/${dutyId}/cancel`, {
      method: 'PATCH',
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'err', text: json.error || 'تعذر إلغاء المداومة.' });
      return;
    }
    setFeedback({ type: 'ok', text: json.message });
    await loadAll();
  };

  const handleDeleteDuty = async (dutyId: number) => {
    setFeedback(null);
    const res = await adminAuthFetch(`/api/admin/duties/${dutyId}`, {
      method: 'DELETE',
    });
    const json = await res.json();
    if (!res.ok) {
      setFeedback({ type: 'err', text: json.error || 'تعذر حذف المداومة.' });
      return;
    }
    setFeedback({ type: 'ok', text: json.message });
    await loadAll();
  };

  if (adminLoading || !adminProfile) return null;

  return (
    <DashboardLayout role="admin" pageTitle="إدارة المداومات">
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

      <LiveSelfDutiesManager canEdit={Boolean(canEdit)} onDataMutated={() => void loadAll()} />

      <GlassCard className="space-y-4">
        <div className="flex items-center gap-3 pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
          <SectionGlassIcon section="duties" size="sm" />
          <h2 className="font-display font-bold text-base">المداومات الرسمية المسندة من الإدارة</h2>
        </div>
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="inline-flex flex-wrap items-center gap-1 p-1 rounded-xl ugem-glass-surface">
            {(
              [
                { id: 'upcoming', label: 'المداومات القادمة' },
                { id: 'past', label: 'المداومات السابقة' },
                { id: 'cancelled', label: 'الملغاة' },
                { id: 'all', label: 'الكل' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setScope(tab.id)}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap cursor-pointer transition-all ${
                  scope === tab.id
                    ? 'bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white shadow-xs'
                    : 'text-[#4B6255] dark:text-[#9AB3A4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center gap-2">
            <div className="relative w-full sm:w-64">
              <Search className="h-4 w-4 absolute right-3 top-3 text-[#4B6255] dark:text-[#9AB3A4]" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="بحث بعنوان المداومة أو اسم الطالب"
                className="min-h-[40px] w-full rounded-xl ugem-glass-input pr-9 pl-3 py-1.5 text-xs"
              />
            </div>

            {canCreate && (
              <button
                type="button"
                onClick={openCreateModal}
                className="inline-flex items-center justify-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] text-white text-xs font-semibold hover:brightness-110 shadow-sm cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4" />
                <span>إنشاء مداومة جديدة</span>
              </button>
            )}
          </div>
        </div>
      </GlassCard>

      <GlassCard padding="none" className="overflow-hidden">
        {loading ? (
          <div className="p-5 space-y-3">
            <GlassSkeleton className="h-24 rounded-xl" />
            <GlassSkeleton className="h-24 rounded-xl" />
          </div>
        ) : dutiesList.length === 0 ? (
          <div className="py-12 px-4 text-center space-y-2">
            <CalendarClock className="h-8 w-8 mx-auto text-[#4B6255] dark:text-[#9AB3A4]" />
            <p className="text-sm font-medium">لا توجد مداومات مطابقة للعرض الحالي.</p>
          </div>
        ) : (
          <div className="p-4 space-y-3">
            {dutiesList.map((duty) => (
              <div
                key={duty.id}
                className="rounded-xl ugem-glass-surface p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
              >
                <div className="space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-display font-bold text-base">{duty.title}</h3>
                    <span
                      className={`text-xs font-semibold ${
                        duty.status === 'cancelled'
                          ? 'text-[#B91C1C] dark:text-[#F87171]'
                          : 'text-[#0D4A2E] dark:text-[#34D399]'
                      }`}
                    >
                      · {STATUS_LABELS[duty.status] || duty.status}
                    </span>
                  </div>
                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] font-mono-num">
                    {duty.weekdayAr} · {duty.dutyDate} · {duty.startTime} — {duty.endTime}
                  </p>
                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                    الطلبة المكلفون ({duty.assignments.length}):{' '}
                    {duty.assignments.length > 0
                      ? duty.assignments
                          .map(
                            (a) =>
                              `${a.fullName} (${
                                a.confirmationStatus === 'confirmed'
                                  ? 'مؤكد'
                                  : a.confirmationStatus === 'excused'
                                  ? 'معتذر'
                                  : 'بانتظار التأكيد'
                              })`
                          )
                          .join(' · ')
                      : 'لا يوجد طلبة مكلفون'}
                  </p>
                  {duty.notes && (
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                      ملاحظات: {duty.notes}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  <Link
                    to={`/duties/${duty.id}`}
                    className="h-9 px-3 rounded-lg ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1.5 text-xs font-semibold"
                  >
                    <Eye className="h-3.5 w-3.5" />
                    <span>التفاصيل</span>
                  </Link>

                  {canEdit && duty.status !== 'cancelled' && (
                    <>
                      <button
                        type="button"
                        onClick={() => openEditModal(duty)}
                        className="h-9 px-3 rounded-lg ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                        <span>تعديل / إسناد</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => handleCancelDuty(duty.id)}
                        className="h-9 px-3 rounded-lg border border-amber-500/40 bg-amber-500/10 text-[#9A6704] dark:text-[#FACC15] inline-flex items-center gap-1.5 text-xs font-semibold hover:bg-amber-500/20 cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5" />
                        <span>إلغاء</span>
                      </button>
                    </>
                  )}

                  {canEdit && (
                    <button
                      type="button"
                      onClick={() => handleDeleteDuty(duty.id)}
                      className="h-9 px-3 rounded-lg border border-rose-500/35 bg-rose-500/10 text-[#B91C1C] dark:text-[#F87171] inline-flex items-center gap-1.5 text-xs font-semibold hover:bg-rose-500/20 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      <span>حذف</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      {showModal && (
        <div className="fixed inset-0 z-50 bg-[#06120C]/65 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-2xl rounded-2xl ugem-glass-panel p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-950/10 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <SectionGlassIcon section="duties" size="sm" />
                <h3 className="font-display font-bold text-lg">
                  {editingDuty ? 'تعديل المداومة وإعادة الإسناد' : 'إنشاء مداومة جديدة'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="h-8 w-8 rounded-lg ugem-glass-surface inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {conflictAlert && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/12 p-3.5 flex items-start gap-2.5 text-xs text-[#B91C1C] dark:text-[#F87171] leading-relaxed"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{conflictAlert}</span>
              </div>
            )}

            <form onSubmit={handleSaveDuty} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold mb-1.5">عنوان المداومة</label>
                <input
                  type="text"
                  required
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  placeholder="مثال: مداومة مكتب الاتحاد الصباحية"
                  className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3.5 py-2 text-sm"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">التاريخ</label>
                  <input
                    type="date"
                    required
                    value={dutyDate}
                    onChange={(e) => setDutyDate(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">وقت البداية</label>
                  <input
                    type="time"
                    required
                    value={startTime}
                    onChange={(e) => setStartTime(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">وقت النهاية</label>
                  <input
                    type="time"
                    required
                    value={endTime}
                    onChange={(e) => setEndTime(e.target.value)}
                    className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 py-2 text-sm font-mono-num"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  الطلبة المكلفون ({selectedStudentIds.length} محدد)
                </label>
                {studentOptions.length === 0 ? (
                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] p-3 rounded-xl ugem-glass-surface">
                    لا يوجد طلبة نشطون مسجلون حالياً.
                  </p>
                ) : (
                  <div className="max-h-48 overflow-y-auto rounded-xl ugem-glass-surface p-2.5 grid grid-cols-1 sm:grid-cols-2 gap-2">
                    {studentOptions.map((st) => {
                      const checked = selectedStudentIds.includes(st.id);
                      return (
                        <label
                          key={st.id}
                          className={`flex items-center gap-2 rounded-lg border px-2.5 py-2 text-xs cursor-pointer transition-all ${
                            checked
                              ? 'border-emerald-500 bg-emerald-500/12 font-semibold'
                              : 'border-emerald-950/10 dark:border-white/10'
                          }`}
                        >
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleStudentSelection(st.id)}
                            className="accent-[#0D4A2E]"
                          />
                          <span className="truncate">
                            {st.fullName} ({st.universityId})
                          </span>
                        </label>
                      );
                    })}
                  </div>
                )}
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">ملاحظات (اختياري)</label>
                <textarea
                  rows={2}
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="أي توجيهات أو تفاصيل إضافية للمداومة..."
                  className="w-full rounded-xl ugem-glass-input px-3.5 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="min-h-[40px] px-4 py-2 rounded-xl ugem-glass-surface text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] text-white text-xs font-semibold hover:brightness-110 shadow-sm disabled:opacity-60 cursor-pointer"
                >
                  {saving ? 'جارٍ التحقق والحفظ...' : 'حفظ المداومة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
