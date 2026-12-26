import { useState } from 'react';
import { ShieldCheck } from 'lucide-react';
import { UGEM_BRAND } from '../utils/constants';

interface AnimatedLogoProps {
  size?: 'sm' | 'md' | 'lg' | 'xl';
  animated?: boolean;
  showHalo?: boolean;
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<AnimatedLogoProps['size']>, string> = {
  sm: 'h-10 w-10',
  md: 'h-14 w-14',
  lg: 'h-24 w-24',
  xl: 'h-32 w-32 sm:h-36 sm:w-36',
};

export function AnimatedLogo({
  size = 'md',
  showHalo = true,
  className = '',
}: AnimatedLogoProps) {
  const [imageError, setImageError] = useState(false);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 select-none ${SIZE_CLASSES[size]} ${className}`}
    >
      {showHalo && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute -inset-1 rounded-full border border-[#C9971C]/45 dark:border-[#E0B034]/40"
        />
      )}

      <div className="relative h-full w-full overflow-hidden rounded-full bg-white p-1 border border-[#D8E2DC] dark:border-[#21372C] flex items-center justify-center">
        {!imageError ? (
          <img
            src={UGEM_BRAND.officialLogoPath}
            alt={`شعار ${UGEM_BRAND.fullNameAr}`}
            referrerPolicy="no-referrer"
            onError={() => {
              console.error(
                `[U.G.E.M Logo] تعذر تحميل الشعار الرسمي من المسار: ${UGEM_BRAND.officialLogoPath}`
              );
              setImageError(true);
            }}
            className="h-full w-full rounded-full object-contain"
          />
        ) : (
          <div className="flex flex-col items-center justify-center text-[#0D4A2E] dark:text-[#34D399] p-2 text-center">
            <ShieldCheck className="h-6 w-6" />
            <span className="text-[10px] font-bold mt-0.5">U.G.E.M</span>
          </div>
        )}
      </div>
    </div>
  );
}
