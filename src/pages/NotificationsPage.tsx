import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertCircle,
  Bell,
  BellRing,
  Check,
  CheckCheck,
  CheckCircle2,
  Settings2,
} from 'lucide-react';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard, GlassSkeleton } from '../components/glass/GlassPrimitives';
import { StudentNotificationSettings } from '../components/StudentNotificationSettings';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';
import { adminAuthFetch } from '../lib/firebase';

interface NotificationItem {
  id: number;
  type: string;
  title: string;
  body: string;
  reminderKind?: string | null;
  isRead: boolean;
  createdAt: string;
}

interface NotificationsPageProps {
  mode?: 'admin' | 'student' | 'auto';
}

export function NotificationsPage({ mode = 'auto' }: NotificationsPageProps) {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const { adminProfile, adminLoading, studentToken, studentFetch, signOutStudent } = useAuth();

  const effectiveRole: 'admin' | 'student' | null =
    mode === 'admin'
      ? 'admin'
      : mode === 'student'
      ? 'student'
      : adminProfile
      ? 'admin'
      : studentToken
      ? 'student'
      : null;

  const [items, setItems] = useState<NotificationItem[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [checkingReminders, setCheckingReminders] = useState(false);
  const [filterMode, setFilterMode] = useState<'all' | 'reminders' | 'unread'>('all');
  const [activeTab, setActiveTab] = useState<'log' | 'settings'>(() =>
    searchParams.get('tab') === 'settings' ? 'settings' : 'log'
  );
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  useEffect(() => {
    if (searchParams.get('tab') === 'settings' && effectiveRole === 'student') {
      setActiveTab('settings');
    }
  }, [searchParams, effectiveRole]);

  useEffect(() => {
    if (mode === 'admin' && !adminLoading && !adminProfile) {
      navigate('/admin/login', { replace: true });
    } else if (mode === 'student' && !studentToken) {
      navigate('/student/login', { replace: true });
    } else if (mode === 'auto' && !adminLoading && !adminProfile && !studentToken) {
      navigate('/', { replace: true });
    }
  }, [mode, adminLoading, adminProfile, studentToken, navigate]);

  const loadInFlightRef = useRef(false);

  const loadNotifications = useCallback(
    async (silent = false) => {
      if (!effectiveRole) return;
      if (effectiveRole === 'admin' && !adminProfile) return;
      if (effectiveRole === 'student' && !studentToken) return;
      if (silent && loadInFlightRef.current) return;
      loadInFlightRef.current = true;

      try {
        if (!silent) setLoading(true);
        const res =
          effectiveRole === 'admin'
            ? await adminAuthFetch('/api/admin/notifications')
            : await studentFetch('/api/student/notifications');

        if (effectiveRole === 'student' && res.status === 401) {
          signOutStudent();
          navigate('/student/login', { replace: true });
          return;
        }

        const json = await res.json();
        if (!res.ok) {
          if (!silent) {
            setFeedback({ type: 'err', text: json.error || 'تعذر تحميل الإشعارات.' });
          }
          return;
        }
        setItems(json.notifications || []);
        setUnreadCount(Number(json.unreadCount || 0));
      } catch {
        if (!silent) {
          setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
        }
      } finally {
        loadInFlightRef.current = false;
        setLoading(false);
      }
    },
    [effectiveRole, adminProfile, studentToken, studentFetch, signOutStudent, navigate]
  );

  useEffect(() => {
    if (effectiveRole === 'admin' && adminProfile) {
      void loadNotifications(false);
    } else if (effectiveRole === 'student' && studentToken) {
      void loadNotifications(false);
    }
  }, [effectiveRole, adminProfile, studentToken, loadNotifications]);

  // Silent background refresh every 45s (paused when hidden)
  useEffect(() => {
    if (!effectiveRole) return;
    const interval = window.setInterval(() => {
      if (document.hidden) return;
      void loadNotifications(true);
    }, 45000);
    return () => window.clearInterval(interval);
  }, [effectiveRole, loadNotifications]);

  const handleMarkOneRead = async (id: number) => {
    if (!effectiveRole) return;
    const prevItems = items;
    const prevUnread = unreadCount;
    const target = items.find((n) => n.id === id);
    if (!target || target.isRead) return;

    setItems((prev) => prev.map((n) => (n.id === id ? { ...n, isRead: true } : n)));
    setUnreadCount((prev) => Math.max(0, prev - 1));

    const url =
      effectiveRole === 'admin'
        ? `/api/admin/notifications/${id}/read`
        : `/api/student/notifications/${id}/read`;
    try {
      const res =
        effectiveRole === 'admin'
          ? await adminAuthFetch(url, { method: 'PATCH' })
          : await studentFetch(url, { method: 'PATCH' });
      if (!res.ok) {
        setItems(prevItems);
        setUnreadCount(prevUnread);
      } else {
        window.dispatchEvent(new CustomEvent('ugem:notifications-updated'));
      }
    } catch {
      setItems(prevItems);
      setUnreadCount(prevUnread);
    }
  };

  const handleMarkAllRead = async () => {
    if (!effectiveRole) return;
    setFeedback(null);
    const prevItems = items;
    const prevUnread = unreadCount;

    setItems((prev) => prev.map((n) => ({ ...n, isRead: true })));
    setUnreadCount(0);

    const url =
      effectiveRole === 'admin'
        ? '/api/admin/notifications/read-all'
        : '/api/student/notifications/read-all';
    try {
      const res =
        effectiveRole === 'admin'
          ? await adminAuthFetch(url, { method: 'PATCH' })
          : await studentFetch(url, { method: 'PATCH' });
      const json = await res.json().catch(() => ({}));
      if (res.ok) {
        setFeedback({ type: 'ok', text: json.message || 'تم تعليم جميع الإشعارات كمقروءة.' });
        window.dispatchEvent(new CustomEvent('ugem:notifications-updated'));
      } else {
        setItems(prevItems);
        setUnreadCount(prevUnread);
        setFeedback({ type: 'err', text: json.error || 'تعذر تحديث الإشعارات.' });
      }
    } catch {
      setItems(prevItems);
      setUnreadCount(prevUnread);
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    }
  };

  const handleCheckReminders = async () => {
    setFeedback(null);
    setCheckingReminders(true);
    try {
      const res = await adminAuthFetch('/api/admin/reminders/check', { method: 'POST' });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر فحص التذكيرات.' });
        return;
      }
      setFeedback({ type: 'ok', text: json.message });
      await loadNotifications(false);
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setCheckingReminders(false);
    }
  };

  if (!effectiveRole) return null;
  if (effectiveRole === 'admin' && (adminLoading || !adminProfile)) return null;
  if (effectiveRole === 'student' && !studentToken) return null;

  const filteredItems = items.filter((n) => {
    if (filterMode === 'reminders') {
      return n.type === 'duty_reminder' || n.type === 'duty_reminder_test';
    }
    if (filterMode === 'unread') {
      return !n.isRead;
    }
    return true;
  });

  const switchTab = (next: 'log' | 'settings') => {
    setActiveTab(next);
    if (next === 'settings') {
      setSearchParams({ tab: 'settings' });
    } else {
      setSearchParams({});
    }
  };

  return (
    <DashboardLayout role={effectiveRole} pageTitle="سجل الإشعارات والتذكير بالمداومة">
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

      <GlassCard tone="gold" padding="sm" className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <SectionGlassIcon section="notifications" size="md" />
          <div>
            <h2 className="font-display font-bold text-base">سجل الإشعارات</h2>
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] font-mono-num">
              الإشعارات غير المقروءة: {unreadCount}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {effectiveRole === 'student' && (
            <div className="inline-flex items-center gap-1 p-1 rounded-xl ugem-glass-surface">
              <button
                type="button"
                onClick={() => switchTab('log')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  activeTab === 'log'
                    ? 'bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white shadow-xs'
                    : 'text-[#4B6255] dark:text-[#9AB3A4]'
                }`}
              >
                سجل الإشعارات
              </button>
              <button
                type="button"
                onClick={() => switchTab('settings')}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer transition-all ${
                  activeTab === 'settings'
                    ? 'bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white shadow-xs'
                    : 'text-[#4B6255] dark:text-[#9AB3A4]'
                }`}
              >
                <Settings2 className="h-3.5 w-3.5" />
                <span>إعدادات الإشعارات</span>
              </button>
            </div>
          )}

          {effectiveRole === 'admin' && (
            <button
              type="button"
              disabled={checkingReminders}
              onClick={handleCheckReminders}
              className="h-9 px-3.5 rounded-lg ugem-glass-surface border-amber-400/45 text-[#9A6704] dark:text-[#FACC15] inline-flex items-center gap-1.5 text-xs font-semibold hover:border-amber-400 disabled:opacity-60 cursor-pointer"
            >
              <BellRing className="h-3.5 w-3.5" />
              <span>
                {checkingReminders
                  ? 'جارٍ فحص التذكيرات...'
                  : 'فحص تذكيرات المداومة (24 ساعة / ساعة / 15 دقيقة)'}
              </span>
            </button>
          )}

          {unreadCount > 0 && (
            <button
              type="button"
              onClick={handleMarkAllRead}
              className="h-9 px-3.5 rounded-lg bg-gradient-to-l from-[#0D4A2E] to-[#15803D] hover:brightness-110 text-white inline-flex items-center gap-1.5 text-xs font-semibold cursor-pointer"
            >
              <CheckCheck className="h-3.5 w-3.5" />
              <span>تعليم الكل كمقروء</span>
            </button>
          )}
        </div>
      </GlassCard>

      {effectiveRole === 'student' && activeTab === 'settings' ? (
        <StudentNotificationSettings onNotificationSent={() => void loadNotifications(true)} />
      ) : (
        <GlassCard padding="none" className="overflow-hidden">
          <div className="px-5 py-3 border-b border-emerald-950/10 dark:border-white/10 flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: `الكل (${items.length})` },
                {
                  id: 'reminders',
                  label: `تذكيرات المداومة (${items.filter((i) => i.type === 'duty_reminder' || i.type === 'duty_reminder_test').length})`,
                },
                { id: 'unread', label: `غير مقروءة (${unreadCount})` },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterMode(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold cursor-pointer transition-all ${
                  filterMode === tab.id
                    ? 'bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white shadow-xs'
                    : 'ugem-glass-surface text-[#4B6255] dark:text-[#9AB3A4]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {loading ? (
            <div className="p-5 space-y-3">
              <GlassSkeleton className="h-20 rounded-xl" />
              <GlassSkeleton className="h-20 rounded-xl" />
            </div>
          ) : filteredItems.length === 0 ? (
            <div className="py-12 px-4 text-center space-y-2">
              <Bell className="h-8 w-8 mx-auto text-[#4B6255] dark:text-[#9AB3A4]" />
              <p className="text-sm font-medium">لا توجد إشعارات مطابقة في صندوقك حالياً.</p>
            </div>
          ) : (
            <div className="p-4 space-y-3">
              {filteredItems.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl ugem-glass-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    !n.isRead ? 'border-emerald-500/35 bg-emerald-500/10' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm">{n.title}</h3>
                      {!n.isRead && (
                        <span className="text-[11px] font-bold text-[#0D4A2E] dark:text-[#34D399]">
                          · جديد
                        </span>
                      )}
                      {n.reminderKind && (
                        <span className="text-[11px] font-semibold text-[#9A6704] dark:text-[#FACC15]">
                          ·{' '}
                          {n.reminderKind === 'before_24h'
                            ? 'تذكير 24 ساعة'
                            : n.reminderKind === 'before_1h'
                            ? 'تذكير ساعة واحدة'
                            : 'تذكير 15 دقيقة'}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed whitespace-pre-line">
                      {n.body}
                    </p>
                    <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] font-mono-num">
                      {new Date(n.createdAt).toLocaleString('ar-MR')}
                    </p>
                  </div>

                  {!n.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkOneRead(n.id)}
                      className="h-8 px-3 rounded-lg ugem-glass-surface inline-flex items-center gap-1.5 text-xs font-semibold hover:border-emerald-500/40 cursor-pointer shrink-0"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>تعليم كمقروء</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </GlassCard>
      )}
    </DashboardLayout>
  );
}
