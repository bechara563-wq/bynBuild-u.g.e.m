import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  Mail,
  ShieldCheck,
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { GlassIcon3D } from '../components/glass/GlassIcon3D';
import { useAuth } from '../contexts/AuthContext';
import { PublicLayout } from '../layouts/PublicLayout';
import { UGEM_BRAND } from '../utils/constants';

interface AdminLoginPageProps {
  defaultMode?: 'president' | 'firebase';
}

export function AdminLoginPage({ defaultMode = 'president' }: AdminLoginPageProps) {
  const navigate = useNavigate();
  const {
    adminProfile,
    adminLoading,
    adminError,
    clearAdminError,
    signInPresidentWithCode,
    signInAdmin,
    signInAdminWithEmail,
    sendAdminResetEmail,
  } = useAuth();

  const [loginMode, setLoginMode] = useState<'president' | 'firebase'>(defaultMode);
  const [secretCode, setSecretCode] = useState('');
  const [showSecretCode, setShowSecretCode] = useState(false);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [rememberSession, setRememberSession] = useState(true);

  const [resetMode, setResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetBusy, setResetBusy] = useState(false);
  const [resetFeedback, setResetFeedback] = useState<{ ok: boolean; text: string } | null>(null);

  useEffect(() => {
    setLoginMode(defaultMode);
  }, [defaultMode]);

  useEffect(() => {
    if (adminProfile) {
      navigate('/dashboard/admin', { replace: true });
    }
  }, [adminProfile, navigate]);

  const handlePresidentCodeLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setResetFeedback(null);
    const profile = await signInPresidentWithCode(secretCode);
    if (profile) {
      navigate('/dashboard/admin', { replace: true });
    }
  };

  const handleEmailLogin = async (event: React.FormEvent) => {
    event.preventDefault();
    setResetFeedback(null);
    const profile = await signInAdminWithEmail(email, password, rememberSession);
    if (profile) {
      navigate('/dashboard/admin', { replace: true });
    }
  };

  const handleGoogleLogin = async () => {
    setResetFeedback(null);
    const profile = await signInAdmin(rememberSession);
    if (profile) {
      navigate('/dashboard/admin', { replace: true });
    }
  };

  const handleOpenReset = () => {
    clearAdminError();
    setResetFeedback(null);
    setResetEmail(email.trim());
    setResetMode(true);
  };

  const handleSendReset = async (event: React.FormEvent) => {
    event.preventDefault();
    setResetBusy(true);
    setResetFeedback(null);
    try {
      const result = await sendAdminResetEmail(resetEmail);
      setResetFeedback({ ok: result.ok, text: result.message });
    } finally {
      setResetBusy(false);
    }
  };

  const switchMode = (nextMode: 'president' | 'firebase') => {
    setLoginMode(nextMode);
    setResetMode(false);
    setResetFeedback(null);
    if (adminError) clearAdminError();
  };

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-2xl ugem-glass-panel overflow-hidden">
          <div className="lg:col-span-5 flex flex-col bg-[#0D4A2E]">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A3A24] border-b border-[#FACC15]/25">
              <img
                src={UGEM_BRAND.heroImagePath}
                alt={`واجهة ${UGEM_BRAND.fullNameAr}`}
                referrerPolicy="no-referrer"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <div className="flex-1 p-6 flex flex-col justify-center text-white space-y-2.5">
              <div className="inline-flex items-center gap-2 text-xs font-bold text-[#FACC15]">
                <GlassIcon3D icon={ShieldCheck} tone="gold" size="xs" />
                <span>بوابة آمنة للإدارة العليا</span>
              </div>
              <p className="font-display font-bold text-lg">الإدارة العليا ورئاسة الاتحاد</p>
              <p className="text-xs text-white/90 leading-relaxed">
                بوابة حصرية لرئيس الاتحاد والمسؤولين المخولين عبر الكود السري للرئيس أو الحساب الإداري المعتمد. لا يُسمح للطلبة بالدخول إلى لوحة الإدارة.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 space-y-5 flex flex-col justify-center">
            <div className="flex flex-col items-center text-center space-y-2.5 pb-4 border-b border-emerald-950/10 dark:border-white/10">
              <AnimatedLogo size="lg" animated />
              <h1 className="font-display font-bold text-2xl">
                {loginMode === 'president' ? 'دخول الرئيس بالكود السري' : 'تسجيل دخول المسؤولين'}
              </h1>
              <p className="text-xs sm:text-sm text-[#4B6255] dark:text-[#9AB3A4] max-w-md">
                {loginMode === 'president'
                  ? 'أدخل الكود السري المعتمد لرئيس الاتحاد للتحقق المباشر وفتح لوحة الإدارة العليا.'
                  : 'ادخل باستخدام البريد الإلكتروني وكلمة المرور المعتمدة أو عبر حساب Google الإداري.'}
              </p>
            </div>

            <div
              role="tablist"
              aria-label="طريقة تسجيل دخول الإدارة"
              className="grid grid-cols-2 gap-1.5 p-1 rounded-xl ugem-glass-surface"
            >
              <button
                type="button"
                role="tab"
                aria-selected={loginMode === 'president'}
                onClick={() => switchMode('president')}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  loginMode === 'president'
                    ? 'bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white shadow-sm'
                    : 'text-[#4B6255] dark:text-[#9AB3A4] hover:text-[#0F2118] dark:hover:text-white'
                }`}
              >
                <KeyRound className="h-3.5 w-3.5" />
                <span>الكود السري للرئيس</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={loginMode === 'firebase'}
                onClick={() => switchMode('firebase')}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                  loginMode === 'firebase'
                    ? 'bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white shadow-sm'
                    : 'text-[#4B6255] dark:text-[#9AB3A4] hover:text-[#0F2118] dark:hover:text-white'
                }`}
              >
                <Mail className="h-3.5 w-3.5" />
                <span>البريد أو Google</span>
              </button>
            </div>

            {adminError && !resetMode && (
              <div
                role="alert"
                className="rounded-xl border border-[#B91C1C]/35 bg-[#FEF2F2] dark:bg-[#2A1215] p-3.5 flex items-start gap-2 text-xs text-[#B91C1C] dark:text-[#F87171]"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{adminError}</span>
              </div>
            )}

            {resetFeedback && (
              <div
                role="status"
                className={`rounded-xl border p-3.5 flex items-start gap-2 text-xs ${
                  resetFeedback.ok
                    ? 'border-[#1F7A4C]/40 bg-[#F2FBF6] dark:bg-[#11261B] text-[#0D4A2E] dark:text-[#34D399]'
                    : 'border-[#B91C1C]/35 bg-[#FEF2F2] dark:bg-[#2A1215] text-[#B91C1C] dark:text-[#F87171]'
                }`}
              >
                {resetFeedback.ok ? (
                  <CheckCircle2 className="h-4 w-4 shrink-0 mt-0.5" />
                ) : (
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                )}
                <span>{resetFeedback.text}</span>
              </div>
            )}

            {loginMode === 'president' ? (
              <form onSubmit={handlePresidentCodeLogin} className="space-y-4">
                <div className="rounded-xl border border-amber-500/40 bg-amber-500/10 p-3.5 text-xs text-[#714E05] dark:text-[#FDE047] leading-relaxed">
                  يُتحقق من الكود السري للرئيس عبر الخادم وقاعدة البيانات باستخدام التشفير الآمن، ويمكن تغييره في أي وقت من قسم «إعدادات الأمان» داخل لوحة الرئيس.
                </div>

                <div>
                  <label htmlFor="president-secret-code" className="block text-xs font-bold mb-1.5">
                    الكود السري للرئيس
                  </label>
                  <div className="relative">
                    <KeyRound className="h-4 w-4 text-[#4B6255] absolute right-3.5 top-4" />
                    <input
                      id="president-secret-code"
                      type={showSecretCode ? 'text' : 'password'}
                      dir="ltr"
                      required
                      autoComplete="off"
                      value={secretCode}
                      onChange={(e) => {
                        setSecretCode(e.target.value);
                        if (adminError) clearAdminError();
                      }}
                      placeholder="••••-••••"
                      className="ugem-glass-input w-full h-12 rounded-xl pr-10 pl-11 text-sm font-mono-num tracking-wider"
                    />
                    <button
                      type="button"
                      onClick={() => setShowSecretCode((prev) => !prev)}
                      aria-label={showSecretCode ? 'إخفاء الكود السري' : 'إظهار الكود السري'}
                      className="absolute left-2.5 top-2.5 h-7 w-7 rounded-lg inline-flex items-center justify-center text-[#4B6255] hover:bg-emerald-950/10 dark:hover:bg-white/10 cursor-pointer"
                    >
                      {showSecretCode ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={adminLoading}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0D4A2E] hover:bg-[#13603C] disabled:opacity-60 text-white font-bold text-sm shadow-sm cursor-pointer"
                >
                  {adminLoading ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Lock className="h-4 w-4 text-[#FACC15]" />
                  )}
                  <span>{adminLoading ? 'جارٍ التحقق من الكود السري...' : 'دخول إلى لوحة الرئيس'}</span>
                </button>
              </form>
            ) : resetMode ? (
              <form
                onSubmit={handleSendReset}
                className="rounded-2xl ugem-glass-surface p-4 sm:p-5 space-y-4"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <KeyRound className="h-4 w-4 text-[#C9971C]" />
                    <h2 className="font-display font-bold text-sm">استعادة أو تعيين كلمة المرور</h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      setResetMode(false);
                      setResetFeedback(null);
                    }}
                    className="text-xs font-bold text-[#0D4A2E] dark:text-[#34D399] hover:underline cursor-pointer"
                  >
                    العودة لتسجيل الدخول
                  </button>
                </div>

                <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed">
                  أدخل البريد الإلكتروني المعتمد لحسابك الإداري لإرسال رابط آمن لتعيين أو استعادة كلمة المرور.
                </p>

                <div>
                  <label htmlFor="reset-admin-email" className="block text-xs font-bold mb-1.5">
                    البريد الإلكتروني الإداري
                  </label>
                  <div className="relative">
                    <Mail className="h-4 w-4 text-[#4B6255] absolute right-3.5 top-3.5" />
                    <input
                      id="reset-admin-email"
                      type="email"
                      dir="ltr"
                      required
                      autoComplete="email"
                      value={resetEmail}
                      onChange={(e) => setResetEmail(e.target.value)}
                      placeholder="admin@example.com"
                      className="ugem-glass-input w-full h-11 rounded-xl pr-10 pl-3 text-sm font-mono-num"
                    />
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={resetBusy}
                  className="w-full inline-flex items-center justify-center gap-2 min-h-[44px] px-5 py-2.5 rounded-xl bg-gradient-to-l from-[#0D4A2E] to-[#16653E] disabled:opacity-60 text-white text-sm font-bold shadow-md transition-all cursor-pointer"
                >
                  {resetBusy ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <KeyRound className="h-4 w-4 text-[#FACC15]" />
                  )}
                  <span>{resetBusy ? 'جارٍ الإرسال...' : 'إرسال رابط استعادة كلمة المرور'}</span>
                </button>
              </form>
            ) : (
              <>
                <form onSubmit={handleEmailLogin} className="space-y-4">
                  <div>
                    <label htmlFor="admin-login-email" className="block text-xs font-bold mb-1.5">
                      البريد الإلكتروني
                    </label>
                    <div className="relative">
                      <Mail className="h-4 w-4 text-[#4B6255] absolute right-3.5 top-3.5" />
                      <input
                        id="admin-login-email"
                        type="email"
                        dir="ltr"
                        required
                        autoComplete="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          if (adminError) clearAdminError();
                        }}
                        placeholder="benlehbib1@gmail.com"
                        className="ugem-glass-input w-full h-11 rounded-xl pr-10 pl-3 text-sm font-mono-num"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="admin-login-password"
                      className="block text-xs font-bold mb-1.5"
                    >
                      كلمة المرور
                    </label>
                    <div className="relative">
                      <Lock className="h-4 w-4 text-[#4B6255] absolute right-3.5 top-3.5" />
                      <input
                        id="admin-login-password"
                        type={showPassword ? 'text' : 'password'}
                        dir="ltr"
                        required
                        autoComplete="current-password"
                        value={password}
                        onChange={(e) => {
                          setPassword(e.target.value);
                          if (adminError) clearAdminError();
                        }}
                        placeholder="••••••••"
                        className="ugem-glass-input w-full h-11 rounded-xl pr-10 pl-11 text-sm font-mono-num"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword((prev) => !prev)}
                        aria-label={showPassword ? 'إخفاء كلمة المرور' : 'إظهار كلمة المرور'}
                        className="absolute left-2.5 top-2 h-7 w-7 rounded-lg inline-flex items-center justify-center text-[#4B6255] hover:bg-emerald-950/10 dark:hover:bg-white/10 cursor-pointer"
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <label className="inline-flex items-center gap-2 cursor-pointer text-[#526158] dark:text-[#98AB9F]">
                      <input
                        type="checkbox"
                        checked={rememberSession}
                        onChange={(e) => setRememberSession(e.target.checked)}
                        className="accent-[#0D4A2E]"
                      />
                      <span>تذكر الجلسة على هذا الجهاز</span>
                    </label>

                    <button
                      type="button"
                      onClick={handleOpenReset}
                      className="font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline cursor-pointer"
                    >
                      نسيت كلمة المرور؟
                    </button>
                  </div>

                  <button
                    type="submit"
                    disabled={adminLoading}
                    className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0D4A2E] hover:bg-[#145C3A] disabled:opacity-60 dark:bg-[#1F7A4C] dark:hover:bg-[#258D58] text-white font-semibold text-sm transition-colors cursor-pointer"
                  >
                    {adminLoading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <LogIn className="h-4 w-4" />
                    )}
                    <span>
                      {adminLoading
                        ? 'جارٍ التحقق من حساب الإدارة...'
                        : 'تسجيل الدخول بالبريد وكلمة المرور'}
                    </span>
                  </button>
                </form>

                <div className="relative flex items-center py-1">
                  <div className="flex-grow border-t border-[#E2DDD0] dark:border-[#23382D]" />
                  <span className="shrink mx-3 text-xs text-[#526158] dark:text-[#98AB9F]">
                    أو المتابعة عبر
                  </span>
                  <div className="flex-grow border-t border-[#E2DDD0] dark:border-[#23382D]" />
                </div>

                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={adminLoading}
                  className="w-full inline-flex items-center justify-center gap-2.5 min-h-[46px] px-6 py-2.5 rounded-xl border border-[#0D4A2E] dark:border-[#34D399] text-[#0D4A2E] dark:text-[#34D399] hover:bg-[#0D4A2E]/5 disabled:opacity-60 font-semibold text-sm transition-colors cursor-pointer"
                >
                  <LogIn className="h-4 w-4" />
                  <span>تسجيل الدخول الآمن بحساب Google</span>
                </button>
              </>
            )}

            <div className="pt-2 border-t border-[#F0ECE2] dark:border-[#1B2D24] space-y-2 text-xs text-[#526158] dark:text-[#98AB9F]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <Link to="/student/login" className="hover:underline">
                  دخول الطلبة برقم الهاتف
                </Link>
                <Link to="/" className="hover:underline">
                  العودة إلى الرئيسية
                </Link>
              </div>
              <p className="text-[11px] text-center opacity-90">
                <Link to="/terms" className="font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:underline">
                  شروط الاستخدام
                </Link>
                <span aria-hidden="true" className="mx-2 opacity-45">·</span>
                <Link to="/privacy" className="font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:underline">
                  سياسة الخصوصية
                </Link>
              </p>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
