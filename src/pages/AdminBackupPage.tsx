import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  AlertTriangle,
  CheckCircle2,
  DatabaseBackup,
  Download,
  Loader2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { adminAuthFetch } from '../lib/firebase';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard } from '../components/glass/GlassPrimitives';

interface ParsedBackupPreview {
  exportedAt: string;
  exportedBy: string;
  counts: {
    students: number;
    duties: number;
    attendance: number;
    excuses: number;
    swaps: number;
  };
  rawSnapshot: unknown;
}

export function AdminBackupPage() {
  const navigate = useNavigate();
  const { adminProfile, adminLoading } = useAuth();

  const [exporting, setExporting] = useState(false);
  const [restoring, setRestoring] = useState(false);
  const [preview, setPreview] = useState<ParsedBackupPreview | null>(null);
  const [confirmModalOpen, setConfirmModalOpen] = useState(false);
  const [confirmText, setConfirmText] = useState('');
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (!adminLoading && !adminProfile) {
      navigate('/admin/login', { replace: true });
    } else if (!adminLoading && adminProfile && !adminProfile.isSuperAdmin) {
      navigate('/forbidden', { replace: true });
    }
  }, [adminLoading, adminProfile, navigate]);

  const handleExport = async () => {
    try {
      setExporting(true);
      setFeedback(null);
      const res = await adminAuthFetch('/api/admin/backup/export');
      if (!res.ok) {
        const json = await res.json().catch(() => ({}));
        setFeedback({ type: 'err', text: json.error || 'تعذر تصدير النسخة الاحتياطية.' });
        return;
      }
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `ugem-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(link);
      link.click();
      link.remove();
      URL.revokeObjectURL(url);
      setFeedback({ type: 'ok', text: 'تم تصدير النسخة الاحتياطية الكاملة بصيغة JSON بنجاح.' });
    } catch {
      setFeedback({ type: 'err', text: 'تعذر تحميل النسخة الاحتياطية.' });
    } finally {
      setExporting(false);
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    setFeedback(null);
    setPreview(null);
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (
        !parsed ||
        parsed.format !== 'ugem-duty-backup' ||
        parsed.version !== 1 ||
        !parsed.tables
      ) {
        setFeedback({
          type: 'err',
          text: 'الملف المختار ليس نسخة احتياطية صالحة لنظام U.G.E.M.',
        });
        return;
      }
      setPreview({
        exportedAt: String(parsed.exportedAt || ''),
        exportedBy: String(parsed.exportedBy || ''),
        counts: {
          students: Array.isArray(parsed.tables.students) ? parsed.tables.students.length : 0,
          duties: Array.isArray(parsed.tables.duties) ? parsed.tables.duties.length : 0,
          attendance: Array.isArray(parsed.tables.attendance) ? parsed.tables.attendance.length : 0,
          excuses: Array.isArray(parsed.tables.excuses) ? parsed.tables.excuses.length : 0,
          swaps: Array.isArray(parsed.tables.dutySwapRequests)
            ? parsed.tables.dutySwapRequests.length
            : 0,
        },
        rawSnapshot: parsed,
      });
    } catch {
      setFeedback({ type: 'err', text: 'تعذر قراءة الملف. تأكد من أنه ملف JSON سليم.' });
    }
  };

  const handleConfirmRestore = async () => {
    if (!preview) return;
    try {
      setRestoring(true);
      setFeedback(null);
      const res = await adminAuthFetch('/api/admin/backup/restore', {
        method: 'POST',
        body: JSON.stringify({
          confirmText,
          snapshot: preview.rawSnapshot,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'فشلت استعادة النسخة الاحتياطية.' });
        return;
      }
      setFeedback({ type: 'ok', text: json.message });
      setConfirmModalOpen(false);
      setConfirmText('');
      setPreview(null);
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم أثناء الاستعادة.' });
    } finally {
      setRestoring(false);
    }
  };

  if (adminLoading || !adminProfile || !adminProfile.isSuperAdmin) return null;

  return (
    <DashboardLayout role="admin" pageTitle="النسخ الاحتياطي والاستعادة">
      {feedback && (
        <div
          role="status"
          className={`rounded-2xl border p-4 flex items-center gap-2.5 text-sm ${
            feedback.type === 'ok'
              ? 'border-emerald-500/35 bg-emerald-500/10 text-[#0D4A2E] dark:text-[#34D399]'
              : 'border-rose-500/35 bg-rose-500/10 text-[#B91C1C] dark:text-[#F87171]'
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

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <GlassCard padding="lg" className="space-y-4">
          <div className="flex items-center gap-3">
            <SectionGlassIcon section="backup" size="md" />
            <div>
              <h2 className="font-display font-bold text-base">تصدير نسخة احتياطية كاملة</h2>
              <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                حفظ لقطة شاملة لجميع الجداول والبيانات والسجلات بصيغة JSON موثقة.
              </p>
            </div>
          </div>

          <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed">
            تشمل النسخة الاحتياطية حسابات الطلبة والمسؤولين والصلاحيات وجداول المداومات والحضور والأعذار والتبديلات والإشعارات والإعلانات وسجل النشاطات وإعدادات النظام.
          </p>

          <button
            type="button"
            disabled={exporting}
            onClick={handleExport}
            className="min-h-[44px] px-5 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#145C3A] hover:from-[#125B39] hover:to-[#1B7349] text-white text-xs font-semibold inline-flex items-center gap-2 shadow-[0_10px_24px_-10px_rgba(13,74,46,0.55)] disabled:opacity-60 cursor-pointer transition-all"
          >
            {exporting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            <span>{exporting ? 'جارٍ التصدير...' : 'تنزيل النسخة الاحتياطية (JSON)'}</span>
          </button>
        </GlassCard>

        <GlassCard tone="gold" padding="lg" className="space-y-4">
          <div className="flex items-center gap-3">
            <SectionGlassIcon section="backup" size="md" />
            <div>
              <h2 className="font-display font-bold text-base">استعادة نسخة احتياطية</h2>
              <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                متاح للرئيس الأعلى فقط مع التحقق الصارم من سلامة الملف قبل أي تعديل.
              </p>
            </div>
          </div>

          <label className="block">
            <span className="block text-xs font-semibold mb-1.5">اختر ملف النسخة الاحتياطية (.json)</span>
            <input
              type="file"
              accept=".json,application/json"
              onChange={handleFileChange}
              className="block w-full text-xs text-[#4B6255] dark:text-[#9AB3A4] file:ml-3 file:py-2 file:px-4 file:rounded-xl file:border file:border-emerald-950/15 dark:file:border-white/15 file:text-xs file:font-semibold file:bg-white/60 dark:file:bg-white/10 file:cursor-pointer"
            />
          </label>

          {preview && (
            <div className="rounded-xl border border-amber-400/45 bg-amber-400/10 p-4 space-y-3 text-xs">
              <p className="font-bold text-[#854D0E] dark:text-[#FACC15]">معاينة ملف النسخة قبل الاستعادة</p>
              <div className="grid grid-cols-2 gap-2 font-mono-num">
                <span>تاريخ التصدير: {preview.exportedAt.slice(0, 10)}</span>
                <span>الطلبة: {preview.counts.students}</span>
                <span>المداومات: {preview.counts.duties}</span>
                <span>سجلات الحضور: {preview.counts.attendance}</span>
                <span>الأعذار: {preview.counts.excuses}</span>
                <span>التبديلات: {preview.counts.swaps}</span>
              </div>
              <button
                type="button"
                onClick={() => setConfirmModalOpen(true)}
                className="min-h-[42px] px-4 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white font-semibold cursor-pointer"
              >
                متابعة نحو تأكيد الاستعادة
              </button>
            </div>
          )}
        </GlassCard>
      </section>

      {confirmModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#06120C]/65 p-4">
          <div className="w-full max-w-md rounded-2xl ugem-glass-panel p-6 space-y-4">
            <div className="flex items-center gap-2 text-[#B91C1C] dark:text-[#F87171]">
              <AlertTriangle className="h-5 w-5 shrink-0" />
              <h3 className="font-display font-bold text-base">تأكيد استعادة النسخة الاحتياطية</h3>
            </div>
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed">
              ستؤدي هذه العملية إلى استبدال جميع البيانات الحالية بالنسخة المختارة داخل معاملة قاعدة بيانات واحدة آمنة. للمتابعة اكتب العبارة التالية بدقة:
            </p>
            <p className="rounded-xl ugem-glass-surface px-3 py-2 text-xs font-bold text-center">
              استعادة النسخة الاحتياطية
            </p>
            <input
              type="text"
              value={confirmText}
              onChange={(e) => setConfirmText(e.target.value)}
              placeholder="اكتب عبارة التأكيد هنا"
              className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3 text-xs"
            />
            <div className="flex items-center justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setConfirmModalOpen(false);
                  setConfirmText('');
                }}
                className="min-h-[40px] px-4 rounded-xl ugem-glass-surface text-xs font-semibold cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="button"
                disabled={restoring || confirmText.trim() !== 'استعادة النسخة الاحتياطية'}
                onClick={handleConfirmRestore}
                className="min-h-[40px] px-4 rounded-xl bg-[#B91C1C] hover:bg-[#991B1B] text-white text-xs font-semibold disabled:opacity-50 inline-flex items-center gap-1.5 cursor-pointer"
              >
                {restoring && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>تأكيد الاستعادة الآن</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
