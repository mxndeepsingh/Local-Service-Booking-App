import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import {
  LayoutDashboard,
  CalendarCheck,
  Wrench,
  HardHat,
  Users,
  Star,
  BarChart3,
  Bell,
  Settings,
  Briefcase,
  DollarSign,
  UserCircle,
} from 'lucide-react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';
import { ToastProvider } from './components/ToastProvider';
import ProtectedRoute from './components/ProtectedRoute';
import DashboardLayout from './layouts/DashboardLayout';
import LoginPage from './pages/auth/LoginPage';

// Admin Pages
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminBookingsPage from './pages/admin/AdminBookingsPage';
import AdminServicesPage from './pages/admin/AdminServicesPage';
import AdminServiceBoysPage from './pages/admin/AdminServiceBoysPage';
import AdminCustomersPage from './pages/admin/AdminCustomersPage';
import AdminReviewsPage from './pages/admin/AdminReviewsPage';
import AdminRevenuePage from './pages/admin/AdminRevenuePage';
import NotificationsPage from './pages/admin/AdminNotificationsPage';
import ProfileSettingsPage from './pages/admin/AdminProfileSettingsPage';

// Service Boy Pages
import ServiceBoyDashboardPage from './pages/serviceBoy/ServiceBoyDashboardPage';
import ServiceBoyJobsPage from './pages/serviceBoy/ServiceBoyJobsPage';
import ServiceBoyEarningsPage from './pages/serviceBoy/ServiceBoyEarningsPage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 15000,
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

const ADMIN_NAV = [
  { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true, section: 'Operations' },
  { to: '/admin/bookings', label: 'Bookings', icon: CalendarCheck, section: 'Operations' },
  { to: '/admin/services', label: 'Services & Categories', icon: Wrench, section: 'Catalog & People' },
  { to: '/admin/service-boys', label: 'Service Boys', icon: HardHat, section: 'Catalog & People' },
  { to: '/admin/customers', label: 'Customers', icon: Users, section: 'Catalog & People' },
  { to: '/admin/reviews', label: 'Reviews & Complaints', icon: Star, section: 'Insights & System' },
  { to: '/admin/revenue', label: 'Revenue Reports', icon: BarChart3, section: 'Insights & System' },
  { to: '/admin/notifications', label: 'Notifications', icon: Bell, section: 'Insights & System' },
  { to: '/admin/settings', label: 'Profile & Settings', icon: Settings, section: 'Insights & System' },
];

const SERVICE_BOY_NAV = [
  { to: '/service-boy', label: 'Dashboard', icon: LayoutDashboard, end: true, section: 'Field Work' },
  { to: '/service-boy/jobs', label: 'Assigned Jobs', icon: Briefcase, section: 'Field Work' },
  { to: '/service-boy/earnings', label: 'Earnings', icon: DollarSign, section: 'Account' },
  { to: '/service-boy/notifications', label: 'Notifications', icon: Bell, section: 'Account' },
  { to: '/service-boy/profile', label: 'My Profile', icon: UserCircle, section: 'Account' },
];

function HomeRedirect() {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) return null;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={user.role === 'admin' ? '/admin' : '/service-boy'} replace />;
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <ToastProvider>
        <AuthProvider>
          <SocketProvider>
            <BrowserRouter>
              <Routes>
                <Route path="/" element={<HomeRedirect />} />
                <Route path="/login" element={<LoginPage />} />

                {/* Admin Protected Routes */}
                <Route
                  path="/admin"
                  element={
                    <ProtectedRoute allowedRoles={['admin']}>
                      <DashboardLayout
                        navItems={ADMIN_NAV}
                        portalTitle="Admin Control Center"
                        portalTag="Admin"
                        notificationsPath="/admin/notifications"
                      />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<AdminOverviewPage />} />
                  <Route path="bookings" element={<AdminBookingsPage />} />
                  <Route path="services" element={<AdminServicesPage />} />
                  <Route path="service-boys" element={<AdminServiceBoysPage />} />
                  <Route path="customers" element={<AdminCustomersPage />} />
                  <Route path="reviews" element={<AdminReviewsPage />} />
                  <Route path="revenue" element={<AdminRevenuePage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="settings" element={<ProfileSettingsPage />} />
                </Route>

                {/* Service Boy Protected Routes */}
                <Route
                  path="/service-boy"
                  element={
                    <ProtectedRoute allowedRoles={['service_boy']}>
                      <DashboardLayout
                        navItems={SERVICE_BOY_NAV}
                        portalTitle="Technician Portal"
                        portalTag="Field"
                        notificationsPath="/service-boy/notifications"
                      />
                    </ProtectedRoute>
                  }
                >
                  <Route index element={<ServiceBoyDashboardPage />} />
                  <Route path="jobs" element={<ServiceBoyJobsPage />} />
                  <Route path="earnings" element={<ServiceBoyEarningsPage />} />
                  <Route path="notifications" element={<NotificationsPage />} />
                  <Route path="profile" element={<ProfileSettingsPage />} />
                </Route>

                <Route path="*" element={<Navigate to="/" replace />} />
              </Routes>
            </BrowserRouter>
          </SocketProvider>
        </AuthProvider>
      </ToastProvider>
    </QueryClientProvider>
  );
}
