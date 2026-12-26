import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, CheckCircle2, Info, Loader2, Lock, UserPlus } from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { StudentCharacterSelector } from '../components/StudentCharacterAvatar';
import { useAuth } from '../contexts/AuthContext';
import { PublicLayout } from '../layouts/PublicLayout';
import type { StudentAvatarCharacter, StudentRegistrationInput } from '../types';
import { FIXED_STUDENT_FACULTY, UGEM_BRAND } from '../utils/constants';
import { validateStudentRegistration } from '../utils/validation';

const INITIAL_FORM: StudentRegistrationInput = {
  fullName: '',
  phone: '',
  universityId: '',
  faculty: FIXED_STUDENT_FACULTY,
  major: '',
  academicLevel: '',
  avatarCharacter: null,
};

export function StudentRegisterPage() {
  const navigate = useNavigate();
  const { setStudentSession } = useAuth();
  const [form, setForm] = useState<StudentRegistrationInput>(INITIAL_FORM);
  const [errors, setErrors] = useState<Partial<Record<keyof StudentRegistrationInput, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleChange = (field: keyof StudentRegistrationInput, value: string) => {
    if (field === 'faculty') return;
    setForm((prev) => ({ ...prev, [field]: value }));
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (serverError) setServerError(null);
  };

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    const validationErrors = validateStudentRegistration(form);
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      return;
    }

    setErrors({});
    setServerError(null);
    setSubmitting(true);

    try {
      const response = await fetch('/api/students/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form),
      });

      const data = await response.json();
      if (!response.ok) {
        setServerError(data.error || 'تعذر إنشاء الحساب. يُرجى التحقق من البيانات.');
        setSubmitting(false);
        return;
      }

      setStudentSession(data.token, data.student);
      setSuccessMessage(
        data.message || 'تم إنشاء حسابك بنجاح، مرحباً بك في نظام الاتحاد العام للطلبة الموريتانيين.'
      );

      setTimeout(() => {
        navigate('/dashboard/student');
      }, 900);
    } catch {
      setServerError('تعذر الاتصال بالخادم حالياً. يُرجى المحاولة مجدداً.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <PublicLayout>
      <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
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
            <div className="flex-1 p-6 flex flex-col justify-center text-white space-y-3">
              <div className="flex items-center gap-3.5">
                <AnimatedLogo size="md" animated />
                <div className="min-w-0 leading-tight">
                  <p className="font-display font-extrabold text-xl tracking-wide text-[#FACC15]">
                    U.G.E.M
                  </p>
                  <p className="text-sm font-bold text-[#FEF08A] mt-0.5">
                    قسم كلية الآداب والعلوم الانسانية
                  </p>
                </div>
              </div>
              <h2 className="font-display font-bold text-xl text-[#FACC15]">التسجيل الذاتي الفوري للطلبة</h2>
              <p className="text-xs text-white/90 leading-relaxed">
                بمجرد إرسال البيانات والتحقق من عدم تكرار رقم الهاتف أو الرقم الجامعي، يُفعّل حسابك تلقائياً وتنتقل مباشرة إلى لوحة تحكمك.
              </p>
            </div>
          </div>

          <div className="lg:col-span-7 p-6 sm:p-8 space-y-6">
            <div className="pb-4 border-b border-emerald-950/10 dark:border-white/10">
              <h1 className="font-display font-bold text-2xl text-[#0F2118] dark:text-[#ECF5EF]">
                إنشاء حساب طالب جديد
              </h1>
              <p className="text-sm text-[#4B6255] dark:text-[#9AB3A4] mt-1">
                أدخل بياناتك الأكاديمية الكاملة للتفعيل الفوري في النظام.
              </p>
            </div>

            {successMessage && (
              <div
                role="status"
                className="rounded-xl border border-emerald-500/40 bg-emerald-500/12 p-4 flex items-center gap-2.5 text-sm font-bold text-[#0D4A2E] dark:text-[#34D399]"
              >
                <CheckCircle2 className="h-5 w-5 shrink-0" />
                <span>{successMessage}</span>
              </div>
            )}

            {serverError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-500/35 bg-rose-500/12 p-4 flex items-center gap-2.5 text-sm text-[#B91C1C] dark:text-[#FCA5A5]"
              >
                <AlertCircle className="h-5 w-5 shrink-0" />
                <span>{serverError}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} noValidate className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="sm:col-span-2">
                  <label htmlFor="fullName" className="block text-sm font-bold mb-1.5">
                    الاسم الكامل <span className="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    id="fullName"
                    type="text"
                    value={form.fullName}
                    onChange={(e) => handleChange('fullName', e.target.value)}
                    placeholder="أدخل الاسم الكامل كما هو في الوثائق الجامعية"
                    className="ugem-glass-input w-full min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  {errors.fullName && (
                    <p className="mt-1.5 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="phone" className="block text-sm font-bold mb-1.5">
                    رقم الهاتف الموريتاني <span className="text-[#B91C1C]">*</span>
                  </label>
                  <div className="flex items-stretch" dir="ltr">
                    <span className="ugem-glass-surface inline-flex items-center px-3 rounded-l-xl border-r-0 text-xs font-mono-num font-bold text-[#0D4A2E] dark:text-[#34D399]">
                      +222
                    </span>
                    <input
                      id="phone"
                      type="tel"
                      inputMode="numeric"
                      maxLength={8}
                      value={form.phone}
                      onChange={(e) => handleChange('phone', e.target.value.replace(/\D/g, ''))}
                      placeholder="2XXXXXXX"
                      className="ugem-glass-input w-full min-h-[44px] rounded-r-xl px-3.5 py-2.5 text-sm font-mono-num"
                    />
                  </div>
                  {errors.phone && (
                    <p className="mt-1.5 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                      {errors.phone}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="universityId" className="block text-sm font-bold mb-1.5">
                    الرقم الجامعي <span className="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    id="universityId"
                    type="text"
                    value={form.universityId}
                    onChange={(e) => handleChange('universityId', e.target.value)}
                    placeholder="مثال: 20240145"
                    className="ugem-glass-input w-full min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm font-mono-num"
                  />
                  {errors.universityId && (
                    <p className="mt-1.5 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                      {errors.universityId}
                    </p>
                  )}
                </div>

                <div>
                  <label htmlFor="faculty" className="block text-sm font-bold mb-1.5">
                    الكلية <span className="text-xs font-normal text-[#0D4A2E] dark:text-[#34D399]">(ثابتة تلقائياً)</span>
                  </label>
                  <div className="relative">
                    <input
                      id="faculty"
                      type="text"
                      value={FIXED_STUDENT_FACULTY}
                      readOnly
                      aria-readonly="true"
                      tabIndex={-1}
                      className="ugem-glass-surface w-full min-h-[44px] rounded-xl text-[#0F2118] dark:text-[#ECF5EF] font-semibold pr-3.5 pl-9 py-2.5 text-sm cursor-not-allowed select-none focus:outline-none"
                    />
                    <Lock className="h-4 w-4 text-[#4B6255] dark:text-[#9AB3A4] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                  </div>
                </div>

                <div>
                  <label htmlFor="major" className="block text-sm font-bold mb-1.5">
                    التخصص <span className="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    id="major"
                    type="text"
                    value={form.major}
                    onChange={(e) => handleChange('major', e.target.value)}
                    placeholder="اكتب اسم التخصص يدوياً"
                    className="ugem-glass-input w-full min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  {errors.major && (
                    <p className="mt-1.5 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                      {errors.major}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="academicLevel" className="block text-sm font-bold mb-1.5">
                    المستوى الدراسي <span className="text-[#B91C1C]">*</span>
                  </label>
                  <input
                    id="academicLevel"
                    type="text"
                    value={form.academicLevel}
                    onChange={(e) => handleChange('academicLevel', e.target.value)}
                    placeholder="اكتب المستوى الدراسي يدوياً (مثل: السنة الأولى ليسانس)"
                    className="ugem-glass-input w-full min-h-[44px] rounded-xl px-3.5 py-2.5 text-sm"
                  />
                  {errors.academicLevel && (
                    <p className="mt-1.5 text-xs text-[#B91C1C] dark:text-[#FCA5A5]">
                      {errors.academicLevel}
                    </p>
                  )}
                </div>

                <div className="sm:col-span-2 pt-2">
                  <StudentCharacterSelector
                    value={form.avatarCharacter}
                    onSelect={(choice: StudentAvatarCharacter) =>
                      setForm((prev) => ({
                        ...prev,
                        avatarCharacter: prev.avatarCharacter === choice ? null : choice,
                      }))
                    }
                    compact
                    title="الشخصية الرسمية للبطاقة والملف الشخصي (اختياري)"
                    subtitle="اختر شخصيتك يدوياً لتظهر في بطاقتك الرقمية فور التسجيل، أو يمكنك تحديدها لاحقاً من لوحة تحكمك."
                  />
                </div>
              </div>

              <div className="rounded-xl ugem-glass-surface p-3.5 flex items-start gap-2.5 text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                <Info className="h-4 w-4 shrink-0 mt-0.5 text-[#0D4A2E] dark:text-[#34D399]" />
                <span>
                  خانة الكلية ثابتة تلقائياً («{FIXED_STUDENT_FACULTY}»)، وحقلا التخصص والمستوى الدراسي حقول نصية حرة، ويُفعّل الحساب تلقائياً فور حفظه في قاعدة البيانات.
                </span>
              </div>

              <div className="pt-2 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <button
                    type="submit"
                    disabled={submitting}
                    className="inline-flex items-center justify-center gap-2 min-h-[46px] px-6 py-2.5 rounded-xl bg-[#0D4A2E] hover:bg-[#13603C] disabled:opacity-60 text-white font-bold text-sm shadow-sm cursor-pointer"
                  >
                    {submitting ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <UserPlus className="h-4 w-4 text-[#FACC15]" />
                    )}
                    <span>{submitting ? 'جارٍ إنشاء الحساب...' : 'إنشاء الحساب وتفعيله'}</span>
                  </button>

                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                    لديك حساب بالفعل؟{' '}
                    <Link
                      to="/student/login"
                      className="font-bold text-[#0D4A2E] dark:text-[#34D399] hover:underline"
                    >
                      تسجيل دخول الطالب
                    </Link>
                  </p>
                </div>

                <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] border-t border-emerald-950/10 dark:border-white/10 pt-2.5">
                  بإنشاء حسابك فإنك تطّلع على{' '}
                  <Link to="/terms" className="font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:underline">
                    شروط الاستخدام
                  </Link>{' '}
                  و{' '}
                  <Link to="/privacy" className="font-bold text-[#0D4A2E] dark:text-[#FACC15] hover:underline">
                    سياسة الخصوصية
                  </Link>{' '}
                  الخاصة بنظام U.G.E.M.
                </p>
              </div>
            </form>
          </div>
        </div>
      </div>
    </PublicLayout>
  );
}
