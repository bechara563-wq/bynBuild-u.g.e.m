import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Bell,
  CalendarClock,
  ClipboardCheck,
  Code2,
  DatabaseBackup,
  FileText,
  KeyRound,
  Loader2,
  Settings,
  Shield,
  Users,
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { AssetNotice } from '../components/AssetNotice';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import {
  CircularProgressRing,
  DashboardGlassSkeleton,
  GlassBarChart,
  GlassCard,
  GlassDonutChart,
  GlassTrendChart,
} from '../components/glass/GlassPrimitives';
import { InteractiveCalendar, type CalendarDutyEvent } from '../components/InteractiveCalendar';
import { LiveSelfDutiesManager } from '../components/LiveSelfDutiesManager';
import { StatCard } from '../components/StatCard';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { adminAuthFetch } from '../lib/firebase';
import type { DashboardStatItem } from '../types';

interface StatsResponse {
  stats: {
    totalStudents: number;
    activeStudents: number;
    admins: number;
    todayDuties: number;
    upcomingDuties: number;
    confirmedDuties: number;
    selfDutiesCount?: number;
    unconfirmedDuties: number;
    presentCount: number;
    absentCount: number;
    lateCount: number;
    excusedCount?: number;
    excusesCount: number;
    pendingExcuses?: number;
    swapsCount: number;
    pendingSwaps?: number;
  };
  avatarStats?: {
    male: number;
    female: number;
    unset: number;
  };
  facultyBreakdown?: Array<{ label: string; count: number }>;
  dailyTrend?: Array<{ date: string; duties: number; present: number; absent: number; late: number }>;
  recentLogs: Array<{
    id: number;
    actorName: string;
    actionType: string;
    actionLabelAr?: string;
    entityType: string;
    createdAt: string;
  }>;
  upcomingDuties: Array<{
    id: number;
    title: string;
    dutyDate: string;
    weekdayAr: string;
    startTime: string;
    endTime: string;
  }>;
  recentNotifications: Array<{
    id: number;
    title: string;
    body: string;
    createdAt: string;
  }>;
}

