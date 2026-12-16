import { useNavigate } from 'react-router-dom';
import { LayoutDashboard, Send, FileText, Wallet, UserCircle, LogOut, ChevronRight } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { Card } from '@/components/ui/card';

const items = [
  { title: 'Dashboard', url: '/dashboard', icon: LayoutDashboard },
  { title: 'Starting', url: '/dashboard/submit', icon: Send },
  { title: 'Records', url: '/dashboard/records', icon: FileText },
  { title: 'Wallet', url: '/dashboard/wallet', icon: Wallet },
  { title: 'Profile', url: '/dashboard/profile', icon: UserCircle },
];

export default function More() {
  const navigate = useNavigate();
  const { logout } = useAuth();

  const handleLogout = async () => {
    await logout();
    navigate('/signin', { replace: true });
  };

  return (
    <div className="max-w-2xl mx-auto space-y-4">
      <h1 className="text-2xl font-bold">More</h1>
      <Card className="divide-y divide-border overflow-hidden">
        {items.map((it) => (
          <button
            key={it.url}
            onClick={() => navigate(it.url)}
            className="w-full flex items-center gap-3 px-4 py-4 hover:bg-accent/50 transition-colors text-left"
          >
            <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
              <it.icon className="h-5 w-5 text-primary" />
            </div>
            <span className="flex-1 font-semibold">{it.title}</span>
            <ChevronRight className="h-5 w-5 text-muted-foreground" />
          </button>
        ))}
        <button
          onClick={handleLogout}
          className="w-full flex items-center gap-3 px-4 py-4 hover:bg-destructive/10 transition-colors text-left"
        >
          <div className="w-10 h-10 rounded-lg bg-destructive/10 flex items-center justify-center">
            <LogOut className="h-5 w-5 text-destructive" />
          </div>
          <span className="flex-1 font-semibold text-destructive">Logout</span>
          <ChevronRight className="h-5 w-5 text-muted-foreground" />
        </button>
      </Card>
    </div>
  );
}