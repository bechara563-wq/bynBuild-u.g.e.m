import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellOff,
  BellRing,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
  Smartphone,
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import {
  getBrowserPushStatus,
  subscribeDeviceToPush,
  unsubscribeDeviceFromPush,
  type PushCapabilityState,
} from '../lib/pushNotifications';
import { GlassCard, GlassSkeleton } from './glass/GlassPrimitives';
import { GlassIcon3D, SectionGlassIcon } from './glass/GlassIcon3D';

export interface StudentNotificationPreferencesState {
  remind24h: boolean;
  remind1h: boolean;
  remind15m: boolean;
  pushEnabled: boolean;
  activePushDevices: number;
}

interface StudentNotificationSettingsProps {
  onNotificationSent?: () => void;
}

export function StudentNotificationSettings({
  onNotificationSent,
}: StudentNotificationSettingsProps) {
  const { studentToken, studentFetch } = useAuth();
  const [prefs, setPrefs] = useState<StudentNotificationPreferencesState>({
    remind24h: true,
    remind1h: true,
    remind15m: true,
    pushEnabled: true,
    activePushDevices: 0,
  });
  const [systemTimeZone, setSystemTimeZone] = useState('Africa/Nouakchott');
  const [pushState, setPushState] = useState<PushCapabilityState>({
    supported: false,
    permission: 'unsupported',
    subscribedOnThisDevice: false,
  });
  const [loading, setLoading] = useState(true);
  const [savingKey, setSavingKey] = useState<string | null>(null);
  const [pushBusy, setPushBusy] = useState(false);
  const [testBusy, setTestBusy] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadAll = useCallback(async () => {
    if (!studentToken) return;
    try {
      setLoading(true);
      const [prefRes, browserState] = await Promise.all([
        studentFetch('/api/student/notification-preferences'),
        getBrowserPushStatus(),
      ]);
      setPushState(browserState);
      const prefJson = await prefRes.json().catch(() => ({}));
      if (prefRes.ok && prefJson.preferences) {
        setPrefs(prefJson.preferences);
        if (prefJson.systemTimeZone) {
          setSystemTimeZone(prefJson.systemTimeZone);
        }
      }
    } finally {
      setLoading(false);
    }
  }, [studentToken, studentFetch]);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handleToggle = async (
    key: 'remind24h' | 'remind1h' | 'remind15m' | 'pushEnabled',
    nextValue: boolean
  ) => {
    setFeedback(null);
    setSavingKey(key);
    const previous = prefs;
    setPrefs((prev) => ({ ...prev, [key]: nextValue }));

    try {
      const res = await studentFetch('/api/student/notification-preferences', {
        method: 'PATCH',
        body: JSON.stringify({ [key]: nextValue }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setPrefs(previous);
        setFeedback({ type: 'err', text: json.error || 'تعذر تحديث الإعداد.' });
        return;
      }
      if (json.preferences) {
        setPrefs(json.preferences);
      }
      setFeedback({ type: 'ok', text: json.message || 'تم حفظ إعدادات الإشعارات.' });
    } catch {
      setPrefs(previous);
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setSavingKey(null);
    }
  };

  const handleSubscribeDevice = async () => {
    setFeedback(null);
    setPushBusy(true);
    try {
      const result = await subscribeDeviceToPush(studentFetch);
      setFeedback({ type: result.ok ? 'ok' : 'err', text: result.message });
      await loadAll();
    } finally {
      setPushBusy(false);
    }
  };

  const handleUnsubscribeDevice = async () => {
    setFeedback(null);
    setPushBusy(true);
    try {
      const result = await unsubscribeDeviceFromPush(studentFetch);
      setFeedback({ type: result.ok ? 'ok' : 'err', text: result.message });
      await loadAll();
    } finally {
      setPushBusy(false);
    }
  };

  const handleSendTest = async () => {
    setFeedback(null);
    setTestBusy(true);
    try {
      const res = await studentFetch('/api/student/notifications/test-push', {
        method: 'POST',
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر إرسال الإشعار التجريبي.' });
        return;
      }
      setFeedback({ type: 'ok', text: json.message });
      onNotificationSent?.();
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setTestBusy(false);
    }
  };

  const reminderItems: Array<{
    key: 'remind24h' | 'remind1h' | 'remind15m' | 'pushEnabled';
    title: string;
    description: string;
    icon: React.ComponentType<{ className?: string }>;
  }> = [
    {
      key: 'remind24h',
      title: 'تذكير قبل 24 ساعة',
      description: 'إرسال تنبيه تلقائي قبل موعد المداومة بيوم كامل.',
      icon: Bell,
    },
    {
      key: 'remind1h',
      title: 'تذكير قبل ساعة واحدة',
      description: 'إرسال تنبيه تلقائي قبل بداية المداومة بـ 60 دقيقة.',
      icon: Clock,
    },
    {
      key: 'remind15m',
      title: 'تذكير قبل 15 دقيقة',
      description: 'تنبيه عاجل للاستعداد والحضور قبل المداومة بربع ساعة.',
      icon: BellRing,
    },
    {
      key: 'pushEnabled',
      title: 'إشعارات الهاتف والمتصفح (Push)',
      description: 'استلام الإشعارات الفورية على الجهاز حتى عند إغلاق صفحة الموقع.',
      icon: Smartphone,
    },
  ];

  return (
    <GlassCard id="notification-settings" className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-emerald-950/10 dark:border-white/10">
        <div className="flex items-center gap-3">
          <SectionGlassIcon section="notifications" size="md" />
          <div>
            <h3 className="font-display font-bold text-base">إعدادات الإشعارات</h3>
            <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5">
              تحكم في تذكيرات المداومة التلقائية وفق التوقيت المحلي المعتمد ({systemTimeZone}).
            </p>
          </div>
        </div>

        <button
          type="button"
          disabled={testBusy}
          onClick={() => void handleSendTest()}
          className="ugem-glass-surface inline-flex items-center gap-1.5 min-h-[38px] px-3.5 py-1.5 rounded-xl text-xs font-bold cursor-pointer disabled:opacity-60"
        >
          {testBusy ? (
            <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0D4A2E]" />
          ) : (
            <Send className="h-3.5 w-3.5 text-[#0D4A2E] dark:text-[#34D399]" />
          )}
          <span>إرسال إشعار تجريبي</span>
        </button>
      </div>

      {feedback && (
        <div
          role="status"
          className={`rounded-xl border p-3.5 flex items-start gap-2 text-xs font-medium ${
            feedback.type === 'ok'
              ? 'border-emerald-500/40 bg-emerald-500/12 text-[#0D4A2E] dark:text-[#34D399]'
              : 'border-rose-500/35 bg-rose-500/12 text-[#B91C1C] dark:text-[#FCA5A5]'
          }`}
        >
          {feedback.type === 'ok' ? (
            <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
          ) : (
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
          )}
          <span>{feedback.text}</span>
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
          <GlassSkeleton className="h-20 rounded-xl" />
          <GlassSkeleton className="h-20 rounded-xl" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {reminderItems.map((item) => {
              const Icon = item.icon;
              const checked = prefs[item.key];
              const isBusy = savingKey === item.key;

              return (
                <label
                  key={item.key}
                  className={`flex items-start justify-between gap-3 rounded-2xl border p-4 cursor-pointer transition-all ${
                    checked
                      ? 'border-emerald-500/40 bg-emerald-500/10'
                      : 'ugem-glass-surface'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <GlassIcon3D
                      icon={Icon}
                      size="sm"
                      tone={checked ? 'emerald' : 'neutral'}
                      interactive={false}
                    />
                    <div>
                      <p className="font-bold text-xs sm:text-sm text-[#0F2118] dark:text-[#ECF5EF]">
                        {item.title}
                      </p>
                      <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] mt-0.5 leading-relaxed">
                        {item.description}
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 pt-1">
                    {isBusy && <Loader2 className="h-3.5 w-3.5 animate-spin text-[#0D4A2E]" />}
                    <input
                      type="checkbox"
                      checked={checked}
                      disabled={isBusy}
                      onChange={(e) => void handleToggle(item.key, e.target.checked)}
                      className="h-4 w-4 accent-[#0D4A2E] cursor-pointer"
                    />
                  </div>
                </label>
              );
            })}
          </div>

          <div className="rounded-2xl ugem-glass-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-1 text-xs">
              <p className="font-bold text-[#0F2118] dark:text-[#ECF5EF] flex items-center gap-1.5">
                <Smartphone className="h-4 w-4 text-[#C9971C] dark:text-[#FACC15]" />
                <span>ربط إشعارات الهاتف / المتصفح (Push Notifications)</span>
              </p>
              <p className="text-[#4B6255] dark:text-[#9AB3A4]">
                {!pushState.supported
                  ? 'المتصفح الحالي لا يدعم Web Push؛ تصلك التذكيرات كاملة داخل الموقع.'
                  : pushState.subscribedOnThisDevice
                  ? `هذا الجهاز مفعّل لاستقبال إشعارات Push الفورية (الأجهزة المسجلة: ${prefs.activePushDevices}).`
                  : pushState.permission === 'denied'
                  ? 'تم حظر إذن الإشعارات في المتصفح؛ يرجى السماح بها من إعدادات المتصفح.'
                  : `فعّل إشعارات الجهاز لتصلك تذكيرات المداومة حتى عند إغلاق الموقع (الأجهزة المسجلة: ${prefs.activePushDevices}).`}
              </p>
            </div>

            {pushState.supported && (
              <div className="shrink-0">
                {pushState.subscribedOnThisDevice ? (
                  <button
                    type="button"
                    disabled={pushBusy}
                    onClick={() => void handleUnsubscribeDevice()}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 rounded-xl border border-rose-500/40 bg-rose-500/10 text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-rose-500/20 text-xs font-bold cursor-pointer disabled:opacity-60"
                  >
                    {pushBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <BellOff className="h-3.5 w-3.5" />
                    )}
                    <span>إلغاء إشعارات هذا الجهاز</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={pushBusy || pushState.permission === 'denied'}
                    onClick={() => void handleSubscribeDevice()}
                    className="inline-flex items-center gap-1.5 min-h-[38px] px-4 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white text-xs font-bold shadow-md cursor-pointer disabled:opacity-50"
                  >
                    {pushBusy ? (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    ) : (
                      <BellRing className="h-3.5 w-3.5 text-[#FACC15]" />
                    )}
                    <span>تفعيل إشعارات الهاتف / المتصفح</span>
                  </button>
                )}
              </div>
            )}
          </div>
        </>
      )}
    </GlassCard>
  );
}
