import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useAuth } from '@/context/AuthContext';
import { fetchProfile, updateProfile, type ProfileData } from '@/lib/profileStore';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Separator } from '@/components/ui/separator';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { getSuperAdmin, getSuperAdminPassword, hasSuperAdminAccess, updateSuperAdmin } from '@/lib/userStore';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import {
  UserCircle, Copy, Mail, Lock, KeyRound, LogOut, Eye, EyeOff, Pencil, Check, X, Ticket,
  ChevronRight, type LucideIcon,
} from 'lucide-react';

interface InfoRowProps {
  icon: LucideIcon;
  label: string;
  value: string;
  field: string;
  iconColor: string;
  isEditing: boolean;
  editValue: string;
  canEdit?: boolean;
  isPassword?: boolean;
  onEdit: () => void;
  onEditValueChange: (value: string) => void;
  onSave: () => void;
  onCancel: () => void;
}

function InfoRow({
  icon: Icon,
  label,
  value,
  field,
  iconColor,
  isEditing,
  editValue,
  canEdit = true,
  isPassword = false,
  onEdit,
  onEditValueChange,
  onSave,
  onCancel,
}: InfoRowProps) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="group flex min-h-[56px] items-center gap-4 py-2">
      <Icon className={`h-5 w-5 shrink-0 ${iconColor}`} aria-hidden="true" />
      <div className="min-w-0 flex-1">
        <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">{label}</p>
        {isEditing ? (
          <div className="mt-1 flex items-center gap-2">
            <Input
              value={editValue}
              onChange={event => onEditValueChange(event.target.value)}
              type={isPassword && !visible ? 'password' : 'text'}
              placeholder={field === 'password' ? 'Enter a new password' : undefined}
              className="h-9 max-w-md text-sm"
              autoFocus
            />
            {isPassword && (
              <button
                type="button"
                aria-label={visible ? 'Hide password' : 'Show password'}
                onClick={() => setVisible(!visible)}
                className="text-slate-500 hover:text-slate-800"
              >
                {visible ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            )}
            <button type="button" aria-label={`Save ${label}`} onClick={onSave} className="text-green-600 hover:text-green-700">
              <Check className="h-4 w-4" />
            </button>
            <button type="button" aria-label={`Cancel ${label} edit`} onClick={onCancel} className="text-destructive hover:text-destructive/80">
              <X className="h-4 w-4" />
            </button>
          </div>
        ) : (
          <p className="mt-0.5 truncate text-base font-medium text-slate-900">
            {isPassword && !visible ? '••••••••' : value || '—'}
          </p>
        )}
      </div>
      {!isEditing && canEdit && (
        <button
          type="button"
          aria-label={`Edit ${label}`}
          onClick={onEdit}
          className="shrink-0 rounded-full p-2 text-slate-500 opacity-0 transition hover:bg-orange-50 hover:text-primary focus-visible:opacity-100 group-hover:opacity-100"
        >
          <Pencil className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}

export default function Profile() {
  const { user, updateUser, logout } = useAuth();
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [editField, setEditField] = useState<string | null>(null);
  const [editValue, setEditValue] = useState('');
  const [confirmDialog, setConfirmDialog] = useState(false);
  const [cloudProfile, setCloudProfile] = useState<ProfileData | null>(null);

  const isSuperAdminUser = hasSuperAdminAccess(user?.email, user?.role);

  useEffect(() => {
    if (user && !isSuperAdminUser) {
      fetchProfile(user.id).then(setCloudProfile);
    }
  }, [user, isSuperAdminUser]);

  if (!user) return null;

  const invitationCode = isSuperAdminUser
    ? getSuperAdmin().invitationCode
    : cloudProfile?.invitation_code || '';
  const transactionPassword = isSuperAdminUser
    ? ''
    : cloudProfile?.transaction_password || '';

  const handleAvatarChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      toast.error('Image must be under 2MB');
      return;
    }

    const reader = new FileReader();
    reader.onloadend = async () => {
      if (typeof reader.result !== 'string') {
        toast.error('Profile photo could not be read.');
        return;
      }

      const saved = await updateProfile(user.id, { avatar_url: reader.result });
      if (!saved) {
        toast.error('Profile photo could not be saved to the server.');
        return;
      }
      updateUser({ avatar: reader.result });
      toast.success('Profile photo updated and synced.');
    };
    reader.readAsDataURL(file);
  };

  const startEdit = (field: string, currentValue: string) => {
    setEditField(field);
    setEditValue(field === 'password' ? '' : currentValue);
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
        const { data, error } = await supabase.functions.invoke('superadmin-sync-password', {
          body: {
            mode: 'change',
            email: getSuperAdmin().email,
            currentPassword: getSuperAdminPassword(),
            newPassword: editValue,
          },
        });
        if (error || data?.error) {
          toast.error(data?.error || 'Could not update password');
          return;
        }
        updateSuperAdmin({ password: editValue });
      }
    } else if (editField === 'password') {
      const { error } = await supabase.auth.updateUser({ password: editValue });
      if (error) {
        toast.error(`Password update failed: ${error.message}`);
        return;
      }
    } else {
      const profileUpdates: Partial<ProfileData> = {
        name: editField === 'name' ? editValue : undefined,
        username: editField === 'username' ? editValue : undefined,
        email: editField === 'email' ? editValue : undefined,
        transaction_password: editField === 'transactionPassword' ? editValue : undefined,
      };
      const updates = Object.fromEntries(
        Object.entries(profileUpdates).filter(([, value]) => value !== undefined),
      ) as Partial<ProfileData>;

      if (!await updateProfile(user.id, updates)) {
        toast.error('Profile update could not be saved to the server.');
        return;
      }
      const updatedProfile = await fetchProfile(user.id);
      if (updatedProfile) setCloudProfile(updatedProfile);

      if (editField === 'name') updateUser({ name: editValue });
      else if (editField === 'email') updateUser({ email: editValue });
      else if (editField === 'username') updateUser({ username: editValue });
    }

    toast.success(`${editField === 'password' ? 'Password' : editField.charAt(0).toUpperCase() + editField.slice(1)} updated!`);
    setEditField(null);
    setEditValue('');
  };

  const cancelEdit = () => {
    setEditField(null);
    setEditValue('');
  };

  const copyCode = async () => {
    if (!invitationCode) {
      toast.error('Referral code is not available yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(invitationCode);
      toast.success('Referral code copied!');
    } catch {
      toast.error('Referral code could not be copied.');
    }
  };

  const handleLogout = async () => {
    await logout();
    navigate('/signin', { replace: true });
  };

  return (
    <div className="w-full animate-fade-in pb-8">
      <section>
        <div className="h-24 rounded-t-2xl bg-gradient-to-r from-orange-100 via-orange-50 to-white sm:h-24" />
        <div className="-mt-10 px-4 pb-8 sm:px-7">
          <div className="flex flex-wrap items-end gap-x-4 gap-y-3">
            <div className="relative">
              <input ref={fileInputRef} type="file" accept="image/*" onChange={handleAvatarChange} className="hidden" />
              <img
                src={user.avatar || '/profile-avatar.png'}
                alt={user.name}
                className="h-20 w-20 rounded-full border-4 border-white bg-white object-cover shadow-md"
              />
              <button
                type="button"
                aria-label="Change profile photo"
                onClick={() => fileInputRef.current?.click()}
                className="absolute -bottom-1 -right-1 flex h-9 w-9 items-center justify-center rounded-full border border-slate-200 bg-white text-blue-600 shadow-sm transition hover:bg-orange-50"
              >
                <Pencil className="h-4 w-4" strokeWidth={1.8} />
              </button>
            </div>
            <button
              type="button"
              onClick={() => startEdit('name', user.name)}
              className="mb-2 flex shrink-0 items-center gap-1 text-sm font-medium text-slate-500 transition hover:text-primary"
            >
              Update personal info <ChevronRight className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-7 max-w-[34rem] space-y-3">
            <InfoRow
              icon={UserCircle}
              label="Full Name"
              value={user.name}
              field="name"
              iconColor="text-blue-500"
              isEditing={editField === 'name'}
              editValue={editValue}
              onEdit={() => startEdit('name', user.name)}
              onEditValueChange={setEditValue}
              onSave={saveEdit}
              onCancel={cancelEdit}
            />
            <InfoRow
              icon={UserCircle}
              label="Username"
              value={user.username}
              field="username"
              iconColor="text-violet-500"
              isEditing={editField === 'username'}
              editValue={editValue}
              onEdit={() => startEdit('username', user.username)}
              onEditValueChange={setEditValue}
              onSave={saveEdit}
              onCancel={cancelEdit}
            />
            <div className="group flex min-h-[56px] items-center gap-4 py-2">
              <Ticket className="h-5 w-5 shrink-0 text-rose-500" aria-hidden="true" />
              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-medium uppercase tracking-wide text-slate-500">Invitation Code</p>
                <p className="mt-0.5 truncate font-mono text-base font-medium text-slate-900">{invitationCode || '—'}</p>
              </div>
              <button
                type="button"
                aria-label="Copy referral code"
                onClick={copyCode}
                className="shrink-0 rounded-full p-2 text-slate-500 transition hover:bg-orange-50 hover:text-primary"
              >
                <Copy className="h-4 w-4" />
              </button>
            </div>
            <InfoRow
              icon={Mail}
              label="Email"
              value={user.email}
              field="email"
              iconColor="text-green-500"
              isEditing={editField === 'email'}
              editValue={editValue}
              onEdit={() => startEdit('email', user.email)}
              onEditValueChange={setEditValue}
              onSave={saveEdit}
              onCancel={cancelEdit}
            />
            <InfoRow
              icon={Lock}
              label="Password"
              value="••••••••"
              field="password"
              iconColor="text-rose-500"
              isPassword
              isEditing={editField === 'password'}
              editValue={editValue}
              onEdit={() => startEdit('password', '')}
              onEditValueChange={setEditValue}
              onSave={saveEdit}
              onCancel={cancelEdit}
            />
            <InfoRow
              icon={KeyRound}
              label="Withdraw Password"
              value={transactionPassword}
              field="transactionPassword"
              iconColor="text-amber-500"
              isPassword
              canEdit={!isSuperAdminUser}
              isEditing={editField === 'transactionPassword'}
              editValue={editValue}
              onEdit={() => startEdit('transactionPassword', transactionPassword)}
              onEditValueChange={setEditValue}
              onSave={saveEdit}
              onCancel={cancelEdit}
            />
          </div>
        </div>
      </section>

      <div className="mt-6 md:hidden">
        <Separator className="mb-3" />
        <Button variant="ghost" onClick={() => setConfirmDialog(true)} className="w-full justify-center text-destructive hover:bg-destructive/5">
          <LogOut className="mr-2 h-4 w-4" />
          Sign out
        </Button>
      </div>

      <Dialog open={confirmDialog} onOpenChange={setConfirmDialog}>
        <DialogContent className="max-w-[320px] rounded-xl">
          <DialogHeader>
            <DialogTitle className="text-center font-display">Confirm Logout</DialogTitle>
          </DialogHeader>
          <p className="text-center text-sm text-muted-foreground">Are you sure you want to logout?</p>
          <div className="mt-2 flex gap-2">
            <Button variant="outline" className="flex-1" onClick={() => setConfirmDialog(false)}>Cancel</Button>
            <Button variant="destructive" className="flex-1" onClick={handleLogout}>Logout</Button>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}
