import { useState, useEffect } from 'react';
import { MEMBERSHIP_LABELS, type MembershipLevel } from '@/types/membership';
import { MEMBERSHIP_LIMITS } from '@/types/membership';
import { Input } from '@/components/ui/input';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from '@/components/ui/dialog';
import { Accordion, AccordionContent, AccordionItem, AccordionTrigger } from '@/components/ui/accordion';
import { Search, Eye, EyeOff, DollarSign, Ban, Mail, Hash, Users, Key, Star, Pencil, Trash2, MapPin, Plus, Minus, ShieldCheck, Save, Phone, ArrowUpCircle, LogIn } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { applyAdminFundsAdjustment, adminUpdateProfile, fetchAllProfiles, fetchProfile, mapProfileRow, updateProfile, resolveReferrerCloud, type ProfileData } from '@/lib/profileStore';
import { addSubmission, loadSubmissions } from '@/lib/submissionStore';
import { addTransaction } from '@/lib/transactionStore';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { hasSuperAdminAccess, isAdminRole, SUPER_ADMIN_EMAIL } from '@/lib/userStore';

export default function AdminUsers() {
  const navigate = useNavigate();
  const { user: currentAdmin } = useAuth();
  const isSuperAdminViewer = hasSuperAdminAccess(currentAdmin?.email, currentAdmin?.role);
  const [users, setUsers] = useState<ProfileData[]>([]);
  const [search, setSearch] = useState('');
  const [selectedUser, setSelectedUser] = useState<ProfileData | null>(null);
  const [fundsUser, setFundsUser] = useState<ProfileData | null>(null);
  const [fundsAmount, setFundsAmount] = useState('');
  const [fundsMode, setFundsMode] = useState<'add' | 'deduct'>('add');
  const [fundsTarget, setFundsTarget] = useState<'balance' | 'today' | 'on_hold'>('balance');
  const [editUser, setEditUser] = useState<ProfileData | null>(null);
  const [editForm, setEditForm] = useState({ name: '', username: '', email: '', phone: '', password: '', transactionPassword: '', creditScore: '' });
  const [referrerNames, setReferrerNames] = useState<Record<string, string>>({});
  const [showTxPassword, setShowTxPassword] = useState(false);
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [showEditPassword, setShowEditPassword] = useState(false);
  const [upgradeUser, setUpgradeUser] = useState<ProfileData | null>(null);
  const [upgradeLevel, setUpgradeLevel] = useState<MembershipLevel>('silver');
  const [impersonating, setImpersonating] = useState(false);

  const loadUsers = async () => {
    // Ensure we have an authenticated Supabase session before querying,
    // otherwise RLS will return zero rows and the admin sees an empty list.
    const { data: { session } } = await supabase.auth.getSession();
    if (!session) {
      return; // keep existing cached users on screen
    }
    const profiles = await fetchAllProfiles();
    if (profiles.length > 0 || users.length === 0) {
      setUsers(profiles);
    }
    // Batch resolve referrer names from already-loaded profiles
    const names: Record<string, string> = {};
    for (const p of profiles) {
      if (p.referred_by && !referrerNames[p.referred_by] && !names[p.referred_by]) {
        const referrer = profiles.find(r => r.invitation_code === p.referred_by);
        if (referrer) {
          names[p.referred_by] = referrer.name;
        }
      }
    }
    if (Object.keys(names).length > 0) {
      setReferrerNames(prev => ({ ...prev, ...names }));
    }
  };

  useEffect(() => {
    loadUsers();

    // Realtime subscription
    const channel = supabase
      .channel('admin-profiles-realtime')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'profiles' }, (payload: any) => {
        if (payload.eventType === 'DELETE') {
          const deletedUserId = payload.old?.user_id;
          if (deletedUserId) setUsers(prev => prev.filter(profile => profile.user_id !== deletedUserId));
          return;
        }
        if (!payload.new?.user_id) return;
        const updatedProfile = mapProfileRow(payload.new);
        setUsers(prev => {
          const exists = prev.some(profile => profile.user_id === updatedProfile.user_id);
          if (exists) {
            return prev.map(profile => profile.user_id === updatedProfile.user_id ? updatedProfile : profile);
          }
          return [updatedProfile, ...prev];
        });
      })
      .subscribe();

    // Re-load whenever the Supabase auth session becomes available / refreshes.
    // Super admin is restored from localStorage instantly on page load, but the
    // Supabase auth session may not be ready yet — without an authenticated
    // session, RLS blocks `profiles` reads and the list appears empty.
    const { data: { subscription } } = supabase.auth.onAuthStateChange((event) => {
      if (event === 'SIGNED_IN' || event === 'INITIAL_SESSION') {
        window.setTimeout(() => {
          loadUsers();
        }, 0);
      }
    });

    // Safety retry: if first load returned empty (no session yet), try again shortly.
    const retry = setTimeout(() => { loadUsers(); }, 800);

    return () => {
      supabase.removeChannel(channel);
      subscription.unsubscribe();
      clearTimeout(retry);
    };
  }, []);

  useEffect(() => {
    if (selectedUser) {
      const updated = users.find(u => u.user_id === selectedUser.user_id);
      if (updated) setSelectedUser(updated);
    }
  }, [users]);

  const baseFiltered = users.filter(u =>
    u.email.toLowerCase() !== SUPER_ADMIN_EMAIL &&
    !isAdminRole(u.role) &&
    (u.name.toLowerCase().includes(search.toLowerCase()) ||
    u.email.toLowerCase().includes(search.toLowerCase()) ||
    u.username.toLowerCase().includes(search.toLowerCase()))
  );
  const realAccounts = baseFiltered.filter(u => !u.is_training);
  const virtualAccounts = baseFiltered.filter(u => u.is_training);
  const filtered = baseFiltered;
  const activeFundsUser = fundsUser ? users.find(u => u.user_id === fundsUser.user_id) ?? fundsUser : null;

  const membershipColor = (m: MembershipLevel) => {
    const colors: Record<MembershipLevel, string> = {
      trial: 'bg-teal-600 text-white',
      normal: 'bg-muted text-muted-foreground',
      silver: 'bg-membership-silver text-white',
      gold: 'bg-membership-gold text-white',
      platinum: 'bg-membership-platinum text-white',
      diamond: 'bg-membership-diamond text-white',
    };
    return colors[m];
  };

  const getInitials = (name: string) =>
    name.split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2);

  const initialsColor = (index: number) => {
    const colors = ['bg-primary', 'bg-accent', 'bg-membership-gold', 'bg-membership-diamond'];
    return colors[index % colors.length];
  };

  const handleSuspendToggle = async (userId: string) => {
    const user = users.find(u => u.user_id === userId);
    if (!user) return;
    const newStatus = user.status === 'active' ? 'suspended' : 'active';
    await updateProfile(userId, { status: newStatus });
    toast[newStatus === 'suspended' ? 'warning' : 'success'](
      `${user.name} ${newStatus === 'suspended' ? 'suspended' : 'unsuspended'}`
    );
  };

  const handleFundsSubmit = async () => {
    const amount = parseFloat(fundsAmount);
    if (!fundsUser || isNaN(amount) || amount <= 0) {
      toast.error('Enter a valid amount');
      return;
    }

    const latestProfile = await fetchProfile(fundsUser.user_id);
    if (!latestProfile) {
      toast.error('Failed to load the latest balance');
      return;
    }

    // Today's Earnings adjustment — insert a synthetic submission entry
    if (fundsTarget === 'today') {
      const signed = fundsMode === 'add' ? amount : -amount;
      const ok = await addSubmission({
        userId: fundsUser.user_id,
        productName: fundsMode === 'add' ? 'Admin Earnings Adjustment' : 'Admin Earnings Deduction',
        productImage: '',
        cost: 0,
        commission: 0,
        profit: signed,
        submittedAt: new Date().toISOString(),
        group: '',
        isPremium: false,
      });
      if (!ok) { toast.error('Failed to update today\'s earnings'); return; }
      await loadSubmissions(fundsUser.user_id);
      toast.success(`$${amount.toFixed(2)} ${fundsMode === 'add' ? 'added to' : 'deducted from'} today's earnings`);
      setFundsUser(null);
      setFundsAmount('');
      return;
    }

    // On-Hold balance adjustment
    if (fundsTarget === 'on_hold') {
      const next = fundsMode === 'add'
        ? latestProfile.on_hold_balance + amount
        : Math.max(0, latestProfile.on_hold_balance - amount);
      const ok = await adminUpdateProfile(fundsUser.user_id, { on_hold_balance: next });
      if (!ok) { toast.error('Failed to update on-hold balance'); return; }
      await loadUsers();
      toast.success(`On-hold balance ${fundsMode === 'add' ? 'increased' : 'decreased'} to $${next.toFixed(2)}`);
      setFundsUser(null);
      setFundsAmount('');
      return;
    }

    const result = await applyAdminFundsAdjustment(fundsUser.user_id, amount, fundsMode);
    if (!result) {
      toast.error('Failed to update funds');
      return;
    }

    await loadUsers();

    // On admin add to balance: generate a deposit history entry + a user notification
    if (fundsMode === 'add') {
      const now = new Date();
      const clearedNegative = result.applied_to_negative > 0;
      const cryptoLabel = 'USDT-TRC20';
      const notifTitle = clearedNegative ? 'Negative Balance Cleared' : 'Deposit Received';
      const notifMsg = clearedNegative
        ? `$${result.applied_to_negative.toFixed(2)} has been applied to clear your negative balance${result.moved_to_on_hold > 0 ? `, and $${result.moved_to_on_hold.toFixed(2)} moved to on-hold balance` : ''}.`
        : `$${amount.toFixed(2)} has been deposited to your wallet.`;
      const randHex = (n: number) => Array.from({length: n}, () => Math.floor(Math.random()*16).toString(16)).join('');
      const fakeHash = '0x' + randHex(4) + '...' + randHex(4);
      const fakeTracking = randHex(10).toUpperCase();
      try {
        await addTransaction({
          userId: fundsUser.user_id,
          userName: fundsUser.name,
          type: 'deposit',
          crypto: cryptoLabel,
          amount,
          status: 'approved',
          tracking: fakeTracking,
          date: now.toISOString(),
          txHash: fakeHash,
        });
      } catch (e) { console.error('deposit history insert failed', e); }
      try {
        const key = `dm_user_notifications_${fundsUser.user_id}`;
        const existing = JSON.parse(localStorage.getItem(key) || '[]');
        existing.unshift({
          id: 'dep-' + Date.now(),
          type: 'notification',
          title: notifTitle,
          message: notifMsg,
          date: now.toISOString().split('T')[0],
          active: true,
        });
        localStorage.setItem(key, JSON.stringify(existing.slice(0, 100)));
      } catch (e) { console.error('notification save failed', e); }
    }

    if (fundsMode === 'deduct') {
      toast.success(`$${amount.toFixed(2)} deducted instantly. New balance: $${result.balance.toFixed(2)}`);
    } else if (latestProfile.balance < 0) {
      if (result.moved_to_on_hold > 0) {
        toast.success(`Negative cleared instantly and $${result.moved_to_on_hold.toFixed(2)} moved to on-hold balance.`);
      } else {
        toast.success(`$${result.applied_to_negative.toFixed(2)} applied to the negative balance. Remaining negative: $${Math.abs(result.balance).toFixed(2)}`);
      }
    } else {
      toast.success(`$${amount.toFixed(2)} added instantly. New balance: $${result.balance.toFixed(2)}`);
    }

    setFundsUser(null);
    setFundsAmount('');
  };

  const openEditDialog = (u: ProfileData) => {
    setEditUser(u);
    setEditForm({
      name: u.name,
      username: u.username,
      email: u.email,
      phone: u.phone || '',
      password: u.login_password || '',
      transactionPassword: u.transaction_password,
      creditScore: String(u.credit_score),
    });
    setShowEditPassword(false);
  };

  const handleEditSubmit = async () => {
    if (!editUser) return;
    if (!editForm.name.trim() || !editForm.username.trim()) {
      toast.error('Name and username are required');
      return;
    }

    const changes: string[] = [];
    if (editForm.name !== editUser.name) changes.push('Name');
    if (editForm.username !== editUser.username) changes.push('Username');
    if (editForm.email !== editUser.email) changes.push('Email');
    if (editForm.phone !== (editUser.phone || '')) changes.push('Phone');
    if (editForm.transactionPassword !== editUser.transaction_password) changes.push('Transaction Password');
    if (editForm.creditScore !== String(editUser.credit_score)) changes.push('Credit Score');

    const passwordChanged = !!editForm.password && editForm.password !== (editUser.login_password || '');
    if (changes.length === 0 && !passwordChanged) {
      toast.info('No changes made');
      setEditUser(null);
      return;
    }

    const newEmail = editForm.email.trim();
    const newUsername = editForm.username.trim();
    const newName = editForm.name.trim();
    const emailChanged = newEmail !== editUser.email;
    const usernameChanged = newUsername !== editUser.username;
    const nameChanged = newName !== editUser.name;

    // Profile-only fields; login identity fields are updated through the backend function so auth stays in sync
    const updates: Partial<ProfileData> & { credit_score?: number } = {
      phone: editForm.phone.trim(),
      transaction_password: editForm.transactionPassword,
      credit_score: parseInt(editForm.creditScore) || 0,
    };
    if (!emailChanged) (updates as any).email = newEmail;
    if (!usernameChanged) (updates as any).username = newUsername;
    if (!nameChanged) (updates as any).name = newName;

    await updateProfile(editUser.user_id, updates);

    if (passwordChanged || emailChanged || usernameChanged || nameChanged) {
      const body: Record<string, unknown> = { userId: editUser.user_id };
      if (passwordChanged) body.password = editForm.password;
      if (emailChanged) body.email = newEmail;
      if (usernameChanged) body.username = newUsername;
      if (nameChanged) body.name = newName;
      const { error: pwErr } = await supabase.functions.invoke('admin-update-password', { body });
      if (pwErr) {
        toast.error('Login credential update failed: ' + pwErr.message);
        return;
      } else {
        if (passwordChanged) changes.push('Password');
      }
    }
    toast.success(`${editUser.name}'s account updated: ${changes.join(', ')}`, { duration: 5000 });
    setEditUser(null);
  };

  const handleDeleteUser = async (userId: string) => {
    const { error } = await supabase.from('profiles').delete().eq('user_id', userId);
    if (error) {
      toast.error('Failed to delete user');
      return;
    }
    setSelectedUser(null);
    toast.success('User deleted successfully');
  };

  const handleLoginAsUser = async (targetUserId: string) => {
    setImpersonating(true);
    try {
      const targetProfile = users.find(profile => profile.user_id === targetUserId) || await fetchProfile(targetUserId);
      if (!targetProfile) {
        toast.error('User profile not found');
        setImpersonating(false);
        return;
      }

      sessionStorage.setItem('dm_impersonated_user', JSON.stringify({
        id: targetProfile.user_id,
        name: targetProfile.name,
        username: targetProfile.username,
        email: targetProfile.email,
        role: 'user',
        membership: targetProfile.membership,
        joinedAt: targetProfile.joined_at?.split('T')[0] || '',
        avatar: targetProfile.avatar_url || undefined,
      }));
      sessionStorage.setItem('dm_impersonating', 'true');
      window.dispatchEvent(new Event('dm_impersonation_changed'));
      setSelectedUser(null);
      toast.success('Viewing user account — admin session remains active');
      navigate('/dashboard');
    } catch (err) {
      toast.error('Impersonation failed');
      setImpersonating(false);
    }
  };

  return (
    <div className="space-y-4 animate-fade-in">
      <h1 className="font-display text-2xl font-bold">User Management</h1>

      <div className="relative">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
        <Input placeholder="Search users..." value={search} onChange={e => setSearch(e.target.value)} className="pl-10" />
      </div>

      {filtered.length === 0 && (
        <div className="text-center py-20 text-muted-foreground">
          <Users className="h-12 w-12 mx-auto mb-3 opacity-40" />
          <p className="text-lg font-medium">No registered users yet</p>
          <p className="text-sm">Users will appear here once they sign up</p>
        </div>
      )}

      {filtered.length > 0 && (() => {
        // Pair real accounts with their referred virtual accounts on the same row
        const pairedRows: { real: typeof realAccounts[number] | null; virtual: typeof virtualAccounts[number] | null }[] = [];
        const matchedVirtualIds = new Set<string>();

        // Match each real account to its virtual/training referral
        for (const real of realAccounts) {
          const virtual = virtualAccounts.find(v => v.referred_by === real.invitation_code);
          if (virtual) matchedVirtualIds.add(virtual.id);
          pairedRows.push({ real, virtual: virtual || null });
        }
        // Add unmatched virtual accounts
        for (const v of virtualAccounts) {
          if (!matchedVirtualIds.has(v.id)) {
            pairedRows.push({ real: null, virtual: v });
          }
        }

        return (
          <div className="space-y-2">
            {/* Column Headers */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="flex items-center gap-2 px-1">
                <div className="h-2.5 w-2.5 rounded-full bg-green-500" />
                <h2 className="text-sm font-bold text-foreground">Real Accounts</h2>
                <Badge variant="outline" className="text-[10px] ml-auto">{realAccounts.length}</Badge>
              </div>
              <div className="flex items-center gap-2 px-1">
                <div className="h-2.5 w-2.5 rounded-full bg-amber-500" />
                <h2 className="text-sm font-bold text-foreground">Virtual Accounts</h2>
                <Badge variant="outline" className="text-[10px] ml-auto">{virtualAccounts.length}</Badge>
              </div>
            </div>

            {/* Paired Rows */}
            {pairedRows.map((row, idx) => (
              <div key={idx} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {/* Real Account — LEFT */}
                <div className="rounded-xl border bg-card overflow-hidden">
                  {row.real ? (
                    <div className="flex items-center gap-3 px-4 py-3">
                      <button onClick={() => isSuperAdminViewer && setSelectedUser(row.real!)} disabled={!isSuperAdminViewer} className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80 transition-opacity text-left disabled:cursor-default disabled:hover:opacity-100">
                        <div className={`h-9 w-9 rounded-full ${initialsColor(idx)} flex items-center justify-center text-white font-bold text-xs shrink-0`}>
                          {getInitials(row.real.name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">{row.real.name}</p>
                          <p className="text-[10px] text-muted-foreground">Real Account</p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <Badge className={`text-[10px] px-2 py-0.5 ${membershipColor(row.real.membership)}`}>
                          {MEMBERSHIP_LABELS[row.real.membership].toUpperCase()}
                        </Badge>
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Login as User" onClick={() => handleLoginAsUser(row.real!.user_id)} disabled={impersonating}>
                          <LogIn className="h-3.5 w-3.5 text-primary" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-center py-3 text-xs text-muted-foreground">—</p>
                  )}
                </div>
                {/* Virtual Account — RIGHT */}
                <div className="rounded-xl border bg-card overflow-hidden">
                  {row.virtual ? (
                    <div className="flex items-center gap-3 px-4 py-3">
                      <button onClick={() => isSuperAdminViewer && setSelectedUser(row.virtual!)} disabled={!isSuperAdminViewer} className="flex items-center gap-3 flex-1 min-w-0 hover:opacity-80 transition-opacity text-left disabled:cursor-default disabled:hover:opacity-100">
                        <div className={`h-9 w-9 rounded-full ${initialsColor(idx + 100)} flex items-center justify-center text-white font-bold text-xs shrink-0`}>
                          {getInitials(row.virtual.name)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-sm text-foreground truncate">{row.virtual.name}</p>
                          <p className="text-[10px] text-muted-foreground">Virtual Account</p>
                        </div>
                      </button>
                      <div className="flex items-center gap-1 shrink-0">
                        <Badge className={`text-[10px] px-2 py-0.5 ${membershipColor(row.virtual.membership)}`}>
                          {MEMBERSHIP_LABELS[row.virtual.membership].toUpperCase()}
                        </Badge>
                        <Button variant="ghost" size="icon" className="h-7 w-7" title="Login as User" onClick={() => handleLoginAsUser(row.virtual!.user_id)} disabled={impersonating}>
                          <LogIn className="h-3.5 w-3.5 text-primary" />
                        </Button>
                      </div>
                    </div>
                  ) : (
                    <p className="text-center py-3 text-xs text-muted-foreground">—</p>
                  )}
                </div>
              </div>
            ))}

            {pairedRows.length === 0 && (
              <p className="text-center py-8 text-xs text-muted-foreground">No accounts found</p>
            )}
          </div>
        );
      })()}

      {/* View User Detail Dialog */}
      <Dialog open={!!selectedUser && !editUser} onOpenChange={() => { setSelectedUser(null); setShowTxPassword(false); }}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{selectedUser?.is_training ? 'Virtual Account Details' : 'Real Account Details'}</DialogTitle>
            <DialogDescription>Viewing {selectedUser?.is_training ? 'virtual' : 'real'} account for {selectedUser?.name}</DialogDescription>
          </DialogHeader>
          {selectedUser && (
            <div className="space-y-5">
              <div className="flex items-center gap-3">
                <div className="h-14 w-14 rounded-full bg-primary flex items-center justify-center text-white font-bold text-lg">
                  {getInitials(selectedUser.name)}
                </div>
                <div>
                  <p className="font-bold text-lg">{selectedUser.name}</p>
                  <p className="text-sm text-muted-foreground">{selectedUser.phone || 'No phone'}</p>
                </div>
              </div>

              {selectedUser.location && (
                <div className="flex items-center gap-2 text-sm rounded-lg bg-primary/5 p-3 border border-primary/10">
                  <MapPin className="h-4 w-4 text-primary" />
                  <div>
                    <p className="text-xs text-muted-foreground">Current Location</p>
                    <p className="font-medium text-foreground">{selectedUser.location}</p>
                  </div>
                </div>
              )}

              <div className="space-y-4 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Mail className="h-3 w-3" /> Email</p>
                  <p className="font-medium">{selectedUser.email || 'Not set'}</p>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-xs text-muted-foreground">Phone</p><p className="font-medium">{selectedUser.phone || '—'}</p></div>
                  <div><p className="text-xs text-muted-foreground">Invitation Code</p><p className="font-mono font-medium">{selectedUser.invitation_code}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-xs text-muted-foreground">Role</p><Badge variant="outline" className="text-xs mt-1">User</Badge></div>
                  <div><p className="text-xs text-muted-foreground">Credit Score</p><p className="font-medium">{selectedUser.credit_score}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-xs text-muted-foreground">Wallet Balance</p><p className="font-bold text-green-500">${selectedUser.balance.toFixed(2)}</p></div>
                  <div><p className="text-xs text-muted-foreground">On Hold Balance</p><p className="font-bold text-amber-600">${selectedUser.on_hold_balance.toFixed(2)}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-xs text-muted-foreground">Status</p>
                    {selectedUser.status === 'active'
                      ? <Badge className="text-xs mt-1 bg-green-500/20 text-green-600 border-green-500/30">Active</Badge>
                      : <Badge className="text-xs mt-1 bg-destructive/20 text-destructive border-destructive/30">Suspended</Badge>
                    }
                  </div>
                  <div><p className="text-xs text-muted-foreground">Negative State</p><p className="font-medium">{selectedUser.negative_cleared ? 'Cleared' : 'Active / None'}</p></div>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <div><p className="text-xs text-muted-foreground">Joined</p><p className="font-medium">{new Date(selectedUser.joined_at).toLocaleDateString()}</p></div>
                  <div><p className="text-xs text-muted-foreground">Referred By</p><p className="font-medium">{selectedUser.referred_by ? (referrerNames[selectedUser.referred_by] || selectedUser.referred_by) : '—'}</p></div>
                </div>
                {(() => {
                  const total = selectedUser.lifetime_submissions || 0;
                  const limit = MEMBERSHIP_LIMITS[selectedUser.membership] || 30;
                  const perDay = limit * 2;
                  const daysCompleted = Math.floor(total / perDay);
                  return (
                    <div className="grid grid-cols-2 gap-4 rounded-lg border border-primary/20 bg-primary/5 p-3">
                      <div>
                        <p className="text-xs text-muted-foreground">Submission Count</p>
                        <p className="font-bold text-primary">{total}</p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">Resets on level upgrade · cannot be edited</p>
                      </div>
                      <div>
                        <p className="text-xs text-muted-foreground">Day Count</p>
                        <p className="font-bold text-primary">
                          {daysCompleted > 0 ? `Day ${daysCompleted} completed` : 'Day 0'}
                        </p>
                        <p className="text-[10px] text-muted-foreground mt-0.5">{perDay} submissions = 1 day ({MEMBERSHIP_LABELS[selectedUser.membership]})</p>
                      </div>
                    </div>
                  );
                })()}
                <div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Key className="h-3 w-3" /> Transaction Password</p>
                  <div className="flex items-center gap-2">
                    <p className="font-mono font-bold">{showTxPassword ? selectedUser.transaction_password : '••••••'}</p>
                    <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowTxPassword(p => !p)}>
                      {showTxPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                    </Button>
                  </div>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground flex items-center gap-1"><Key className="h-3 w-3" /> Login Password</p>
                  <div className="flex items-center gap-2">
                    <p className="font-mono font-bold break-all">{selectedUser.login_password ? (showLoginPassword ? selectedUser.login_password : '••••••') : <span className="text-muted-foreground italic font-normal">Not set by admin</span>}</p>
                    {selectedUser.login_password && (
                      <Button variant="ghost" size="icon" className="h-6 w-6" onClick={() => setShowLoginPassword(p => !p)}>
                        {showLoginPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                      </Button>
                    )}
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-2 flex-wrap">
                <Button size="sm" variant="outline" className="text-xs" onClick={() => openEditDialog(selectedUser)}>
                  <Pencil className="h-3 w-3 mr-1" /> Edit
                </Button>
                <Button size="sm" variant="outline" className="text-xs" onClick={() => { setFundsUser(selectedUser); setFundsMode('add'); setFundsAmount(''); }}>
                  <DollarSign className="h-3 w-3 mr-1" /> Funds
                </Button>
                <Button size="sm" variant="outline" className="text-xs text-primary border-primary/30 hover:bg-primary/10" onClick={() => { setUpgradeUser(selectedUser); setUpgradeLevel((Object.keys(MEMBERSHIP_LABELS) as MembershipLevel[]).find(l => l !== selectedUser.membership && l !== 'normal') || 'silver'); }}>
                  <ArrowUpCircle className="h-3 w-3 mr-1" /> Upgrade
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className={`text-xs ${selectedUser.status === 'active' ? 'text-destructive border-destructive/30 hover:bg-destructive/10' : 'text-green-600 border-green-500/30 hover:bg-green-500/10'}`}
                  onClick={() => handleSuspendToggle(selectedUser.user_id)}
                >
                  {selectedUser.status === 'active' ? <><Ban className="h-3 w-3 mr-1" /> Suspend</> : <><ShieldCheck className="h-3 w-3 mr-1" /> Unsuspend</>}
                </Button>
                <Button size="sm" variant="outline" className="text-xs text-destructive border-destructive/30 hover:bg-destructive/10" onClick={() => handleDeleteUser(selectedUser.user_id)}>
                  <Trash2 className="h-3 w-3 mr-1" /> Delete
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="text-xs border-primary/30 hover:bg-primary/10"
                  onClick={() => handleLoginAsUser(selectedUser.user_id)}
                  disabled={impersonating}
                >
                  <LogIn className="h-3 w-3 mr-1" /> {impersonating ? 'Logging in...' : 'Login as User'}
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Edit User Dialog */}
      <Dialog open={!!editUser} onOpenChange={() => setEditUser(null)}>
        <DialogContent className="max-w-md max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Edit User</DialogTitle>
            <DialogDescription>Editing {editUser?.name}'s account details</DialogDescription>
          </DialogHeader>
          {editUser && (
            <div className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Full Name</Label>
                <Input id="edit-name" value={editForm.name} onChange={e => setEditForm(f => ({ ...f, name: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-username">Username</Label>
                <Input id="edit-username" value={editForm.username} onChange={e => setEditForm(f => ({ ...f, username: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input id="edit-email" type="email" value={editForm.email} onChange={e => setEditForm(f => ({ ...f, email: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone Number</Label>
                <Input id="edit-phone" value={editForm.phone} onChange={e => setEditForm(f => ({ ...f, phone: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-password">Login Password <span className="text-xs text-muted-foreground">(visible to admins)</span></Label>
                <div className="relative">
                  <Input id="edit-password" type={showEditPassword ? 'text' : 'password'} value={editForm.password} onChange={e => setEditForm(f => ({ ...f, password: e.target.value }))} placeholder="Enter password" className="pr-10" />
                  <Button type="button" variant="ghost" size="icon" className="absolute right-1 top-1/2 -translate-y-1/2 h-7 w-7" onClick={() => setShowEditPassword(p => !p)}>
                    {showEditPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </Button>
                </div>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-txpass">Transaction Password</Label>
                <Input id="edit-txpass" value={editForm.transactionPassword} onChange={e => setEditForm(f => ({ ...f, transactionPassword: e.target.value }))} />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-credit">Credit Score</Label>
                <Input id="edit-credit" type="number" min="0" max="100" value={editForm.creditScore} onChange={e => setEditForm(f => ({ ...f, creditScore: e.target.value }))} />
              </div>
            </div>
          )}
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setEditUser(null)}>Cancel</Button>
            <Button size="sm" onClick={handleEditSubmit}>
              <Save className="h-3 w-3 mr-1" /> Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Funds Dialog */}
      <Dialog open={!!fundsUser} onOpenChange={() => setFundsUser(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Manage Funds</DialogTitle>
            <DialogDescription>{activeFundsUser?.name} — Balance: ${activeFundsUser?.balance.toFixed(2)} · On Hold: ${activeFundsUser?.on_hold_balance.toFixed(2)}</DialogDescription>
          </DialogHeader>
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-2">
              <Button variant={fundsMode === 'add' ? 'default' : 'outline'} size="sm" onClick={() => setFundsMode('add')} className="text-xs">
                <Plus className="h-3 w-3 mr-1" /> Add Funds
              </Button>
              <Button variant={fundsMode === 'deduct' ? 'default' : 'outline'} size="sm" onClick={() => setFundsMode('deduct')}
                className={`text-xs ${fundsMode === 'deduct' ? 'bg-destructive hover:bg-destructive/90' : ''}`}>
                <Minus className="h-3 w-3 mr-1" /> Deduct Funds
              </Button>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Apply To</label>
              <div className="grid grid-cols-3 gap-2">
                {([
                  { key: 'balance', label: 'Balance' },
                  { key: 'today', label: "Today's Earnings" },
                  { key: 'on_hold', label: 'On Hold' },
                ] as const).map(opt => (
                  <Button
                    key={opt.key}
                    variant={fundsTarget === opt.key ? 'default' : 'outline'}
                    size="sm"
                    onClick={() => setFundsTarget(opt.key)}
                    className={`text-[11px] px-2 ${fundsTarget === opt.key && fundsMode === 'deduct' ? 'bg-destructive hover:bg-destructive/90' : ''}`}
                  >
                    {opt.label}
                  </Button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-xs text-muted-foreground mb-1 block">Amount ($)</label>
              <Input type="number" placeholder="0.00" min="0" step="0.01" value={fundsAmount} onChange={e => setFundsAmount(e.target.value)} />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setFundsUser(null)}>Cancel</Button>
            <Button size="sm" onClick={handleFundsSubmit}
              className={fundsMode === 'deduct' ? 'bg-destructive hover:bg-destructive/90' : ''}>
              {fundsMode === 'add' ? 'Add' : 'Deduct'} ${fundsAmount || '0.00'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Upgrade Dialog */}
      <Dialog open={!!upgradeUser} onOpenChange={() => setUpgradeUser(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Upgrade Membership</DialogTitle>
            <DialogDescription>
              {upgradeUser?.name} — Current: {upgradeUser ? MEMBERSHIP_LABELS[upgradeUser.membership] : ''}
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3">
            <Label>Select New Level</Label>
            <Accordion type="single" collapsible className="w-full rounded-lg border bg-card divide-y">
              {(Object.keys(MEMBERSHIP_LABELS) as MembershipLevel[]).map(level => {
                const isCurrent = level === upgradeUser?.membership;
                const isSelected = upgradeLevel === level && !isCurrent;
                return (
                  <AccordionItem key={level} value={level} className="border-0">
                    <AccordionTrigger className="px-3 py-2 text-sm hover:no-underline">
                      <div className="flex items-center gap-2">
                        <span className={`inline-block h-2 w-2 rounded-full ${isCurrent ? 'bg-emerald-500' : isSelected ? 'bg-primary' : 'bg-muted-foreground/30'}`} />
                        <span className="font-semibold">{MEMBERSHIP_LABELS[level]}</span>
                        {isCurrent && <span className="ml-1 text-[10px] uppercase tracking-wider text-emerald-600 font-bold">Current</span>}
                        {isSelected && <span className="ml-1 text-[10px] uppercase tracking-wider text-primary font-bold">Selected</span>}
                      </div>
                    </AccordionTrigger>
                    <AccordionContent className="px-3 pb-3">
                      {isCurrent ? (
                        <p className="text-xs text-muted-foreground">This is the user's current membership level.</p>
                      ) : (
                        <div className="flex items-center justify-between gap-2">
                          <p className="text-xs text-muted-foreground">Move user to <strong>{MEMBERSHIP_LABELS[level]}</strong>.</p>
                          <Button
                            size="sm"
                            className={`text-xs ${membershipColor(level)}`}
                            onClick={() => setUpgradeLevel(level)}
                          >
                            Select
                          </Button>
                        </div>
                      )}
                    </AccordionContent>
                  </AccordionItem>
                );
              })}
            </Accordion>
          </div>
          <DialogFooter>
            <Button variant="outline" size="sm" onClick={() => setUpgradeUser(null)}>Cancel</Button>
            <Button size="sm" disabled={!upgradeUser || upgradeLevel === upgradeUser?.membership} onClick={async () => {
              if (!upgradeUser) return;
              await updateProfile(upgradeUser.user_id, { membership: upgradeLevel });
              toast.success(`${upgradeUser.name} upgraded to ${MEMBERSHIP_LABELS[upgradeLevel]}`);
              setUpgradeUser(null);
            }}>
              <ArrowUpCircle className="h-3 w-3 mr-1" /> Upgrade
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
