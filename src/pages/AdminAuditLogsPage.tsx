import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Search } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { adminAuthFetch } from '../lib/firebase';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard, GlassSkeleton } from '../components/glass/GlassPrimitives';

interface AuditLogRow {
  id: number;
  actorName: string;
  actionType: string;
  actionLabelAr: string;
  entityType: string;
  entityId: string;
  previousValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  createdAt: string;
}

const ENTITY_OPTIONS = [
  { value: '', label: 'جميع الكيانات' },
  { value: 'student', label: 'الطلبة' },
  { value: 'administrator', label: 'المسؤولون' },
  { value: 'duty', label: 'المداومات' },
  { value: 'attendance', label: 'الحضور والغياب' },
  { value: 'excuse', label: 'الأعذار' },
  { value: 'duty_swap_request', label: 'طلبات التبديل' },
  { value: 'announcement', label: 'الإعلانات' },
  { value: 'message', label: 'الرسائل' },
  { value: 'student_card', label: 'بطاقة الطالب' },
  { value: 'report', label: 'التقارير' },
  { value: 'backup', label: 'النسخ الاحتياطي' },
  { value: 'system_settings', label: 'إعدادات النظام' },
];

export function AdminAuditLogsPage() {
  const navigate = useNavigate();
  const { adminProfile, adminLoading } = useAuth();

  const [logs, setLogs] = useState<AuditLogRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [q, setQ] = useState('');
  const [entityType, setEntityType] = useState('');
  const [fromDate, setFromDate] = useState('');
  const [toDate, setToDate] = useState('');
  const [expandedId, setExpandedId] = useState<number | null>(null);

  const canViewLogs = Boolean(
    adminProfile && (adminProfile.isSuperAdmin || adminProfile.permissions.includes('view_reports'))
  );

  useEffect(() => {
    if (!adminLoading && !adminProfile) {
      navigate('/admin/login', { replace: true });
    } else if (!adminLoading && adminProfile && !canViewLogs) {
      navigate('/forbidden', { replace: true });
    }
  }, [adminLoading, adminProfile, canViewLogs, navigate]);

  const loadLogs = useCallback(async () => {
    if (!adminProfile || !canViewLogs) return;
    try {
      setLoading(true);
      setError(null);
      const params = new URLSearchParams();
      if (q.trim()) params.set('q', q.trim());
      if (entityType) params.set('entityType', entityType);
      if (fromDate) params.set('from', fromDate);
      if (toDate) params.set('to', toDate);

      const res = await adminAuthFetch(`/api/admin/audit-logs?${params.toString()}`);
      const json = await res.json();
      if (!res.ok) {
        setError(json.error || 'تعذر تحميل سجل النشاطات.');
        return;
      }
      setLogs(json.logs || []);
    } catch {
      setError('تعذر الاتصال بالخادم.');
    } finally {
      setLoading(false);
    }
  }, [adminProfile, canViewLogs, q, entityType, fromDate, toDate]);

  useEffect(() => {
    void loadLogs();
  }, [loadLogs]);

  if (adminLoading || !adminProfile || !canViewLogs) return null;

  return (
    <DashboardLayout role="admin" pageTitle="سجل النشاطات والتدقيق">
      <GlassCard padding="md" className="space-y-4">
        <div className="flex items-center gap-3 pb-3 border-b border-emerald-950/10 dark:border-white/10">
          <SectionGlassIcon section="audit" size="md" />
          <div>
            <h2 className="font-display font-bold text-base">سجل النشاطات (للقراءة فقط)</h2>
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
              توثيق آلي غير قابل للتعديل أو الحذف لجميع العمليات الإدارية والطلابية الهامة في النظام.
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label htmlFor="audit-q" className="block text-xs font-semibold mb-1">
              بحث بالمنفّذ أو العملية
            </label>
            <div className="relative">
              <Search className="h-4 w-4 text-[#4B6255] dark:text-[#9AB3A4] absolute right-3 top-3" />
              <input
                id="audit-q"
                type="search"
                value={q}
                onChange={(e) => setQ(e.target.value)}
                placeholder="اسم المسؤول أو الإجراء..."
                className="w-full min-h-[42px] rounded-xl ugem-glass-input pr-9 pl-3 text-xs"
              />
            </div>
          </div>

          <div>
            <label htmlFor="audit-entity" className="block text-xs font-semibold mb-1">
              الكيان
            </label>
            <select
              id="audit-entity"
              value={entityType}
              onChange={(e) => setEntityType(e.target.value)}
              className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 text-xs"
            >
              {ENTITY_OPTIONS.map((opt) => (
                <option key={opt.value} value={opt.value}>
                  {opt.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label htmlFor="audit-from" className="block text-xs font-semibold mb-1">
              من تاريخ
            </label>
            <input
              id="audit-from"
              type="date"
              value={fromDate}
              onChange={(e) => setFromDate(e.target.value)}
              className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 text-xs font-mono-num"
            />
          </div>

          <div>
            <label htmlFor="audit-to" className="block text-xs font-semibold mb-1">
              إلى تاريخ
            </label>
            <input
              id="audit-to"
              type="date"
              value={toDate}
              onChange={(e) => setToDate(e.target.value)}
              className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 text-xs font-mono-num"
            />
          </div>
        </div>
      </GlassCard>

      {error && (
        <div className="rounded-2xl border border-rose-500/35 bg-rose-500/10 p-4 flex items-center gap-2 text-xs text-[#B91C1C] dark:text-[#F87171]">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <GlassCard padding="md">
        {loading ? (
          <div className="space-y-3">
            <GlassSkeleton className="h-12" />
            <GlassSkeleton className="h-12" />
            <GlassSkeleton className="h-12" />
          </div>
        ) : logs.length === 0 ? (
          <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] py-10 text-center">
            لا توجد سجلات نشاط مطابقة حالياً.
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-right border-collapse">
              <thead>
                <tr className="bg-gradient-to-l from-[#0D4A2E] to-[#145C3A] text-white">
                  <th className="px-3 py-2.5 font-semibold first:rounded-tr-xl">التاريخ والوقت</th>
                  <th className="px-3 py-2.5 font-semibold">المنفّذ</th>
                  <th className="px-3 py-2.5 font-semibold">العملية</th>
                  <th className="px-3 py-2.5 font-semibold">الكيان</th>
                  <th className="px-3 py-2.5 font-semibold">المعرف</th>
                  <th className="px-3 py-2.5 font-semibold last:rounded-tl-xl">التفاصيل</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-emerald-950/10 dark:divide-white/10">
                {logs.map((log) => {
                  const isOpen = expandedId === log.id;
                  return (
                    <tr key={log.id} className="align-top hover:bg-emerald-500/[0.04] transition-colors">
                      <td className="px-3 py-2.5 font-mono-num whitespace-nowrap">
                        {new Date(log.createdAt).toLocaleString('ar-MR')}
                      </td>
                      <td className="px-3 py-2.5 font-semibold">{log.actorName}</td>
                      <td className="px-3 py-2.5">{log.actionLabelAr}</td>
                      <td className="px-3 py-2.5 font-mono-num">{log.entityType}</td>
                      <td className="px-3 py-2.5 font-mono-num">{log.entityId}</td>
                      <td className="px-3 py-2.5">
                        {(log.previousValues || log.newValues) ? (
                          <div className="space-y-2">
                            <button
                              type="button"
                              onClick={() => setExpandedId(isOpen ? null : log.id)}
                              className="text-[#0D4A2E] dark:text-[#34D399] font-semibold hover:underline cursor-pointer"
                            >
                              {isOpen ? 'إخفاء القيم' : 'عرض القيم'}
                            </button>
                            {isOpen && (
                              <div className="rounded-xl ugem-glass-surface p-2.5 font-mono-num text-[11px] space-y-1 max-w-md overflow-x-auto" dir="ltr">
                                {log.previousValues && (
                                  <div>
                                    <strong>Previous:</strong> {JSON.stringify(log.previousValues)}
                                  </div>
                                )}
                                {log.newValues && (
                                  <div>
                                    <strong>New:</strong> {JSON.stringify(log.newValues)}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        ) : (
                          '—'
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </GlassCard>
    </DashboardLayout>
  );
}
