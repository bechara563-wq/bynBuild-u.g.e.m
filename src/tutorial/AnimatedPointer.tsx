interface AnimatedPointerProps {
  /** Target position in percentage relative to the stage (0-100) */
  xPercent: number;
  yPercent: number;
  clicking?: boolean;
  label?: string;
  variant?: 'cursor' | 'arrow';
}

export function AnimatedPointer({
  xPercent,
  yPercent,
  clicking = false,
  label,
  variant = 'cursor',
}: AnimatedPointerProps) {
  return (
    <div
      aria-hidden="true"
      style={{
        left: `${xPercent}%`,
        top: `${yPercent}%`,
      }}
      className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-1/2"
    >
      {/* Static focus ring when pointing at an action */}
      {clicking && (
        <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-9 w-9 rounded-full border-2 border-[#EAB308] bg-[#FACC15]/20" />
      )}

      {variant === 'arrow' ? (
        <div className="flex flex-col items-center">
          {label && (
            <span className="mb-1.5 whitespace-nowrap rounded-lg bg-[#0D4A2E] px-2.5 py-1 text-[11px] font-bold text-[#FEF08A] border border-[#EAB308]/70">
              {label}
            </span>
          )}
          <svg width="34" height="34" viewBox="0 0 34 34" fill="none">
            <circle cx="17" cy="17" r="15" fill="#FACC15" stroke="#0D4A2E" strokeWidth="2.5" />
            <path
              d="M17 10V23M17 23L12 18M17 23L22 18"
              stroke="#0D4A2E"
              strokeWidth="2.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </div>
      ) : (
        <div className="relative flex items-start gap-1.5">
          <svg width="30" height="32" viewBox="0 0 28 30" fill="none">
            <path
              d="M3 2L24 13.5L14.5 16.5L11.5 26L3 2Z"
              fill="#FACC15"
              stroke="#0D4A2E"
              strokeWidth="2.2"
              strokeLinejoin="round"
            />
          </svg>
          {label && (
            <span className="mt-4 whitespace-nowrap rounded-lg bg-[#0D4A2E] px-2 py-0.5 text-[10px] font-bold text-white border border-[#EAB308]/60">
              {label}
            </span>
          )}
        </div>
      )}
    </div>
  );
}