export function AdminDashboardPage() {
  const navigate = useNavigate();
  const { adminProfile, adminLoading } = useAuth();
  const [data, setData] = useState<StatsResponse | null>(null);
  const [calendarEvents, setCalendarEvents] = useState<CalendarDutyEvent[]>([]);
  const [loadingStats, setLoadingStats] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!adminLoading && !adminProfile) {
      navigate('/admin/login', { replace: true });
    }
  }, [adminLoading, adminProfile, navigate]);

  const loadDashboard = useCallback(
    async (silent = false) => {
      if (!adminProfile) return;
      try {
        if (!silent) setLoadingStats(true);
        const [statsRes, calRes] = await Promise.all([
          adminAuthFetch('/api/admin/dashboard-stats'),
          adminAuthFetch('/api/admin/calendar'),
        ]);
        const statsJson = await statsRes.json();
        const calJson = await calRes.json();

        if (!statsRes.ok) {
          setError(statsJson.error || 'تعذر تحميل الإحصائيات.');
          return;
        }
        setData(statsJson);
        if (calRes.ok) setCalendarEvents(calJson.events || []);
      } catch {
        if (!silent) setError('تعذر الاتصال بالخادم.');
      } finally {
        setLoadingStats(false);
      }
    },
    [adminProfile]
  );

  useEffect(() => {
    void loadDashboard(false);
  }, [loadDashboard]);

  if (adminLoading || !adminProfile) {
    return (
      <div className="min-h-screen flex items-center justify-center ugem-canvas-bg">
        <Loader2 className="h-7 w-7 animate-spin text-[#0D4A2E] dark:text-[#34D399]" />
      </div>
    );
  }

  const s = data?.stats;
  const statCards: DashboardStatItem[] = [
    { id: 'total_students', label: 'إجمالي الطلبة', value: s?.totalStudents ?? 0, subtitle: 'مسجلون في قاعدة البيانات', tone: 'green' },
    { id: 'active_students', label: 'الطلبة النشطون', value: s?.activeStudents ?? 0, subtitle: 'حسابات مفعّلة حالياً', tone: 'green' },
    { id: 'admins', label: 'عدد المسؤولين', value: s?.admins ?? 0, subtitle: 'مشرفون نشطون في النظام', tone: 'gold' },
    { id: 'today_duties', label: 'مداومات اليوم', value: s?.todayDuties ?? 0, subtitle: 'مجدولة لهذا اليوم', tone: 'neutral' },
    { id: 'upcoming_duties', label: 'المداومات القادمة', value: s?.upcomingDuties ?? 0, subtitle: 'مناوبات قادمة مجدولة', tone: 'neutral' },
    { id: 'confirmed_duties', label: 'المداومات المؤكدة', value: s?.confirmedDuties ?? 0, subtitle: 'تأكيدات الطلبة المسجلة', tone: 'green' },
    { id: 'unconfirmed_duties', label: 'المداومات غير المؤكدة', value: s?.unconfirmedDuties ?? 0, subtitle: 'بانتظار تأكيد الطالب', tone: 'gold' },
    { id: 'present_count', label: 'الحاضرون', value: s?.presentCount ?? 0, subtitle: 'سجل الحضور الفعلي', tone: 'green' },
    { id: 'absent_count', label: 'الغائبون', value: s?.absentCount ?? 0, subtitle: 'سجل الغياب الفعلي', tone: 'crimson' },
    { id: 'late_count', label: 'المتأخرون', value: s?.lateCount ?? 0, subtitle: 'سجل التأخر الفعلي', tone: 'gold' },
    {
      id: 'excuses_count',
      label: 'الأعذار',
      value: s?.excusesCount ?? 0,
      subtitle:
        (s?.pendingExcuses ?? 0) > 0
          ? `${s?.pendingExcuses} قيد المراجعة الآن`
          : 'إجمالي طلبات الاعتذار',
      tone: (s?.pendingExcuses ?? 0) > 0 ? 'gold' : 'neutral',
    },
    {
      id: 'swaps_count',
      label: 'طلبات التبديل',
      value: s?.swapsCount ?? 0,
      subtitle:
        (s?.pendingSwaps ?? 0) > 0
          ? `${s?.pendingSwaps} طلب تبديل معلق`
          : 'إجمالي طلبات التبديل',
      tone: (s?.pendingSwaps ?? 0) > 0 ? 'gold' : 'neutral',
    },
  ];

  const totalAttendanceRecords =
    (s?.presentCount ?? 0) + (s?.absentCount ?? 0) + (s?.lateCount ?? 0) + (s?.excusedCount ?? 0);
  const totalConfirmationsPool = (s?.confirmedDuties ?? 0) + (s?.unconfirmedDuties ?? 0);
  const canReviewExcuses =
    adminProfile.isSuperAdmin || adminProfile.permissions.includes('review_excuses');
  const canReviewSwaps =
    adminProfile.isSuperAdmin || adminProfile.permissions.includes('review_swaps');
  const canViewReports =
    adminProfile.isSuperAdmin || adminProfile.permissions.includes('view_reports');
  const canManageStudents =
    adminProfile.isSuperAdmin || adminProfile.permissions.includes('manage_students');

  const facultyList = data?.facultyBreakdown || [];
  const maxFacultyCount = Math.max(1, ...facultyList.map((f) => f.count));
  const trendData = (data?.dailyTrend || []).map((item) => ({
    date: item.date,
    primary: item.present,
    secondary: item.duties,
    tertiary: item.absent,
  }));

  return (
    <DashboardLayout
      role="admin"
      pageTitle={adminProfile.isSuperAdmin ? 'لوحة تحكم الرئيس الأعلى' : 'لوحة تحكم المسؤول'}
    >
      <AssetNotice />

      <GlassCard tone="gold" className="space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-center gap-4 min-w-0">
            <div className="shrink-0 rounded-full p-1.5 ugem-glass-surface border border-amber-400/55 shadow-[0_8px_22px_-6px_rgba(234,179,8,0.4)]">
              <AnimatedLogo size="md" animated />
            </div>
            <div className="min-w-0">
              <h2 className="font-display font-bold text-lg sm:text-xl text-[#0F2118] dark:text-[#ECF5EF] truncate">
                مرحباً، {adminProfile.fullName}
              </h2>
              <p className="text-xs sm:text-sm text-[#4B6255] dark:text-[#9AB3A4] mt-1 truncate">
                {adminProfile.titleAr} · <span dir="ltr">{adminProfile.email}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Link
              to="/admin/duties"
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] text-white text-xs font-semibold hover:brightness-110 shadow-[0_8px_18px_-6px_rgba(16,185,129,0.45)] transition-all whitespace-nowrap shrink-0"
            >
              <ClipboardCheck className="h-4 w-4 text-[#FACC15]" />
              <span>إدارة المداومات</span>
            </Link>
            {canManageStudents && (
              <Link
                to="/admin/students"
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl ugem-glass-surface text-xs font-semibold hover:border-emerald-500/40 transition-all whitespace-nowrap shrink-0"
              >
                <Users className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
                <span>إدارة الطلبة</span>
              </Link>
            )}
            {canViewReports && (
              <Link
                to="/admin/reports"
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl ugem-glass-surface text-xs font-semibold hover:border-emerald-500/40 transition-all whitespace-nowrap shrink-0"
              >
                <BarChart3 className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
                <span>التقارير</span>
              </Link>
            )}
            {adminProfile.isSuperAdmin && (
              <Link
                to="/admin/admins"
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl ugem-glass-surface border-amber-400/50 text-xs font-semibold hover:border-amber-400 transition-all whitespace-nowrap shrink-0"
              >
                <Shield className="h-4 w-4 text-[#C9971C] dark:text-[#FACC15]" />
                <span>المسؤولون</span>
              </Link>
            )}
            <Link
              to="/developer"
              className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl border border-amber-400/55 bg-[#0D4A2E] hover:bg-[#14653D] text-white text-xs font-bold shadow-sm whitespace-nowrap shrink-0"
            >
              <Code2 className="h-4 w-4 text-[#FACC15]" />
              <span>لوحة المطوّر</span>
            </Link>
          </div>
        </div>

        {(canReviewExcuses || canReviewSwaps || adminProfile.isSuperAdmin) && (
          <div className="pt-3 border-t border-emerald-950/10 dark:border-white/10 flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex flex-wrap items-center gap-4 text-[#4B6255] dark:text-[#9AB3A4]">
              {canReviewExcuses && (
                <Link
                  to="/admin/excuses"
                  className="inline-flex items-center gap-1.5 font-semibold hover:text-[#0D4A2E] dark:hover:text-[#34D399] transition-colors"
                >
                  <FileText className="h-3.5 w-3.5 text-[#C9971C] dark:text-[#FACC15]" />
                  <span>
                    أعذار قيد المراجعة:{' '}
                    <strong className="font-mono-num text-[#0F2118] dark:text-[#ECF5EF]">
                      {s?.pendingExcuses ?? 0}
                    </strong>
                  </span>
                </Link>
              )}
              {canReviewSwaps && (
                <Link
                  to="/admin/swaps"
                  className="inline-flex items-center gap-1.5 font-semibold hover:text-[#0D4A2E] dark:hover:text-[#34D399] transition-colors"
                >
                  <ArrowLeftRight className="h-3.5 w-3.5 text-[#0D4A2E] dark:text-[#34D399]" />
                  <span>
                    تبديلات قيد المراجعة:{' '}
                    <strong className="font-mono-num text-[#0F2118] dark:text-[#ECF5EF]">
                      {s?.pendingSwaps ?? 0}
                    </strong>
                  </span>
                </Link>
              )}
              <span>
                مداومات مسجلة ذاتياً:{' '}
                <strong className="font-mono-num text-[#0F2118] dark:text-[#ECF5EF]">
                  {s?.selfDutiesCount ?? 0}
                </strong>
              </span>
            </div>

            {data?.avatarStats && (
              <div className="text-[11px] font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                بطاقات الطلاب: {data.avatarStats.male} طالب · {data.avatarStats.female} طالبة ·{' '}
                {data.avatarStats.unset} غير محدد
              </div>
            )}
          </div>
        )}
      </GlassCard>

      {error && (
        <div className="rounded-xl ugem-glass-panel border-rose-500/40 bg-rose-500/10 p-4 text-xs text-[#B91C1C] dark:text-[#F87171]">
          {error}
        </div>
      )}

      {loadingStats ? (
        <DashboardGlassSkeleton count={8} />
      ) : (
        <section aria-label="إحصائيات النظام الفعلية" className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {statCards.map((item) => (
              <StatCard key={item.id} item={item} />
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
            <GlassCard tone="emerald" className="lg:col-span-5 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <SectionGlassIcon section="attendance" size="sm" />
                  <h3 className="font-display font-bold text-sm">معدلات الحضور وتوزيع السجلات</h3>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pb-2 border-b border-emerald-950/10 dark:border-white/10">
                <CircularProgressRing
                  value={s?.presentCount ?? 0}
                  max={Math.max(1, totalAttendanceRecords)}
                  tone="emerald"
                  label="معدل الحضور الفعلي"
                  sublabel={`${s?.presentCount ?? 0} من ${totalAttendanceRecords}`}
                />
                <CircularProgressRing
                  value={s?.confirmedDuties ?? 0}
                  max={Math.max(1, totalConfirmationsPool)}
                  tone="gold"
                  label="نسبة تأكيد المداومات"
                  sublabel={`${s?.confirmedDuties ?? 0} من ${totalConfirmationsPool}`}
                />
              </div>

              <GlassDonutChart
                centerLabel="سجل حضور"
                segments={[
                  { id: 'present', label: 'حاضرون', value: s?.presentCount ?? 0, color: '#10B981' },
                  { id: 'late', label: 'متأخرون', value: s?.lateCount ?? 0, color: '#EAB308' },
                  { id: 'absent', label: 'غائبون', value: s?.absentCount ?? 0, color: '#EF4444' },
                  { id: 'excused', label: 'معذورون', value: s?.excusedCount ?? 0, color: '#64748B' },
                ]}
              />
            </GlassCard>

            <GlassCard className="lg:col-span-7 space-y-4">
              <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                <div className="flex items-center gap-2.5">
                  <SectionGlassIcon section="reports" size="sm" />
                  <h3 className="font-display font-bold text-sm">
                    المنحنى الزمني للمداومات والحضور (أحدث 7 أيام)
                  </h3>
                </div>
                <Link
                  to="/admin/reports"
                  className="text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline whitespace-nowrap"
                >
                  التقارير التفصيلية
                </Link>
              </div>

              <GlassTrendChart
                data={trendData}
                primaryLabel="الحضور"
                secondaryLabel="المداومات"
                tertiaryLabel="الغياب"
                height={186}
                emptyText="سيظهر المنحنى الزمني تلقائياً فور توفر أيام مداومة وحضور مسجلة."
              />

              <div className="pt-2 border-t border-emerald-950/10 dark:border-white/10 grid grid-cols-1 md:grid-cols-2 gap-4 items-center">
                <div>
                  <p className="text-xs font-bold mb-1.5 text-[#0F2118] dark:text-[#ECF5EF]">
                    المؤشر التشغيلي السريع
                  </p>
                  <GlassBarChart
                    height={116}
                    items={[
                      { label: 'النشطون', value: s?.activeStudents ?? 0, tone: 'emerald' },
                      { label: 'اليوم', value: s?.todayDuties ?? 0, tone: 'gold' },
                      { label: 'القادمة', value: s?.upcomingDuties ?? 0, tone: 'emerald' },
                      { label: 'المؤكدة', value: s?.confirmedDuties ?? 0, tone: 'emerald' },
                      { label: 'الغياب', value: s?.absentCount ?? 0, tone: 'crimson' },
                    ]}
                  />
                </div>

                <div className="space-y-2.5">
                  <p className="text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF]">
                    توزيع الطلبة النشطين حسب الكلية
                  </p>
                  {facultyList.length === 0 ? (
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                      لا توجد بيانات طلبة نشطين لعرض التوزيع.
                    </p>
                  ) : (
                    <div className="space-y-2 text-xs">
                      {facultyList.map((fac) => (
                        <div key={fac.label} className="space-y-1">
                          <div className="flex items-center justify-between gap-2">
                            <span className="font-medium truncate">{fac.label}</span>
                            <span className="font-mono-num text-[#4B6255] dark:text-[#9AB3A4] shrink-0">
                              {fac.count}
                            </span>
                          </div>
                          <div className="h-2 w-full rounded-full bg-emerald-950/10 dark:bg-white/10 overflow-hidden">
                            <div
                              className="h-full rounded-full bg-gradient-to-l from-[#0D4A2E] to-[#10B981]"
                              style={{ width: `${Math.round((fac.count / maxFacultyCount) * 100)}%` }}
                            />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </GlassCard>
          </div>
        </section>
      )}

      {adminProfile.isSuperAdmin && (
        <section aria-label="إدارات النظام العليا" className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <Link to="/admin/admins" className="block group">
            <GlassCard interactive tone="gold" padding="sm" className="h-full flex items-center gap-3">
              <SectionGlassIcon section="admins" size="sm" floating={false} />
              <div className="min-w-0">
                <p className="font-display font-bold text-sm group-hover:text-[#0D4A2E] dark:group-hover:text-[#FACC15] transition-colors truncate">
                  المسؤولون والصلاحيات
                </p>
                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5 truncate">
                  إدارة المشرفين وتوزيع الصلاحيات
                </p>
              </div>
            </GlassCard>
          </Link>

          <Link to="/admin/security" className="block group">
            <GlassCard interactive tone="gold" padding="sm" className="h-full flex items-center gap-3">
              <SectionGlassIcon section="security" size="sm" floating={false} />
              <div className="min-w-0">
                <p className="font-display font-bold text-sm group-hover:text-[#0D4A2E] dark:group-hover:text-[#FACC15] transition-colors truncate">
                  إعدادات الأمان
                </p>
                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5 truncate">
                  تحديث الكود السري للرئيس الأعلى
                </p>
              </div>
            </GlassCard>
          </Link>

          <Link to="/admin/backup" className="block group">
            <GlassCard interactive tone="emerald" padding="sm" className="h-full flex items-center gap-3">
              <SectionGlassIcon section="backup" size="sm" floating={false} />
              <div className="min-w-0">
                <p className="font-display font-bold text-sm group-hover:text-[#0D4A2E] dark:group-hover:text-[#34D399] transition-colors truncate">
                  النسخ الاحتياطي
                </p>
                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5 truncate">
                  تصدير واستعادة قاعدة البيانات
                </p>
              </div>
            </GlassCard>
          </Link>

          <Link to="/admin/settings" className="block group">
            <GlassCard interactive padding="sm" className="h-full flex items-center gap-3">
              <SectionGlassIcon section="settings" size="sm" floating={false} />
              <div className="min-w-0">
                <p className="font-display font-bold text-sm group-hover:text-[#0D4A2E] dark:group-hover:text-[#34D399] transition-colors truncate">
                  إعدادات النظام
                </p>
                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5 truncate">
                  ضبط التذكير والتسجيل والأوقات
                </p>
              </div>
            </GlassCard>
          </Link>
        </section>
      )}

      <LiveSelfDutiesManager
        canEdit={Boolean(
          adminProfile.isSuperAdmin || adminProfile.permissions.includes('edit_duties')
        )}
        onDataMutated={() => void loadDashboard(true)}
      />

      <div id="calendar">
        <InteractiveCalendar events={calendarEvents} loading={loadingStats} />
      </div>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-4">
        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <SectionGlassIcon section="activity" size="sm" />
              <h3 className="font-display font-bold text-sm">آخر العمليات الإدارية</h3>
            </div>
            <Activity className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
          </div>
          {data?.recentLogs && data.recentLogs.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {data.recentLogs.map((log) => (
                <li
                  key={log.id}
                  className="rounded-xl ugem-glass-surface p-2.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <p className="font-semibold truncate">{log.actorName}</p>
                    <p className="text-[#4B6255] dark:text-[#9AB3A4] truncate">
                      {log.actionLabelAr || log.actionType}
                    </p>
                  </div>
                  <span className="font-mono-num text-[11px] text-[#4B6255] dark:text-[#9AB3A4] shrink-0">
                    {new Date(log.createdAt).toLocaleDateString('ar-MR')}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] py-6 text-center">
              لا توجد عمليات مسجلة بعد.
            </p>
          )}
        </GlassCard>

        <GlassCard tone="gold" className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <SectionGlassIcon section="calendar" size="sm" />
              <h3 className="font-display font-bold text-sm">المداومات القادمة</h3>
            </div>
            <CalendarClock className="h-4 w-4 text-[#C9971C] dark:text-[#E0B034]" />
          </div>
          {data?.upcomingDuties && data.upcomingDuties.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {data.upcomingDuties.map((duty) => (
                <li
                  key={duty.id}
                  className="rounded-xl ugem-glass-surface p-2.5 flex items-center justify-between gap-2"
                >
                  <Link to={`/duties/${duty.id}`} className="hover:underline min-w-0">
                    <p className="font-semibold truncate">{duty.title}</p>
                    <p className="text-[#4B6255] dark:text-[#9AB3A4]">
                      {duty.weekdayAr} · {duty.dutyDate}
                    </p>
                  </Link>
                  <span className="font-mono-num shrink-0">
                    {duty.startTime} - {duty.endTime}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] py-6 text-center">
              لا توجد مداومات مجدولة بعد.
            </p>
          )}
        </GlassCard>

        <GlassCard className="space-y-3">
          <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
            <div className="flex items-center gap-2.5">
              <SectionGlassIcon section="notifications" size="sm" />
              <h3 className="font-display font-bold text-sm">آخر الإشعارات</h3>
            </div>
            <Bell className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
          </div>
          {data?.recentNotifications && data.recentNotifications.length > 0 ? (
            <ul className="space-y-2 text-xs">
              {data.recentNotifications.map((n) => (
                <li key={n.id} className="rounded-xl ugem-glass-surface p-2.5">
                  <p className="font-semibold">{n.title}</p>
                  <p className="text-[#4B6255] dark:text-[#9AB3A4] mt-0.5">{n.body}</p>
                </li>
              ))}
            </ul>
          ) : (
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] py-6 text-center">
              لا توجد إشعارات حالياً.
            </p>
          )}
        </GlassCard>
      </section>
    </DashboardLayout>
  );
}
