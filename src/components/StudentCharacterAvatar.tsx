import { useEffect, useState } from 'react';
import { CheckCircle2, GraduationCap, Loader2, Sparkles } from 'lucide-react';
import type { StudentAvatarCharacter } from '../types';
import { STUDENT_AVATAR_ASSETS, UGEM_BRAND } from '../utils/constants';

export type StudentAvatarSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl' | 'card';

interface StudentCharacterAvatarProps {
  character?: StudentAvatarCharacter | null;
  fullName?: string;
  size?: StudentAvatarSize;
  showRoleBadge?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<StudentAvatarSize, string> = {
  xs: 'h-8 w-8 p-[1.5px]',
  sm: 'h-12 w-12 p-[2px]',
  md: 'h-16 w-16 p-[2.5px]',
  lg: 'h-24 w-24 p-[3px]',
  xl: 'h-28 w-28 sm:h-32 sm:w-32 p-[3.5px]',
  card: 'h-28 w-28 sm:h-36 sm:w-36 p-[4px]',
};

export function StudentCharacterAvatar({
  character,
  fullName,
  size = 'md',
  showRoleBadge = false,
  className = '',
}: StudentCharacterAvatarProps) {
  const [imgError, setImgError] = useState(false);

  useEffect(() => {
    setImgError(false);
  }, [character]);

  const avatarSrc =
    character === 'male'
      ? STUDENT_AVATAR_ASSETS.male
      : character === 'female'
      ? STUDENT_AVATAR_ASSETS.female
      : null;

  const altText =
    character === 'male'
      ? `صورة الطالب ${fullName || ''}`.trim()
      : character === 'female'
      ? `صورة الطالبة ${fullName || ''}`.trim()
      : `شعار ${UGEM_BRAND.fullNameAr}`;

  return (
    <div className={`relative inline-flex flex-col items-center shrink-0 ${className}`}>
      <div
        className={`relative rounded-full bg-gradient-to-br from-[#FACC15] via-[#10B981] to-[#0D4A2E] shadow-[0_12px_28px_-8px_rgba(16,185,129,0.5)] ${SIZE_CLASSES[size]}`}
      >
        <div className="relative h-full w-full rounded-full overflow-hidden bg-gradient-to-b from-[#ECFDF5] to-[#D1FAE5] dark:from-[#12291E] dark:to-[#0A1912] ring-1 ring-white/70 dark:ring-emerald-400/30 flex items-center justify-center">
          {avatarSrc && !imgError ? (
            <img
              src={avatarSrc}
              alt={altText}
              referrerPolicy="no-referrer"
              onError={() => setImgError(true)}
              className="h-full w-full object-cover object-top scale-[1.06] select-none"
            />
          ) : (
            <div className="h-full w-full flex flex-col items-center justify-center p-2 text-[#0D4A2E] dark:text-[#34D399]">
              {size === 'xs' ? (
                <GraduationCap className="h-4 w-4" />
              ) : (
                <img
                  src={UGEM_BRAND.officialLogoPath}
                  alt={UGEM_BRAND.fullNameAr}
                  referrerPolicy="no-referrer"
                  className="h-4/5 w-4/5 object-contain rounded-full opacity-90"
                />
              )}
            </div>
          )}
        </div>
      </div>

      {showRoleBadge && character && (
        <span className="-mt-2.5 relative z-10 inline-flex items-center gap-1 rounded-full bg-gradient-to-l from-[#0D4A2E] to-[#15803D] border border-[#FACC15]/80 px-2.5 py-0.5 text-[10px] font-bold text-[#FEF08A] shadow-sm whitespace-nowrap">
          <Sparkles className="h-2.5 w-2.5 text-[#FACC15]" />
          <span>{character === 'female' ? 'طالبة U.G.E.M' : 'طالب U.G.E.M'}</span>
        </span>
      )}
    </div>
  );
}

interface StudentCharacterSelectorProps {
  value?: StudentAvatarCharacter | null;
  onSelect: (choice: StudentAvatarCharacter) => void | Promise<void>;
  saving?: boolean;
  compact?: boolean;
  title?: string;
  subtitle?: string;
  optionalNotice?: string;
}

const CHARACTER_OPTIONS: Array<{
  id: StudentAvatarCharacter;
  label: string;
  description: string;
}> = [
  {
    id: 'male',
    label: 'طالب (ذكر)',
    description: 'الشخصية الرسمية للطالب بالزي الأكاديمي ووشاح U.G.E.M',
  },
  {
    id: 'female',
    label: 'طالبة (أنثى)',
    description: 'الشخصية الرسمية للطالبة بالحجاب الأبيض ووشاح U.G.E.M',
  },
];

export function StudentCharacterSelector({
  value,
  onSelect,
  saving = false,
  compact = false,
  title = 'اختر شخصية البطاقة والملف الشخصي',
  subtitle = 'تُحفظ الشخصية المختارة في حسابك وتظهر في البطاقة الرقمية وصفحة التحقق والنسخة القابلة للتصدير.',
  optionalNotice,
}: StudentCharacterSelectorProps) {
  return (
    <div className="space-y-3" role="radiogroup" aria-label={title}>
      <div className="space-y-0.5">
        <p className="font-display font-bold text-sm text-[#0F2118] dark:text-[#ECF5EF]">
          {title}
        </p>
        {subtitle && (
          <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
        {CHARACTER_OPTIONS.map((option) => {
          const isSelected = value === option.id;
          return (
            <button
              key={option.id}
              type="button"
              role="radio"
              aria-checked={isSelected}
              disabled={saving}
              onClick={() => void onSelect(option.id)}
              className={`group relative rounded-2xl text-right transition-all duration-200 cursor-pointer flex items-center gap-3.5 ${
                compact ? 'p-3' : 'p-4'
              } ${
                isSelected
                  ? 'border-2 border-[#EAB308] bg-gradient-to-l from-emerald-500/18 via-emerald-400/10 to-amber-400/15 shadow-[0_14px_30px_-12px_rgba(16,185,129,0.45)]'
                  : 'ugem-glass-surface border border-emerald-950/12 dark:border-white/15 hover:border-emerald-500/50 hover:bg-emerald-500/5'
              } disabled:opacity-65`}
            >
              <StudentCharacterAvatar
                character={option.id}
                size={compact ? 'md' : 'lg'}
                className=""
              />

              <div className="min-w-0 flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="font-display font-extrabold text-sm sm:text-base text-[#0D4A2E] dark:text-[#ECF5EF]">
                    {option.label}
                  </span>
                  {saving && isSelected ? (
                    <Loader2 className="h-4 w-4 animate-spin text-[#0D4A2E] dark:text-[#34D399] shrink-0" />
                  ) : isSelected ? (
                    <span className="inline-flex items-center gap-1 rounded-full bg-[#0D4A2E] text-[#FDE047] px-2 py-0.5 text-[10px] font-bold shrink-0">
                      <CheckCircle2 className="h-3 w-3" />
                      <span>مختارة</span>
                    </span>
                  ) : null}
                </div>

                {!compact && (
                  <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] leading-relaxed">
                    {option.description}
                  </p>
                )}
              </div>
            </button>
          );
        })}
      </div>

      {optionalNotice && (
        <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4]">{optionalNotice}</p>
      )}
    </div>
  );
}
