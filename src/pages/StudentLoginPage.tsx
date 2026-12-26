import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, LogIn } from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { useAuth } from '../contexts/AuthContext';
import { PublicLayout } from '../layouts/PublicLayout';
import { UGEM_BRAND } from '../utils/constants';
import { validateMauritanianPhone } from '../utils/validation';

export function StudentLoginPage() {
  const navigate = useNavigate();
  const { setStudentSession } = useAuth();
  const [phone, setPhone] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [notRegistered, setNotRegistered] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationError = validateMauritanianPhone(phone);
    if (validationError) {
      setError(validationError);
      setNotRegistered(false);
      return;
    }

    setError(null);
    setNotRegistered(false);
    setSubmitting(true);

    try {
      const response = await fetch('/api/students/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone }),
      });

      const data = await response.json();
      if (!response.ok) {
        setError(data.error || 'تعذر تسجيل الدخول.');
        if (data.code === 'STUDENT_NOT_FOUND') {
          setNotRegistered(true);
        }
        return;
      }

      setStudentSession(data.token, data.student);
      navigate('/dashboard/student');
    } catch {
      setError('تعذر الاتصال بالخادم حالياً. يُرجى المحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-5xl mx-auto px-4 sm:px-6 py-10 sm:py-14">
        <div className="grid grid-cols-1 lg:grid-cols-12 rounded-3xl ugem-glass-panel overflow-hidden">
          <div className="lg:col-span-5 flex flex-col bg-[#0D4A2E]">
            <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#0A3A24] border-b border-[#FACC15]/25">
              <img
                src={UGEM_BRAND.heroImagePath}
                alt={`طلبة ${UGEM_BRAND.fullNameAr}`}
                referrerPolicy="no-referrer"
                decoding="async"
                className="h-full w-full object-cover object-center"
              />
            </div>
            <div className="flex-1 p-6 flex flex-col justify-center text-white space-y-2">
              <p className="font-display font-bold text-lg text-[#FACC15]">{UGEM_BRAND.fullNameAr}</p>
              <p className="text-xs text-white/90 leading-relaxed">
                دخول سريع ومباشر للطلبة المسجلين عبر رقم الهاتف الموريتاني.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            <div className="flex flex-col items-center text-center space-y-3 pb-4 border-b border-emerald-950/10 dark:border-white/10">
              <AnimatedLogo size="lg" animated />
              <h1 className="font-display font-bold text-2xl">تسجيل دخول الطالب</h1>
              <p className="text-sm text-[#4B6255] dark:text-[#9AB3A4]">
                أدخل رقم هاتفك الموريتاني المسجل للدخول إلى لوحة المداومة الخاصة بك.
              </p>
            </div>

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div>
                <label htmlFor="studentPhone" className="block text-sm font-bold mb-1.5">
                  رقم الهاتف الموريتاني
                </label>
                <div className="flex items-stretch" dir="ltr">
                  <span className="ugem-glass-surface inline-flex items-center px-3.5 rounded-l-xl border-r-0 text-sm font-mono-num font-bold text-[#0D4A2E] dark:text-[#34D399]">
                    +222
                  </span>
                  <input
                    id="studentPhone"
                    type="tel"
                    inputMode="numeric"
                    maxLength={8}
                    value={phone}
                    onChange={(e) => {
                      setPhone(e.target.value.replace(/\D/g, ''));
                      if (error) setError(null);
                      if (notRegistered) setNotRegistered(false);
                    }}
                    placeholder="2XXXXXXX"
                    className="ugem-glass-input w-full min-h-[46px] rounded-r-xl px-4 py-2.5 text-base font-mono-num"
                  />
                </div>
                {error && (
                  <div className="mt-2.5 rounded-xl border border-rose-500/35 bg-rose-500/10 p-3 text-xs text-[#B91C1C] dark:text-[#FCA5A5] space-y-2">
                    <p className="flex items-center gap-1.5">
                      <AlertCircle className="h-4 w-4 shrink-0" />
                      <span>{error}</span>
                    </p>
                    {notRegistered && (
                      <Link
                        to="/student/register"
                        className="inline-block font-bold underline text-[#0D4A2E] dark:text-[#34D399]"
                      >
                        الانتقال إلى صفحة إنشاء حساب طالب جديد
                      </Link>
                    )}
                  </div>
                )}
              </div>

              <button
                type="submit"
                disabled={submitting}
                className="w-full inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0D4A2E] hover:bg-[#13603C] disabled:opacity-60 text-white font-bold text-sm shadow-sm cursor-pointer"
              >
                {submitting ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <LogIn className="h-4 w-4 text-[#FACC15]" />
                )}
                <span>{submitting ? 'جارٍ التحقق...' : 'دخول برقم الهاتف'}</span>
              </button>
            </form>

            <div className="pt-3 border-t border-emerald-950/10 dark:border-white/10 space-y-2.5 text-xs text-[#4B6255] dark:text-[#9AB3A4]">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span>غير مسجل بعد؟</span>
                <Link
                  to="/student/register"
                  className="font-bold text-[#0D4A2E] dark:text-[#34D399] hover:underline"
                >
                  أنشئ حساب طالب جديد الآن
                </Link>
              </div>
              <p className="text-[11px] text-center opacity-90">
                بدخولك إلى النظام فإنك تطّلع على{' '}
                <Link to="/terms" className="font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:underline">
                  شروط الاستخدام
                </Link>{' '}
                و{' '}
                <Link to="/privacy" className="font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:underline">
                  سياسة الخصوصية
                </Link>
                .
              </p>
            </div>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
