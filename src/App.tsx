import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes, Navigate } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider, useAuth } from "@/context/AuthContext";
import { ActivityProvider } from "@/context/ActivityContext";
import Landing from "./pages/Landing";
import SignIn from "./pages/SignIn";
import SignUp from "./pages/SignUp";
import TermsConditions from "./pages/dashboard/TermsConditions";
import FAQ from "./pages/dashboard/FAQ";
import DashboardLayout from "./components/DashboardLayout";
import DashboardHome from "./pages/dashboard/DashboardHome";
import TaskSubmission from "./pages/dashboard/TaskSubmission";
import Records from "./pages/dashboard/Records";
import Profile from "./pages/dashboard/Profile";
import Notifications from "./pages/dashboard/Notifications";
import Wallet from "./pages/dashboard/Wallet";
import AccountSummary from "./pages/dashboard/AccountSummary";
import Rewards from "./pages/dashboard/Rewards";
import More from "./pages/dashboard/More";
import AdminLayout from "./components/AdminLayout";
import AdminDashboard from "./pages/admin/AdminDashboard";
import TaskAssignment from "./pages/admin/TaskAssignment";
import AdminUsers from "./pages/admin/AdminUsers";
import Payments from "./pages/admin/Payments";
import Training from "./pages/admin/Training";
import ManageAdmins from "./pages/admin/ManageAdmins";
import PlatformSettings from "./pages/admin/PlatformSettings";
import LiveChat from "./pages/admin/LiveChat";
import Announcements from "./pages/admin/Announcements";
import ProductWarehouse from "./pages/admin/ProductWarehouse";
import About from "./pages/About";
import Partner from "./pages/Partner";
import Newsroom from "./pages/Newsroom";
import Blog from "./pages/Blog";
import KlookCash from "./pages/KlookCash";
import Invite from "./pages/Invite";
import Certificate from "./pages/dashboard/Certificate";
import NotFound from "./pages/NotFound";
import OAuthConsent from "./pages/OAuthConsent";
import ImpersonationBanner from "./components/ImpersonationBanner";
import DocumentTitle from "./components/DocumentTitle";
import { hasAdminAccess, hasSuperAdminAccess } from "@/lib/userStore";
import { fetchPlatformSetting, subscribePlatformSetting } from "@/lib/platformStateStore";

const queryClient = new QueryClient();

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isAuthReady, isProfileLoading, user } = useAuth();
  const [maintenance, setMaintenance] = useState(false);
  const [maintenanceReady, setMaintenanceReady] = useState(false);
  const [maintenanceError, setMaintenanceError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetchPlatformSetting('maintenance_mode', { enabled: false })
      .then(value => {
        if (!active) return;
        setMaintenance(!!value.enabled);
        setMaintenanceError(null);
        setMaintenanceReady(true);
      })
      .catch(error => {
        console.error('Unable to verify platform maintenance status:', error);
        if (active) {
          setMaintenanceError('Platform availability could not be verified. Please refresh shortly.');
          setMaintenanceReady(true);
        }
      });
    const unsubscribe = subscribePlatformSetting<{ enabled: boolean }>('maintenance_mode', value => {
      if (!active) return;
      setMaintenance(!!value?.enabled);
      setMaintenanceError(null);
      setMaintenanceReady(true);
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  if (!isAuthReady || isProfileLoading) return null;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (hasAdminAccess(user?.email, user?.role)) return <>{children}</>;
  if (!maintenanceReady) return null;
  if (maintenanceError) {
    return <main className="flex min-h-screen items-center justify-center p-6 text-center text-sm text-muted-foreground" role="alert">{maintenanceError}</main>;
  }
  if (maintenance) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-background p-6 text-center text-foreground">
        <div className="max-w-md space-y-3">
          <h1 className="font-display text-2xl font-bold">We’ll be back soon</h1>
          <p className="text-sm text-muted-foreground">Klook is temporarily unavailable while we perform maintenance. Please check back shortly.</p>
        </div>
      </main>
    );
  }
  return <>{children}</>;
}

