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
import ActivityInfo from "./pages/dashboard/ActivityInfo";
import TermsConditions from "./pages/dashboard/TermsConditions";
import FAQ from "./pages/dashboard/FAQ";
import DashboardLayout from "./components/DashboardLayout";
import DashboardHome from "./pages/dashboard/DashboardHome";
import TaskSubmission from "./pages/dashboard/TaskSubmission";
import Records from "./pages/dashboard/Records";
import Profile from "./pages/dashboard/Profile";
import Notifications from "./pages/dashboard/Notifications";
import Wallet from "./pages/dashboard/Wallet";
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
import Certificate from "./pages/dashboard/Certificate";
import NotFound from "./pages/NotFound";
import OAuthConsent from "./pages/OAuthConsent";
import ImpersonationBanner from "./components/ImpersonationBanner";
import DocumentTitle from "./components/DocumentTitle";
import { hasAdminAccess, isSuperAdminEmail } from "@/lib/userStore";

const queryClient = new QueryClient();

function ProtectedRoute({ children, requiredRole }: { children: React.ReactNode; requiredRole?: 'admin' | 'user' }) {
  const { isAuthenticated, isAuthReady, user } = useAuth();
  if (!isAuthReady) return null;
  if (!isAuthenticated) return <Navigate to="/" replace />;
  if (requiredRole && user?.role !== requiredRole) return <Navigate to="/" replace />;
  return <>{children}</>;
}

function SuperAdminOnly({ children }: { children: React.ReactNode }) {
  const { user } = useAuth();
  if (!isSuperAdminEmail(user?.email)) return <Navigate to="/admin" replace />;
  return <>{children}</>;
}

function AdminSignInRoute() {
  const { isAuthenticated, isAuthReady, user } = useAuth();
  if (!isAuthReady) return null;
  if (isAuthenticated && hasAdminAccess(user?.email, user?.role)) {
    return <Navigate to="/admin" replace />;
  }
  return <SignIn />;
}

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <Toaster />
      <Sonner />
      <AuthProvider>
        <ActivityProvider>
        <BrowserRouter>
          <ImpersonationBanner />
          <DocumentTitle />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/signin" element={<SignIn />} />
            <Route path="/admin.html" element={<AdminSignInRoute />} />
            <Route path="/signup" element={<SignUp />} />
            <Route path="/about" element={<About />} />
            <Route path="/.lovable/oauth/consent" element={<OAuthConsent />} />
            <Route path="/dashboard" element={<ProtectedRoute><DashboardLayout /></ProtectedRoute>}>
              <Route index element={<DashboardHome />} />
              <Route path="submit" element={<TaskSubmission />} />
              <Route path="records" element={<Records />} />
              <Route path="wallet" element={<Wallet />} />
              <Route path="notifications" element={<Notifications />} />
              <Route path="profile" element={<Profile />} />
              <Route path="more" element={<More />} />
              <Route path="activities" element={<ActivityInfo />} />
              <Route path="rewards" element={<Rewards />} />
              <Route path="terms" element={<TermsConditions />} />
              <Route path="faq" element={<FAQ />} />
              <Route path="about" element={<About />} />
              <Route path="certificate" element={<Certificate />} />
            </Route>
            <Route path="/admin" element={<ProtectedRoute requiredRole="admin"><AdminLayout /></ProtectedRoute>}>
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
        </BrowserRouter>
        </ActivityProvider>
      </AuthProvider>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;