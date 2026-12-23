import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useEffect, useState } from 'react';
import { fetchProfile } from '@/lib/profileStore';
import { loadSubmissions } from '@/lib/submissionStore';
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
  useSidebar,
} from '@/components/ui/sidebar';
import { NavLink } from '@/components/NavLink';
import KlookHeader from '@/components/KlookHeader';
import KlookLogo from '@/components/KlookLogo';
import { useIsMobile, useIsTablet } from '@/hooks/use-mobile';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Button } from '@/components/ui/button';
import {
  Home, Send, FileText, Wallet, LogOut, Menu, MoreHorizontal, TrendingUp,
  ArrowDownToLine, ArrowUpFromLine, CalendarCheck, Headset, Settings, Bell,
} from 'lucide-react';

const menuItems = [
  { title: 'Home', url: '/dashboard', icon: Home },
  { title: 'Balance', url: '/dashboard/balance', icon: Wallet },
  { title: "Today's profit", url: '/dashboard/profit', icon: TrendingUp },
  { title: 'Hotel Booking', url: '/dashboard/submit', icon: Send },
  { title: 'Deposit', url: '/dashboard/wallet/deposit', icon: ArrowDownToLine },
  { title: 'Withdraw', url: '/dashboard/wallet/withdraw', icon: ArrowUpFromLine },
  { title: 'Hotel Stay Records', url: '/dashboard/records', icon: FileText },
  { title: 'Hospitality Rewards', url: '/dashboard/rewards', icon: CalendarCheck },
  { title: 'Notifications', url: '/dashboard/notifications', icon: Bell },
  { title: 'Hotel Support', url: '/dashboard/faq', icon: Headset },
  { title: 'Profile', url: '/dashboard/profile', icon: Settings },
];

const profileMenuItems = menuItems.filter(item =>
  item.title !== 'Hospitality Rewards' && item.title !== 'Notifications',
);

const bottomNavItems = [
  { title: 'Home', url: '/dashboard', icon: Home },
  { title: 'Hotel Booking', url: '/dashboard/submit', icon: Send },
  { title: 'Stay History', url: '/dashboard/records', icon: FileText },
  { title: 'More', url: '/dashboard/more', icon: MoreHorizontal },
];

function useAccountSummary() {
  const { user } = useAuth();
  const [balance, setBalance] = useState(0);
  const [profit, setProfit] = useState(0);

  useEffect(() => {
    if (!user) return;
    let active = true;

    const loadSummary = async () => {
      const [profile, submissions] = await Promise.all([
        fetchProfile(user.id),
        loadSubmissions(user.id),
      ]);
      if (!active) return;
      setBalance(profile?.balance ?? 0);
      const today = new Date().toISOString().split('T')[0];
      setProfit(submissions
        .filter(submission => submission.submittedAt?.startsWith(today))
        .reduce((total, submission) => total + submission.profit, 0));
    };

    void loadSummary();
    return () => {
      active = false;
    };
  }, [user]);

  return { balance, profit };
}

function GoBackToHome() {
  const navigate = useNavigate();
  const location = useLocation();
  if (location.pathname === '/dashboard') return null;

  return (
    <div className="mb-4 flex justify-end">
      <Button
        type="button"
        variant="outline"
        size="sm"
        className="gap-2 border-2 font-bold"
        onClick={() => navigate('/dashboard')}
      >
        <Home className="h-4 w-4" />
        Go back to Home
      </Button>
    </div>
  );
}

