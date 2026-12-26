import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowRight, CheckCircle2, Loader2, ShieldAlert, XCircle } from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { StudentCharacterAvatar } from '../components/StudentCharacterAvatar';
import { PublicLayout } from '../layouts/PublicLayout';
import type { StudentAvatarCharacter } from '../types';
import { FIXED_STUDENT_FACULTY, UGEM_BRAND } from '../utils/constants';

interface VerifyCardResponse {
  valid: boolean;
  status?: 'active' | 'revoked' | 'student_disabled';
  error?: string;
  student?: {
    fullName: string;
    universityId: string;
    faculty: string;
    major: string;
    academicLevel: string;
    avatarCharacter?: StudentAvatarCharacter | null;
    issuedAt: string;
  };
}

export function VerifyCardPage() {
  const { token } = useParams();
  const [data, setData] = useState<VerifyCardResponse | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    async function verify() {
      if (!token) {
        setData({ valid: false, error: 'رمز التحقق مفقود.' });
        setLoading(false);
        return;
      }
      try {
        setLoading(true);
        const res = await fetch(`/api/verify-card/${encodeURIComponent(token)}`);
        const json = await res.json();
        if (active) {
          setData(json);
        }
      } catch {
        if (active) {
          setData({ valid: false, error: 'تعذر الاتصال بخادم التحقق.' });
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    void verify();
    return () => {
      active = false;
    };
  }, [token]);

  return (
    <PublicLayout>
      <div className="max-w-2xl mx-auto px-4 py-10 space-y-6">
        <div className="flex items-center justify-between">
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#0D4A2E] dark:text-[#34D399] hover:underline"
          >
            <ArrowRight className="h-4 w-4" />
            <span>العودة إلى الصفحة الرئيسية</span>
          </Link>
        </div>

        <section className="ugem-glass-panel rounded-3xl border border-amber-400/60 overflow-hidden shadow-xl">
          <div className="bg-gradient-to-l from-[#0D4A2E] via-[#15803D] to-[#0D4A2E] text-white p-5 flex items-center justify-between gap-4">
            <div className="flex items-center gap-4">
              <div className="rounded-full bg-white p-1 border-2 border-[#FACC15] shrink-0">
                <AnimatedLogo size="md" animated={false} showHalo={false} />
              </div>
              <div>
                <h1 className="font-display font-bold text-lg">{UGEM_BRAND.fullNameAr}</h1>
                <p className="text-xs text-[#FDE047] font-semibold">
                  التحقق الرسمي من بطاقة الطالب الرقمية
                </p>
              </div>
            </div>
            <div className="rounded-xl bg-white/95 px-2.5 py-1 border border-[#FACC15] shrink-0">
              <span className="font-display font-extrabold text-xs text-[#DC2626]">
                {UGEM_BRAND.shortName}
              </span>
            </div>
          </div>

          <div className="grid grid-cols-12 h-1.5" aria-hidden="true">
            <div className="col-span-3 bg-[#DC2626]" />
            <div className="col-span-5 bg-[#FACC15]" />
            <div className="col-span-4 bg-[#15803D]" />
          </div>

          <div className="p-6 sm:p-8">
            {loading ? (
              <div className="py-10 flex flex-col items-center gap-3 text-xs text-[#4B6255]">
                <Loader2 className="h-7 w-7 animate-spin text-[#0D4A2E]" />
                <span>جارٍ التحقق من صلاحية البطاقة...</span>
              </div>
            ) : !data?.student ? (
              <div className="py-6 text-center space-y-3">
                <XCircle className="h-12 w-12 mx-auto text-[#B91C1C]" />
                <h2 className="font-display font-bold text-lg text-[#B91C1C] dark:text-[#FCA5A5]">
                  بطاقة غير صالحة
                </h2>
                <p className="text-sm text-[#4B6255] dark:text-[#9AB3A4]">
                  {data?.error || 'تعذر العثور على سجل مطابق لرمز التحقق المدخل.'}
                </p>
              </div>
            ) : (
              <div className="space-y-5">
                <div
                  className={`rounded-2xl border p-4 flex items-center gap-3 ${
                    data.valid
                      ? 'border-emerald-500/40 bg-emerald-500/12 text-[#0D4A2E] dark:text-[#34D399]'
                      : 'border-rose-500/40 bg-rose-500/12 text-[#DC2626] dark:text-[#FCA5A5]'
                  }`}
                >
                  {data.valid ? (
                    <CheckCircle2 className="h-6 w-6 shrink-0" />
                  ) : (
                    <ShieldAlert className="h-6 w-6 shrink-0" />
                  )}
                  <div>
                    <p className="font-display font-bold text-sm">
                      {data.valid
                        ? 'البطاقة رسمية وصالحة ومفعّلة'
                        : data.status === 'revoked'
                        ? 'هذه البطاقة ملغاة من إدارة الاتحاد'
                        : 'حساب هذا الطالب معطّل حالياً'}
                    </p>
                    <p className="text-xs opacity-90 mt-0.5">
                      نتيجة التحقق المباشر من قاعدة بيانات {UGEM_BRAND.shortName}
                    </p>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row items-center gap-5 rounded-2xl ugem-glass-surface border border-amber-400/35 p-4">
                  <StudentCharacterAvatar
                    character={data.student.avatarCharacter}
                    fullName={data.student.fullName}
                    size="xl"
                    showRoleBadge={Boolean(data.student.avatarCharacter)}
                  />
                  <div className="text-center sm:text-right min-w-0 flex-1 space-y-1">
                    <span className="text-[11px] font-bold text-[#854D0E] dark:text-[#FDE047]">
                      صاحب البطاقة الموثق
                    </span>
                    <h2 className="font-display font-extrabold text-xl text-[#0D4A2E] dark:text-[#ECF5EF]">
                      {data.student.fullName}
                    </h2>
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4]">
                      {data.student.faculty || FIXED_STUDENT_FACULTY} · {data.student.major}
                    </p>
                  </div>
                </div>

                <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm pt-1">
                  <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-[#714E05] dark:text-[#FDE047]">
                      الاسم الكامل
                    </dt>
                    <dd className="font-bold mt-0.5 text-[#0F2118] dark:text-[#ECF5EF]">
                      {data.student.fullName}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-[#714E05] dark:text-[#FDE047]">
                      الرقم الجامعي
                    </dt>
                    <dd className="font-bold font-mono-num mt-0.5 text-[#0F2118] dark:text-[#ECF5EF]">
                      {data.student.universityId}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-[#0D4A2E] dark:text-[#34D399]">
                      الكلية
                    </dt>
                    <dd className="font-semibold mt-0.5 text-[#0F2118] dark:text-[#ECF5EF]">
                      {data.student.faculty || FIXED_STUDENT_FACULTY}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-[#0D4A2E] dark:text-[#34D399]">
                      التخصص
                    </dt>
                    <dd className="font-semibold mt-0.5 text-[#0F2118] dark:text-[#ECF5EF]">
                      {data.student.major}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-amber-400/35 bg-amber-400/10 px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-[#714E05] dark:text-[#FDE047]">
                      المستوى الدراسي
                    </dt>
                    <dd className="font-semibold mt-0.5 text-[#0F2118] dark:text-[#ECF5EF]">
                      {data.student.academicLevel}
                    </dd>
                  </div>
                  <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5">
                    <dt className="text-xs font-bold text-[#0D4A2E] dark:text-[#34D399]">
                      تاريخ إصدار البطاقة
                    </dt>
                    <dd className="font-semibold font-mono-num mt-0.5 text-[#0F2118] dark:text-[#ECF5EF]">
                      {new Date(data.student.issuedAt).toLocaleDateString('ar-MR')}
                    </dd>
                  </div>
                </dl>
              </div>
            )}
          </div>
        </section>
      </div>
    </PublicLayout>
  );
}
