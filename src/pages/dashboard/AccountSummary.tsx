import { useCallback, useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { fetchProfile, type ProfileData } from '@/lib/profileStore';
import { loadSubmissions } from '@/lib/submissionStore';
import { Wallet, TrendingUp, Snowflake } from 'lucide-react';

export default function AccountSummary() {
  const { user } = useAuth();
  const location = useLocation();
  const isProfitPage = location.pathname === '/dashboard/profit';
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [todayProfit, setTodayProfit] = useState(0);

  const loadSummary = useCallback(async () => {
    if (!user) return;
    const [profileData, submissions] = await Promise.all([
      fetchProfile(user.id),
      loadSubmissions(user.id),
    ]);
    if (profileData) setProfile(profileData);
    const today = new Date().toISOString().split('T')[0];
    setTodayProfit(submissions
      .filter(submission => submission.submittedAt?.startsWith(today))
      .reduce((total, submission) => total + submission.profit, 0));
  }, [user]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  if (isProfitPage) {
    return (
      <div className="mx-auto max-w-3xl space-y-4 animate-fade-in">
        <div>
          <h1 className="font-display text-xl font-black">Profit</h1>
          <p className="mt-0.5 text-xs text-muted-foreground">Today's profit summary</p>
        </div>
        <div className="rounded-xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/15 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-primary/20 bg-primary/10">
              <TrendingUp className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Profit</p>
              <p className="font-display text-2xl font-black">${todayProfit.toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-3xl space-y-4 animate-fade-in">
      <div>
        <h1 className="font-display text-xl font-black">Balance</h1>
        <p className="mt-0.5 text-xs text-muted-foreground">Manage and view your account balance</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 to-primary/15 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-primary/20 bg-primary/10">
              <Wallet className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Balance</p>
              <p className="font-display text-2xl font-black">${(profile?.balance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </div>
        <div className="rounded-xl border-2 border-sky-200 bg-sky-50 p-5">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border-2 border-sky-200 bg-white">
              <Snowflake className="h-5 w-5 text-sky-600" />
            </div>
            <div>
              <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Frozen Amount</p>
              <p className="font-display text-2xl font-black text-sky-700">${(profile?.on_hold_balance ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2 })}</p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
