import { Suspense, lazy } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Loader2 } from 'lucide-react';
import { WelcomeSplashScreen } from './components/WelcomeSplashScreen';
import { AuthProvider } from './contexts/AuthContext';
import { ThemeProvider } from './contexts/ThemeContext';
import { HomePage } from './pages/HomePage';
import { InstallGuideModal } from './pwa/InstallGuideModal';
import { OfflineStatusBanner } from './pwa/OfflineStatusBanner';
import { PWAContextProviderWrapper } from './pwa/PWAContextWrapper';
import { PWAUpdateToast } from './pwa/PWAUpdateToast';

const AdminLoginPage = lazy(() =>
  import('./pages/AdminLoginPage').then((m) => ({ default: m.AdminLoginPage }))
);
const StudentDashboardPage = lazy(() =>
  import('./pages/StudentDashboardPage').then((m) => ({ default: m.StudentDashboardPage }))
);
const StudentLoginPage = lazy(() =>
  import('./pages/StudentLoginPage').then((m) => ({ default: m.StudentLoginPage }))
);
const AboutPage = lazy(() => import('./pages/AboutPage').then((m) => ({ default: m.AboutPage })));
const AdminAnnouncementsPage = lazy(() =>
  import('./pages/AdminAnnouncementsPage').then((m) => ({ default: m.AdminAnnouncementsPage }))
);
const AdminAttendancePage = lazy(() =>
  import('./pages/AdminAttendancePage').then((m) => ({ default: m.AdminAttendancePage }))
);
const AdminAuditLogsPage = lazy(() =>
  import('./pages/AdminAuditLogsPage').then((m) => ({ default: m.AdminAuditLogsPage }))
);
const AdminBackupPage = lazy(() =>
  import('./pages/AdminBackupPage').then((m) => ({ default: m.AdminBackupPage }))
);
const AdminDashboardPage = lazy(() =>
  import('./pages/AdminDashboardPage').then((m) => ({ default: m.AdminDashboardPage }))
);
const AdminDutiesPage = lazy(() =>
  import('./pages/AdminDutiesPage').then((m) => ({ default: m.AdminDutiesPage }))
);
const AdminExcusesPage = lazy(() =>
  import('./pages/AdminExcusesPage').then((m) => ({ default: m.AdminExcusesPage }))
);
const AdminManagementPage = lazy(() =>
  import('./pages/AdminManagementPage').then((m) => ({ default: m.AdminManagementPage }))
);
const AdminMessagesPage = lazy(() =>
  import('./pages/AdminMessagesPage').then((m) => ({ default: m.AdminMessagesPage }))
);
const AdminPagesPage = lazy(() =>
  import('./pages/AdminPagesPage').then((m) => ({ default: m.AdminPagesPage }))
);
const AdminReportsPage = lazy(() =>
  import('./pages/AdminReportsPage').then((m) => ({ default: m.AdminReportsPage }))
);
const AdminSearchPage = lazy(() =>
  import('./pages/AdminSearchPage').then((m) => ({ default: m.AdminSearchPage }))
);
const AdminSecuritySettingsPage = lazy(() =>
  import('./pages/AdminSecuritySettingsPage').then((m) => ({
    default: m.AdminSecuritySettingsPage,
  }))
);
const AdminSettingsPage = lazy(() =>
  import('./pages/AdminSettingsPage').then((m) => ({ default: m.AdminSettingsPage }))
);
const AdminStudentsPage = lazy(() =>
  import('./pages/AdminStudentsPage').then((m) => ({ default: m.AdminStudentsPage }))
);
const AdminSwapsPage = lazy(() =>
  import('./pages/AdminSwapsPage').then((m) => ({ default: m.AdminSwapsPage }))
);
const DeveloperDashboardPage = lazy(() =>
  import('./pages/DeveloperDashboardPage').then((m) => ({ default: m.DeveloperDashboardPage }))
);
const DeveloperLoginPage = lazy(() =>
  import('./pages/DeveloperLoginPage').then((m) => ({ default: m.DeveloperLoginPage }))
);
const DeveloperSupportPage = lazy(() =>
  import('./pages/DeveloperSupportPage').then((m) => ({ default: m.DeveloperSupportPage }))
);
const DutyCalendarPage = lazy(() =>
  import('./pages/DutyCalendarPage').then((m) => ({ default: m.DutyCalendarPage }))
);
const DutyDetailsPage = lazy(() =>
  import('./pages/DutyDetailsPage').then((m) => ({ default: m.DutyDetailsPage }))
);
const FeatureDetailPage = lazy(() =>
  import('./pages/FeatureDetailPage').then((m) => ({ default: m.FeatureDetailPage }))
);
const ForbiddenPage = lazy(() =>
  import('./pages/ForbiddenPage').then((m) => ({ default: m.ForbiddenPage }))
);
const InstallGuidePage = lazy(() =>
  import('./pages/InstallGuidePage').then((m) => ({ default: m.InstallGuidePage }))
);
const InstitutionalPage = lazy(() =>
  import('./pages/InstitutionalPage').then((m) => ({ default: m.InstitutionalPage }))
);
const NotFoundPage = lazy(() =>
  import('./pages/NotFoundPage').then((m) => ({ default: m.NotFoundPage }))
);
const NotificationsPage = lazy(() =>
  import('./pages/NotificationsPage').then((m) => ({ default: m.NotificationsPage }))
);
const OfflinePage = lazy(() =>
  import('./pages/OfflinePage').then((m) => ({ default: m.OfflinePage }))
);
const PresentationPage = lazy(() =>
  import('./pages/PresentationPage').then((m) => ({ default: m.PresentationPage }))
);
const StudentAnnouncementsPage = lazy(() =>
  import('./pages/StudentAnnouncementsPage').then((m) => ({
    default: m.StudentAnnouncementsPage,
  }))
);
const StudentCardPage = lazy(() =>
  import('./pages/StudentCardPage').then((m) => ({ default: m.StudentCardPage }))
);
const StudentExcusesPage = lazy(() =>
  import('./pages/StudentExcusesPage').then((m) => ({ default: m.StudentExcusesPage }))
);
const StudentGuidePage = lazy(() =>
  import('./pages/StudentGuidePage').then((m) => ({ default: m.StudentGuidePage }))
);
const StudentMessagesPage = lazy(() =>
  import('./pages/StudentMessagesPage').then((m) => ({ default: m.StudentMessagesPage }))
);
const StudentRegisterPage = lazy(() =>
  import('./pages/StudentRegisterPage').then((m) => ({ default: m.StudentRegisterPage }))
);
const StudentSwapsPage = lazy(() =>
  import('./pages/StudentSwapsPage').then((m) => ({ default: m.StudentSwapsPage }))
);
const VerifyCardPage = lazy(() =>
  import('./pages/VerifyCardPage').then((m) => ({ default: m.VerifyCardPage }))
);

