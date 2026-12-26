import { useEffect, useState } from 'react';
import { ImageOff } from 'lucide-react';

interface PaymentMethodLogoProps {
  logoUrl: string | null | undefined;
  nameAr: string;
  nameEn: string;
  code: string;
  size?: 'sm' | 'md' | 'lg';
  active?: boolean;
  epicSync?: boolean;
}

const SIZE_CLASSES: Record<'sm' | 'md' | 'lg', string> = {
  sm: 'h-11 w-14 px-2 py-1.5 rounded-xl',
  md: 'h-14 w-20 px-2.5 py-2 rounded-2xl',
  lg: 'h-16 w-24 px-3 py-2 rounded-2xl',
};

export function PaymentMethodLogo({
  logoUrl,
  nameAr,
  nameEn,
  code,
  size = 'md',
  active = false,
}: PaymentMethodLogoProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [logoUrl]);

  const isBinance = code === 'binance';

  return (
    <div
      className={`relative shrink-0 overflow-hidden flex items-center justify-center border ${SIZE_CLASSES[size]} ${
        isBinance
          ? 'bg-[#0F1714] border-amber-500/40'
          : 'bg-white border-[#D8E2DC] dark:border-white/20'
      } ${active ? 'ring-2 ring-[#C9971C]' : ''}`}
    >
      {logoUrl && !imgFailed ? (
        <img
          src={logoUrl}
          alt={`شعار ${nameAr} الرسمي`}
          loading="lazy"
          decoding="async"
          onError={() => setImgFailed(true)}
          className="max-h-full max-w-full object-contain select-none"
        />
      ) : (
        <div className="flex flex-col items-center justify-center text-center leading-tight">
          <ImageOff className="h-3.5 w-3.5 text-[#42594D] mb-0.5" />
          <span className="text-[9px] font-bold text-[#42594D] truncate max-w-[64px]">
            {nameEn || nameAr}
          </span>
        </div>
      )}
    </div>
  );
}
