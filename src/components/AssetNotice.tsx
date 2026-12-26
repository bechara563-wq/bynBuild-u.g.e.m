import { useState } from 'react';
import { AlertTriangle, ChevronDown, ChevronUp } from 'lucide-react';
import { useMediaAssetCheck } from '../hooks/useMediaAssetCheck';
import { GlassCard } from './glass/GlassPrimitives';

export function AssetNotice() {
  const { missingAssets, loading } = useMediaAssetCheck();
  const [expanded, setExpanded] = useState(false);

  if (loading || missingAssets.length === 0) {
    return null;
  }

  return (
    <GlassCard
      role="status"
      tone="gold"
      padding="sm"
      className="text-sm text-[#6B4E08] dark:text-[#F4DE9A]"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <AlertTriangle className="h-4 w-4 shrink-0 text-[#C9971C] dark:text-[#FACC15]" />
          <p className="font-semibold">
            تنبيه فحص الملفات: تعذر تحميل {missingAssets.length} من الصور الرسمية المعتمدة.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setExpanded((prev) => !prev)}
          className="inline-flex items-center gap-1.5 text-xs font-bold underline-offset-4 hover:underline whitespace-nowrap shrink-0 cursor-pointer"
        >
          <span>{expanded ? 'إخفاء التفاصيل' : 'عرض التفاصيل'}</span>
          {expanded ? <ChevronUp className="h-3.5 w-3.5" /> : <ChevronDown className="h-3.5 w-3.5" />}
        </button>
      </div>

      {expanded && (
        <ul className="mt-3 pt-3 border-t border-amber-500/20 space-y-1.5 text-xs">
          {missingAssets.map((asset) => (
            <li key={asset.path} className="flex flex-wrap items-center justify-between gap-2">
              <span>{asset.label}</span>
              <span className="font-mono-num text-[#7A5E10] dark:text-[#FACC15]" dir="ltr">
                {asset.path}
              </span>
            </li>
          ))}
        </ul>
      )}
    </GlassCard>
  );
}
