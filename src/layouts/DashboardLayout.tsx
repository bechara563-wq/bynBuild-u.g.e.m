import React, { useCallback, useEffect, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  ArrowLeftRight,
  BarChart3,
  Bell,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ClipboardCheck,
  Code2,
  DatabaseBackup,
  FileEdit,
  FileText,
  History,
  Home,
  IdCard,
  Info,
  KeyRound,
  LayoutDashboard,
  LogOut,
  Mail,
  Megaphone,
  Menu,
  PlayCircle,
  Search,
  Settings,
  Shield,
  Smartphone,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { resolveSitePageIcon } from '../components/InstitutionalPageView';
import { StudentCharacterAvatar } from '../components/StudentCharacterAvatar';
import { ThemeToggle } from '../components/ThemeToggle';
import { GlassIcon3D, type GlassIconTone } from '../components/glass/GlassIcon3D';
import { GlassAmbientBackdrop, GlassPageTransition } from '../components/glass/GlassPrimitives';
import { useAuth } from '../contexts/AuthContext';
import { useSitePages } from '../hooks/useSitePages';
import { adminAuthFetch } from '../lib/firebase';
import { UGEM_BRAND } from '../utils/constants';

interface DashboardLayoutProps {
  role: 'admin' | 'student';
  pageTitle: string;
  children: React.ReactNode;
}

interface SidebarNavItem {
  to: string;
  label: string;
  shortLabel?: string;
  icon: React.ComponentType<{ className?: string }>;
  tone?: GlassIconTone;
  superAdminOnly?: boolean;
  requiredPerm?: string;
  requiredAnyPerms?: string[];
}

interface HeaderNotification {
  id: number;
  title: string;
  body: string;
  isRead: boolean;
  createdAt: string;
}

const ADMIN_NAV_ITEMS: SidebarNavItem[] = [
  { to: '/dashboard/admin', label: 'لوحة تحكم الرئيس', shortLabel: 'الرئيسية', icon: LayoutDashboard, tone: 'emerald' },
  { to: '/admin/students', label: 'إدارة الطلبة', shortLabel: 'الطلبة', icon: Users, tone: 'emerald', requiredPerm: 'manage_students' },
  { to: '/admin/duties', label: 'إدارة المداومات', shortLabel: 'المداومات', icon: ClipboardCheck, tone: 'teal' },
  { to: '/admin/calendar', label: 'التقويم التفاعلي', shortLabel: 'التقويم', icon: Calendar, tone: 'sky' },
  {
    to: '/admin/attendance',
    label: 'الحضور والغياب',
    shortLabel: 'الحضور',
    icon: UserCheck,
    tone: 'emerald',
    requiredAnyPerms: ['record_attendance', 'record_absence'],
  },
  { to: '/admin/excuses', label: 'طلبات الأعذار', icon: FileText, tone: 'gold', requiredPerm: 'review_excuses' },
  {
    to: '/admin/swaps',
    label: 'طلبات التبديل',
    icon: ArrowLeftRight,
    tone: 'violet',
    requiredPerm: 'review_swaps',
  },
  { to: '/admin/notifications', label: 'مركز الإشعارات', icon: Bell, tone: 'gold' },
  {
    to: '/admin/announcements',
    label: 'الإعلانات العامة',
    icon: Megaphone,
    tone: 'gold',
    requiredPerm: 'publish_announcements',
  },
  {
    to: '/admin/messages',
    label: 'الرسائل الداخلية',
    icon: Mail,
    tone: 'sky',
    requiredPerm: 'manage_messages',
  },
  {
    to: '/admin/reports',
    label: 'التقارير والإحصائيات',
    icon: BarChart3,
    tone: 'emerald',
    requiredPerm: 'view_reports',
  },
  { to: '/admin/search', label: 'البحث المتقدم', icon: Search, tone: 'teal' },
  {
    to: '/admin/audit-logs',
    label: 'سجل النشاطات',
    icon: History,
    tone: 'neutral',
    requiredPerm: 'view_reports',
  },
  { to: '/admin/admins', label: 'المسؤولون والصلاحيات', icon: Shield, tone: 'gold', superAdminOnly: true },
  { to: '/admin/security', label: 'إعدادات الأمان', icon: KeyRound, tone: 'gold', superAdminOnly: true },
  { to: '/admin/backup', label: 'النسخ الاحتياطي', icon: DatabaseBackup, tone: 'emerald', superAdminOnly: true },
  { to: '/admin/pages', label: 'إدارة الصفحات', icon: FileEdit, tone: 'gold', superAdminOnly: true },
  { to: '/admin/settings', label: 'إعدادات النظام', icon: Settings, tone: 'neutral', superAdminOnly: true },
];

const STUDENT_NAV_ITEMS: SidebarNavItem[] = [
  { to: '/dashboard/student', label: 'لوحة تحكم الطالب', shortLabel: 'لوحتي', icon: LayoutDashboard, tone: 'emerald' },
  { to: '/student/card', label: 'بطاقة الطالب الرقمية', shortLabel: 'البطاقة', icon: IdCard, tone: 'gold' },
  { to: '/student/calendar', label: 'التقويم التفاعلي', shortLabel: 'التقويم', icon: Calendar, tone: 'sky' },
  { to: '/student/excuses', label: 'تقديم اعتذار', icon: FileText, tone: 'gold' },
  { to: '/student/swaps', label: 'تبديل المداومة', icon: ArrowLeftRight, tone: 'violet' },
  { to: '/student/announcements', label: 'الإعلانات', icon: Megaphone, tone: 'gold' },
  { to: '/student/messages', label: 'الرسائل الداخلية', icon: Mail, tone: 'sky' },
  { to: '/student/notifications', label: 'مركز الإشعارات', shortLabel: 'الإشعارات', icon: Bell, tone: 'gold' },
  { to: '/student/guide', label: 'دليل الطالب', icon: PlayCircle, tone: 'gold' },
  { to: '/install', label: 'تثبيت التطبيق', icon: Smartphone, tone: 'teal' },
];

export function DashboardLayout({ role, pageTitle, children }: DashboardLayoutProps) {
  const navigate = useNavigate();
  const { adminProfile, studentProfile, studentToken, studentFetch, signOutAdmin, signOutStudent } =
    useAuth();
  const { navPages } = useSitePages();
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [aboutGroupOpen, setAboutGroupOpen] = useState(false);
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [recentNotifications, setRecentNotifications] = useState<HeaderNotification[]>([]);
  const [unreadCount, setUnreadCount] = useState(0);

  const notifInFlightRef = React.useRef(false);

  const loadHeaderNotifications = useCallback(async () => {
    if (notifInFlightRef.current) return;
    notifInFlightRef.current = true;
    try {
      if (role === 'admin' && adminProfile) {
        const res = await adminAuthFetch('/api/admin/notifications');
        if (res.ok) {
          const json = await res.json();
          setRecentNotifications((json.notifications || []).slice(0, 5));
          setUnreadCount(Number(json.unreadCount || 0));
        }
      } else if (role === 'student' && studentToken) {
        const res = await studentFetch('/api/student/notifications');
        if (res.ok) {
          const json = await res.json();
          setRecentNotifications((json.notifications || []).slice(0, 5));
          setUnreadCount(Number(json.unreadCount || 0));
        }
      }
    } catch {
      // Keep header clean if background notification fetch fails
    } finally {
      notifInFlightRef.current = false;
    }
  }, [role, adminProfile, studentToken, studentFetch]);

  useEffect(() => {
    void loadHeaderNotifications();
    const timer = window.setInterval(() => {
      if (document.hidden) return;
      void loadHeaderNotifications();
    }, 45000);
    const onFocus = () => {
      void loadHeaderNotifications();
    };
    const onNotificationsUpdated = () => {
      void loadHeaderNotifications();
    };
    window.addEventListener('focus', onFocus);
    window.addEventListener('ugem:notifications-updated', onNotificationsUpdated);
    return () => {
      window.clearInterval(timer);
      window.removeEventListener('focus', onFocus);
      window.removeEventListener('ugem:notifications-updated', onNotificationsUpdated);
    };
  }, [loadHeaderNotifications]);

  const handleMarkHeaderNotificationRead = async (id: number) => {
    const prevNotifications = recentNotifications;
    const prevUnread = unreadCount;
    const target = recentNotifications.find((item) => item.id === id);
    if (!target || target.isRead) return;

    setRecentNotifications((prev) =>
      prev.map((item) => (item.id === id ? { ...item, isRead: true } : item))
    );
    setUnreadCount((prev) => Math.max(0, prev - 1));

    try {
      const res =
        role === 'admin'
          ? await adminAuthFetch(`/api/admin/notifications/${id}/read`, { method: 'PATCH' })
          : await studentFetch(`/api/student/notifications/${id}/read`, { method: 'PATCH' });
      if (!res.ok) {
        setRecentNotifications(prevNotifications);
        setUnreadCount(prevUnread);
      } else {
        window.dispatchEvent(new CustomEvent('ugem:notifications-updated'));
      }
    } catch {
      setRecentNotifications(prevNotifications);
      setUnreadCount(prevUnread);
    }
  };

  const visibleAdminItems = ADMIN_NAV_ITEMS.filter((item) => {
    if (!adminProfile) return false;
    if (adminProfile.isSuperAdmin) return true;
    if (item.superAdminOnly) return false;
    if (item.requiredPerm && !adminProfile.permissions.includes(item.requiredPerm)) {
      return false;
    }
    if (
      item.requiredAnyPerms &&
      !item.requiredAnyPerms.some((perm) => adminProfile.permissions.includes(perm))
    ) {
      return false;
    }
    return true;
  });

  const navItems = role === 'admin' ? visibleAdminItems : STUDENT_NAV_ITEMS;
  const mobileBottomItems =
    role === 'admin'
      ? navItems.slice(0, 4)
      : [STUDENT_NAV_ITEMS[0], STUDENT_NAV_ITEMS[1], STUDENT_NAV_ITEMS[2], STUDENT_NAV_ITEMS[7]];

  const displayName =
    role === 'admin'
      ? adminProfile?.fullName || 'الإدارة'
      : studentProfile?.fullName || 'الطالب';
  const displaySub =
    role === 'admin'
      ? adminProfile?.email || ''
      : studentProfile?.universityId
      ? `الرقم الجامعي: ${studentProfile.universityId}`
      : '';
  const notificationsPagePath =
    role === 'admin' ? '/admin/notifications' : '/student/notifications';

  const handleSignOut = async () => {
    if (role === 'admin') {
      await signOutAdmin();
      navigate('/admin/login');
    } else {
      signOutStudent();
      navigate('/student/login');
    }
  };

  const renderNavContent = (isMobile = false) => (
    <div className="flex flex-col h-full">
      <div className="h-16 px-4 flex items-center justify-between border-b border-emerald-950/10 dark:border-white/10">
        <Link to="/" className="flex items-center gap-3 overflow-hidden">
          <AnimatedLogo size="sm" animated showHalo={false} />
          {(!sidebarCollapsed || isMobile) && (
            <div className="min-w-0">
              <p className="font-display font-extrabold text-sm text-[#0D4A2E] dark:text-[#FACC15] truncate">
                {UGEM_BRAND.shortName}
              </p>
              <p className="text-[11px] text-[#4B6255] dark:text-[#9AB3A4] truncate">
                نظام إدارة المداومة
              </p>
            </div>
          )}
        </Link>

        {!isMobile ? (
          <button
            type="button"
            onClick={() => setSidebarCollapsed((prev) => !prev)}
            aria-label={sidebarCollapsed ? 'توسيع القائمة الجانبية' : 'طي القائمة الجانبية'}
            className="hidden lg:inline-flex items-center justify-center h-8 w-8 rounded-xl ugem-glass-surface text-[#4B6255] dark:text-[#9AB3A4] hover:text-[#0D4A2E] dark:hover:text-white cursor-pointer shrink-0"
          >
            {sidebarCollapsed ? <ChevronLeft className="h-4 w-4" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        ) : (
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="إغلاق القائمة"
            className="inline-flex items-center justify-center h-9 w-9 rounded-xl ugem-glass-surface cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        )}
      </div>

      <nav className="flex-1 p-3 space-y-1.5 overflow-y-auto" aria-label="قائمة لوحة التحكم">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <NavLink
              key={item.to}
              to={item.to}
              end={!item.to.includes('#')}
              onClick={() => {
                if (isMobile) setMobileOpen(false);
              }}
              className={({ isActive }) =>
                `group flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm transition-all duration-200 ${
                  isActive && !item.to.includes('#')
                    ? 'bg-gradient-to-l from-[#0D4A2E] to-[#16653E] text-white shadow-[0_8px_20px_-6px_rgba(13,74,46,0.5)] dark:from-[#10B981]/25 dark:to-[#0D4A2E]/45 dark:border dark:border-emerald-400/30 dark:text-[#ECF5EF]'
                    : 'text-[#314B3C] dark:text-[#A9C2B3] hover:bg-white/65 dark:hover:bg-white/8 hover:text-[#0D4A2E] dark:hover:text-white'
                }`
              }
              title={sidebarCollapsed && !isMobile ? item.label : undefined}
            >
              {({ isActive }) => (
                <>
                  <GlassIcon3D
                    icon={Icon}
                    size="xs"
                    tone={isActive ? 'gold' : item.tone || 'emerald'}
                    interactive={false}
                    className={isActive ? 'ring-1 ring-white/40' : ''}
                  />
                  {(!sidebarCollapsed || isMobile) && (
                    <span className="truncate font-semibold">{item.label}</span>
                  )}
                </>
              )}
            </NavLink>
          );
        })}

        {navPages.length > 0 && (
          <div className="pt-2 mt-2 border-t border-emerald-950/10 dark:border-white/10 space-y-1">
            {!sidebarCollapsed || isMobile ? (
              <>
                <button
                  type="button"
                  onClick={() => setAboutGroupOpen((prev) => !prev)}
                  aria-expanded={aboutGroupOpen}
                  className="w-full flex items-center justify-between gap-2 px-2.5 py-2 rounded-xl text-xs font-bold text-[#314B3C] dark:text-[#A9C2B3] hover:bg-white/65 dark:hover:bg-white/8 hover:text-[#0D4A2E] dark:hover:text-white cursor-pointer transition-colors"
                >
                  <span className="flex items-center gap-3 min-w-0">
                    <GlassIcon3D icon={Info} size="xs" tone="emerald" interactive={false} />
                    <span className="truncate">عن النظام</span>
                  </span>
                  <ChevronDown
                    className={`h-3.5 w-3.5 shrink-0 transition-transform ${
                      aboutGroupOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {aboutGroupOpen && (
                  <div className="pr-3 space-y-1">
                    {navPages.map((p) => {
                      const PageIcon = resolveSitePageIcon(p.iconKey);
                      return (
                        <NavLink
                          key={p.slug}
                          to={p.routePath}
                          onClick={() => {
                            if (isMobile) setMobileOpen(false);
                          }}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 px-2.5 py-1.5 rounded-xl text-xs font-semibold transition-colors ${
                              isActive
                                ? 'bg-emerald-500/18 text-[#0D4A2E] dark:text-[#FACC15]'
                                : 'text-[#4B6255] dark:text-[#9AB3A4] hover:bg-white/55 dark:hover:bg-white/8 hover:text-[#0D4A2E] dark:hover:text-white'
                            }`
                          }
                        >
                          <PageIcon className="h-3.5 w-3.5 shrink-0" />
                          <span className="truncate">{p.titleAr}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </>
            ) : (
              <NavLink
                to="/about"
                title="عن النظام"
                className="flex items-center justify-center px-2.5 py-2 rounded-xl hover:bg-white/65 dark:hover:bg-white/8 transition-colors"
              >
                <GlassIcon3D icon={Info} size="xs" tone="emerald" interactive={false} />
              </NavLink>
            )}
          </div>
        )}
      </nav>

      <div className="p-3 border-t border-emerald-950/10 dark:border-white/10 space-y-1.5">
        {role === 'admin' && (
          <Link
            to="/developer"
            title={sidebarCollapsed && !isMobile ? 'لوحة إدارة المطوّر' : undefined}
            className="flex items-center gap-3 px-2.5 py-2 rounded-xl text-xs font-extrabold border border-amber-400/45 bg-gradient-to-l from-[#0D4A2E]/20 via-[#10B981]/12 to-[#EAB308]/20 text-[#0D4A2E] dark:text-[#FACC15] hover:brightness-110 transition-all shadow-[0_6px_16px_-6px_rgba(234,179,8,0.35)]"
          >
            <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-[#0D4A2E] to-[#EAB308] text-white inline-flex items-center justify-center shrink-0 shadow-xs">
              <Code2 className="h-4 w-4" />
            </span>
            {(!sidebarCollapsed || isMobile) && (
              <span className="truncate">لوحة إدارة المطوّر</span>
            )}
          </Link>
        )}
        <Link
          to="/"
          className="flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-medium text-[#314B3C] dark:text-[#A9C2B3] hover:bg-white/65 dark:hover:bg-white/8 transition-colors"
        >
          <GlassIcon3D icon={Home} size="xs" tone="neutral" interactive={false} />
          {(!sidebarCollapsed || isMobile) && <span>الصفحة الرئيسية</span>}
        </Link>
        <button
          type="button"
          onClick={handleSignOut}
          className="w-full flex items-center gap-3 px-2.5 py-2 rounded-xl text-sm font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-rose-500/10 transition-colors cursor-pointer"
        >
          <GlassIcon3D icon={LogOut} size="xs" tone="crimson" interactive={false} />
          {(!sidebarCollapsed || isMobile) && <span>تسجيل الخروج</span>}
        </button>
      </div>
    </div>
  );

  return (
    <div className="ugem-canvas-bg min-h-screen flex text-[#0F2118] dark:text-[#ECF5EF] relative">
      <GlassAmbientBackdrop />

      {/* Desktop Floating Frosted Sidebar */}
      <aside
        className={`hidden lg:block shrink-0 p-3 transition-all duration-200 print:hidden ${
          sidebarCollapsed ? 'w-[92px]' : 'w-[280px]'
        }`}
      >
        <div className="sticky top-3 h-[calc(100vh-1.5rem)] rounded-3xl ugem-glass-panel overflow-hidden">
          {renderNavContent(false)}
        </div>
      </aside>

      {/* Mobile Glass Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex print:hidden">
          <div
            className="fixed inset-0 bg-[#06120C]/65"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-50 w-76 max-w-[85vw] h-full ugem-glass-panel rounded-l-3xl">
            {renderNavContent(true)}
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Sticky Frosted Glass Top Bar */}
        <header className="sticky top-0 z-20 h-16 px-4 sm:px-6 ugem-glass-bar border-b border-emerald-950/10 dark:border-white/10 flex items-center justify-between gap-4 print:hidden">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="فتح القائمة الجانبية"
              className="lg:hidden ugem-glass-surface inline-flex items-center justify-center h-11 w-11 rounded-xl cursor-pointer shrink-0"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="min-w-0">
              <div className="flex items-center gap-2 text-[11px] font-semibold text-[#4B6255] dark:text-[#9AB3A4]">
                <span className="text-[#0D4A2E] dark:text-[#FACC15]">{UGEM_BRAND.shortName}</span>
                <span aria-hidden="true">/</span>
                <span className="truncate">{pageTitle}</span>
              </div>
              <h1 className="font-display font-extrabold text-base sm:text-lg truncate">
                {pageTitle}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0 relative">
            <ThemeToggle compact />

            <button
              type="button"
              onClick={() => {
                setNotificationsOpen((prev) => !prev);
                setProfileOpen(false);
              }}
              aria-label="مركز الإشعارات"
              className="relative ugem-glass-surface inline-flex items-center justify-center h-10 w-10 rounded-xl cursor-pointer"
            >
              <Bell className="h-4 w-4 text-[#0D4A2E] dark:text-[#FACC15]" />
              {unreadCount > 0 && (
                <span className="absolute -top-1 -left-1 min-w-[18px] h-[18px] px-1 rounded-full bg-gradient-to-br from-[#EF4444] to-[#B91C1C] text-white text-[10px] font-bold font-mono-num flex items-center justify-center shadow-sm">
                  {unreadCount > 99 ? '99+' : unreadCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                setProfileOpen((prev) => !prev);
                setNotificationsOpen(false);
              }}
              className="ugem-glass-surface inline-flex items-center gap-2 min-h-[40px] px-2.5 sm:px-3 py-1.5 rounded-xl text-xs font-bold cursor-pointer"
            >
              {role === 'student' && studentProfile?.avatarCharacter ? (
                <StudentCharacterAvatar
                  character={studentProfile.avatarCharacter}
                  fullName={displayName}
                  size="xs"
                />
              ) : (
                <span className="h-7 w-7 rounded-lg bg-gradient-to-br from-[#0D4A2E] to-[#10B981] text-white inline-flex items-center justify-center font-bold text-xs shadow-sm">
                  {displayName.slice(0, 1)}
                </span>
              )}
              <span className="hidden sm:inline max-w-[140px] truncate">{displayName}</span>
            </button>

            {notificationsOpen && (
              <div className="absolute left-0 top-12 w-80 max-w-[90vw] rounded-2xl ugem-glass-panel p-4 z-30 space-y-3">
                <div className="flex items-center justify-between pb-2 border-b border-emerald-950/10 dark:border-white/10">
                  <span className="text-sm font-bold">الإشعارات</span>
                  <span className="text-xs font-mono-num text-[#4B6255] dark:text-[#9AB3A4]">
                    {unreadCount} غير مقروء
                  </span>
                </div>
                {recentNotifications.length === 0 ? (
                  <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] py-3 text-center">
                    لا توجد إشعارات حالياً.
                  </p>
                ) : (
                  <ul className="space-y-2 max-h-64 overflow-y-auto">
                    {recentNotifications.map((n) => (
                      <li
                        key={n.id}
                        className={`p-2.5 rounded-xl text-xs border transition-colors ${
                          n.isRead
                            ? 'ugem-glass-surface'
                            : 'border-emerald-500/35 bg-emerald-500/10 dark:bg-emerald-400/10'
                        }`}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="font-bold">{n.title}</p>
                          {!n.isRead && (
                            <button
                              type="button"
                              onClick={() => handleMarkHeaderNotificationRead(n.id)}
                              className="text-[10px] font-bold text-[#0D4A2E] dark:text-[#34D399] hover:underline shrink-0 cursor-pointer"
                            >
                              مقروء
                            </button>
                          )}
                        </div>
                        <p className="text-[#4B6255] dark:text-[#9AB3A4] mt-0.5 line-clamp-2">
                          {n.body}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
                <div className="pt-2 border-t border-emerald-950/10 dark:border-white/10 text-center">
                  <Link
                    to={notificationsPagePath}
                    onClick={() => setNotificationsOpen(false)}
                    className="text-xs font-bold text-[#0D4A2E] dark:text-[#34D399] hover:underline"
                  >
                    عرض جميع الإشعارات
                  </Link>
                </div>
              </div>
            )}

            {profileOpen && (
              <div className="absolute left-0 top-12 w-68 max-w-[90vw] rounded-2xl ugem-glass-panel p-4 z-30 space-y-3">
                <div className="flex items-center gap-3">
                  {role === 'student' && (
                    <StudentCharacterAvatar
                      character={studentProfile?.avatarCharacter}
                      fullName={displayName}
                      size="sm"
                    />
                  )}
                  <div className="min-w-0">
                    <p className="text-sm font-bold truncate">{displayName}</p>
                    <p className="text-xs text-[#4B6255] dark:text-[#9AB3A4] mt-0.5 break-all">
                      {displaySub}
                    </p>
                  </div>
                </div>
                <div className="pt-2 border-t border-emerald-950/10 dark:border-white/10">
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full text-right py-2 px-3 rounded-xl text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] hover:bg-rose-500/10 cursor-pointer"
                  >
                    تسجيل الخروج
                  </button>
                </div>
              </div>
            )}
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8 pb-24 lg:pb-8 max-w-7xl w-full mx-auto">
          <GlassPageTransition className="space-y-6">{children}</GlassPageTransition>
        </main>
      </div>

      {/* Mobile Bottom Glass Navigation Dock */}
      <nav
        aria-label="التنقل السريع للهاتف"
        className="fixed bottom-0 inset-x-0 z-30 lg:hidden ugem-glass-bar border-t border-emerald-950/12 dark:border-white/12 pb-safe-dock print:hidden"
      >
        <div className="grid grid-cols-5 h-16 px-1">
          {mobileBottomItems.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={!item.to.includes('#')}
                className={({ isActive }) =>
                  `flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl text-[10px] font-bold transition-colors ${
                    isActive
                      ? 'text-[#0D4A2E] dark:text-[#FACC15]'
                      : 'text-[#4B6255] dark:text-[#9AB3A4]'
                  }`
                }
              >
                {({ isActive }) => (
                  <>
                    <span
                      className={`h-7 w-10 rounded-lg inline-flex items-center justify-center transition-all ${
                        isActive
                          ? 'bg-emerald-500/18 dark:bg-emerald-400/20 shadow-[0_0_12px_rgba(16,185,129,0.28)]'
                          : ''
                      }`}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="truncate max-w-full px-1">
                      {item.shortLabel || item.label}
                    </span>
                  </>
                )}
              </NavLink>
            );
          })}
          <button
            type="button"
            onClick={() => setMobileOpen(true)}
            className="flex flex-col items-center justify-center gap-1 min-h-[44px] rounded-xl text-[10px] font-bold text-[#4B6255] dark:text-[#9AB3A4] cursor-pointer"
          >
            <span className="h-7 w-10 rounded-lg inline-flex items-center justify-center">
              <Menu className="h-4 w-4" />
            </span>
            <span>المزيد</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
