import type { DashboardStatItem } from '../types';
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  ClipboardCheck,
  Clock,
  FileText,
  ArrowLeftRight,
  Shield,
  UserCheck,
  UserX,
  Users,
} from 'lucide-react';
import { GlassIcon3D, type GlassIconTone } from './glass/GlassIcon3D';
import { AnimatedCounter, GlassCard } from './glass/GlassPrimitives';

interface StatCardProps {
  item: DashboardStatItem;
}

const TONE_ACCENT: Record<DashboardStatItem['tone'], string> = {
  green: 'text-[#0D4A2E] dark:text-[#34D399]',
  gold: 'text-[#9A6704] dark:text-[#FACC15]',
  neutral: 'text-[#0F2118] dark:text-[#ECF5EF]',
  crimson: 'text-[#B91C1C] dark:text-[#FCA5A5]',
};

const TONE_TO_GLASS: Record<DashboardStatItem['tone'], GlassIconTone> = {
  green: 'emerald',
  gold: 'gold',
  neutral: 'teal',
  crimson: 'crimson',
};

const TONE_TO_CARD: Record<DashboardStatItem['tone'], 'emerald' | 'gold' | 'crimson' | 'default'> = {
  green: 'emerald',
  gold: 'gold',
  neutral: 'default',
  crimson: 'crimson',
};

function resolveStatIcon(id: string) {
  if (id.includes('student')) return Users;
  if (id.includes('admin')) return Shield;
  if (id.includes('present')) return UserCheck;
  if (id.includes('absent')) return UserX;
  if (id.includes('late')) return Clock;
  if (id.includes('confirm')) return CheckCircle2;
  if (id.includes('excuse')) return FileText;
  if (id.includes('swap')) return ArrowLeftRight;
  if (id.includes('notice')) return Bell;
  if (id.includes('today') || id.includes('upcoming')) return CalendarClock;
  return ClipboardCheck;
}

export function StatCard({ item }: StatCardProps) {
  const Icon = resolveStatIcon(item.id);
  const numericVal = typeof item.value === 'number' ? item.value : Number(item.value);
  const isNumeric = typeof item.value === 'number' || (typeof item.value === 'string' && /^\d+$/.test(item.value));

  return (
    <GlassCard
      interactive
      tone={TONE_TO_CARD[item.tone]}
      padding="sm"
      className="flex flex-col justify-between gap-3 overflow-hidden"
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 space-y-1">
          <span className="block text-xs sm:text-sm font-semibold text-[#4B6255] dark:text-[#9AB3A4] truncate">
            {item.label}
          </span>
          <div className={`text-2xl sm:text-3xl font-extrabold font-mono-num ${TONE_ACCENT[item.tone]}`}>
            {isNumeric && Number.isFinite(numericVal) ? (
              <AnimatedCounter value={numericVal} />
            ) : (
              item.value
            )}
          </div>
        </div>

        <GlassIcon3D
          icon={Icon}
          tone={TONE_TO_GLASS[item.tone]}
          size="md"
          floating
        />
      </div>

      <p className="text-[11px] sm:text-xs text-[#4B6255] dark:text-[#9AB3A4] border-t border-emerald-950/10 dark:border-white/10 pt-2.5 truncate">
        {item.subtitle}
      </p>
    </GlassCard>
  );
}
