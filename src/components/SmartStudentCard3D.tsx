import { useState } from 'react';
import { CheckCircle2, QrCode, RotateCw, ShieldAlert, Sparkles } from 'lucide-react';
import type { StudentAvatarCharacter } from '../types';
import { FIXED_STUDENT_FACULTY, UGEM_BRAND } from '../utils/constants';
import { StudentCharacterAvatar } from './StudentCharacterAvatar';

export interface SmartStudentCardData {
  fullName: string;
  universityId: string;
  faculty: string;
  major: string;
  academicLevel: string;
  avatarCharacter?: StudentAvatarCharacter | null;
  isActive: boolean;
  registeredAt: string;
  verificationToken: string;
  issuedAt: string;
  isRevoked: boolean;
}

interface SmartStudentCard3DProps {
  card: SmartStudentCardData;
  qrDataUrl: string;
  isFlipped: boolean;
  onToggleFlip: () => void;
  staticMode?: boolean;
  resetSignal?: number;
}

export function SmartStudentCard3D({
  card,
  qrDataUrl,
  isFlipped,
  onToggleFlip,
}: SmartStudentCard3DProps) {
  const [logoError, setLogoError] = useState(false);

  const issuedDateFormatted = new Date(card.issuedAt).toLocaleDateString('ar-MR');
  const membershipOk = !card.isRevoked && card.isActive;

  return (
    <div className="space-y-6">
      {/* Static Frosted Digital Card Stage (Hidden on Print) */}
      <div className="flex justify-center py-2 print:hidden">
        <div className="w-full max-w-3xl">
          {!isFlipped ? (
            /* ==================== FRONT FACE ==================== */
            <article
              aria-label="الوجه الأمامي لبطاقة الطالب الرقمية"
              className="ugem-glass-panel relative w-full rounded-3xl border border-[#EAB308]/70 dark:border-[#C9971C]/60 overflow-hidden"
            >
              {/* Official UGEM Card Header */}
              <div className="bg-[#0D4A2E] text-white p-5 sm:p-6 flex flex-wrap items-center justify-between gap-4 border-b border-[#EAB308]/40">
                <div className="flex items-center gap-3.5 min-w-0">
                  <div className="h-14 w-14 sm:h-16 sm:w-16 rounded-full bg-white p-1.5 flex items-center justify-center shrink-0 border-2 border-[#FACC15]">
                    {!logoError ? (
                      <img
                        src={UGEM_BRAND.officialLogoPath}
                        alt={`شعار ${UGEM_BRAND.fullNameAr}`}
                        referrerPolicy="no-referrer"
                        onError={() => setLogoError(true)}
                        className="h-full w-full object-contain rounded-full"
                      />
                    ) : (
                      <span className="font-display font-bold text-xs text-[#DC2626]">
                        {UGEM_BRAND.shortName}
                      </span>
                    )}
                  </div>
                  <div className="min-w-0">
                    <p className="font-display font-extrabold text-base sm:text-lg leading-snug">
                      {UGEM_BRAND.fullNameAr}
                    </p>
                    <p className="text-xs font-semibold text-[#FDE047] mt-0.5">
                      بطاقة الطالب الرقمية الذكية المعتمدة
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-3 shrink-0">
                  <div className="hidden sm:flex flex-col items-end text-left text-white/90">
                    <span className="text-[11px] font-mono-num">تاريخ الإصدار</span>
                    <span className="text-xs font-bold font-mono-num text-[#FEF08A]">
                      {issuedDateFormatted}
                    </span>
                  </div>
                  <div className="rounded-xl bg-white px-3 py-1.5 border border-[#FACC15]">
                    <span className="font-display font-extrabold text-sm tracking-wider text-[#DC2626]">
                      {UGEM_BRAND.shortName}
                    </span>
                  </div>
                </div>
              </div>

              {/* Tricolor Union Strip */}
              <div className="grid grid-cols-12 h-2" aria-hidden="true">
                <div className="col-span-3 bg-[#DC2626]" />
                <div className="col-span-5 bg-[#FACC15]" />
                <div className="col-span-4 bg-[#15803D]" />
              </div>

              {/* Front Body */}
              <div className="relative p-5 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center">
                {/* Subtle Watermark */}
                {!logoError && (
                  <img
                    src={UGEM_BRAND.officialLogoPath}
                    alt=""
                    aria-hidden="true"
                    referrerPolicy="no-referrer"
                    className="pointer-events-none select-none hidden md:block absolute left-10 top-1/2 -translate-y-1/2 h-44 w-44 object-contain opacity-[0.06] dark:opacity-[0.08]"
                  />
                )}

                {/* Right Column (RTL): Student Character Portrait */}
                <div className="relative z-10 md:col-span-4 flex flex-col items-center justify-center text-center space-y-2.5">
                  <StudentCharacterAvatar
                    character={card.avatarCharacter}
                    fullName={card.fullName}
                    size="card"
                    showRoleBadge={Boolean(card.avatarCharacter)}
                  />
                  {!card.avatarCharacter && (
                    <span className="inline-flex items-center gap-1 rounded-full bg-amber-400/20 border border-amber-400/50 px-2.5 py-0.5 text-[11px] font-bold text-[#854D0E] dark:text-[#FDE047]">
                      <Sparkles className="h-3 w-3" />
                      <span>اختر شخصيتك أدناه</span>
                    </span>
                  )}
                </div>

                {/* Left-Center Column (RTL): Student Academic Info */}
                <div className="relative z-10 md:col-span-8 space-y-4">
                  <div className="pb-3 border-b border-[#EAB308]/35 dark:border-[#C9971C]/30 flex flex-wrap items-center justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[11px] font-semibold text-[#854D0E] dark:text-[#FACC15]">
                        الاسم الكامل للطالب
                      </p>
                      <h3 className="font-display font-extrabold text-xl sm:text-2xl text-[#0D4A2E] dark:text-[#ECF5EF] mt-0.5 truncate">
                        {card.fullName}
                      </h3>
                    </div>

                    <button
                      type="button"
                      onClick={onToggleFlip}
                      className="inline-flex items-center gap-1.5 min-h-[38px] px-3 py-1.5 rounded-xl ugem-glass-surface border border-emerald-500/30 hover:border-amber-400/60 text-xs font-bold text-[#0D4A2E] dark:text-[#34D399] cursor-pointer"
                    >
                      <QrCode className="h-3.5 w-3.5 text-[#C9971C] dark:text-[#FACC15]" />
                      <span>عرض الوجه الخلفي (QR)</span>
                    </button>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-sm">
                    <div className="rounded-xl bg-[#FEFCE8]/85 dark:bg-[#191C10]/90 border border-[#EAB308]/30 dark:border-[#C9971C]/25 px-3.5 py-2.5">
                      <dt className="text-[11px] font-semibold text-[#714E05] dark:text-[#FDE047]">
                        الرقم الجامعي
                      </dt>
                      <dd className="font-bold font-mono-num text-[#142019] dark:text-[#ECF2EE] mt-0.5">
                        {card.universityId}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#F0FDF4]/85 dark:bg-[#102218]/90 border border-[#15803D]/25 dark:border-[#28995F]/30 px-3.5 py-2.5">
                      <dt className="text-[11px] font-semibold text-[#0D4A2E] dark:text-[#34D399]">
                        المستوى الدراسي
                      </dt>
                      <dd className="font-semibold text-[#142019] dark:text-[#ECF2EE] mt-0.5">
                        {card.academicLevel}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#F0FDF4]/85 dark:bg-[#102218]/90 border border-[#15803D]/25 dark:border-[#28995F]/30 px-3.5 py-2.5">
                      <dt className="text-[11px] font-semibold text-[#0D4A2E] dark:text-[#34D399]">
                        الكلية
                      </dt>
                      <dd className="font-semibold text-[#142019] dark:text-[#ECF2EE] mt-0.5">
                        {card.faculty || FIXED_STUDENT_FACULTY}
                      </dd>
                    </div>
                    <div className="rounded-xl bg-[#FEFCE8]/85 dark:bg-[#191C10]/90 border border-[#EAB308]/30 dark:border-[#C9971C]/25 px-3.5 py-2.5">
                      <dt className="text-[11px] font-semibold text-[#714E05] dark:text-[#FDE047]">
                        التخصص
                      </dt>
                      <dd className="font-semibold text-[#142019] dark:text-[#ECF2EE] mt-0.5">
                        {card.major}
                      </dd>
                    </div>
                  </dl>

                  <div className="pt-2 border-t border-[#EAB308]/30 dark:border-[#C9971C]/25 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="inline-flex items-center gap-1.5 font-bold">
                      {!membershipOk ? (
                        <>
                          <ShieldAlert className="h-4 w-4 text-[#DC2626]" />
                          <span className="text-[#DC2626] dark:text-[#F87171]">
                            {card.isRevoked ? 'البطاقة ملغاة من الإدارة' : 'الحساب معطّل'}
                          </span>
                        </>
                      ) : (
                        <>
                          <CheckCircle2 className="h-4 w-4 text-[#15803D] dark:text-[#34D399]" />
                          <span className="text-[#0D4A2E] dark:text-[#34D399]">
                            عضوية طالب نشطة ومعتمدة
                          </span>
                        </>
                      )}
                    </div>
                    <span className="font-mono-num text-[#6B571B] dark:text-[#D6C994]">
                      رمز التحقق: {card.verificationToken.slice(0, 12)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Front Footer */}
              <div className="px-6 py-2.5 bg-[#FEF9C3]/70 dark:bg-[#191A0D] border-t border-[#EAB308]/30 dark:border-[#C9971C]/25 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#0D4A2E] dark:text-[#34D399]">
                  {UGEM_BRAND.fullNameAr} · {UGEM_BRAND.shortName}
                </span>
                <span className="font-display font-bold text-[#DC2626] dark:text-[#F87171]">
                  ترخيص 058 _ 2006
                </span>
              </div>
            </article>
          ) : (
            /* ==================== BACK FACE ==================== */
            <article
              aria-label="الوجه الخلفي لبطاقة الطالب الرقمية ورمز التحقق QR"
              className="ugem-glass-panel relative w-full rounded-3xl border border-[#EAB308]/70 dark:border-[#C9971C]/60 overflow-hidden flex flex-col justify-between"
            >
              {/* Back Header Strip */}
              <div className="bg-[#0D4A2E] text-white px-6 py-4 flex items-center justify-between gap-3 border-b border-[#EAB308]/40">
                <div className="flex items-center gap-3">
                  <div className="rounded-lg bg-white px-2.5 py-1 border border-[#FACC15]">
                    <span className="font-display font-extrabold text-xs text-[#DC2626]">
                      {UGEM_BRAND.shortName}
                    </span>
                  </div>
                  <div>
                    <p className="font-display font-bold text-sm sm:text-base">
                      {UGEM_BRAND.fullNameAr} {UGEM_BRAND.shortName}
                    </p>
                    <p className="text-[11px] text-[#FDE047]">
                      الوجه الخلفي للتحقق الرقمي والمصادقة الفورية
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={onToggleFlip}
                  className="inline-flex items-center gap-1.5 min-h-[36px] px-3 py-1 rounded-xl bg-white/15 hover:bg-white/25 border border-white/30 text-xs font-bold text-white cursor-pointer"
                >
                  <RotateCw className="h-3.5 w-3.5" />
                  <span>العودة للأمام</span>
                </button>
              </div>

              {/* Back Content: Crisp QR + Required Verification Fields */}
              <div className="p-6 sm:p-7 grid grid-cols-1 md:grid-cols-12 gap-6 items-center flex-1">
                <div className="md:col-span-5 flex flex-col items-center justify-center space-y-2.5">
                  <div className="p-3.5 rounded-2xl bg-white border border-[#EAB308]">
                    {qrDataUrl ? (
                      <img
                        src={qrDataUrl}
                        alt="رمز الاستجابة السريعة للتحقق من بطاقة الطالب"
                        className="w-44 h-44 object-contain"
                      />
                    ) : (
                      <div className="w-44 h-44 flex items-center justify-center text-xs text-[#526158]">
                        جارٍ توليد الرمز...
                      </div>
                    )}
                  </div>
                  <p className="text-[11px] font-bold text-center text-[#0D4A2E] dark:text-[#FDE047]">
                    امسح رمز QR للتحقق الرسمي الفوري
                  </p>
                </div>

                <div className="md:col-span-7 space-y-3.5">
                  <div className="flex items-center gap-3 pb-2.5 border-b border-emerald-950/10 dark:border-white/10">
                    <StudentCharacterAvatar
                      character={card.avatarCharacter}
                      fullName={card.fullName}
                      size="sm"
                    />
                    <div className="min-w-0">
                      <p className="font-display font-extrabold text-base text-[#0D4A2E] dark:text-[#ECF5EF] truncate">
                        {card.fullName}
                      </p>
                      <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">
                        بطاقة تحقق إلكترونية محمية برمز فريد
                      </p>
                    </div>
                  </div>

                  <dl className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 text-xs">
                    <div className="rounded-xl ugem-glass-surface border border-amber-400/35 px-3 py-2">
                      <dt className="text-[#854D0E] dark:text-[#FDE047] font-semibold">
                        الرقم الجامعي
                      </dt>
                      <dd className="font-bold font-mono-num text-sm mt-0.5 text-[#0F2118] dark:text-[#ECF5EF]">
                        {card.universityId}
                      </dd>
                    </div>
                    <div className="rounded-xl ugem-glass-surface border border-emerald-500/30 px-3 py-2">
                      <dt className="text-[#0D4A2E] dark:text-[#34D399] font-semibold">
                        حالة العضوية
                      </dt>
                      <dd
                        className={`font-bold mt-0.5 ${
                          membershipOk
                            ? 'text-[#15803D] dark:text-[#34D399]'
                            : 'text-[#DC2626] dark:text-[#F87171]'
                        }`}
                      >
                        {card.isRevoked
                          ? 'ملغاة'
                          : card.isActive
                          ? 'نشطة ومعتمدة'
                          : 'معطّلة'}
                      </dd>
                    </div>
                    <div className="rounded-xl ugem-glass-surface border border-emerald-500/30 px-3 py-2">
                      <dt className="text-[#0D4A2E] dark:text-[#34D399] font-semibold">
                        الكلية
                      </dt>
                      <dd className="font-semibold mt-0.5 text-[#0F2118] dark:text-[#ECF5EF]">
                        {card.faculty || FIXED_STUDENT_FACULTY}
                      </dd>
                    </div>
                    <div className="rounded-xl ugem-glass-surface border border-amber-400/35 px-3 py-2">
                      <dt className="text-[#854D0E] dark:text-[#FDE047] font-semibold">
                        التخصص
                      </dt>
                      <dd className="font-semibold mt-0.5 text-[#0F2118] dark:text-[#ECF5EF]">
                        {card.major}
                      </dd>
                    </div>
                  </dl>

                  <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed">
                    ملاحظة أمنية: يوجّه رمز الاستجابة السريعة إلى صفحة التحقق الرسمية لـ{' '}
                    {UGEM_BRAND.fullNameAr} {UGEM_BRAND.shortName} ولا يكشف رقم الهاتف الشخصي.
                  </p>
                </div>
              </div>

              {/* Back Footer */}
              <div className="px-6 py-2.5 bg-[#FEF9C3]/70 dark:bg-[#191A0D] border-t border-[#EAB308]/30 dark:border-[#C9971C]/25 flex flex-wrap items-center justify-between gap-2 text-[11px]">
                <span className="font-semibold text-[#0D4A2E] dark:text-[#34D399]">
                  {UGEM_BRAND.fullNameAr} {UGEM_BRAND.shortName}
                </span>
                <span className="font-mono-num text-[#6B571B] dark:text-[#D6C994]">
                  {card.verificationToken.slice(0, 16)}
                </span>
              </div>
            </article>
          )}
        </div>
      </div>

      {/* Print-Safe Flat Official Card (Shown ONLY on Print) */}
      <article className="hidden print:block w-full max-w-3xl mx-auto rounded-2xl border-2 border-[#EAB308] bg-[#FFFDF7] overflow-hidden text-[#0F2118]">
        <div className="bg-[#0D4A2E] text-white p-5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src={UGEM_BRAND.officialLogoPath}
              alt={UGEM_BRAND.fullNameAr}
              className="h-14 w-14 rounded-full bg-white p-1 object-contain"
            />
            <div>
              <p className="font-display font-bold text-lg">{UGEM_BRAND.fullNameAr}</p>
              <p className="text-xs text-[#FDE047]">بطاقة الطالب الرقمية المعتمدة</p>
            </div>
          </div>
          <span className="rounded-lg bg-white px-3 py-1 font-display font-extrabold text-sm text-[#DC2626] border border-[#FACC15]">
            {UGEM_BRAND.shortName}
          </span>
        </div>

        <div className="grid grid-cols-12 h-1.5">
          <div className="col-span-3 bg-[#DC2626]" />
          <div className="col-span-5 bg-[#FACC15]" />
          <div className="col-span-4 bg-[#15803D]" />
        </div>

        <div className="p-6 grid grid-cols-12 gap-4 items-center">
          <div className="col-span-3 flex flex-col items-center">
            <StudentCharacterAvatar
              character={card.avatarCharacter}
              fullName={card.fullName}
              size="lg"
              showRoleBadge={Boolean(card.avatarCharacter)}
            />
          </div>
          <div className="col-span-5 space-y-2 text-xs">
            <p className="font-display font-bold text-lg text-[#0D4A2E]">{card.fullName}</p>
            <p>
              <strong>الرقم الجامعي:</strong> {card.universityId}
            </p>
            <p>
              <strong>الكلية:</strong> {card.faculty || FIXED_STUDENT_FACULTY}
            </p>
            <p>
              <strong>التخصص:</strong> {card.major}
            </p>
            <p>
              <strong>المستوى:</strong> {card.academicLevel}
            </p>
            <p>
              <strong>الحالة:</strong>{' '}
              {card.isRevoked ? 'ملغاة' : card.isActive ? 'نشطة ومعتمدة' : 'معطّلة'}
            </p>
          </div>
          <div className="col-span-4 flex flex-col items-center">
            {qrDataUrl && (
              <img
                src={qrDataUrl}
                alt="QR"
                className="w-36 h-36 border border-[#EAB308] rounded-lg p-1.5 bg-white"
              />
            )}
            <span className="text-[10px] font-semibold mt-1">امسح الرمز للتحقق</span>
          </div>
        </div>
      </article>
    </div>
  );
}