function BottomNav() {
  const location = useLocation();
  const navigate = useNavigate();

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-white safe-area-bottom shadow-[0_-5px_20px_rgba(17,24,39,0.06)]">
      <div className="flex h-[66px] items-center justify-around px-2">
        {bottomNavItems.map(item => {
          const isActive = item.url === '/dashboard'
            ? location.pathname === '/dashboard'
            : location.pathname.startsWith(item.url);
          return (
            <button key={item.title} onClick={() => navigate(item.url)} className={`flex h-full flex-1 flex-col items-center justify-center gap-1 transition-colors ${isActive ? 'text-primary' : 'text-slate-500 hover:text-slate-800'}`}>
              <span className={`grid h-8 w-11 place-items-center rounded-xl ${isActive ? 'bg-orange-50' : ''}`}>
                <item.icon className={`h-5 w-5 ${isActive ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
              </span>
              <span className={`text-[10px] leading-tight ${isActive ? 'font-bold' : 'font-medium'}`}>{item.title}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

function TabletHeader({ showNavigation }: { showNavigation: boolean }) {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const { balance, profit } = useAccountSummary();

  const menu = (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="outline" size="icon" aria-label="Open dashboard navigation" className="border-klook-line bg-white">
          <Menu className="h-5 w-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        {menuItems.map(item => (
          <DropdownMenuItem key={item.title} onSelect={() => navigate(item.url)} className={location.pathname === item.url ? 'bg-orange-50 text-primary' : ''}>
            <item.icon className="mr-2 h-4 w-4" />
            <span className="flex-1">{item.title}</span>
            {item.title === 'Balance' && (
              <span className="ml-3 text-xs font-bold text-destructive">${balance.toFixed(2)}</span>
            )}
            {item.title === "Today's profit" && (
              <span className="ml-3 text-xs font-bold text-destructive">${profit.toFixed(2)}</span>
            )}
          </DropdownMenuItem>
        ))}
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => navigate('/dashboard/rewards')}>Events &amp; rewards</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/dashboard/certificate')}>Certificate</DropdownMenuItem>
        <DropdownMenuItem onSelect={() => navigate('/dashboard/about')}>About Klook</DropdownMenuItem>
        <DropdownMenuSeparator />
        <DropdownMenuItem onSelect={() => void logout()}><LogOut className="mr-2 h-4 w-4" /> Sign out</DropdownMenuItem>
      </DropdownMenuContent>
    </DropdownMenu>
  );

  return <KlookHeader user={user} leading={showNavigation ? menu : undefined} />;
}

function DashboardSidebar() {
  const { state } = useSidebar();
  const collapsed = state === 'collapsed';
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { balance, profit } = useAccountSummary();

  const handleLogout = async () => {
    await logout();
    navigate('/signin', { replace: true });
  };

  return (
    <Sidebar collapsible="icon" className="border-r border-border bg-white">
      <SidebarContent className="flex h-full flex-col bg-white">
        <div className="p-4">
          {!collapsed && <KlookLogo imageClassName="h-9" />}
        </div>
        <SidebarGroup>
          <SidebarGroupLabel className="text-slate-500">Your account</SidebarGroupLabel>
          <SidebarGroupContent>
            <SidebarMenu>
              {profileMenuItems.map(item => (
                <SidebarMenuItem key={item.title}>
                  <SidebarMenuButton asChild>
                    <NavLink
                      to={item.url}
                      end={item.url === '/dashboard'}
                      className="text-slate-700 hover:bg-slate-50"
                      activeClassName="bg-orange-50 text-primary font-bold"
                    >
                      <item.icon className="mr-2 h-4 w-4" />
                      {!collapsed && <span>{item.title}</span>}
                      {!collapsed && item.title === 'Balance' && (
                        <span className="ml-auto text-xs font-bold text-destructive">${balance.toFixed(2)}</span>
                      )}
                      {!collapsed && item.title === "Today's profit" && (
                        <span className="ml-auto text-xs font-bold text-destructive">${profit.toFixed(2)}</span>
                      )}
                    </NavLink>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroupContent>
        </SidebarGroup>

        <div className="mt-auto border-t border-border p-4">
          <Button variant="ghost" size="sm" onClick={handleLogout} className="w-full justify-start text-slate-600 hover:bg-slate-50 hover:text-slate-900">
            <LogOut className="mr-2 h-4 w-4" />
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
  const { user } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/dashboard';
  const isStarting = location.pathname === '/dashboard/submit';
  const isDailyEvents = location.pathname === '/dashboard/rewards';
  const isFullScreenDashboardPage = isStarting || isDailyEvents;
  const showAccountSidebar = location.pathname === '/dashboard/profile' || location.pathname === '/dashboard/faq';

  if (isMobile) {
    return (
      <div className="klook-app-theme flex min-h-screen w-full flex-col overflow-x-hidden bg-white text-foreground">
        {!isFullScreenDashboardPage && <KlookHeader user={user} />}
        <main className={`flex-1 overflow-x-hidden ${isHome || isFullScreenDashboardPage ? '' : 'p-4'} pb-20`}>
          {!isHome && <GoBackToHome />}
          <Outlet />
        </main>
        <BottomNav />
      </div>
    );
  }

  if (isTablet) {
    return (
      <div className="klook-app-theme flex min-h-screen w-full flex-col overflow-x-hidden bg-white text-foreground">
        {!isFullScreenDashboardPage && <TabletHeader showNavigation={showAccountSidebar} />}
        <main className={`flex-1 overflow-x-hidden ${isHome || isFullScreenDashboardPage ? '' : 'p-4 sm:p-6'}`}>
          {!isHome && <GoBackToHome />}
          <Outlet />
        </main>
      </div>
    );
  }

  return (
    <SidebarProvider>
      <div className="klook-app-theme flex min-h-screen w-full overflow-x-hidden bg-white text-foreground">
        {showAccountSidebar && <DashboardSidebar />}
        <div className="flex min-w-0 flex-1 flex-col">
          {!showAccountSidebar && !isFullScreenDashboardPage && <KlookHeader user={user} />}
          <main className={`flex-1 overflow-x-hidden ${isHome || isFullScreenDashboardPage ? '' : 'p-4 sm:p-6'}`}>
            {!isHome && <GoBackToHome />}
            <Outlet />
          </main>
        </div>
      </div>
    </SidebarProvider>
  );
}
