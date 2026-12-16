import { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { LogOut } from 'lucide-react';
import { toast } from 'sonner';

export default function ImpersonationBanner() {
  const [active, setActive] = useState(false);
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    setActive(sessionStorage.getItem('dm_impersonating') === 'true');
  }, []);

  if (!active) return null;

  const handleExit = async () => {
    setExiting(true);
    sessionStorage.removeItem('dm_impersonating');
    sessionStorage.removeItem('dm_impersonated_user');
    window.dispatchEvent(new Event('dm_impersonation_changed'));
    toast.success('Returned to admin session');
    window.location.assign('/admin/users');
  };

  return (
    <div className="fixed top-0 left-0 right-0 z-[9999] bg-primary text-primary-foreground text-center py-1.5 px-4 text-xs font-semibold flex items-center justify-center gap-3 shadow-md">
      <span>👁️ Admin viewing mode — You are viewing this user without changing your admin login</span>
      <Button
        size="sm"
        variant="secondary"
        className="h-6 text-[10px] px-2"
        onClick={handleExit}
        disabled={exiting}
      >
        <LogOut className="h-3 w-3 mr-1" />
        {exiting ? 'Exiting...' : 'Exit to Admin'}
      </Button>
    </div>
  );
}
