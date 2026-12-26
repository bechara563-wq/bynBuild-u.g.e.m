import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertTriangle,
  ArrowRight,
  Code2,
  Eye,
  EyeOff,
  HeartHandshake,
  KeyRound,
  Loader2,
  Lock,
  Mail,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { GlassCard } from '../components/glass/GlassPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { PublicLayout } from '../layouts/PublicLayout';

export function DeveloperLoginPage() {
  const navigate = useNavigate();
  const { developerProfile, setDeveloperSession } = useAuth();

  const [checkingStatus, setCheckingStatus] = useState(true);
  const [initialized, setInitialized] = useState(true);
  const [envManaged, setEnvManaged] = useState(false);

  const [email, setEmail] = useState('');
  const [fullName, setFullName] = useState('مطوّر منصة U.G.E.M');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (developerProfile) {
      navigate('/developer', { replace: true });
    }
  }, [developerProfile, navigate]);

  useEffect(() => {
    let active = true;
    fetch('/api/developer/auth/status')
      .then((res) => res.json())
      .then((json) => {
        if (!active) return;
        setInitialized(Boolean(json.initialized));
        setEnvManaged(Boolean(json.envManaged));
      })
      .catch(() => {
        if (active) setError('تعذر التحقق من حالة حساب المطوّر.');
      })
      .finally(() => {
        if (active) setCheckingStatus(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (!initialized && !envManaged) {
      if (password.length < 8) {
        setError('يجب أن تتكون كلمة المرور من 8 أحرف على الأقل.');
        return;
      }
      if (password !== confirmPassword) {
        setError('كلمتا المرور غير متطابقتين.');
        return;
      }
    }

    try {
      setSubmitting(true);
      const endpoint = !initialized && !envManaged ? '/api/developer/auth/setup' : '/api/developer/auth/login';
      const payload =
        !initialized && !envManaged
          ? { email, fullName, password }
          : { email, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok || !json.token || !json.developer) {
        setError(json.error || 'تعذر تسجيل الدخول.');
        return;
      }

      setDeveloperSession(json.token, json.developer);
      navigate('/developer', { replace: true });
    } catch {
      setError('تعذر الاتصال بخادم التحقق حالياً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-lg mx-auto px-4 sm:px-6 py-10 sm:py-16">
        <GlassCard tone="gold" className="space-y-6">
          <div className="flex items-start justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-[#0D4A2E] via-[#14653D] to-[#EAB308] text-white flex items-center justify-center shadow-[0_10px_24px_-6px_rgba(13,74,46,0.5)] ring-1 ring-amber-300/60 shrink-0">
                <Code2 className="h-6 w-6" />
              </div>
              <div>
                <h1 className="font-display font-extrabold text-xl text-[#0F2118] dark:text-[#ECF5EF]">
                  لوحة إدارة المطوّر
                </h1>
                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5">
                  صلاحية مستقلة <span className="font-mono-num font-bold">developer_admin</span> · منفصلة عن إدارة الاتحاد
                </p>
              </div>
            </div>

            <Link
              to="/support-developer"
              className="inline-flex items-center gap-1 text-xs font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:underline shrink-0"
            >
              <HeartHandshake className="h-3.5 w-3.5" />
              <span>صفحة الدعم</span>
            </Link>
          </div>

          {checkingStatus ? (
            <div className="py-10 flex items-center justify-center">
              <Loader2 className="h-7 w-7 animate-spin text-[#0D4A2E] dark:text-[#FACC15]" />
            </div>
          ) : (
            <>
              {!initialized && !envManaged && (
                <div className="rounded-2xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-[#92400E] dark:text-[#FDE68A] flex items-start gap-2.5">
                  <KeyRound className="h-4 w-4 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold">التهيئة الأولى لحساب المطوّر</p>
                    <p className="mt-0.5 opacity-90">
                      لا يوجد حساب مطوّر مهيأ بعد. قم بإنشاء بريدك وكلمة مرورك الخاصة الآن لتأمين لوحة إدارة المطوّر بشكل دائم (تُحفظ كلمة المرور بتشفير bcrypt).
                    </p>
                  </div>
                </div>
              )}

              {error && (
                <div
                  role="alert"
                  className="rounded-xl border border-rose-500/40 bg-rose-500/10 p-3 text-xs text-[#B91C1C] dark:text-[#FCA5A5] font-semibold flex items-start gap-2"
                >
                  <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5" />
                  <span>{error}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                {!initialized && !envManaged && (
                  <div>
                    <label
                      htmlFor="dev-fullname"
                      className="block text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF] mb-1.5"
                    >
                      اسم المطوّر
                    </label>
                    <div className="relative">
                      <UserCheck className="h-4 w-4 text-[#4B6255] absolute right-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        id="dev-fullname"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        className="w-full min-h-[44px] pr-10 pl-3.5 py-2 rounded-xl ugem-glass-surface text-sm focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                      />
                    </div>
                  </div>
                )}

                <div>
                  <label
                    htmlFor="dev-email"
                    className="block text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF] mb-1.5"
                  >
                    البريد الإلكتروني للمطوّر
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#4B6255] absolute right-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="dev-email"
                      type="email"
                      required
                      dir="ltr"
                      autoComplete="username"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="developer@example.com"
                      className="w-full min-h-[44px] pr-10 pl-3.5 py-2 rounded-xl ugem-glass-surface text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="dev-password"
                    className="block text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF] mb-1.5"
                  >
                    كلمة المرور
                  </label>
                  <div className="relative">
                    <Lock className="h-4 w-4 text-[#4B6255] absolute right-3.5 top-1/2 -translate-y-1/2" />
                    <input
                      id="dev-password"
                      type={showPassword ? 'text' : 'password'}
                      required
                      dir="ltr"
                      autoComplete={!initialized && !envManaged ? 'new-password' : 'current-password'}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full min-h-[44px] pr-10 pl-10 py-2 rounded-xl ugem-glass-surface text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((prev) => !prev)}
                      aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-[#4B6255] hover:text-[#0F2118] dark:text-[#9AB3A4] cursor-pointer"
                    >
                      {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                {!initialized && !envManaged && (
                  <div>
                    <label
                      htmlFor="dev-password-confirm"
                      className="block text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF] mb-1.5"
                    >
                      تأكيد كلمة المرور
                    </label>
                    <input
                      id="dev-password-confirm"
                      type={showPassword ? 'text' : 'password'}
                      required
                      dir="ltr"
                      autoComplete="new-password"
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full min-h-[44px] px-3.5 py-2 rounded-xl ugem-glass-surface text-sm font-mono-num focus:outline-none focus:ring-2 focus:ring-[#10B981]"
                    />
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full min-h-[46px] px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#0D4A2E] via-[#14653D] to-[#EAB308]/90 hover:brightness-110 disabled:opacity-55 text-white font-bold text-sm shadow-[0_12px_26px_-8px_rgba(13,74,46,0.55)] inline-flex items-center justify-center gap-2 transition-all cursor-pointer"
                >
                  {submitting ? (
                    <>
                      <Loader2 className="h-4 w-4 animate-spin" />
                      <span>جارٍ التحقق...</span>
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4 text-[#FACC15]" />
                      <span>
                        {!initialized && !envManaged
                          ? 'تفعيل حساب المطوّر والدخول'
                          : 'تسجيل الدخول للوحة المطوّر'}
                      </span>
                    </>
                  )}
                </button>
              </form>

              <div className="pt-3 border-t border-emerald-950/10 dark:border-white/10 flex items-center justify-between text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                <Link
                  to="/dashboard/admin"
                  className="inline-flex items-center gap-1 hover:text-[#0D4A2E] dark:hover:text-[#FACC15]"
                >
                  <ArrowRight className="h-3.5 w-3.5" />
                  <span>العودة للوحة الاتحاد</span>
                </Link>
                <span>الجلسة محمية ولا تُخزّن في المتصفح</span>
              </div>
            </>
          )}
        </GlassCard>
      </div>
    </PublicLayout>
  );
}
