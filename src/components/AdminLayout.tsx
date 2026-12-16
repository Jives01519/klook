import { Link, Navigate, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarTrigger,
  useSidebar,
} from '@/components/ui/sidebar';
import { NavLink } from '@/components/NavLink';
import {
  LayoutDashboard, Users, Film, GraduationCap,
  CreditCard, ShieldCheck, Settings, MessageCircle, Warehouse,
  Megaphone, LogOut
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import logoDark from '@/assets/logo-dark.png';
import { hasAdminAccess, hasSuperAdminAccess } from '@/lib/userStore';

const NON_SUPER_PATHS = new Set(['/admin', '/admin/users', '/admin/tasks', '/admin/payments', '/admin/training']);

const allMenuItems = [
  { title: 'Overview', url: '/admin', icon: LayoutDashboard },
  { title: 'User Management', url: '/admin/users', icon: Users },
  { title: 'Product Tasks', url: '/admin/tasks', icon: Film },
  { title: 'Product Warehouse', url: '/admin/warehouse', icon: Warehouse },
  { title: 'Training', url: '/admin/training', icon: GraduationCap },
  { title: 'Payments', url: '/admin/payments', icon: CreditCard },
  { title: 'Manage Admins', url: '/admin/admins', icon: ShieldCheck },
  { title: 'Platform Settings', url: '/admin/settings', icon: Settings },
  { title: 'Live Chat', url: '/admin/chat', icon: MessageCircle },
  { title: 'Announcements', url: '/admin/announcements', icon: Megaphone },
];

function AdminSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { logout, user } = useAuth();
  const navigate = useNavigate();
  const isSuper = hasSuperAdminAccess(user?.email, user?.role);
  const menuItems = isSuper ? allMenuItems : allMenuItems.filter(i => NON_SUPER_PATHS.has(i.url));

  const handleLogout = async () => {
    await logout();
    navigate('/signin', { replace: true });
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="flex flex-col h-full">
        <div className="p-4">
          {!collapsed && (
            <Link to="/" aria-label="Return to BlueTuskr landing page" className="font-display text-sm font-bold text-sidebar-foreground">
              BlueTuskr
              <span className="text-[10px] ml-1 text-sidebar-foreground/50">Admin</span>
            </Link>
          )}
        </div>
        <SidebarGroup>
          <SidebarGroupLabel>Admin</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map(item => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} end={item.url === '/admin'} className="hover:bg-sidebar-accent/50" activeClassName="bg-sidebar-accent text-sidebar-primary font-medium">
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>
        <div className="mt-auto p-4">
          <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent">
            <LogOut className="h-4 w-4 mr-2" />
            {!collapsed && 'Logout'}
          </Button>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}

export default function AdminLayout() {
  const { isAuthenticated, isAuthReady, isProfileLoading, user } = useAuth();
  if (!isAuthReady || isProfileLoading) return null;
  if (!isAuthenticated) return <Navigate to="/admin.html" replace />;
  if (!hasAdminAccess(user?.email, user?.role)) return <Navigate to="/dashboard" replace />;

  return (
    <SidebarProvider>
      <div className="bt-app-theme min-h-screen flex w-full bg-background text-foreground">
        <AdminSidebar />
        <div className="flex-1 flex flex-col">
          <header className="h-14 flex items-center border-b bg-card px-4">
            <SidebarTrigger className="mr-4" />
            <Link to="/" aria-label="Return to BlueTuskr landing page">
              <img src={logoDark} alt="BlueTuskr" className="h-8 object-contain" />
            </Link>
          </header>
          <main className="flex-1 p-6 overflow-auto">
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
