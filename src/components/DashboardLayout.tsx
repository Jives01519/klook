import { Link, Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import FloatingSupport from '@/components/FloatingSupport';
import LanguageSelector from '@/components/LanguageSelector';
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
import { LayoutDashboard, Send, FileText, UserCircle, LogOut, Bell, Wallet, Menu, MoreHorizontal } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { MEMBERSHIP_LABELS } from '@/types/membership';
import { MembershipBadge } from '@/components/MembershipBadge';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { useState } from 'react';
import logoDark from '@/assets/logo-dark.png';

const menuItems = [
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Starting', url: '/dashboard/submit', icon: Send },
  { title: 'Records', url: '/dashboard/records', icon: FileText },
  { title: 'Wallet', url: '/dashboard/wallet', icon: Wallet },
  { title: 'Notifications', url: '/dashboard/notifications', icon: Bell },
  { title: 'Profile', url: '/dashboard/profile', icon: UserCircle },
];

const bottomNavItems = [
  { title: 'Home', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Starting', url: '/dashboard/submit', icon: Send },
  { title: 'Records', url: '/dashboard/records', icon: FileText },
  { title: 'More', url: '/dashboard/more', icon: MoreHorizontal },
];

function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t-2 border-sidebar-border bg-sidebar safe-area-bottom shadow-[0_-4px_20px_rgba(0,0,0,0.3)]">
      <div className="flex items-center justify-around h-[68px] px-2">
        {bottomNavItems.map(item => {
          const isActive = item.url === '/dashboard'
            ? location.pathname === '/dashboard'
            : location.pathname.startsWith(item.url);
          return (
            <button
              key={item.title}
              onClick={() => navigate(item.url)}
              className={`flex flex-col items-center justify-center gap-1 flex-1 h-full transition-all duration-200 ${
                isActive ? '' : 'text-sidebar-foreground/60 hover:text-sidebar-foreground'
              }`}
            >
              <div className={`flex items-center justify-center rounded-xl transition-all duration-200 ${
                isActive 
                  ? 'bg-sidebar-primary/20 w-11 h-8' 
                  : 'w-8 h-7'
              }`}>
                <item.icon className={`transition-all duration-200 ${
                  isActive ? 'h-[22px] w-[22px] text-sidebar-primary stroke-[2.5]' : 'h-5 w-5 text-sidebar-foreground/70 stroke-[1.8]'
                }`} />
              </div>
              <span className={`text-[11px] leading-tight transition-all ${
                isActive ? 'font-black text-sidebar-primary' : 'font-semibold text-sidebar-foreground/70'
              }`}>{item.title}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function TabletHeader() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = async () => {
    await logout();
    navigate('/signin', { replace: true });
  };

  return (
    <header className="h-14 flex items-center justify-between border-b bg-card px-4 sticky top-0 z-40">
      <div className="flex items-center gap-3">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="outline" size="icon" className="border-2 border-border">
              <Menu className="h-5 w-5" />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="start" className="w-56 border-2">
            {menuItems.map(item => {
              const isActive = item.url === '/dashboard'
                ? location.pathname === '/dashboard'
                : location.pathname.startsWith(item.url);
              return (
                <DropdownMenuItem
                  key={item.title}
                  onClick={() => navigate(item.url)}
                  className={`flex items-center gap-3 py-3 font-bold text-sm cursor-pointer ${
                    isActive ? 'bg-primary/10 text-primary' : ''
                  }`}
                >
                  <item.icon className="h-5 w-5 stroke-[2.5]" />
                  <span>{item.title}</span>
                </DropdownMenuItem>
              );
            })}
            <DropdownMenuSeparator />
            {user && (
              <div className="px-2 py-2">
                <p className="text-xs font-bold text-muted-foreground truncate">{user.name}</p>
                <div className="mt-1"><MembershipBadge level={user.membership} /></div>
              </div>
            )}
            <DropdownMenuSeparator />
            <DropdownMenuItem onClick={handleLogout} className="flex items-center gap-3 py-3 font-bold text-destructive cursor-pointer">
              <LogOut className="h-5 w-5 stroke-[2.5]" />
              <span>Logout</span>
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
        <Link to="/" aria-label="Return to BlueTuskr landing page">
          <img src={logoDark} alt="BlueTuskr" className="h-8 object-contain" />
        </Link>
      </div>
      <Button variant="ghost" size="icon" className="relative" onClick={() => navigate('/dashboard/notifications')}>
        <Bell className="h-5 w-5 text-muted-foreground" />
        <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
      </Button>
    </header>
  );
}

function DashboardSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/signin', { replace: true });
  };

  return (
    <Sidebar collapsible="icon">
      <SidebarContent className="flex flex-col h-full">
        <div className="p-4">
          {!collapsed && (
             <span className="font-display text-sm font-bold text-sidebar-foreground">
               BlueTuskr
             </span>
          )}
        </div>
        <SidebarGroup>
          <SidebarGroupLabel>Menu</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {menuItems.map(item => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink to={item.url} end={item.url === '/dashboard'} className="hover:bg-sidebar-accent/50" activeClassName="bg-sidebar-accent text-sidebar-primary font-medium">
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
          {!collapsed && user && (
            <div className="mb-3">
              <p className="text-xs text-sidebar-foreground/70 truncate">{user.name}</p>
              <div className="mt-1"><MembershipBadge level={user.membership} /></div>
            </div>
          )}
          <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start text-sidebar-foreground/60 hover:text-sidebar-foreground hover:bg-sidebar-accent">
            <LogOut className="h-4 w-4 mr-2" />
            {!collapsed && 'Logout'}
          </Button>
        </div>
      </SidebarContent>
    </Sidebar>
  );
}

export default function DashboardLayout() {
  const isMobile = useIsMobile();
  const isTablet = useIsTablet();
  const navigate = useNavigate();

  // Mobile: bottom nav with dark sidebar-colored bar
  if (isMobile) {
    return (
      <div className="bt-app-theme min-h-screen flex flex-col w-full overflow-x-hidden bg-background text-foreground">
        <header className="h-14 flex items-center justify-between border-b bg-card px-4 sticky top-0 z-40">
          <Link to="/" aria-label="Return to BlueTuskr landing page">
            <img src={logoDark} alt="BlueTuskr" className="h-8 object-contain" />
          </Link>
          <div className="flex items-center gap-2">
            <LanguageSelector />
            <Button variant="ghost" size="icon" className="relative" onClick={() => navigate('/dashboard/notifications')}>
              <Bell className="h-5 w-5 text-muted-foreground" />
              <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
            </Button>
          </div>
        </header>
        <main className="flex-1 p-4 overflow-y-auto overflow-x-hidden pb-20">
          <Outlet />
        </main>
        <BottomNav />
        <FloatingSupport bottomNavVisible />
      </div>
    );
  }

  // Tablet: dropdown menu in header
  if (isTablet) {
    return (
      <div className="bt-app-theme min-h-screen flex flex-col w-full overflow-x-hidden bg-background text-foreground">
        <TabletHeader />
        <main className="flex-1 p-4 sm:p-6 overflow-y-auto overflow-x-hidden">
          <Outlet />
        </main>
        <FloatingSupport />
      </div>
    );
  }

  // Desktop: full sidebar
  return (
    <SidebarProvider>
      <div className="bt-app-theme min-h-screen flex w-full overflow-x-hidden bg-background text-foreground">
        <DashboardSidebar />
        <div className="flex-1 flex flex-col min-w-0">
          <header className="h-14 flex items-center justify-between border-b bg-card px-4">
            <div className="flex items-center">
              <SidebarTrigger className="mr-4" />
              <Link to="/" aria-label="Return to BlueTuskr landing page">
                <img src={logoDark} alt="BlueTuskr" className="h-8 object-contain" />
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <LanguageSelector />
              <Button variant="ghost" size="icon" className="relative" onClick={() => navigate('/dashboard/notifications')}>
                <Bell className="h-5 w-5 text-muted-foreground" />
                <span className="absolute top-1 right-1 w-2 h-2 bg-destructive rounded-full" />
              </Button>
            </div>
          </header>
          <main className="flex-1 p-4 sm:p-6 overflow-y-auto overflow-x-hidden">
            <Outlet />
          </main>
        </div>
        <FloatingSupport />
      </div>
    </SidebarProvider>
  );
}
