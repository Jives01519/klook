import { useState, useRef, useEffect, useMemo } from 'react';
import { useAuth } from '@/context/AuthContext';
import { fetchProfile, updateProfile, type ProfileData } from '@/lib/profileStore';
import { getTodaySubmissions } from '@/lib/submissionStore';
import { useNavigate } from 'react-router-dom';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { MEMBERSHIP_LABELS } from '@/types/membership';
import { MembershipBadge } from '@/components/MembershipBadge';
import { getRegisteredUsers, getTrainingAccounts, updateRegisteredUser, updateSuperAdmin, getSuperAdmin, getSuperAdminPassword, hasSuperAdminAccess } from '@/lib/userStore';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  UserCircle, Camera, Copy, Shield, Star, Mail, Lock, KeyRound, ArrowLeft,
  Calendar, CreditCard, ArrowDownToLine, ArrowUpFromLine, Activity,
  Award, HelpCircle, FileText, LogOut, Eye, EyeOff, Pencil, Check, X, DollarSign, ChevronDown, CalendarCheck, ChevronRight
} from 'lucide-react';

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Edit states
  const [editField, setEditField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showTxPassword, setShowTxPassword] = useState(false);
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [cloudProfile, setCloudProfile] = useState<ProfileData | null>(null);
  const [accountOpen, setAccountOpen] = useState(true);

  const isSuperAdminUser = hasSuperAdminAccess(user?.email, user?.role);

  useEffect(() => {
    if (user && !isSuperAdminUser) {
      fetchProfile(user.id).then(p => setCloudProfile(p));
    }
  }, [user, isSuperAdminUser]);

  if (!user) return null;

  // Build fullUser from cloud profile or super admin
  const fullUser = isSuperAdminUser
    ? { invitationCode: getSuperAdmin().invitationCode, password: getSuperAdminPassword(), transactionPassword: '', balance: 0, creditScore: 0, phone: '', status: 'active' as const }
    : cloudProfile
      ? { invitationCode: cloudProfile.invitation_code, password: '', transactionPassword: cloudProfile.transaction_password, balance: cloudProfile.balance, creditScore: cloudProfile.credit_score, phone: cloudProfile.phone, status: cloudProfile.status }
      : null;

  const membershipColor: Record<string, string> = {
    normal: 'bg-gray-500',
    silver: 'bg-slate-400',
    gold: 'bg-yellow-500',
    platinum: 'bg-purple-500',
    diamond: 'bg-cyan-400',
  };

  const handleAvatarChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be under 2MB');
      return;
    }
    const reader = new FileReader();
    reader.onloadend = async () => {
      const dataUrl = reader.result as string;
      const saved = await updateProfile(user?.id || '', { avatar_url: dataUrl });
      if (!saved) {
        toast.error('Profile photo could not be saved to the server.');
        return;
      }
      updateUser({ avatar: dataUrl });
      toast.success('Profile photo updated and synced.');
    };
    reader.readAsDataURL(file);
  };

  const startEdit = (field: string, currentValue: string) => {
    setEditField(field);
    setEditValue(currentValue);
  };

  const saveEdit = async () => {
    if (!editField || !editValue.trim()) return;

    if (isSuperAdminUser) {
      if (editField === 'name' || editField === 'username') {
        const updates = editField === 'name' ? { name: editValue } : { username: editValue };
        const { error, data } = await supabase.functions.invoke('admin-update-password', {
          body: { userId: user.id, ...updates },
        });
        if (error || data?.error) {
          toast.error(`Profile update failed: ${error?.message || data?.error}`);
          return;
        }
        updateUser(updates);
        updateSuperAdmin(updates);
      } else if (editField === 'password') {
        const currentPassword = getSuperAdminPassword();
        const { data, error } = await supabase.functions.invoke('superadmin-sync-password', {
          body: { mode: 'change', email: getSuperAdmin().email, currentPassword, newPassword: editValue },
        });
        if (error || (data as any)?.error) {
          toast.error((data as any)?.error || 'Could not update password');
          return;
        }
        updateSuperAdmin({ password: editValue });
      }
    } else {
      // Cloud profile updates
      const profileMap: Record<string, Record<string, string>> = {
        name: { name: editValue },
        email: { email: editValue },
        username: { username: editValue },
        phone: { phone: editValue },
        transactionPassword: { transaction_password: editValue },
      };
      const cloudUpdate = profileMap[editField];
      if (cloudUpdate) {
        if (!await updateProfile(user.id, cloudUpdate as any)) {
          toast.error('Profile update could not be saved to the server.');
          return;
        }
        const updatedProfile = await fetchProfile(user.id);
        if (updatedProfile) setCloudProfile(updatedProfile);
      }
      if (editField === 'name') updateUser({ name: editValue });
      else if (editField === 'email') updateUser({ email: editValue });
      else if (editField === 'username') updateUser({ username: editValue });
    }

    toast.success(`${editField.charAt(0).toUpperCase() + editField.slice(1)} updated!`);
    setEditField(null);
    setEditValue('');
  };

  const cancelEdit = () => {
    setEditField(null);
    setEditValue('');
  };

  const copyCode = () => {
    const code = fullUser?.invitationCode || '';
    navigator.clipboard.writeText(code);
    toast.success('Referral code copied!');
  };

  const handleLogout = async () => {
    await logout();
    navigate('/signin', { replace: true });
  };

  const password = fullUser?.password || '••••••••';
  const txPassword = (fullUser as any)?.transactionPassword || '••••••••';

  const menuItems = [
    { icon: ArrowDownToLine, label: 'Deposit', color: 'text-green-500', action: () => navigate('/dashboard/wallet') },
    { icon: ArrowUpFromLine, label: 'Withdraw', color: 'text-orange-500', action: () => navigate('/dashboard/wallet') },
    { icon: Activity, label: 'Activities', color: 'text-violet-500', action: () => navigate('/dashboard/activities') },
    { icon: Award, label: 'Certification', color: 'text-cyan-500', action: () => navigate('/dashboard/certificate') },
    { icon: HelpCircle, label: 'FAQ', color: 'text-amber-500', action: () => navigate('/dashboard/faq') },
    { icon: FileText, label: 'About Us', color: 'text-blue-500', action: () => navigate('/dashboard/about') },
  ];

  // Editable row component
  const InfoRow = ({ icon: Icon, label, value, field, iconColor, canEdit = true, isPassword = false }: {
    icon: any; label: string; value: string; field?: string; iconColor?: string; canEdit?: boolean; isPassword?: boolean;
  }) => {
    const isEditing = editField === field;
    const [visible, setVisible] = useState(false);

    return (
      <div className="flex items-center justify-between py-3 px-1">
        <div className="flex items-center gap-3 flex-1 min-w-0">
          <Icon className={`h-4 w-4 shrink-0 ${iconColor || 'text-muted-foreground'}`} />
          <div className="flex-1 min-w-0">
            <p className="text-[10px] text-muted-foreground uppercase tracking-wider font-medium">{label}</p>
            {isEditing ? (
              <div className="flex items-center gap-1.5 mt-1">
                <Input
                  value={editValue}
                  onChange={e => setEditValue(e.target.value)}
                  type={isPassword && !visible ? 'password' : 'text'}
                  className="h-7 text-xs"
                  autoFocus
                />
                {isPassword && (
                  <button onClick={() => setVisible(!visible)} className="text-muted-foreground">
                    {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                  </button>
                )}
                <button onClick={saveEdit} className="text-green-500 hover:text-green-600"><Check className="h-4 w-4" /></button>
                <button onClick={cancelEdit} className="text-destructive hover:text-destructive/80"><X className="h-4 w-4" /></button>
              </div>
            ) : (
              <p className="text-sm font-semibold truncate">
                {isPassword ? (visible ? value : '••••••••') : value}
              </p>
            )}
          </div>
        </div>
        {!isEditing && canEdit && field && (
          <button onClick={() => startEdit(field, value)} className="text-primary hover:text-primary/80 ml-2">
            <Pencil className="h-3.5 w-3.5" />
          </button>
        )}
        {!isEditing && isPassword && !canEdit && (
          <button onClick={() => setVisible(!visible)} className="text-muted-foreground ml-2">
            {visible ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
          </button>
        )}
      </div>
    );
  };

  return (
    <div className="mx-auto max-w-4xl space-y-5 animate-fade-in pb-24">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" aria-label="Go back to home" onClick={() => navigate('/dashboard')} className="shrink-0 rounded-full">
          <ArrowLeft className="h-5 w-5" />
        </Button>
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-primary">Your account</p>
          <h1 className="font-display text-2xl font-black tracking-tight text-slate-900">Profile</h1>
        </div>
      </div>

      {/* Profile Header Card */}
      <Card className="overflow-hidden rounded-2xl border border-klook-line bg-white shadow-sm">
        <div className="relative h-20 bg-gradient-to-r from-orange-100 via-orange-50 to-white" />
        <CardContent className="-mt-10 px-4 pb-5 pt-0 sm:px-6">
          <div className="flex items-end gap-3">
            <div className="relative">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              {user.avatar ? (
                <img src={user.avatar} alt={user.name} className="h-[72px] w-[72px] rounded-full border-4 border-white object-cover shadow-md" />
              ) : (
                <div className="flex h-[72px] w-[72px] items-center justify-center rounded-full border-4 border-white bg-orange-50 shadow-md">
                  <UserCircle className="h-9 w-9 text-primary" />
                </div>
              )}
              <button
                type="button"
                aria-label="Change profile photo"
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-primary-foreground shadow-md transition-transform hover:scale-110"
              >
                <Camera className="h-3.5 w-3.5" />
              </button>
            </div>
            <div className="flex-1 min-w-0 pb-1">
              <h2 className="truncate font-display text-xl font-black text-slate-900">{user.name}</h2>
              <div className="flex items-center gap-2 mt-0.5">
                <MembershipBadge level={user.membership} />
                <span className="truncate text-xs text-slate-500">@{user.username}</span>
              </div>
            </div>
          </div>

          {/* Stats Row */}
          <div className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-klook-line bg-slate-50 p-3 text-center">
              <p className="text-[10px] font-semibold text-slate-500">Balance</p>
              <p className="font-display text-lg font-black text-emerald-600">${((fullUser as any)?.balance ?? 0).toFixed(2)}</p>
            </div>
            <div className="rounded-xl border border-orange-200 bg-orange-50 p-3 text-center">
              <div className="mb-0.5 flex items-center justify-center gap-1">
                <DollarSign className="h-3 w-3 text-primary" />
                <p className="text-[10px] font-bold uppercase text-orange-800">Today&apos;s Earnings</p>
              </div>
              <p className="font-display text-lg font-black text-primary">${getTodaySubmissions(user.id).reduce((sum, s) => sum + s.profit, 0).toFixed(2)}</p>
            </div>
            <div className="rounded-xl border border-klook-line bg-slate-50 p-3 text-center">
              <p className="text-[10px] font-semibold text-slate-500">Member Since</p>
              <p className="font-display text-sm font-bold text-slate-900">{user.joinedAt || '—'}</p>
            </div>
          </div>

          {/* Referral Code */}
          <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <div className="flex items-center justify-between rounded-xl border border-orange-100 bg-orange-50/60 p-3">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary" />
              <div>
                <p className="text-[10px] font-medium text-slate-500">Referral Code</p>
                <p className="font-mono text-sm font-bold text-slate-900">{fullUser?.invitationCode || 'N/A'}</p>
              </div>
            </div>
            <Button variant="ghost" size="sm" onClick={copyCode} className="h-7 px-2">
              <Copy className="h-3.5 w-3.5" />
            </Button>
          </div>

          {/* Credit Score */}
          <div className="flex items-center justify-between rounded-xl border border-klook-line bg-slate-50 p-3">
            <div className="flex items-center gap-2">
              <CreditCard className="h-4 w-4 text-purple-500" />
              <div>
                <p className="text-[10px] font-medium text-slate-500">Credit Score</p>
                <p className="font-display text-sm font-black text-primary">{(fullUser as any)?.creditScore ?? 0}</p>
              </div>
            </div>
          </div>
          </div>
        </CardContent>
      </Card>

      {/* Account Details */}
      <Card className="rounded-2xl border border-klook-line bg-white shadow-sm">
        <CardContent className="p-4">
          <button
            onClick={() => setAccountOpen(o => !o)}
            className="w-full flex items-center justify-between mb-1"
            aria-expanded={accountOpen}
          >
            <h3 className="font-display font-bold text-sm">Account Details</h3>
            <ChevronDown className={`h-4 w-4 transition-transform ${accountOpen ? 'rotate-180' : ''}`} />
          </button>
          <Separator className="mb-1" />
          {accountOpen && (
            <>
          <InfoRow icon={UserCircle} label="Full Name" value={user.name} field="name" iconColor="text-blue-500" />
          <Separator />
          <InfoRow icon={UserCircle} label="Username" value={user.username} field="username" iconColor="text-violet-500" />
          <Separator />
          <InfoRow icon={Mail} label="Email" value={user.email} field="email" iconColor="text-green-500" canEdit={!isSuperAdminUser} />
          <Separator />
          <InfoRow icon={Lock} label="Password" value={password} field="password" iconColor="text-red-500" isPassword canEdit />
          <Separator />
          <InfoRow icon={KeyRound} label="Transaction Password" value={txPassword} field="transactionPassword" iconColor="text-amber-500" isPassword canEdit />
          <Separator />
          <InfoRow icon={Calendar} label="Date Joined" value={user.joinedAt} iconColor="text-cyan-500" canEdit={false} />
          <Separator />
          <InfoRow icon={Star} label="Membership Level" value={MEMBERSHIP_LABELS[user.membership]} iconColor="text-yellow-500" canEdit={false} />
          <Separator />
          <InfoRow icon={CreditCard} label="Credit Score" value={String((fullUser as any)?.creditScore ?? 0)} iconColor="text-purple-500" canEdit={false} />
            </>
          )}
        </CardContent>
      </Card>

      {/* Daily Events */}
      <Card className="rounded-2xl border border-klook-line bg-white shadow-sm">
        <CardContent className="p-2">
          <button
            onClick={() => navigate('/dashboard/rewards')}
            className="w-full flex items-center justify-between py-3 px-3 hover:bg-muted/50 rounded-lg transition-colors"
          >
            <div className="flex items-center gap-3">
              <CalendarCheck className="h-4.5 w-4.5 text-primary" />
              <span className="text-sm font-semibold">Daily Events</span>
            </div>
            <ChevronRight className="h-4 w-4 text-muted-foreground" />
          </button>
        </CardContent>
      </Card>

      {/* Quick Menu */}
      <Card className="rounded-2xl border border-klook-line bg-white shadow-sm">
        <CardContent className="p-2">
          {menuItems.map((item, i) => (
            <div key={item.label}>
              <button
                onClick={item.action}
                className="w-full flex items-center gap-3 py-3 px-3 hover:bg-muted/50 rounded-lg transition-colors"
              >
                <item.icon className={`h-4.5 w-4.5 ${item.color}`} />
                <span className="text-sm font-semibold">{item.label}</span>
              </button>
              {i < menuItems.length - 1 && <Separator />}
            </div>
          ))}
        </CardContent>
      </Card>

      {/* Logout */}
      <Card className="rounded-2xl border border-red-200 bg-white shadow-sm">
        <CardContent className="p-2">
          <button
            onClick={() => setConfirmDialog(true)}
            className="w-full flex items-center justify-center gap-2 py-3 text-destructive hover:bg-destructive/5 rounded-lg transition-colors"
          >
            <LogOut className="h-4 w-4" />
            <span className="text-sm font-bold">Logout</span>
          </button>
        </CardContent>
      </Card>

      {/* Logout Confirmation */}
      <Dialog open={confirmDialog} onOpenChange={setConfirmDialog}>
        <DialogContent className="max-w-[320px] rounded-xl">
          <DialogHeader>
            <DialogTitle className="font-display text-center">Confirm Logout</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-muted-foreground text-center">Are you sure you want to logout?</p>
          <div className="flex gap-2 mt-2">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmDialog(false)}>Cancel</Button>
            <Button variant="destructive" className="flex-1" onClick={handleLogout}>Logout</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
