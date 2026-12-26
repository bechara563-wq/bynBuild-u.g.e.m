import React, { useState } from 'react';

/* ----------------------------------------------------------------
   GlassCard: Static Frosted Glass Container
   ---------------------------------------------------------------- */
interface GlassCardProps extends React.HTMLAttributes<HTMLDivElement> {
  children: React.ReactNode;
  interactive?: boolean;
  tone?: 'default' | 'emerald' | 'gold' | 'crimson';
  padding?: 'none' | 'sm' | 'md' | 'lg';
}

const CARD_TONE_RING: Record<NonNullable<GlassCardProps['tone']>, string> = {
  default: '',
  emerald: 'border-emerald-700/20 dark:border-emerald-400/25',
  gold: 'border-amber-600/25 dark:border-amber-400/28',
  crimson: 'border-rose-600/25 dark:border-rose-400/28',
};

const CARD_PADDING: Record<NonNullable<GlassCardProps['padding']>, string> = {
  none: '',
  sm: 'p-4',
  md: 'p-5 sm:p-6',
  lg: 'p-6 sm:p-8',
};

export function GlassCard({
  children,
  interactive = false,
  tone = 'default',
  padding = 'md',
  className = '',
  ...rest
}: GlassCardProps) {
  return (
    <div
      className={`relative rounded-2xl ${
        interactive ? 'ugem-glass-panel-interactive' : 'ugem-glass-panel'
      } ${CARD_TONE_RING[tone]} ${CARD_PADDING[padding]} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}

/* ----------------------------------------------------------------
   AnimatedCounter: Instant Tabular Number Display (No Animation)
   ---------------------------------------------------------------- */
export function AnimatedCounter({
  value,
  className = '',
  suffix = '',
}: {
  value: number;
  durationMs?: number;
  className?: string;
  suffix?: string;
}) {
  const safeValue = Number.isFinite(value) ? value : 0;
  return (
    <span className={`font-mono-num tabular-nums ${className}`}>
      {safeValue.toLocaleString('en-US')}
      {suffix}
    </span>
  );
}

/* ----------------------------------------------------------------
   CircularProgressRing: Static Frosted SVG Radial Progress Indicator
   ---------------------------------------------------------------- */
export function CircularProgressRing({
  value,
  max = 100,
  size = 86,
  strokeWidth = 7,
  tone = 'emerald',
  label,
  sublabel,
}: {
  value: number;
  max?: number;
  size?: number;
  strokeWidth?: number;
  tone?: 'emerald' | 'gold' | 'crimson';
  label: string;
  sublabel?: string;
}) {
  const safeMax = max > 0 ? max : 1;
  const pct = Math.max(0, Math.min(100, Math.round((value / safeMax) * 100)));
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (pct / 100) * circumference;

  const strokeColor =
    tone === 'gold'
      ? '#C9971C'
      : tone === 'crimson'
      ? '#DC2626'
      : '#0D4A2E';

  return (
    <div className="flex flex-col items-center text-center gap-2">
      <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-emerald-950/10 dark:text-white/10"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={strokeColor}
            strokeWidth={strokeWidth}
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="font-mono-num font-bold text-sm text-[#0F2118] dark:text-[#ECF5EF]">
            {pct}%
          </span>
        </div>
      </div>
      <div>
        <p className="text-xs font-bold text-[#0F2118] dark:text-[#ECF5EF]">{label}</p>
        {sublabel && (
          <p className="text-[11px] font-mono-num text-[#42594D] dark:text-[#9EB6A8]">{sublabel}</p>
        )}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------
   GlassBarChart: Static Bar Visualization
   ---------------------------------------------------------------- */
export interface GlassBarDatum {
  label: string;
  value: number;
  secondaryValue?: number;
  tone?: 'emerald' | 'gold' | 'crimson';
}

export function GlassBarChart({
  items,
  height = 148,
}: {
  items: GlassBarDatum[];
  height?: number;
}) {
  const maxVal = Math.max(1, ...items.map((i) => Math.max(i.value, i.secondaryValue || 0)));

  return (
    <div className="w-full">
      <div
        className="flex items-end justify-between gap-2 sm:gap-3 pt-4 pb-2 px-1"
        style={{ height }}
      >
        {items.map((item, idx) => {
          const pct = Math.max(6, Math.round((item.value / maxVal) * 100));
          const barColor =
            item.tone === 'gold'
              ? 'bg-[#C9971C] dark:bg-[#EAB308]'
              : item.tone === 'crimson'
              ? 'bg-[#B91C1C] dark:bg-[#EF4444]'
              : 'bg-[#0D4A2E] dark:bg-[#10B981]';
          return (
            <div key={`${item.label}-${idx}`} className="flex-1 flex flex-col items-center gap-1.5 h-full justify-end min-w-0">
              <span className="text-[10px] font-mono-num font-bold text-[#0F2118] dark:text-[#ECF5EF]">
                {item.value}
              </span>
              <div className="w-full max-w-[34px] flex-1 flex items-end rounded-lg bg-emerald-950/6 dark:bg-white/6 overflow-hidden p-0.5">
                <div
                  style={{ height: `${pct}%` }}
                  className={`w-full rounded-md ${barColor}`}
                />
              </div>
            </div>
          );
        })}
      </div>
      <div className="flex items-center justify-between gap-2 sm:gap-3 border-t border-emerald-950/10 dark:border-white/10 pt-2 px-1">
        {items.map((item, idx) => (
          <span
            key={`${item.label}-lbl-${idx}`}
            className="flex-1 text-center text-[10px] font-mono-num text-[#42594D] dark:text-[#9EB6A8] truncate"
            title={item.label}
          >
            {item.label}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------
   GlassDonutChart: Static Frosted Segmented Donut
   ---------------------------------------------------------------- */
export interface GlassDonutSegment {
  id: string;
  label: string;
  value: number;
  color: string;
}

export function GlassDonutChart({
  segments,
  centerLabel,
  size = 152,
  strokeWidth = 18,
  emptyText = 'لا توجد بيانات مسجلة لعرض التوزيع.',
}: {
  segments: GlassDonutSegment[];
  centerLabel: string;
  size?: number;
  strokeWidth?: number;
  emptyText?: string;
}) {
  const [activeId, setActiveId] = useState<string | null>(null);

  const total = segments.reduce((sum, s) => sum + Math.max(0, s.value), 0);
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;

  const activeSegment = activeId ? segments.find((s) => s.id === activeId) : null;
  const centerNumber = activeSegment ? activeSegment.value : total;
  const centerCaption = activeSegment
    ? `${activeSegment.label} (${total > 0 ? Math.round((activeSegment.value / total) * 100) : 0}%)`
    : centerLabel;

  if (total === 0) {
    return (
      <div className="py-6 text-center text-xs text-[#42594D] dark:text-[#9EB6A8]">
        {emptyText}
      </div>
    );
  }

  let cumulativeLength = 0;

  return (
    <div className="flex flex-col sm:flex-row items-center gap-5">
      <div
        className="relative inline-flex items-center justify-center shrink-0"
        style={{ width: size, height: size }}
      >
        <svg width={size} height={size} className="-rotate-90" aria-hidden="true">
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke="currentColor"
            strokeWidth={strokeWidth}
            className="text-emerald-950/10 dark:text-white/10"
          />
          {segments
            .filter((seg) => seg.value > 0)
            .map((seg) => {
              const segLen = (seg.value / total) * circumference;
              const gap = segments.filter((s) => s.value > 0).length > 1 ? 3 : 0;
              const dashLength = Math.max(1, segLen - gap);
              const dashOffset = -cumulativeLength;
              cumulativeLength += segLen;
              const isHighlighted = !activeId || activeId === seg.id;

              return (
                <circle
                  key={seg.id}
                  cx={size / 2}
                  cy={size / 2}
                  r={radius}
                  fill="none"
                  stroke={seg.color}
                  strokeWidth={activeId === seg.id ? strokeWidth + 2 : strokeWidth}
                  strokeLinecap="round"
                  strokeDasharray={`${dashLength} ${circumference}`}
                  strokeDashoffset={dashOffset}
                  opacity={isHighlighted ? 1 : 0.4}
                  className="cursor-pointer"
                  onClick={() => setActiveId((prev) => (prev === seg.id ? null : seg.id))}
                />
              );
            })}
        </svg>

        <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-3 pointer-events-none">
          <span className="font-mono-num font-extrabold text-xl leading-none text-[#0F2118] dark:text-[#ECF5EF]">
            {centerNumber.toLocaleString('en-US')}
          </span>
          <span className="text-[11px] font-semibold text-[#42594D] dark:text-[#9EB6A8] mt-1 line-clamp-2">
            {centerCaption}
          </span>
        </div>
      </div>

      <div className="w-full flex-1 grid grid-cols-2 gap-2.5 text-xs">
        {segments.map((seg) => {
          const pct = total > 0 ? Math.round((seg.value / total) * 100) : 0;
          const isSelected = activeId === seg.id;
          return (
            <button
              key={seg.id}
              type="button"
              onClick={() => setActiveId((prev) => (prev === seg.id ? null : seg.id))}
              className={`rounded-xl ugem-glass-surface p-2.5 text-right cursor-pointer ${
                isSelected ? 'ring-1 ring-[#0D4A2E]/45 dark:ring-[#34D399]/50' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-flex items-center gap-1.5 font-semibold truncate">
                  <span
                    className="h-2.5 w-2.5 rounded-sm shrink-0"
                    style={{ backgroundColor: seg.color }}
                    aria-hidden="true"
                  />
                  <span className="truncate">{seg.label}</span>
                </span>
                <span className="font-mono-num font-bold text-[#0F2118] dark:text-[#ECF5EF] shrink-0">
                  {pct}%
                </span>
              </div>
              <p className="font-mono-num text-[11px] text-[#42594D] dark:text-[#9EB6A8] mt-1">
                {seg.value.toLocaleString('en-US')} سجل
              </p>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------
   GlassTrendChart: Static SVG Multi-Series Chart
   ---------------------------------------------------------------- */
export interface GlassTrendPoint {
  date: string;
  primary: number;
  secondary?: number;
  tertiary?: number;
}

export function GlassTrendChart({
  data,
  primaryLabel,
  secondaryLabel,
  tertiaryLabel,
  height = 176,
  emptyText = 'لا توجد بيانات زمنية كافية لعرض المنحنى.',
}: {
  data: GlassTrendPoint[];
  primaryLabel: string;
  secondaryLabel?: string;
  tertiaryLabel?: string;
  height?: number;
  emptyText?: string;
}) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);

  if (!data || data.length === 0) {
    return (
      <div className="py-8 text-center text-xs text-[#42594D] dark:text-[#9EB6A8]">
        {emptyText}
      </div>
    );
  }

  const width = 560;
  const padX = 22;
  const padTop = 18;
  const padBottom = 26;
  const plotW = width - padX * 2;
  const plotH = height - padTop - padBottom;

  const maxVal = Math.max(
    1,
    ...data.flatMap((d) => [d.primary, d.secondary ?? 0, d.tertiary ?? 0])
  );

  const getX = (idx: number) =>
    data.length === 1 ? padX + plotW / 2 : padX + (idx / (data.length - 1)) * plotW;
  const getY = (val: number) => padTop + plotH - (val / maxVal) * plotH;

  const buildPolyline = (values: number[]) =>
    values.map((v, i) => `${getX(i).toFixed(1)},${getY(v).toFixed(1)}`).join(' ');

  const buildArea = (values: number[]) => {
    const linePoints = values.map((v, i) => `${getX(i).toFixed(1)},${getY(v).toFixed(1)}`).join(' L ');
    const firstX = getX(0).toFixed(1);
    const lastX = getX(values.length - 1).toFixed(1);
    const baseY = (padTop + plotH).toFixed(1);
    return `M ${firstX},${baseY} L ${linePoints} L ${lastX},${baseY} Z`;
  };

  const primaryPoints = data.map((d) => d.primary);
  const hasSecondary = Boolean(secondaryLabel && data.some((d) => typeof d.secondary === 'number'));
  const secondaryPoints = data.map((d) => d.secondary ?? 0);
  const hasTertiary = Boolean(tertiaryLabel && data.some((d) => typeof d.tertiary === 'number'));
  const tertiaryPoints = data.map((d) => d.tertiary ?? 0);

  const activeIndex = selectedIndex !== null && data[selectedIndex] ? selectedIndex : data.length - 1;
  const activePoint = data[activeIndex];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <div className="flex flex-wrap items-center gap-3">
          <span className="inline-flex items-center gap-1.5 font-semibold">
            <span className="h-2.5 w-2.5 rounded-sm bg-[#10B981]" aria-hidden="true" />
            <span>{primaryLabel}</span>
          </span>
          {hasSecondary && secondaryLabel && (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#C9971C]" aria-hidden="true" />
              <span>{secondaryLabel}</span>
            </span>
          )}
          {hasTertiary && tertiaryLabel && (
            <span className="inline-flex items-center gap-1.5 font-semibold">
              <span className="h-2.5 w-2.5 rounded-sm bg-[#DC2626]" aria-hidden="true" />
              <span>{tertiaryLabel}</span>
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2 font-mono-num text-[11px] text-[#42594D] dark:text-[#9EB6A8]">
          <span className="font-bold text-[#0F2118] dark:text-[#ECF5EF]">{activePoint.date}</span>
          <span aria-hidden="true">·</span>
          <span className="text-[#0D4A2E] dark:text-[#34D399]">
            {primaryLabel}: {activePoint.primary}
          </span>
          {hasSecondary && secondaryLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#854D0E] dark:text-[#FACC15]">
                {secondaryLabel}: {activePoint.secondary ?? 0}
              </span>
            </>
          )}
          {hasTertiary && tertiaryLabel && (
            <>
              <span aria-hidden="true">·</span>
              <span className="text-[#B91C1C] dark:text-[#F87171]">
                {tertiaryLabel}: {activePoint.tertiary ?? 0}
              </span>
            </>
          )}
        </div>
      </div>

      <div className="w-full overflow-hidden rounded-xl ugem-glass-surface p-2">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-auto select-none"
          role="img"
          aria-label={primaryLabel}
        >
          {[0, 0.5, 1].map((ratio) => {
            const y = padTop + plotH * (1 - ratio);
            return (
              <g key={ratio}>
                <line
                  x1={padX}
                  y1={y}
                  x2={width - padX}
                  y2={y}
                  stroke="currentColor"
                  strokeDasharray="4 4"
                  className="text-emerald-950/12 dark:text-white/12"
                />
                <text
                  x={padX - 4}
                  y={y + 3}
                  textAnchor="end"
                  className="fill-[#42594D] dark:fill-[#9EB6A8] text-[9px] font-mono-num"
                >
                  {Math.round(maxVal * ratio)}
                </text>
              </g>
            );
          })}

          {hasSecondary && (
            <path d={buildArea(secondaryPoints)} fill="#EAB308" fillOpacity="0.10" />
          )}
          <path d={buildArea(primaryPoints)} fill="#10B981" fillOpacity="0.14" />

          {hasSecondary && (
            <polyline
              fill="none"
              stroke="#C9971C"
              strokeWidth="2.2"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={buildPolyline(secondaryPoints)}
            />
          )}

          {hasTertiary && (
            <polyline
              fill="none"
              stroke="#DC2626"
              strokeWidth="2"
              strokeDasharray="5 3"
              strokeLinecap="round"
              strokeLinejoin="round"
              points={buildPolyline(tertiaryPoints)}
            />
          )}

          <polyline
            fill="none"
            stroke="#0D4A2E"
            strokeWidth="2.6"
            strokeLinecap="round"
            strokeLinejoin="round"
            points={buildPolyline(primaryPoints)}
          />

          {data.map((pt, idx) => {
            const cx = getX(idx);
            const cy = getY(pt.primary);
            const isActive = activeIndex === idx;
            return (
              <g key={pt.date}>
                <circle
                  cx={cx}
                  cy={cy}
                  r={isActive ? 5 : 3.5}
                  fill={isActive ? '#C9971C' : '#0D4A2E'}
                  stroke="#FFFFFF"
                  strokeWidth="1.5"
                  className="cursor-pointer"
                  onClick={() => setSelectedIndex(idx)}
                />
                {hasSecondary && typeof pt.secondary === 'number' && (
                  <circle
                    cx={cx}
                    cy={getY(pt.secondary)}
                    r={isActive ? 4.5 : 3}
                    fill="#C9971C"
                    stroke="#FFFFFF"
                    strokeWidth="1.2"
                    className="cursor-pointer"
                    onClick={() => setSelectedIndex(idx)}
                  />
                )}
                <text
                  x={cx}
                  y={height - 6}
                  textAnchor="middle"
                  className="fill-[#42594D] dark:fill-[#9EB6A8] text-[10px] font-mono-num"
                >
                  {pt.date.slice(5)}
                </text>
                <rect
                  x={cx - 16}
                  y={padTop}
                  width={32}
                  height={plotH + padBottom}
                  fill="transparent"
                  className="cursor-pointer"
                  onClick={() => setSelectedIndex(idx)}
                />
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}

/* ----------------------------------------------------------------
   GlassSkeleton & DashboardGlassSkeleton: Static Loading Placeholders
   ---------------------------------------------------------------- */
export function GlassSkeleton({ className = 'h-24 w-full rounded-2xl' }: { className?: string }) {
  return <div className={`ugem-glass-skeleton ${className}`} aria-hidden="true" />;
}

export function DashboardGlassSkeleton({ count = 4 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4" aria-label="جارٍ التحميل">
      {Array.from({ length: count }).map((_, idx) => (
        <GlassSkeleton key={idx} className="h-32 rounded-2xl" />
      ))}
    </div>
  );
}

/* ----------------------------------------------------------------
   GlassPageTransition: Zero-Motion Static Route Container
   ---------------------------------------------------------------- */
export function GlassPageTransition({
  children,
  className = '',
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={className}>{children}</div>;
}

/* ----------------------------------------------------------------
   GlassAmbientBackdrop: Removed heavy blur orbs for max speed & clarity
   ---------------------------------------------------------------- */
export function GlassAmbientBackdrop() {
  return null;
}
