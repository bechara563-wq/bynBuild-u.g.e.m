import React, { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { ChevronDown, HeartHandshake, Menu, X } from 'lucide-react';
import { AnimatedLogo } from '../components/AnimatedLogo';
import { resolveSitePageIcon } from '../components/InstitutionalPageView';
import { ThemeToggle } from '../components/ThemeToggle';
import { useSitePages } from '../hooks/useSitePages';

interface PublicLayoutProps {
  children: React.ReactNode;
}

const PUBLIC_LINKS = [
  { to: '/', label: 'الرئيسية' },
  { to: '/guide', label: 'دليل الطالب' },
  { to: '/student/login', label: 'دخول الطالب' },
  { to: '/student/register', label: 'إنشاء حساب طالب' },
  { to: '/admin/login', label: 'دخول الإدارة' },
];

export function PublicLayout({ children }: PublicLayoutProps) {
  const location = useLocation();
  const { navPages, footerPages } = useSitePages();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [aboutMenuOpen, setAboutMenuOpen] = useState(false);
  const [mobileAboutOpen, setMobileAboutOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement | null>(null);

  const isAboutActive = navPages.some((p) => p.routePath === location.pathname);

  useEffect(() => {
    setAboutMenuOpen(false);
    setMobileMenuOpen(false);
  }, [location.pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setAboutMenuOpen(false);
      }
    };
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setAboutMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKey);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKey);
    };
  }, []);

  return (
    <div className="ugem-canvas-bg min-h-screen flex flex-col text-[#0F2118] dark:text-[#ECF5EF] relative overflow-x-hidden">
      <header className="sticky top-0 z-30 ugem-glass-bar border-b">
        <div
          aria-hidden="true"
          className="h-[2px] w-full bg-[#0D4A2E] dark:bg-[#10B981]"
        />
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-2.5 bg-[#FEFCE8] dark:bg-[#1A180C] border-x border-b border-[#EAB308]/25 dark:border-[#C9971C]/25 rounded-b-2xl space-y-2">
          <div className="grid grid-cols-[auto_1fr_auto] lg:grid-cols-[1fr_auto_1fr] items-center gap-2 sm:gap-4 min-h-[48px]">
            <div className="flex items-center justify-start shrink-0">
              <Link
                to="/"
                aria-label="الرئيسية - U.G.E.M FLSH"
                className="inline-flex items-center shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4A2E] rounded-xl"
              >
                <AnimatedLogo size="sm" showHalo={false} />
              </Link>
            </div>

            <Link
              to="/"
              className="flex items-center justify-center min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0D4A2E] rounded-xl text-center"
            >
              <span className="inline-block font-display font-extrabold text-sm sm:text-lg lg:text-2xl tracking-tight text-[#8A6104] dark:text-[#FACC15] bg-[#FEF9C3]/85 dark:bg-[#24200E] border border-[#EAB308]/35 dark:border-[#C9971C]/40 px-3 sm:px-5 py-1.5 rounded-xl truncate sm:whitespace-nowrap">
                U.G.E.M FLSH – نظام إدارة المداومة
              </span>
            </Link>

            <div className="flex items-center justify-end gap-2 shrink-0">
              <ThemeToggle compact />
              <Link
                to="/student/register"
                className="hidden sm:inline-flex items-center justify-center min-h-[40px] px-4 py-2 rounded-xl bg-[#0D4A2E] hover:bg-[#145C3A] dark:bg-[#16653E] dark:hover:bg-[#1F7A4C] text-white text-xs font-bold whitespace-nowrap shrink-0"
              >
                تسجيل طالب جديد
              </Link>

              <button
                type="button"
                onClick={() => setMobileMenuOpen((prev) => !prev)}
                aria-label={mobileMenuOpen ? 'إغلاق القائمة' : 'فتح القائمة'}
                className="md:hidden ugem-glass-surface inline-flex items-center justify-center h-11 w-11 rounded-xl cursor-pointer"
              >
                {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
              </button>
            </div>
          </div>

          <nav
            aria-label="التنقل الرئيسي"
            className="hidden md:flex items-center justify-center gap-1.5 lg:gap-3 pt-2 border-t border-[#EAB308]/20 dark:border-[#C9971C]/20 text-sm font-semibold text-[#1E3B2B] dark:text-[#CBE0D3]"
          >
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `whitespace-nowrap shrink-0 px-3 py-1.5 rounded-xl ${
                    isActive
                      ? 'bg-[#0D4A2E]/10 border border-[#0D4A2E]/25 text-[#0D4A2E] font-bold dark:bg-[#10B981]/18 dark:text-[#FACC15] dark:border-[#34D399]/30'
                      : 'border border-transparent hover:bg-[#0D4A2E]/6 dark:hover:bg-white/8 hover:text-[#0D4A2E] dark:hover:text-white'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}

            {navPages.length > 0 && (
              <div ref={dropdownRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => setAboutMenuOpen((prev) => !prev)}
                  aria-expanded={aboutMenuOpen}
                  aria-haspopup="menu"
                  className={`inline-flex items-center gap-1 whitespace-nowrap shrink-0 px-3 py-1.5 rounded-xl cursor-pointer ${
                    isAboutActive || aboutMenuOpen
                      ? 'bg-[#0D4A2E]/10 border border-[#0D4A2E]/25 text-[#0D4A2E] font-bold dark:bg-[#10B981]/18 dark:text-[#FACC15] dark:border-[#34D399]/30'
                      : 'border border-transparent hover:bg-[#0D4A2E]/6 dark:hover:bg-white/8 hover:text-[#0D4A2E] dark:hover:text-white'
                  }`}
                >
                  <span>عن النظام</span>
                  <ChevronDown className={`h-3.5 w-3.5 ${aboutMenuOpen ? 'rotate-180' : ''}`} />
                </button>

                {aboutMenuOpen && (
                  <div
                    role="menu"
                    className="absolute left-0 top-11 w-64 rounded-2xl p-2 ugem-glass-panel bg-white/95 dark:bg-[#0D1E16]/95 z-40 space-y-0.5"
                  >
                    {navPages.map((p) => {
                      const PageIcon = resolveSitePageIcon(p.iconKey);
                      const active = location.pathname === p.routePath;
                      return (
                        <Link
                          key={p.slug}
                          to={p.routePath}
                          role="menuitem"
                          onClick={() => setAboutMenuOpen(false)}
                          className={`flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-bold ${
                            active
                              ? 'bg-[#0D4A2E]/10 text-[#0D4A2E] dark:bg-[#10B981]/18 dark:text-[#FACC15]'
                              : 'text-[#1E3B2B] dark:text-[#CBE0D3] hover:bg-[#0D4A2E]/6 dark:hover:bg-white/8'
                          }`}
                        >
                          <PageIcon className="h-4 w-4 text-[#0D4A2E] dark:text-[#FACC15] shrink-0" />
                          <span className="truncate">{p.titleAr}</span>
                        </Link>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </nav>
        </div>

        {mobileMenuOpen && (
          <div className="md:hidden border-t border-[#D8E2DC] dark:border-white/10 bg-white/95 dark:bg-[#0F1E17]/95 mx-3 mb-3 rounded-2xl p-3 space-y-1 border">
            {PUBLIC_LINKS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                onClick={() => setMobileMenuOpen(false)}
                className={({ isActive }) =>
                  `block px-3.5 py-2.5 rounded-xl text-sm font-semibold ${
                    isActive
                      ? 'bg-[#0D4A2E] text-white dark:bg-[#10B981]/22 dark:text-[#FACC15]'
                      : 'text-[#314B3C] dark:text-[#A9C2B3] hover:bg-[#0D4A2E]/6 dark:hover:bg-white/8'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
            {navPages.length > 0 && (
              <div className="pt-1 border-t border-emerald-950/10 dark:border-white/10">
                <button
                  type="button"
                  onClick={() => setMobileAboutOpen((prev) => !prev)}
                  aria-expanded={mobileAboutOpen}
                  className="w-full px-3.5 py-2.5 rounded-xl text-sm font-bold flex items-center justify-between text-[#0D4A2E] dark:text-[#FACC15] hover:bg-[#0D4A2E]/6 dark:hover:bg-white/8 cursor-pointer"
                >
                  <span>عن النظام والصفحات القانونية</span>
                  <ChevronDown className={`h-4 w-4 ${mobileAboutOpen ? 'rotate-180' : ''}`} />
                </button>
                {mobileAboutOpen && (
                  <div className="mt-1 pr-2 space-y-1">
                    {navPages.map((p) => {
                      const PageIcon = resolveSitePageIcon(p.iconKey);
                      return (
                        <NavLink
                          key={p.slug}
                          to={p.routePath}
                          onClick={() => setMobileMenuOpen(false)}
                          className={({ isActive }) =>
                            `flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold ${
                              isActive
                                ? 'bg-[#0D4A2E] text-white dark:bg-[#10B981]/22 dark:text-[#FACC15]'
                                : 'text-[#314B3C] dark:text-[#A9C2B3] hover:bg-[#0D4A2E]/6 dark:hover:bg-white/8'
                            }`
                          }
                        >
                          <PageIcon className="h-3.5 w-3.5 shrink-0" />
                          <span>{p.titleAr}</span>
                        </NavLink>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
            <div className="pt-2 border-t border-emerald-950/10 dark:border-white/10 space-y-2">
              <Link
                to="/support-developer"
                onClick={() => setMobileMenuOpen(false)}
                className="block px-3.5 py-2.5 rounded-xl text-sm font-bold text-[#0D4A2E] dark:text-[#FACC15] bg-[#EAB308]/12 border border-[#C9971C]/30"
              >
                ادعم مطوّر U.G.E.M
              </Link>
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="mt-8 ugem-glass-bar border-t">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 space-y-4 text-xs font-medium text-[#1E3B2B] dark:text-[#CBE0D3] rounded-2xl bg-[#FEFCE8] dark:bg-[#1A180C] border border-[#EAB308]/25 dark:border-[#C9971C]/25">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 rounded-xl bg-[#FEF9C3]/70 dark:bg-[#24200E]/75 px-4 py-3">
            <div className="flex items-center gap-2.5">
              <AnimatedLogo size="sm" showHalo={false} />
              <span className="font-bold text-[#0D4A2E] dark:text-[#FACC15]">
                الاتحاد العام للطلاب الموريتانيين · U.G.E.M FLSH – نظام إدارة المداومة
              </span>
            </div>
            <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4">
              <Link
                to="/support-developer"
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl border border-[#C9971C]/45 bg-[#0D4A2E] hover:bg-[#145C3A] text-white font-bold text-xs"
              >
                <HeartHandshake className="h-4 w-4 text-[#FACC15]" />
                <span>تبرع الآن</span>
              </Link>
              <span aria-hidden="true" className="opacity-40">·</span>
              <Link to="/install" className="hover:text-[#0D4A2E] dark:hover:text-[#FACC15]">
                كيفية تثبيت التطبيق؟
              </Link>
              <span aria-hidden="true" className="opacity-40">·</span>
              <Link to="/guide" className="hover:text-[#0D4A2E] dark:hover:text-[#FACC15]">
                كيف أستخدم النظام؟
              </Link>
              <span aria-hidden="true" className="opacity-40">·</span>
              <Link to="/dashboard/admin" className="hover:text-[#0D4A2E] dark:hover:text-[#FACC15]">
                معاينة لوحة الرئيس
              </Link>
              <span aria-hidden="true" className="opacity-40">·</span>
              <Link to="/dashboard/student" className="hover:text-[#0D4A2E] dark:hover:text-[#FACC15]">
                معاينة لوحة الطالب
              </Link>
            </div>
          </div>

          {footerPages.length > 0 && (
            <div className="pt-3.5 pb-3 px-4 rounded-xl bg-[#FEF9C3]/55 dark:bg-[#24200E]/60 border-t border-[#EAB308]/25 dark:border-[#C9971C]/25 flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
              {footerPages.map((p) => (
                <Link
                  key={p.slug}
                  to={p.routePath}
                  className="text-[11px] sm:text-xs font-semibold text-[#314B3C] dark:text-[#A9C2B3] hover:text-[#0D4A2E] dark:hover:text-[#FACC15]"
                >
                  {p.titleAr}
                </Link>
              ))}
            </div>
          )}
        </div>
      </footer>
    </div>
  );
}
