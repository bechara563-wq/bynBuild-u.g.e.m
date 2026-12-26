import React, { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  CalendarPlus,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  Edit3,
  GraduationCap,
  IdCard,
  Info,
  Loader2,
  Megaphone,
  PlayCircle,
  Plus,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import {
  StudentCharacterAvatar,
  StudentCharacterSelector,
} from '../components/StudentCharacterAvatar';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import {
  CircularProgressRing,
  DashboardGlassSkeleton,
  GlassCard,
} from '../components/glass/GlassPrimitives';
import { InteractiveCalendar, type CalendarDutyEvent } from '../components/InteractiveCalendar';
import { StatCard } from '../components/StatCard';
import { StudentNotificationSettings } from '../components/StudentNotificationSettings';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { PWAInstallButton } from '../pwa/PWAInstallButton';
import { usePWA } from '../pwa/PWAContext';
import { StudentTutorialModal } from '../tutorial/StudentTutorialModal';
import { hasSeenOrCompletedTutorial } from '../tutorial/tutorialStorage';
import type {
  DashboardStatItem,
  StudentAvatarCharacter,
  StudentRecord,
  StudentSelfDutyItem,
} from '../types';
import { UGEM_BRAND } from '../utils/constants';
import { formatMauritanianPhone } from '../utils/validation';

interface StudentAssignmentItem {
  dutyId: number;
  title: string;
  dutyDate: string;
  weekdayAr: string;
  startTime: string;
  endTime: string;
  notes: string | null;
  status: string;
  confirmationStatus: string | null;
  confirmedAt: string | null;
  attendanceStatus: string | null;
}

interface StudentMeResponse {
  student: StudentRecord;
  card: { verificationToken: string; issuedAt: string; isRevoked: boolean } | null;
  assignments: StudentAssignmentItem[];
  selfDuties: StudentSelfDutyItem[];
  notifications: Array<{ id: number; title: string; body: string; isRead: boolean }>;
}

interface SlotAvailabilityInfo {
  weekdayAr: string | null;
  registeredCount: number;
  capacity: number;
  remaining: number;
  isFull: boolean;
  hasOverlap: boolean;
}

const CONFIRM_TEXT: Record<string, string> = {
  pending: 'بانتظار التأكيد',
  confirmed: 'تم التأكيد',
  excused: 'اعتذار عن المداومة',
};

const QUICK_SHIFTS = [
  { label: 'الفترة الصباحية', start: '08:00', end: '12:00' },
  { label: 'فترة الظهيرة', start: '12:00', end: '16:00' },
  { label: 'الفترة المسائية', start: '16:00', end: '20:00' },
];

const WEEKDAY_NAMES_SUNDAY_FIRST = [
  'الأحد',
  'الاثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
];

function getLocalWeekdayLabel(dateStr: string): string {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  if (
    dt.getUTCFullYear() !== y ||
    dt.getUTCMonth() !== m - 1 ||
    dt.getUTCDate() !== d
  ) {
    return '';
  }
  return WEEKDAY_NAMES_SUNDAY_FIRST[dt.getUTCDay()] || '';
}

export function StudentDashboardPage() {
  const navigate = useNavigate();
  const {
    studentToken,
    studentProfile,
    studentFetch,
    updateStudentProfile,
    signOutStudent,
  } = useAuth();
  const { isOnline } = usePWA();
  const [meData, setMeData] = useState<StudentMeResponse | null>(null);
  const [selfDuties, setSelfDuties] = useState<StudentSelfDutyItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [confirmingId, setConfirmingId] = useState<number | null>(null);
  const [deletingSelfId, setDeletingSelfId] = useState<number | null>(null);
  const [savingAvatar, setSavingAvatar] = useState(false);
  const [showAvatarChooser, setShowAvatarChooser] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Add/Edit Self-Duty Modal state
  const [showSelfModal, setShowSelfModal] = useState(false);
  const [editingSelfDuty, setEditingSelfDuty] = useState<StudentSelfDutyItem | null>(null);
  const [formDate, setFormDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [formStartTime, setFormStartTime] = useState('08:00');
  const [formEndTime, setFormEndTime] = useState('12:00');
  const [formNotes, setFormNotes] = useState('');
  const [savingSelfDuty, setSavingSelfDuty] = useState(false);
  const [modalError, setModalError] = useState<string | null>(null);
  const [availability, setAvailability] = useState<SlotAvailabilityInfo | null>(null);
  const [checkingAvailability, setCheckingAvailability] = useState(false);
  const [tutorialModalOpen, setTutorialModalOpen] = useState(false);

  useEffect(() => {
    if (studentToken && !hasSeenOrCompletedTutorial()) {
      setTutorialModalOpen(true);
    }
  }, [studentToken]);

  const loadAll = useCallback(async () => {
    if (!studentToken) return;
    try {
      const [meRes, selfRes] = await Promise.all([
        studentFetch('/api/student/me'),
        studentFetch('/api/student/self-duties'),
      ]);
      if (meRes.status === 401 || meRes.status === 403) {
        signOutStudent();
        navigate('/student/login', { replace: true });
        return;
      }
      const meJson = await meRes.json().catch(() => ({}));
      const selfJson = await selfRes.json().catch(() => ({}));
      if (meRes.ok) {
        setMeData(meJson);
        if (meJson.student) {
          updateStudentProfile({
            avatarCharacter: meJson.student.avatarCharacter ?? null,
          });
        }
      }
      if (selfRes.ok && Array.isArray(selfJson.duties)) {
        setSelfDuties(selfJson.duties);
      } else if (meRes.ok && Array.isArray(meJson.selfDuties)) {
        setSelfDuties(meJson.selfDuties);
      }
    } finally {
      setLoading(false);
    }
  }, [studentToken, studentFetch, updateStudentProfile, signOutStudent, navigate]);

  useEffect(() => {
    if (!studentToken) {
      navigate('/student/login', { replace: true });
      return;
    }
    void loadAll();
  }, [studentToken, navigate, loadAll]);

  // Live availability check when self-duty modal is open
  useEffect(() => {
    if (!showSelfModal || !studentToken) return;
    if (!formDate || !formStartTime || !formEndTime || formStartTime >= formEndTime) {
      setAvailability(null);
      return;
    }

    let active = true;
    const timer = window.setTimeout(async () => {
      try {
        setCheckingAvailability(true);
        const params = new URLSearchParams({
          date: formDate,
          startTime: formStartTime,
          endTime: formEndTime,
        });
        if (editingSelfDuty) {
          params.set('excludeId', String(editingSelfDuty.id));
        }
        const res = await studentFetch(`/api/student/self-duties/availability?${params.toString()}`);
        const json = await res.json().catch(() => ({}));
        if (active && res.ok) {
          setAvailability(json);
        }
      } catch {
        if (active) setAvailability(null);
      } finally {
        if (active) setCheckingAvailability(false);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [showSelfModal, formDate, formStartTime, formEndTime, editingSelfDuty, studentToken, studentFetch]);

  const openCreateSelfModal = () => {
    setEditingSelfDuty(null);
    setFormDate(new Date().toISOString().slice(0, 10));
    setFormStartTime('08:00');
    setFormEndTime('12:00');
    setFormNotes('');
    setModalError(null);
    setAvailability(null);
    setShowSelfModal(true);
  };

  const openEditSelfModal = (duty: StudentSelfDutyItem) => {
    setEditingSelfDuty(duty);
    setFormDate(duty.date);
    setFormStartTime(duty.startTime);
    setFormEndTime(duty.endTime);
    setFormNotes(duty.notes || '');
    setModalError(null);
    setAvailability(null);
    setShowSelfModal(true);
  };

  const handleSaveSelfDuty = async (event: React.FormEvent) => {
    event.preventDefault();
    setModalError(null);
    setFeedback(null);

    if (!isOnline) {
      setModalError('لا يمكن تسجيل أو تعديل المداومات دون اتصال مباشر بالإنترنت.');
      return;
    }

    if (!formDate) {
      setModalError('يُرجى اختيار تاريخ المداومة.');
      return;
    }
    if (!formStartTime || !formEndTime || formStartTime >= formEndTime) {
      setModalError('يجب أن تكون ساعة نهاية المداومة بعد ساعة البداية.');
      return;
    }

    setSavingSelfDuty(true);
    try {
      const url = editingSelfDuty
        ? `/api/student/self-duties/${editingSelfDuty.id}`
        : '/api/student/self-duties';
      const method = editingSelfDuty ? 'PATCH' : 'POST';

      const res = await studentFetch(url, {
        method,
        body: JSON.stringify({
          date: formDate,
          startTime: formStartTime,
          endTime: formEndTime,
          notes: formNotes.trim() || null,
        }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setModalError(json.error || 'تعذر حفظ المداومة.');
        return;
      }

      setShowSelfModal(false);
      setFeedback({
        type: 'ok',
        text: json.message || 'تم تسجيل واعتماد المداومة تلقائياً بنجاح.',
      });
      await loadAll();
    } catch {
      setModalError('تعذر الاتصال بالخادم.');
    } finally {
      setSavingSelfDuty(false);
    }
  };

  const handleDeleteSelfDuty = async (dutyId: number) => {
    if (!isOnline) {
      setFeedback({ type: 'err', text: 'لا يمكن حذف المداومة دون اتصال مباشر بالإنترنت.' });
      return;
    }
    setFeedback(null);
    setDeletingSelfId(dutyId);
    try {
      const res = await studentFetch(`/api/student/self-duties/${dutyId}`, {
        method: 'DELETE',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر حذف المداومة.' });
        return;
      }
      setFeedback({ type: 'ok', text: json.message || 'تم حذف المداومة بنجاح.' });
      await loadAll();
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setDeletingSelfId(null);
    }
  };

  const handleConfirmDuty = async (dutyId: number) => {
    if (!isOnline) {
      setFeedback({ type: 'err', text: 'لا يمكن تأكيد المداومة دون اتصال مباشر بالإنترنت.' });
      return;
    }
    setFeedback(null);
    setConfirmingId(dutyId);
    try {
      const res = await studentFetch(`/api/student/duties/${dutyId}/confirm`, {
        method: 'POST',
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر تأكيد المداومة.' });
        return;
      }
      setFeedback({ type: 'ok', text: json.message });
      await loadAll();
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setConfirmingId(null);
    }
  };

  const handleSelectAvatar = async (choice: StudentAvatarCharacter) => {
    setSavingAvatar(true);
    setFeedback(null);
    try {
      const res = await studentFetch('/api/student/avatar', {
        method: 'PATCH',
        body: JSON.stringify({ avatarCharacter: choice }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر حفظ اختيار الشخصية.' });
        return;
      }
      updateStudentProfile({ avatarCharacter: choice });
      setMeData((prev) =>
        prev
          ? {
              ...prev,
              student: { ...prev.student, avatarCharacter: choice },
            }
          : prev
      );
      setShowAvatarChooser(false);
      setFeedback({
        type: 'ok',
        text: json.message || 'تم حفظ اختيار الشخصية في ملفك الشخصي بنجاح.',
      });
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم لحفظ الشخصية.' });
    } finally {
      setSavingAvatar(false);
    }
  };

  if (!studentToken || !studentProfile) {
    return null;
  }

  const profile = meData?.student || studentProfile;
  const assignments = meData?.assignments || [];
  const notifications = meData?.notifications || [];

  const calendarEvents: CalendarDutyEvent[] = [
    ...selfDuties.map((sd) => ({
      dutyId: 1000000 + sd.id,
      title: 'مداومتي الذاتية',
      dutyDate: sd.date,
      weekdayAr: sd.weekdayAr,
      startTime: sd.startTime,
      endTime: sd.endTime,
      dutyStatus: sd.status,
      studentId: profile.id,
      studentName: profile.fullName,
      confirmationStatus: sd.status === 'confirmed' ? 'confirmed' : null,
      attendanceStatus: null,
    })),
    ...assignments.map((a) => ({
      dutyId: a.dutyId,
      title: a.title,
      dutyDate: a.dutyDate,
      weekdayAr: a.weekdayAr,
      startTime: a.startTime,
      endTime: a.endTime,
      dutyStatus: a.status,
      studentId: profile.id,
      studentName: profile.fullName,
      confirmationStatus: a.confirmationStatus,
      attendanceStatus: a.attendanceStatus,
    })),
  ];

  const confirmedSelfCount = selfDuties.filter((d) => d.status === 'confirmed').length;
  const confirmedAssignedCount = assignments.filter((a) => a.confirmationStatus === 'confirmed').length;

  const studentStats: DashboardStatItem[] = [
    {
      id: 'my_self_duties',
      label: 'مداوماتي المسجلة',
      value: confirmedSelfCount,
      subtitle: 'اعتماد فوري ومباشر',
      tone: 'green',
    },
    {
      id: 'my_upcoming',
      label: 'المداومات المسندة',
      value: assignments.length,
      subtitle: 'مناوبات مسندة من الإدارة',
      tone: 'gold',
    },
    {
      id: 'my_confirmed',
      label: 'إجمالي المؤكدة',
      value: confirmedSelfCount + confirmedAssignedCount,
      subtitle: 'مداومات معتمدة في جدولك',
      tone: 'green',
    },
    {
      id: 'my_notices',
      label: 'الإشعارات غير المقروءة',
      value: notifications.filter((n) => !n.isRead).length,
      subtitle: 'تنبيهات المداومة والإعلانات',
      tone: 'neutral',
    },
  ];

  const todayMinDate = new Date().toISOString().slice(0, 10);
  const selectedWeekdayLabel = getLocalWeekdayLabel(formDate);

  const totalMyDuties = selfDuties.length + assignments.length;
  const totalConfirmedDuties = confirmedSelfCount + confirmedAssignedCount;

  return (
    <DashboardLayout role="student" pageTitle="لوحة تحكم الطالب">
      <GlassCard tone="gold" padding="none" className="overflow-hidden">
        <div className="grid grid-cols-12 h-1.5" aria-hidden="true">
          <div className="col-span-3 bg-[#DC2626]" />
          <div className="col-span-5 bg-[#FACC15]" />
          <div className="col-span-4 bg-[#15803D]" />
        </div>

        <div className="p-5 sm:p-6 space-y-5">
          <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="relative shrink-0">
                <StudentCharacterAvatar
                  character={profile.avatarCharacter}
                  fullName={profile.fullName}
                  size="lg"
                  showRoleBadge={Boolean(profile.avatarCharacter)}
                />
                <div className="absolute -bottom-1 -left-1 rounded-full bg-white p-0.5 border border-[#EAB308] shadow-xs">
                  <AnimatedLogo size="sm" animated={false} showHalo={false} />
                </div>
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="text-[#0D4A2E] dark:text-[#34D399]">
                    {UGEM_BRAND.fullNameAr}
                  </span>
                  <span aria-hidden="true" className="text-[#EAB308]">
                    ·
                  </span>
                  <span className="font-display font-bold text-[#DC2626] dark:text-[#F87171]">
                    {UGEM_BRAND.shortName}
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 mt-1">
                  <h2 className="font-display font-extrabold text-xl sm:text-2xl text-[#0F2118] dark:text-[#ECF5EF]">
                    مرحباً، {profile.fullName}
                  </h2>
                  <span className="inline-flex items-center gap-1 rounded-full ugem-glass-surface border border-emerald-500/30 px-2.5 py-0.5 text-xs font-semibold text-[#15803D] dark:text-[#34D399]">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    <span>عضوية نشطة</span>
                  </span>
                  {profile.avatarCharacter && (
                    <button
                      type="button"
                      onClick={() => setShowAvatarChooser((prev) => !prev)}
                      className="text-[11px] font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:underline cursor-pointer"
                    >
                      {showAvatarChooser ? 'إخفاء اختيار الشخصية' : 'تغيير الشخصية'}
                    </button>
                  )}
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 shrink-0">
              <button
                type="button"
                onClick={openCreateSelfModal}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] hover:brightness-110 text-white text-xs font-semibold shadow-[0_10px_24px_-6px_rgba(16,185,129,0.5)] transition-all cursor-pointer whitespace-nowrap"
              >
                <Plus className="h-4 w-4 text-[#FACC15]" />
                <span>إضافة مداومة</span>
              </button>

              <Link
                to="/student/notifications"
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl ugem-glass-surface hover:border-amber-400/50 text-xs font-semibold transition-all whitespace-nowrap"
              >
                <Bell className="h-4 w-4 text-[#C9971C] dark:text-[#FACC15]" />
                <span>سجل الإشعارات</span>
              </Link>

              <Link
                to="/student/card"
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#145C3A] hover:brightness-110 text-white text-xs font-semibold shadow-[0_8px_20px_-6px_rgba(13,74,46,0.45)] transition-all whitespace-nowrap"
              >
                <IdCard className="h-4 w-4 text-[#FACC15]" />
                <span>بطاقتي الرقمية</span>
              </Link>

              <button
                type="button"
                onClick={() => setTutorialModalOpen(true)}
                className="inline-flex items-center gap-2 min-h-[42px] px-4 py-2 rounded-xl ugem-glass-surface border border-amber-400/55 hover:border-amber-400 text-[#0D4A2E] dark:text-[#FACC15] text-xs font-bold transition-all cursor-pointer whitespace-nowrap shrink-0"
              >
                <PlayCircle className="h-4 w-4 text-[#C9971C] dark:text-[#FACC15]" />
                <span>كيف أستخدم النظام؟</span>
              </button>

              <PWAInstallButton variant="compact" />
            </div>
          </div>

          {(!profile.avatarCharacter || showAvatarChooser) && (
            <div className="rounded-2xl ugem-glass-surface border border-amber-400/45 p-4">
              <StudentCharacterSelector
                value={profile.avatarCharacter}
                onSelect={handleSelectAvatar}
                saving={savingAvatar}
                compact
                title={
                  profile.avatarCharacter
                    ? 'تحديث شخصية الملف الشخصي والبطاقة'
                    : 'اختر شخصيتك الرسمية في U.G.E.M'
                }
                subtitle="إذا لم تُحدَّد الشخصية بعد، اختر الشخصية المناسبة لك يدوياً ليتم حفظها في ملفك والبطاقة الرقمية."
              />
            </div>
          )}

          <dl className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3 pt-4 border-t border-emerald-950/10 dark:border-white/10 text-xs">
            <div className="rounded-xl ugem-glass-surface border border-amber-400/35 dark:border-amber-400/25 px-3.5 py-2.5">
              <dt className="text-[#854D0E] dark:text-[#FDE047] font-semibold">الرقم الجامعي</dt>
              <dd className="font-bold font-mono-num text-sm text-[#0F2118] dark:text-[#ECF5EF] mt-0.5">
                {profile.universityId}
              </dd>
            </div>
            <div className="rounded-xl ugem-glass-surface border border-emerald-500/25 dark:border-emerald-400/25 px-3.5 py-2.5">
              <dt className="text-[#0D4A2E] dark:text-[#34D399] font-semibold">الكلية</dt>
              <dd className="font-semibold text-sm text-[#0F2118] dark:text-[#ECF5EF] mt-0.5 truncate">
                {profile.faculty}
              </dd>
            </div>
            <div className="rounded-xl ugem-glass-surface border border-emerald-500/25 dark:border-emerald-400/25 px-3.5 py-2.5">
              <dt className="text-[#0D4A2E] dark:text-[#34D399] font-semibold">التخصص</dt>
              <dd className="font-semibold text-sm text-[#0F2118] dark:text-[#ECF5EF] mt-0.5 truncate">
                {profile.major}
              </dd>
            </div>
            <div className="rounded-xl ugem-glass-surface border border-amber-400/35 dark:border-amber-400/25 px-3.5 py-2.5">
              <dt className="text-[#854D0E] dark:text-[#FDE047] font-semibold">المستوى الدراسي</dt>
              <dd className="font-semibold text-sm text-[#0F2118] dark:text-[#ECF5EF] mt-0.5 truncate">
                {profile.academicLevel}
              </dd>
            </div>
            <div className="rounded-xl ugem-glass-surface border border-rose-500/25 dark:border-rose-400/25 px-3.5 py-2.5">
              <dt className="text-[#991B1B] dark:text-[#FCA5A5] font-semibold flex items-center gap-1">
                <GraduationCap className="h-3.5 w-3.5" />
                <span>رقم الهاتف</span>
              </dt>
              <dd
                className="font-bold font-mono-num text-sm text-[#0F2118] dark:text-[#ECF5EF] mt-0.5 text-right"
                dir="ltr"
              >
                {formatMauritanianPhone(profile.phone)}
              </dd>
            </div>
          </dl>
        </div>
      </GlassCard>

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

      {loading ? (
        <DashboardGlassSkeleton count={4} />
      ) : (
        <>
          <section className="grid grid-cols-1 xl:grid-cols-12 gap-4 items-stretch">
            <div className="xl:col-span-9 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {studentStats.map((item) => (
                <StatCard key={item.id} item={item} />
              ))}
            </div>

            <GlassCard tone="emerald" padding="sm" className="xl:col-span-3 flex items-center justify-center">
              <CircularProgressRing
                value={totalConfirmedDuties}
                max={Math.max(1, totalMyDuties)}
                tone="emerald"
                label="نسبة اعتماد المداومات"
                sublabel={`${totalConfirmedDuties} من ${totalMyDuties}`}
              />
            </GlassCard>
          </section>

          {/* Self-Service Duties Section ("مداوماتي") */}
          <GlassCard id="my-self-duties" className="space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-emerald-950/10 dark:border-white/10">
              <div className="flex items-center gap-3">
                <SectionGlassIcon section="duties" size="md" />
                <div className="space-y-0.5">
                  <div className="flex items-center gap-2">
                    <CalendarPlus className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
                    <h3 className="font-display font-bold text-base">مداوماتي</h3>
                  </div>
                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                    سجّل مداومتك باختيار اليوم والتوقيت المناسب، وتُعتمد مباشرة دون انتظار موافقة (بحد أقصى 10 طلاب في الفترة الواحدة).
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={openCreateSelfModal}
                className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] hover:brightness-110 text-white text-xs font-semibold shadow-[0_8px_18px_-6px_rgba(16,185,129,0.45)] transition-all cursor-pointer"
              >
                <Plus className="h-4 w-4" />
                <span>إضافة مداومة</span>
              </button>
            </div>

            {selfDuties.length === 0 ? (
              <div className="rounded-xl border border-dashed border-emerald-950/15 dark:border-white/15 ugem-glass-surface py-8 px-4 text-center space-y-2">
                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                  لم تقم بتسجيل أي مداومة ذاتية بعد. يمكنك إضافة مداومة جديدة في أي يوم متاح.
                </p>
                <button
                  type="button"
                  onClick={openCreateSelfModal}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>سجّل أول مداومة الآن</span>
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {selfDuties.map((sd) => (
                  <div
                    key={sd.id}
                    className="rounded-xl ugem-glass-surface p-4 space-y-3"
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <p className="font-display font-bold text-sm text-[#0F2118] dark:text-[#ECF5EF]">
                          {sd.weekdayAr} · <span className="font-mono-num">{sd.date}</span>
                        </p>
                        <p className="text-xs font-mono-num text-[#4B6255] dark:text-[#9AB3A4] flex items-center gap-1.5 mt-1">
                          <Clock className="h-3.5 w-3.5" />
                          <span>
                            {sd.startTime} — {sd.endTime}
                          </span>
                        </p>
                      </div>

                      <span
                        className={`text-xs font-bold px-2.5 py-1 rounded-lg border ${
                          sd.status === 'confirmed'
                            ? 'bg-emerald-500/12 border-emerald-500/30 text-[#15803D] dark:text-[#34D399]'
                            : 'bg-rose-500/12 border-rose-500/30 text-[#B91C1C] dark:text-[#F87171]'
                        }`}
                      >
                        {sd.status === 'confirmed' ? 'مؤكدة' : 'ملغاة'}
                      </span>
                    </div>

                    {sd.notes && (
                      <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                        ملاحظات: {sd.notes}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-950/10 dark:border-white/10">
                      <span className="inline-flex items-center gap-1 text-[11px] font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                        <Users className="h-3.5 w-3.5" />
                        <span>
                          المسجلون في الفترة: {sd.slotRegisteredCount ?? 1} / {sd.maxCapacity ?? 10}
                        </span>
                      </span>

                      <div className="flex items-center gap-1.5">
                        {sd.status === 'confirmed' && (
                          <button
                            type="button"
                            onClick={() => openEditSelfModal(sd)}
                            className="h-8 px-2.5 rounded-lg ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer"
                          >
                            <Edit3 className="h-3.5 w-3.5" />
                            <span>تعديل</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={deletingSelfId === sd.id}
                          onClick={() => void handleDeleteSelfDuty(sd.id)}
                          className="h-8 px-2.5 rounded-lg border border-rose-500/30 bg-rose-500/10 text-[#B91C1C] dark:text-[#F87171] inline-flex items-center gap-1 text-xs font-semibold hover:bg-rose-500/20 disabled:opacity-50 cursor-pointer"
                        >
                          {deletingSelfId === sd.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <Trash2 className="h-3.5 w-3.5" />
                          )}
                          <span>حذف</span>
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </GlassCard>

          <section id="duties" className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <GlassCard className="space-y-3">
              <div className="flex items-center justify-between pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <SectionGlassIcon section="attendance" size="sm" />
                  <h3 className="font-display font-bold text-sm">مداوماتي المكلف بها</h3>
                </div>
                <ClipboardCheck className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
              </div>

              {assignments.length === 0 ? (
                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] py-6 text-center">
                  لا توجد مداومات مسندة إليك حالياً من الإدارة.
                </p>
              ) : (
                <div className="space-y-3">
                  {assignments.map((a) => (
                    <div
                      key={a.dutyId}
                      className="rounded-xl ugem-glass-surface p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <Link
                            to={`/duties/${a.dutyId}`}
                            className="font-bold text-sm hover:underline text-[#0F2118] dark:text-[#ECF5EF]"
                          >
                            {a.title}
                          </Link>
                          <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-1 font-mono-num">
                            {a.weekdayAr} · {a.dutyDate} · {a.startTime} — {a.endTime}
                          </p>
                          {a.notes && (
                            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-1">
                              {a.notes}
                            </p>
                          )}
                        </div>
                        <span className="text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399]">
                          {CONFIRM_TEXT[a.confirmationStatus || 'pending'] || 'بانتظار التأكيد'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-emerald-950/10 dark:border-white/10">
                        <Link
                          to={`/duties/${a.dutyId}`}
                          className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4] hover:underline"
                        >
                          عرض التفاصيل الكاملة
                        </Link>

                        {a.status !== 'cancelled' && a.confirmationStatus !== 'confirmed' && (
                          <button
                            type="button"
                            disabled={confirmingId === a.dutyId}
                            onClick={() => handleConfirmDuty(a.dutyId)}
                            className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-1.5 rounded-lg bg-gradient-to-l from-[#0D4A2E] to-[#15803D] hover:brightness-110 text-white text-xs font-semibold disabled:opacity-60 cursor-pointer"
                          >
                            {confirmingId === a.dutyId ? (
                              <Loader2 className="h-3.5 w-3.5 animate-spin" />
                            ) : (
                              <CheckCircle2 className="h-3.5 w-3.5" />
                            )}
                            <span>تأكيد المداومة</span>
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                  <p className="flex items-center gap-1.5 text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                    <Info className="h-3.5 w-3.5 shrink-0 text-[#C9971C]" />
                    <span>تأكيد المداومة لا يعني تسجيل الحضور الفعلي.</span>
                  </p>
                </div>
              )}
            </GlassCard>

            <GlassCard tone="gold" className="space-y-3">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <SectionGlassIcon section="notifications" size="sm" />
                  <h3 className="font-display font-bold text-sm">الإشعارات والتنبيهات</h3>
                </div>
                <Megaphone className="h-4 w-4 text-[#C9971C] dark:text-[#E0B034]" />
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] py-6 text-center">
                  لا توجد إشعارات جديدة في حسابك.
                </p>
              ) : (
                <ul className="space-y-2.5 text-xs">
                  {notifications.map((n) => (
                    <li key={n.id} className="rounded-xl ugem-glass-surface p-3">
                      <p className="font-semibold text-[#0F2118] dark:text-[#ECF5EF]">{n.title}</p>
                      <p className="text-[#4B6255] dark:text-[#9AB3A4] mt-0.5">{n.body}</p>
                    </li>
                  ))}
                </ul>
              )}
            </GlassCard>
          </section>

          <StudentNotificationSettings onNotificationSent={() => void loadAll()} />

          <div id="calendar">
            <InteractiveCalendar events={calendarEvents} loading={loading} />
          </div>
        </>
      )}

      {showSelfModal && (
        <div className="fixed inset-0 z-50 bg-[#06120C]/65 flex items-center justify-center p-4 overflow-y-auto">
          <div className="w-full max-w-lg rounded-2xl ugem-glass-panel p-6 space-y-4 my-8">
            <div className="flex items-center justify-between pb-3 border-b border-emerald-950/10 dark:border-white/10">
              <div className="flex items-center gap-2.5">
                <SectionGlassIcon section="duties" size="sm" />
                <div>
                  <h3 className="font-display font-bold text-lg">
                    {editingSelfDuty ? 'تعديل المداومة' : 'إضافة مداومة جديدة'}
                  </h3>
                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5">
                    تُعتمد المداومة فوراً بمجرد الحفظ في حال عدم التعارض وتوفر المقاعد.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowSelfModal(false)}
                className="h-8 w-8 rounded-lg ugem-glass-surface inline-flex items-center justify-center cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {modalError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/40 bg-rose-500/12 p-3.5 flex items-start gap-2 text-xs text-[#B91C1C] dark:text-[#F87171]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{modalError}</span>
              </div>
            )}

            <form onSubmit={handleSaveSelfDuty} className="space-y-4">
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label htmlFor="self-duty-date" className="block text-xs font-semibold">
                    تاريخ المداومة
                  </label>
                  {selectedWeekdayLabel && (
                    <span className="text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399]">
                      اليوم: {selectedWeekdayLabel}
                    </span>
                  )}
                </div>
                <input
                  id="self-duty-date"
                  type="date"
                  dir="ltr"
                  required
                  min={todayMinDate}
                  value={formDate}
                  onChange={(e) => {
                    setFormDate(e.target.value);
                    if (modalError) setModalError(null);
                  }}
                  className="w-full h-11 rounded-xl ugem-glass-input px-3 text-sm font-mono-num"
                />
              </div>

              <div className="space-y-2">
                <p className="text-xs font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
                  فترات مقترحة سريعة:
                </p>
                <div className="grid grid-cols-3 gap-2">
                  {QUICK_SHIFTS.map((shift) => {
                    const active = formStartTime === shift.start && formEndTime === shift.end;
                    return (
                      <button
                        key={shift.label}
                        type="button"
                        onClick={() => {
                          setFormStartTime(shift.start);
                          setFormEndTime(shift.end);
                          if (modalError) setModalError(null);
                        }}
                        className={`rounded-xl border px-2 py-2 text-center text-[11px] transition-all cursor-pointer ${
                          active
                            ? 'border-emerald-500 bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white font-semibold shadow-sm'
                            : 'ugem-glass-surface hover:border-emerald-500/50'
                        }`}
                      >
                        <p>{shift.label}</p>
                        <p className="font-mono-num mt-0.5 opacity-90">
                          {shift.start} - {shift.end}
                        </p>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="self-duty-start" className="block text-xs font-semibold mb-1.5">
                    ساعة البداية
                  </label>
                  <input
                    id="self-duty-start"
                    type="time"
                    dir="ltr"
                    required
                    value={formStartTime}
                    onChange={(e) => {
                      setFormStartTime(e.target.value);
                      if (modalError) setModalError(null);
                    }}
                    className="w-full h-11 rounded-xl ugem-glass-input px-3 text-sm font-mono-num"
                  />
                </div>
                <div>
                  <label htmlFor="self-duty-end" className="block text-xs font-semibold mb-1.5">
                    ساعة النهاية
                  </label>
                  <input
                    id="self-duty-end"
                    type="time"
                    dir="ltr"
                    required
                    value={formEndTime}
                    onChange={(e) => {
                      setFormEndTime(e.target.value);
                      if (modalError) setModalError(null);
                    }}
                    className="w-full h-11 rounded-xl ugem-glass-input px-3 text-sm font-mono-num"
                  />
                </div>
              </div>

              {/* Live Slot Availability Banner */}
              <div className="rounded-xl ugem-glass-surface p-3 text-xs">
                {checkingAvailability ? (
                  <span className="inline-flex items-center gap-2 text-[#4B6255] dark:text-[#9AB3A4]">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>جارٍ التحقق من المقاعد المتاحة والتعارضات...</span>
                  </span>
                ) : availability ? (
                  <div className="space-y-1">
                    <div className="flex items-center justify-between">
                      <span className="font-semibold">
                        المسجلون في هذه الفترة:{' '}
                        <span className="font-mono-num">
                          {availability.registeredCount} / {availability.capacity}
                        </span>
                      </span>
                      <span
                        className={`font-semibold ${
                          availability.isFull
                            ? 'text-[#B91C1C] dark:text-[#F87171]'
                            : 'text-[#15803D] dark:text-[#34D399]'
                        }`}
                      >
                        {availability.isFull
                          ? 'مكتملة'
                          : `متاح ${availability.remaining} مقعد`}
                      </span>
                    </div>
                    {availability.isFull && (
                      <p className="text-[#B91C1C] dark:text-[#F87171] font-semibold">
                        اكتمل العدد، هذه الفترة تضم 10 طلاب
                      </p>
                    )}
                    {availability.hasOverlap && (
                      <p className="text-[#B91C1C] dark:text-[#F87171] font-semibold">
                        لديك مداومة مسجلة بالفعل في هذا اليوم تتعارض مع نفس التوقيت.
                      </p>
                    )}
                  </div>
                ) : (
                  <span className="text-[#4B6255] dark:text-[#9AB3A4]">
                    الحد الأقصى المسموح به في نفس الفترة الزمنية هو 10 طلاب.
                  </span>
                )}
              </div>

              <div>
                <label htmlFor="self-duty-notes" className="block text-xs font-semibold mb-1.5">
                  ملاحظات (اختياري)
                </label>
                <textarea
                  id="self-duty-notes"
                  rows={2}
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  placeholder="أي ملاحظات إضافية عن المداومة..."
                  className="w-full rounded-xl ugem-glass-input px-3 py-2 text-sm"
                />
              </div>

              <div className="flex items-center justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowSelfModal(false)}
                  className="min-h-[42px] px-4 py-2 rounded-xl ugem-glass-surface text-xs font-semibold cursor-pointer"
                >
                  إلغاء
                </button>
                <button
                  type="submit"
                  disabled={savingSelfDuty || Boolean(availability?.isFull) || Boolean(availability?.hasOverlap)}
                  className="min-h-[42px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] hover:brightness-110 text-white text-xs font-semibold shadow-sm disabled:opacity-50 cursor-pointer"
                >
                  {savingSelfDuty
                    ? 'جارٍ الحفظ والاعتماد...'
                    : editingSelfDuty
                    ? 'حفظ التعديلات'
                    : 'حفظ واعتماد المداومة'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <StudentTutorialModal
        open={tutorialModalOpen}
        onClose={() => setTutorialModalOpen(false)}
      />
    </DashboardLayout>
  );
}