function AdminOnly({ children }: { children: React.ReactNode }) {
  const { isAuthenticated, isAuthReady, isProfileLoading, user } = useAuth();
  if (!isAuthReady || isProfileLoading) return null;
  if (!isAuthenticated) return <Navigate to="/admin.html" replace />;
  if (!hasAdminAccess(user?.email, user?.role)) return <Navigate to="/dashboard" replace />;
  return <>{children}</>;
}

function SuperAdminOnly({ children }: { children: React.ReactNode }) {
  const { isAuthReady, isProfileLoading, user } = useAuth();
  if (!isAuthReady || isProfileLoading) return null;
  if (!hasSuperAdminAccess(user?.email, user?.role)) return <Navigate to="/admin" replace />;
  return <>{children}</>;
}

function AdminSignInRoute() {
  const { isAuthenticated, isAuthReady, isProfileLoading, user } = useAuth();
  if (!isAuthReady || isProfileLoading) return null;
  if (isAuthenticated) {
    return <Navigate to={hasAdminAccess(user?.email, user?.role) ? "/admin" : "/dashboard"} replace />;
  }
  return <SignIn portal="admin" />;
}

function AccountRoutes() {
  return (
    <>
      <ImpersonationBanner />
      <Routes>
        <Route path="signin" element={<SignIn portal="user" />} />
        <Route path="admin.html" element={<AdminSignInRoute />} />
        <Route path="signup" element={<SignUp />} />
        <Route path="about" element={<About />} />
        <Route path="partner" element={<Partner />} />
        <Route path="newsroom" element={<Newsroom />} />
        <Route path="blog" element={<Blog />} />
        <Route path="blog/:slug" element={<Blog />} />
        <Route path="klookcash" element={<KlookCash />} />
        <Route path="invite" element={<Invite />} />
        <Route path="oauth/consent" element={<OAuthConsent />} />
        <Route path="dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
          <Route index element={<DashboardHome />} />
          <Route path="submit" element={<TaskSubmission />} />
          <Route path="records" element={<Records />} />
          <Route path="balance" element={<AccountSummary />} />
          <Route path="profit" element={<AccountSummary />} />
          <Route path="wallet" element={<Navigate to="/dashboard/balance" replace />} />
          <Route path="wallet/history" element={<Navigate to="/dashboard/wallet/deposit/history" replace />} />
          <Route path="wallet/deposit" element={<Wallet />} />
          <Route path="wallet/deposit/history" element={<Wallet />} />
          <Route path="wallet/withdraw" element={<Wallet />} />
          <Route path="wallet/withdraw/history" element={<Wallet />} />
          <Route path="notifications" element={<Notifications />} />
          <Route path="profile" element={<Profile />} />
          <Route path="more" element={<More />} />
          <Route path="rewards" element={<Rewards />} />
          <Route path="terms" element={<TermsConditions />} />
          <Route path="faq" element={<FAQ />} />
          <Route path="about" element={<About />} />
          <Route path="certificate" element={<Certificate />} />
        </Route>
        <Route path="admin" element={<AdminOnly><AdminLayout /></AdminOnly>}>
          <Route index element={<AdminDashboard />} />
          <Route path="tasks" element={<TaskAssignment />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="training" element={<Training />} />
          <Route path="payments" element={<Payments />} />
          <Route path="admins" element={<SuperAdminOnly><ManageAdmins /></SuperAdminOnly>} />
          <Route path="settings" element={<SuperAdminOnly><PlatformSettings /></SuperAdminOnly>} />
          <Route path="chat" element={<SuperAdminOnly><LiveChat /></SuperAdminOnly>} />
          <Route path="announcements" element={<SuperAdminOnly><Announcements /></SuperAdminOnly>} />
          <Route path="warehouse" element={<SuperAdminOnly><ProductWarehouse /></SuperAdminOnly>} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
        <BrowserRouter>
          <DocumentTitle />
          <Toaster />
          <Sonner />
          <Routes>
            <Route path="/" element={<AuthProvider><Landing /></AuthProvider>} />
            <Route
              path="/*"
              element={<AuthProvider><ActivityProvider><AccountRoutes /></ActivityProvider></AuthProvider>}
            />
          </Routes>
        </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;