function RouteLoadingFallback() {
  return (
    <div className="min-h-[60vh] flex items-center justify-center">
      <Loader2 className="h-7 w-7 animate-spin text-[#0D4A2E] dark:text-[#FACC15]" />
    </div>
  );
}

export default function App() {
  return (
    <ThemeProvider>
      <AuthProvider>
        <PWAContextProviderWrapper>
          <BrowserRouter>
            <WelcomeSplashScreen />
            <OfflineStatusBanner />
            <Suspense fallback={<RouteLoadingFallback />}>
              <Routes>
                <Route path="/" element={<HomePage />} />
                <Route path="/about" element={<AboutPage />} />
                <Route path="/what-we-offer" element={<InstitutionalPage slug="what-we-offer" />} />
                <Route path="/terms" element={<InstitutionalPage slug="terms" />} />
                <Route path="/privacy" element={<InstitutionalPage slug="privacy" />} />
                <Route path="/contact" element={<InstitutionalPage slug="contact" />} />
                <Route path="/faq" element={<InstitutionalPage slug="faq" />} />
                <Route
                  path="/intellectual-property"
                  element={<InstitutionalPage slug="intellectual-property" />}
                />
                <Route path="/cookies" element={<InstitutionalPage slug="cookies" />} />
                <Route path="/support-developer" element={<DeveloperSupportPage />} />
                <Route path="/developer/login" element={<DeveloperLoginPage />} />
                <Route path="/developer" element={<DeveloperDashboardPage />} />
                <Route path="/guide" element={<StudentGuidePage />} />
                <Route path="/student/guide" element={<StudentGuidePage />} />
                <Route path="/presentation" element={<PresentationPage />} />
                <Route path="/features/:slug" element={<FeatureDetailPage />} />
                <Route path="/install" element={<InstallGuidePage />} />
                <Route path="/offline" element={<OfflinePage />} />
                <Route path="/student/register" element={<StudentRegisterPage />} />
                <Route path="/student/login" element={<StudentLoginPage />} />
                <Route path="/admin/login" element={<AdminLoginPage defaultMode="president" />} />
                <Route path="/president/login" element={<AdminLoginPage defaultMode="president" />} />
                <Route path="/dashboard/admin" element={<AdminDashboardPage />} />
                <Route path="/admin/admins" element={<AdminManagementPage />} />
                <Route path="/admin/security" element={<AdminSecuritySettingsPage />} />
                <Route path="/admin/students" element={<AdminStudentsPage />} />
                <Route path="/admin/duties" element={<AdminDutiesPage />} />
                <Route path="/admin/calendar" element={<DutyCalendarPage mode="admin" />} />
                <Route path="/admin/attendance" element={<AdminAttendancePage />} />
                <Route path="/admin/excuses" element={<AdminExcusesPage />} />
                <Route path="/admin/swaps" element={<AdminSwapsPage />} />
                <Route path="/admin/notifications" element={<NotificationsPage mode="admin" />} />
                <Route path="/admin/announcements" element={<AdminAnnouncementsPage />} />
                <Route path="/admin/messages" element={<AdminMessagesPage />} />
                <Route path="/admin/reports" element={<AdminReportsPage />} />
                <Route path="/admin/search" element={<AdminSearchPage />} />
                <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
                <Route path="/admin/backup" element={<AdminBackupPage />} />
                <Route path="/admin/pages" element={<AdminPagesPage />} />
                <Route path="/admin/settings" element={<AdminSettingsPage />} />
                <Route path="/student/calendar" element={<DutyCalendarPage mode="student" />} />
                <Route path="/student/excuses" element={<StudentExcusesPage />} />
                <Route path="/student/swaps" element={<StudentSwapsPage />} />
                <Route path="/student/notifications" element={<NotificationsPage mode="student" />} />
                <Route path="/student/announcements" element={<StudentAnnouncementsPage />} />
                <Route path="/student/messages" element={<StudentMessagesPage />} />
                <Route path="/student/card" element={<StudentCardPage />} />
                <Route path="/verify-card/:token" element={<VerifyCardPage />} />
                <Route path="/notifications" element={<NotificationsPage mode="auto" />} />
                <Route path="/duties/:id" element={<DutyDetailsPage />} />
                <Route path="/dashboard/student" element={<StudentDashboardPage />} />
                <Route path="/forbidden" element={<ForbiddenPage />} />
                <Route path="*" element={<NotFoundPage />} />
              </Routes>
            </Suspense>
            <InstallGuideModal />
            <PWAUpdateToast />
          </BrowserRouter>
        </PWAContextProviderWrapper>
      </AuthProvider>
    </ThemeProvider>
  );
}
