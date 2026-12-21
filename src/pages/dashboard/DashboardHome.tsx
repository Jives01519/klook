import { useEffect, useState } from 'react';
import { Gift, X } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useActivity } from '@/context/ActivityContext';
import { supabase } from '@/integrations/supabase/client';
import {
  fetchRegistrationBonusFromCloud,
  getRegistrationBonus,
  subscribeRegistrationBonus,
} from '@/lib/userStore';
import KlookHomeContent from '@/components/KlookHomeContent';

export default function DashboardHome() {
  const { user } = useAuth();
  const { data: activityData } = useActivity();
  const [showBonusPopup, setShowBonusPopup] = useState(false);
  const [bonus, setBonus] = useState(getRegistrationBonus);
  const [announcements, setAnnouncements] = useState<string[]>([]);

  useEffect(() => {
    let active = true;
    const loadAnnouncements = async () => {
      const { data, error } = await supabase
        .from('content_items')
        .select('message')
        .eq('type', 'announcement')
        .eq('active', true)
        .order('created_at', { ascending: false });
      if (error) {
        console.error('Unable to load announcements:', error);
        return;
      }
      if (active) setAnnouncements((data || []).map(item => item.message));
    };

    void loadAnnouncements();
    const channel = supabase
      .channel(`dashboard-announcements-${user?.id || 'guest'}`)
      .on('postgres_changes', { event: '*', schema: 'public', table: 'content_items' }, () => {
        void loadAnnouncements();
      })
      .subscribe();

    return () => {
      active = false;
      supabase.removeChannel(channel);
    };
  }, [user?.id]);

  useEffect(() => {
    let active = true;
    void fetchRegistrationBonusFromCloud()
      .then(value => { if (active) setBonus(value); })
      .catch(error => console.error('Unable to load registration bonus:', error));
    const unsubscribe = subscribeRegistrationBonus(value => setBonus(value));
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  useEffect(() => {
    if (localStorage.getItem('dm_first_login') !== 'true') return;
    setShowBonusPopup(true);
    localStorage.removeItem('dm_first_login');
    const timer = window.setTimeout(() => setShowBonusPopup(false), 10000);
    return () => window.clearTimeout(timer);
  }, []);

  if (!user) return null;

  return (
    <div className="klook-app-theme bg-background text-foreground">
      {showBonusPopup && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/20 p-4">
          <section role="dialog" aria-modal="true" aria-labelledby="welcome-bonus-title" className="relative w-full max-w-sm space-y-4 rounded-2xl border border-klook-line bg-white p-7 text-center shadow-xl">
            <button type="button" aria-label="Close welcome bonus" onClick={() => setShowBonusPopup(false)} className="absolute right-3 top-3 rounded-full p-1 text-slate-500 hover:bg-slate-100">
              <X className="h-5 w-5" />
            </button>
            <span className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-orange-50 text-primary"><Gift className="h-7 w-7" /></span>
            <h2 id="welcome-bonus-title" className="text-xl font-extrabold">Welcome bonus</h2>
            <p className="text-sm text-muted-foreground">A little extra joy has been added to your wallet.</p>
            <p className="text-4xl font-black text-primary">${bonus.amount.toFixed(2)}</p>
          </section>
        </div>
      )}
      <KlookHomeContent
        currentLevel={user.membership}
        membershipRows={activityData.membershipData}
        membershipBenefits={activityData.employeeLevels}
        isAuthenticated
        showUserPanelSections
        showMembershipLevels
        announcements={announcements}
      />
    </div>
  );
}
