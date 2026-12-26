import React from 'react';
import {
  Activity,
  ArrowLeftRight,
  BarChart3,
  Bell,
  Calendar,
  CalendarCheck,
  CheckCircle2,
  ClipboardCheck,
  DatabaseBackup,
  FileText,
  GraduationCap,
  HelpCircle,
  History,
  IdCard,
  Info,
  KeyRound,
  LayoutDashboard,
  Lock,
  Mail,
  Megaphone,
  PlayCircle,
  QrCode,
  Search,
  Settings,
  Shield,
  ShieldCheck,
  Smartphone,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';

export type GlassIconTone = 'emerald' | 'gold' | 'teal' | 'sky' | 'crimson' | 'violet' | 'neutral';

export type GlassIconSize = 'xs' | 'sm' | 'md' | 'lg' | 'xl';

export type UGEMSectionKey =
  | 'dashboard'
  | 'students'
  | 'duties'
  | 'calendar'
  | 'attendance'
  | 'excuses'
  | 'swaps'
  | 'notifications'
  | 'announcements'
  | 'messages'
  | 'reports'
  | 'search'
  | 'audit'
  | 'admins'
  | 'security'
  | 'backup'
  | 'settings'
  | 'card'
  | 'qr'
  | 'guide'
  | 'install'
  | 'about'
  | 'auth'
  | 'register'
  | 'activity'
  | 'check';

const TONE_MAP: Record<
  GlassIconTone,
  {
    bg: string;
    border: string;
    icon: string;
  }
> = {
  emerald: {
    bg: 'bg-[#0D4A2E]/8 dark:bg-[#10B981]/14',
    border: 'border-[#0D4A2E]/18 dark:border-[#34D399]/25',
    icon: 'text-[#0D4A2E] dark:text-[#34D399]',
  },
  gold: {
    bg: 'bg-[#EAB308]/12 dark:bg-[#FACC15]/14',
    border: 'border-[#C9971C]/28 dark:border-[#FACC15]/28',
    icon: 'text-[#8A6104] dark:text-[#FACC15]',
  },
  teal: {
    bg: 'bg-teal-700/8 dark:bg-teal-400/14',
    border: 'border-teal-700/18 dark:border-teal-400/25',
    icon: 'text-teal-800 dark:text-teal-300',
  },
  sky: {
    bg: 'bg-sky-700/8 dark:bg-sky-400/14',
    border: 'border-sky-700/18 dark:border-sky-400/25',
    icon: 'text-sky-800 dark:text-sky-300',
  },
  crimson: {
    bg: 'bg-rose-700/8 dark:bg-rose-500/14',
    border: 'border-rose-700/20 dark:border-rose-400/25',
    icon: 'text-[#B91C1C] dark:text-[#FCA5A5]',
  },
  violet: {
    bg: 'bg-violet-700/8 dark:bg-violet-400/14',
    border: 'border-violet-700/18 dark:border-violet-400/25',
    icon: 'text-violet-800 dark:text-violet-300',
  },
  neutral: {
    bg: 'bg-[#0F2118]/6 dark:bg-white/8',
    border: 'border-[#0F2118]/12 dark:border-white/14',
    icon: 'text-[#142019] dark:text-[#ECF5EF]',
  },
};

const SIZE_MAP: Record<GlassIconSize, { box: string; icon: string; radius: string }> = {
  xs: { box: 'h-7 w-7', icon: 'h-3.5 w-3.5', radius: 'rounded-lg' },
  sm: { box: 'h-9 w-9', icon: 'h-4 w-4', radius: 'rounded-xl' },
  md: { box: 'h-11 w-11', icon: 'h-5 w-5', radius: 'rounded-xl' },
  lg: { box: 'h-14 w-14', icon: 'h-6 w-6', radius: 'rounded-2xl' },
  xl: { box: 'h-16 w-16', icon: 'h-7 w-7', radius: 'rounded-2xl' },
};

interface GlassIcon3DProps {
  icon: React.ComponentType<{ className?: string }>;
  tone?: GlassIconTone;
  size?: GlassIconSize;
  floating?: boolean;
  interactive?: boolean;
  className?: string;
}

export function GlassIcon3D({
  icon: Icon,
  tone = 'emerald',
  size = 'md',
  className = '',
}: GlassIcon3DProps) {
  const palette = TONE_MAP[tone];
  const dims = SIZE_MAP[size];

  return (
    <span
      className={`inline-flex items-center justify-center shrink-0 border ${palette.bg} ${palette.border} ${dims.box} ${dims.radius} ${className}`}
    >
      <Icon className={`${dims.icon} ${palette.icon}`} />
    </span>
  );
}

const SECTION_ICON_CONFIG: Record<
  UGEMSectionKey,
  { icon: React.ComponentType<{ className?: string }>; tone: GlassIconTone }
> = {
  dashboard: { icon: LayoutDashboard, tone: 'emerald' },
  students: { icon: Users, tone: 'emerald' },
  duties: { icon: ClipboardCheck, tone: 'teal' },
  calendar: { icon: Calendar, tone: 'sky' },
  attendance: { icon: UserCheck, tone: 'emerald' },
  excuses: { icon: FileText, tone: 'gold' },
  swaps: { icon: ArrowLeftRight, tone: 'violet' },
  notifications: { icon: Bell, tone: 'gold' },
  announcements: { icon: Megaphone, tone: 'gold' },
  messages: { icon: Mail, tone: 'sky' },
  reports: { icon: BarChart3, tone: 'emerald' },
  search: { icon: Search, tone: 'teal' },
  audit: { icon: History, tone: 'neutral' },
  admins: { icon: Shield, tone: 'gold' },
  security: { icon: KeyRound, tone: 'gold' },
  backup: { icon: DatabaseBackup, tone: 'emerald' },
  settings: { icon: Settings, tone: 'neutral' },
  card: { icon: IdCard, tone: 'emerald' },
  qr: { icon: QrCode, tone: 'emerald' },
  guide: { icon: PlayCircle, tone: 'gold' },
  install: { icon: Smartphone, tone: 'teal' },
  about: { icon: Info, tone: 'emerald' },
  auth: { icon: ShieldCheck, tone: 'emerald' },
  register: { icon: UserPlus, tone: 'emerald' },
  activity: { icon: Activity, tone: 'teal' },
  check: { icon: CheckCircle2, tone: 'emerald' },
};

export function SectionGlassIcon({
  section,
  size = 'md',
  className = '',
}: {
  section: UGEMSectionKey;
  size?: GlassIconSize;
  floating?: boolean;
  className?: string;
}) {
  const cfg = SECTION_ICON_CONFIG[section] || { icon: GraduationCap, tone: 'emerald' };
  return (
    <GlassIcon3D
      icon={cfg.icon}
      tone={cfg.tone}
      size={size}
      className={className}
    />
  );
}

export function getHeroSectionIcons() {
  return { HelpCircle, Lock, CalendarCheck };
}
