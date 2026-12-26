import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Inbox,
  Mail,
  Send,
} from 'lucide-react';
import { SectionGlassIcon } from '../components/glass/GlassIcon3D';
import { GlassCard, GlassSkeleton } from '../components/glass/GlassPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { DashboardLayout } from '../layouts/DashboardLayout';

interface StudentMessageRow {
  id: number;
  subject: string;
  body: string;
  audienceScope: string;
  isRead: boolean;
  createdAt: string;
  senderName?: string;
  recipientName?: string;
}

export function StudentMessagesPage() {
  const navigate = useNavigate();
  const { studentToken, studentProfile, studentFetch, signOutStudent } = useAuth();

  const [inbox, setInbox] = useState<StudentMessageRow[]>([]);
  const [sent, setSent] = useState<StudentMessageRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'inbox' | 'sent'>('inbox');

  const [subject, setSubject] = useState('');
  const [body, setBody] = useState('');
  const [sending, setSending] = useState(false);
  const [feedback, setFeedback] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  const loadMessages = useCallback(async () => {
    if (!studentToken) return;
    try {
      setLoading(true);
      const res = await studentFetch('/api/student/messages');
      if (res.status === 401) {
        signOutStudent();
        navigate('/student/login', { replace: true });
        return;
      }
      const json = await res.json();
      if (res.ok) {
        setInbox(json.inbox || []);
        setSent(json.sent || []);
      }
    } catch {
      setFeedback({ type: 'err', text: 'تعذر تحميل الرسائل.' });
    } finally {
      setLoading(false);
    }
  }, [studentToken, studentFetch, signOutStudent, navigate]);

  useEffect(() => {
    if (!studentToken) {
      navigate('/student/login', { replace: true });
      return;
    }
    void loadMessages();
  }, [studentToken, navigate, loadMessages]);

  const handleSend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSending(true);
    setFeedback(null);

    try {
      const res = await studentFetch('/api/student/messages', {
        method: 'POST',
        body: JSON.stringify({ subject, body }),
      });
      const json = await res.json();
      if (!res.ok) {
        setFeedback({ type: 'err', text: json.error || 'تعذر إرسال الرسالة.' });
        return;
      }
      setFeedback({ type: 'ok', text: json.message });
      setSubject('');
      setBody('');
      await loadMessages();
    } catch {
      setFeedback({ type: 'err', text: 'تعذر الاتصال بالخادم.' });
    } finally {
      setSending(false);
    }
  };

  const handleMarkRead = async (id: number) => {
    const res = await studentFetch(`/api/student/messages/${id}/read`, { method: 'PATCH' });
    if (res.ok) {
      setInbox((prev) => prev.map((m) => (m.id === id ? { ...m, isRead: true } : m)));
    }
  };

  if (!studentToken || !studentProfile) return null;

  return (
    <DashboardLayout role="student" pageTitle="الرسائل الداخلية">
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
          <SectionGlassIcon section="messages" size="sm" />
          <div className="flex items-center gap-2">
            <Send className="h-4 w-4 text-[#0D4A2E] dark:text-[#34D399]" />
            <h2 className="font-display font-bold text-base">مراسلة إدارة الاتحاد</h2>
          </div>
        </div>

        <form onSubmit={handleSend} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold mb-1.5">الموضوع</label>
            <input
              type="text"
              required
              minLength={2}
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="مثال: استفسار حول جدول المداومة"
              className="w-full min-h-[42px] rounded-xl ugem-glass-input px-3.5 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold mb-1.5">نص الرسالة</label>
            <textarea
              required
              minLength={3}
              rows={3}
              value={body}
              onChange={(e) => setBody(e.target.value)}
              placeholder="اكتب رسالتك لإدارة الاتحاد..."
              className="w-full rounded-xl ugem-glass-input px-3.5 py-2 text-sm"
            />
          </div>

          <div className="flex justify-end">
            <button
              type="submit"
              disabled={sending}
              className="inline-flex items-center gap-2 min-h-[40px] px-5 py-2 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#10B981] hover:brightness-110 text-white text-xs font-semibold shadow-sm disabled:opacity-60 cursor-pointer"
            >
              <Send className="h-3.5 w-3.5" />
              <span>{sending ? 'جارٍ الإرسال...' : 'إرسال إلى الإدارة'}</span>
            </button>
          </div>
        </form>
      </GlassCard>

      <GlassCard padding="none" className="overflow-hidden">
        <div className="p-4 border-b border-emerald-950/10 dark:border-white/10 flex items-center gap-2">
          <button
            type="button"
            onClick={() => setActiveTab('inbox')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'inbox'
                ? 'bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white shadow-sm'
                : 'ugem-glass-surface text-[#4B6255] dark:text-[#9AB3A4] hover:text-[#0F2118] dark:hover:text-white'
            }`}
          >
            <Inbox className="h-3.5 w-3.5" />
            <span>الواردة ({inbox.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('sent')}
            className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
              activeTab === 'sent'
                ? 'bg-gradient-to-l from-[#0D4A2E] to-[#15803D] text-white shadow-sm'
                : 'ugem-glass-surface text-[#4B6255] dark:text-[#9AB3A4] hover:text-[#0F2118] dark:hover:text-white'
            }`}
          >
            <Mail className="h-3.5 w-3.5" />
            <span>الصادرة ({sent.length})</span>
          </button>
        </div>

        {loading ? (
          <div className="p-5 space-y-3">
            <GlassSkeleton className="h-20 rounded-xl" />
            <GlassSkeleton className="h-20 rounded-xl" />
          </div>
        ) : activeTab === 'inbox' ? (
          inbox.length === 0 ? (
            <p className="py-10 text-center text-xs text-[#4B6255] dark:text-[#9AB3A4]">
              لا توجد رسائل واردة في صندوقك حالياً.
            </p>
          ) : (
            <div className="p-4 space-y-3">
              {inbox.map((m) => (
                <div
                  key={m.id}
                  className={`rounded-xl ugem-glass-surface p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    !m.isRead ? 'border-emerald-500/35 bg-emerald-500/10' : ''
                  }`}
                >
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h3 className="font-bold text-sm">{m.subject}</h3>
                      <span className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                        · من: {m.senderName}
                      </span>
                      {!m.isRead && (
                        <span className="text-[11px] font-bold text-[#0D4A2E] dark:text-[#34D399]">
                          · جديدة
                        </span>
                      )}
                    </div>
                    <p className="text-xs leading-relaxed whitespace-pre-line">{m.body}</p>
                    <p className="text-[11px] font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                      {new Date(m.createdAt).toLocaleString('ar-MR')}
                    </p>
                  </div>

                  {!m.isRead && (
                    <button
                      type="button"
                      onClick={() => handleMarkRead(m.id)}
                      className="h-8 px-3 rounded-lg ugem-glass-surface hover:border-emerald-500/40 inline-flex items-center gap-1 text-xs font-semibold cursor-pointer shrink-0"
                    >
                      <Check className="h-3.5 w-3.5" />
                      <span>تعليم كمقروءة</span>
                    </button>
                  )}
                </div>
              ))}
            </div>
          )
        ) : sent.length === 0 ? (
          <p className="py-10 text-center text-xs text-[#4B6255] dark:text-[#9AB3A4]">
            لم ترسل أي رسائل بعد.
          </p>
        ) : (
          <div className="p-4 space-y-3">
            {sent.map((m) => (
              <div key={m.id} className="rounded-xl ugem-glass-surface p-4 space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="font-bold text-sm">{m.subject}</h3>
                  <span className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                    · إلى: {m.recipientName}
                  </span>
                </div>
                <p className="text-xs leading-relaxed whitespace-pre-line">{m.body}</p>
                <p className="text-[11px] font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                  {new Date(m.createdAt).toLocaleString('ar-MR')}
                </p>
              </div>
            ))}
          </div>
        )}
      </GlassCard>
    </DashboardLayout>
  );
}
