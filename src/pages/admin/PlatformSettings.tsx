import { useState, useEffect } from 'react';
import { ArrowLeft, Gift, Wallet, MessageCircle, Send, ChevronDown, ChevronRight, Pen, Save, Wrench, UserPlus, Image, BarChart3, ShieldCheck, Upload, Trash2, Loader2, Video, Gamepad2, CalendarX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useNavigate } from 'react-router-dom';
import { getRegistrationBonus, fetchRegistrationBonusFromCloud, saveRegistrationBonusToCloud, subscribeRegistrationBonus, getWalletAddresses, getWhatsAppNumber, fetchWhatsAppNumberFromCloud, saveWhatsAppNumberToCloud, subscribeWhatsAppNumber, getTelegramSupportUrl, fetchTelegramSupportUrlFromCloud, saveTelegramSupportUrlToCloud, subscribeTelegramSupportUrl, fetchWalletAddressesFromCloud, saveWalletAddressesToCloud, type DepositWalletAddresses } from '@/lib/userStore';
import { fetchPlatformSetting, savePlatformSetting, subscribePlatformSetting, fetchPlatformClosed, savePlatformClosed, subscribePlatformClosed, fetchTrialEnabled, saveTrialEnabled, subscribeTrialEnabled } from '@/lib/platformStateStore';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import CarouselPosters from './CarouselPosters';
import ActivityCharts from './ActivityCharts';
import EventsRewards from './EventsRewards';

interface SectionProps {
  title: string;
  subtitle: string;
  icon: React.ReactNode;
  iconBg: string;
  children: React.ReactNode;
  defaultOpen?: boolean;
  editable?: boolean;
  onSave?: () => void;
  editMode?: boolean;
  onEditToggle?: () => void;
}

function CollapsibleSection({ title, subtitle, icon, iconBg, children, defaultOpen = false, editable = false, onSave, editMode, onEditToggle }: SectionProps) {
  const [open, setOpen] = useState(defaultOpen);

  return (
    <div className="rounded-xl border bg-card overflow-hidden">
      <button
        type="button"
        className="w-full p-4 flex items-center justify-between hover:bg-muted/30 transition-colors"
        onClick={() => setOpen(v => !v)}
      >
        <div className="flex items-center gap-3">
          <div className={`h-9 w-9 rounded-full ${iconBg} flex items-center justify-center`}>
            {icon}
          </div>
          <div className="text-left">
            <p className="text-sm font-semibold">{title}</p>
            <p className="text-xs text-muted-foreground">{subtitle}</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          {editable && open && (
            <span
              role="button"
              className="p-1.5 rounded-md hover:bg-muted transition-colors"
              onClick={e => {
                e.stopPropagation();
                if (editMode && onSave) onSave();
                else onEditToggle?.();
              }}
            >
              {editMode ? <Save className="h-4 w-4 text-green-500" /> : <Pen className="h-4 w-4 text-muted-foreground" />}
            </span>
          )}
          {open ? <ChevronDown className="h-4 w-4 text-muted-foreground" /> : <ChevronRight className="h-4 w-4 text-muted-foreground" />}
        </div>
      </button>
      {open && <div className="border-t p-4">{children}</div>}
    </div>
  );
}

function BusinessLicenseSection() {
  const [licenses, setLicenses] = useState<{ name: string; url: string }[]>([]);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchLicenses = async () => {
    setLoading(true);
    const { data, error } = await supabase.storage.from('certificates').list('licenses', { sortBy: { column: 'created_at', order: 'desc' } });
    if (error) {
      console.error('Unable to load business licenses:', error);
      toast.error('Failed to load business licenses');
      setLoading(false);
      return;
    }
    const items = (data || []).filter(f => !f.name.startsWith('.')).map(f => ({
      name: f.name,
      url: supabase.storage.from('certificates').getPublicUrl(`licenses/${f.name}`).data.publicUrl,
    }));
    setLicenses(items);
    setLoading(false);
  };

  useEffect(() => {
    void fetchLicenses();
    const unsubscribe = subscribePlatformSetting('business_licenses_updated', () => { void fetchLicenses(); });
    return unsubscribe;
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please upload a JPG or PNG image'); return; }
    setUploading(true);
    const fileName = `${Date.now()}_${file.name}`;
    try {
      const { error } = await supabase.storage.from('certificates').upload(`licenses/${fileName}`, file);
      if (error) throw error;
      await savePlatformSetting('business_licenses_updated', { updatedAt: new Date().toISOString() });
      toast.success('Business license uploaded');
      await fetchLicenses();
    } catch (error) {
      console.error('Business license upload failed:', error);
      toast.error(`Upload failed: ${error instanceof Error ? error.message : 'Please try again'}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async (name: string) => {
    const { error } = await supabase.storage.from('certificates').remove([`licenses/${name}`]);
    if (error) { toast.error(`Delete failed: ${error.message}`); return; }
    try {
      await savePlatformSetting('business_licenses_updated', { updatedAt: new Date().toISOString() });
      toast.success('License removed');
      setLicenses(prev => prev.filter(l => l.name !== name));
    } catch (saveError) {
      console.error('Unable to publish business license update:', saveError);
      toast.error('License was removed, but the live update could not be published.');
    }
  };

  return (
    <CollapsibleSection
      title="Business Licenses"
      subtitle="Upload business license certificates visible to users"
      icon={<ShieldCheck className="h-4 w-4 text-emerald-500" />}
      iconBg="bg-emerald-500/10"
    >
      <div className="space-y-4">
        <label className="flex items-center gap-3 cursor-pointer hover:bg-accent/50 rounded-lg p-3 transition-colors border-2 border-dashed border-primary/30">
          {uploading ? <Loader2 className="h-5 w-5 text-primary animate-spin" /> : <Upload className="h-5 w-5 text-primary" />}
          <span className="text-sm font-medium">{uploading ? 'Uploading...' : 'Upload Business License (JPG/PNG)'}</span>
          <input type="file" accept="image/jpeg,image/png" className="hidden" onChange={handleUpload} disabled={uploading} />
        </label>

        {loading ? (
          <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : licenses.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No licenses uploaded yet</p>
        ) : (
          <div className="grid gap-3">
            {licenses.map(l => (
              <div key={l.name} className="rounded-lg border overflow-hidden">
                <img src={l.url} alt={l.name} className="w-full object-contain max-h-[400px]" />
                <div className="p-2 flex items-center justify-between border-t">
                  <span className="text-xs text-muted-foreground truncate">{l.name}</span>
                  <button onClick={() => handleDelete(l.name)} className="text-destructive hover:bg-destructive/10 rounded-lg p-1.5 transition-colors">
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </CollapsibleSection>
  );
}

function HeroVideoSection() {
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [loading, setLoading] = useState(true);

  const fetchVideo = async () => {
    setLoading(true);
    const { data, error } = await supabase.storage.from('hero-videos').list('', { sortBy: { column: 'created_at', order: 'desc' }, limit: 1 });
    if (error) {
      console.error('Unable to load hero video:', error);
      toast.error('Failed to load hero video');
      setLoading(false);
      return;
    }
    const file = (data || []).filter(f => !f.name.startsWith('.'))[0];
    if (file) {
      setVideoUrl(supabase.storage.from('hero-videos').getPublicUrl(file.name).data.publicUrl);
    } else {
      setVideoUrl(null);
    }
    setLoading(false);
  };

  useEffect(() => {
    void fetchVideo();
    const unsubscribe = subscribePlatformSetting('hero_video', () => { void fetchVideo(); });
    return unsubscribe;
  }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) { toast.error('Please upload a video file (MP4, WebM)'); return; }
    if (file.size > 50 * 1024 * 1024) { toast.error('Video must be under 50MB'); return; }
    setUploading(true);

    try {
      const { data: existing, error: listError } = await supabase.storage.from('hero-videos').list('');
      if (listError) throw listError;
      const toRemove = (existing || []).filter(f => !f.name.startsWith('.')).map(f => f.name);

      const fileName = `hero-bg-${Date.now()}.${file.name.split('.').pop()}`;
      const { error } = await supabase.storage.from('hero-videos').upload(fileName, file);
      if (error) throw error;
      const url = supabase.storage.from('hero-videos').getPublicUrl(fileName).data.publicUrl;
      await savePlatformSetting('hero_video', { url, updatedAt: new Date().toISOString() });
      if (toRemove.length > 0) {
        const { error: removeError } = await supabase.storage.from('hero-videos').remove(toRemove);
        if (removeError) {
          console.error('Unable to remove previous hero videos:', removeError);
          toast.error('New hero video is live, but previous video files could not be removed.');
        } else {
          toast.success('Hero video uploaded successfully');
        }
      } else {
        toast.success('Hero video uploaded successfully');
      }
      await fetchVideo();
    } catch (error) {
      console.error('Hero video upload failed:', error);
      toast.error(`Upload failed: ${error instanceof Error ? error.message : 'Please try again'}`);
    } finally {
      setUploading(false);
      e.target.value = '';
    }
  };

  const handleDelete = async () => {
    const { data, error: listError } = await supabase.storage.from('hero-videos').list('');
    if (listError) { toast.error(`Delete failed: ${listError.message}`); return; }
    const toRemove = (data || []).filter(f => !f.name.startsWith('.')).map(f => f.name);
    if (toRemove.length > 0) {
      const { error } = await supabase.storage.from('hero-videos').remove(toRemove);
      if (error) { toast.error(`Delete failed: ${error.message}`); return; }
    }
    try {
      await savePlatformSetting('hero_video', { url: '', updatedAt: new Date().toISOString() });
      toast.success('Hero video removed');
      setVideoUrl(null);
    } catch (error) {
      console.error('Unable to publish hero video removal:', error);
      toast.error('Hero video was removed, but the live update could not be published.');
    }
  };

  return (
    <CollapsibleSection
      title="Hero Background Video"
      subtitle="Upload a slow-motion video for the landing page hero section"
      icon={<Video className="h-4 w-4 text-pink-500" />}
      iconBg="bg-pink-500/10"
    >
      <div className="space-y-4">
        <label className="flex items-center gap-3 cursor-pointer hover:bg-accent/50 rounded-lg p-3 transition-colors border-2 border-dashed border-primary/30">
          {uploading ? <Loader2 className="h-5 w-5 text-primary animate-spin" /> : <Upload className="h-5 w-5 text-primary" />}
          <span className="text-sm font-medium">{uploading ? 'Uploading...' : 'Upload Video (MP4/WebM, max 50MB)'}</span>
          <input type="file" accept="video/mp4,video/webm" className="hidden" onChange={handleUpload} disabled={uploading} />
        </label>

        {loading ? (
          <div className="flex justify-center py-6"><Loader2 className="h-6 w-6 animate-spin text-primary" /></div>
        ) : videoUrl ? (
          <div className="rounded-lg border overflow-hidden">
            <video src={videoUrl} controls className="w-full max-h-[300px]" />
            <div className="p-2 flex items-center justify-between border-t">
              <span className="text-xs text-muted-foreground">Current hero video</span>
              <button onClick={handleDelete} className="text-destructive hover:bg-destructive/10 rounded-lg p-1.5 transition-colors">
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          </div>
        ) : (
          <p className="text-sm text-muted-foreground text-center py-4">No hero video uploaded yet. The hero will use a static background image.</p>
        )}
      </div>
    </CollapsibleSection>
  );
}

export default function PlatformSettings() {
  const navigate = useNavigate();
  const [maintenance, setMaintenance] = useState(false);
  const [registrations, setRegistrations] = useState(true);
  const [closedToday, setClosedToday] = useState(false);
  const [trialEnabled, setTrialEnabled] = useState(false);
  const [bonus, setBonus] = useState(getRegistrationBonus);
  const [bonusAmount, setBonusAmount] = useState(bonus.amount.toString());
  const [bonusEditing, setBonusEditing] = useState(false);

  useEffect(() => {
    let active = true;
    fetchPlatformSetting('maintenance_mode', { enabled: false })
      .then(value => { if (active) setMaintenance(!!value.enabled); })
      .catch(error => { console.error('Unable to load maintenance mode:', error); toast.error('Failed to load maintenance mode'); });
    const unsubscribe = subscribePlatformSetting<{ enabled: boolean }>('maintenance_mode', value => {
      if (active) setMaintenance(!!value?.enabled);
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    let active = true;
    fetchPlatformSetting('registrations_allowed', { enabled: true })
      .then(value => { if (active) setRegistrations(!!value.enabled); })
      .catch(error => { console.error('Unable to load registration setting:', error); toast.error('Failed to load registration setting'); });
    const unsubscribe = subscribePlatformSetting<{ enabled: boolean }>('registrations_allowed', value => {
      if (active) setRegistrations(value?.enabled ?? true);
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  useEffect(() => {
    let active = true;
    if (!bonusEditing) fetchRegistrationBonusFromCloud()
      .then(value => {
        if (!active || bonusEditing) return;
        setBonus(value);
        setBonusAmount(value.amount.toString());
      })
      .catch(error => { console.error('Unable to load registration bonus:', error); toast.error('Failed to load registration bonus'); });
    const unsubscribe = subscribeRegistrationBonus(value => {
      setBonus(value);
      if (!bonusEditing) setBonusAmount(value.amount.toString());
    });
    return () => { active = false; unsubscribe(); };
  }, [bonusEditing]);

  useEffect(() => {
    fetchPlatformClosed().then(setClosedToday).catch(error => {
      console.error('Unable to load closed-for-the-day setting:', error);
      toast.error('Failed to load task availability setting');
    });
    const unsub = subscribePlatformClosed(setClosedToday);
    return unsub;
  }, []);

  useEffect(() => {
    fetchTrialEnabled().then(setTrialEnabled).catch(error => {
      console.error('Unable to load trial setting:', error);
      toast.error('Failed to load trial setting');
    });
    const unsub = subscribeTrialEnabled(setTrialEnabled);
    return unsub;
  }, []);

  const handleTrialToggle = async (v: boolean) => {
    setTrialEnabled(v);
    const ok = await saveTrialEnabled(v);
    if (ok) toast.success(v ? 'Trial enabled — new users start as Trial with $25 bonus' : 'Trial disabled');
    else { toast.error('Failed to update setting'); setTrialEnabled(!v); }
  };

  const handleClosedToggle = async (v: boolean) => {
    setClosedToday(v);
    const ok = await savePlatformClosed(v);
    if (ok) toast.success(v ? 'Platform closed for the day — users cannot submit tasks' : 'Platform reopened — users can submit tasks');
    else { toast.error('Failed to update setting'); setClosedToday(!v); }
  };

  const [wallets, setWallets] = useState(getWalletAddresses);
  const [walletsEditing, setWalletsEditing] = useState(false);

  useEffect(() => {
    if (!walletsEditing) {
      fetchWalletAddressesFromCloud().then(value => {
        if (!walletsEditing) setWallets(value);
      }).catch(error => {
        console.error('Unable to load wallet addresses:', error);
        toast.error('Failed to load deposit wallet addresses');
      });
    }
    const unsubscribe = subscribePlatformSetting<Partial<DepositWalletAddresses>>('wallet_addresses', value => {
      if (value && !walletsEditing) setWallets(current => ({ ...current, ...value }));
    });
    return unsubscribe;
  }, [walletsEditing]);

  const [whatsapp, setWhatsapp] = useState(getWhatsAppNumber);
  const [whatsappEditing, setWhatsappEditing] = useState(false);
  const [telegramUrl, setTelegramUrl] = useState(getTelegramSupportUrl);
  const [telegramEditing, setTelegramEditing] = useState(false);

  useEffect(() => {
    let active = true;
    if (!whatsappEditing) fetchWhatsAppNumberFromCloud()
      .then(value => { if (active && !whatsappEditing) setWhatsapp(value); })
      .catch(error => { console.error('Unable to load WhatsApp support number:', error); toast.error('Failed to load WhatsApp support number'); });
    const unsubscribe = subscribeWhatsAppNumber(value => {
      if (!whatsappEditing) setWhatsapp(value);
    });
    return () => { active = false; unsubscribe(); };
  }, [whatsappEditing]);

  useEffect(() => {
    let active = true;
    if (!telegramEditing) fetchTelegramSupportUrlFromCloud()
      .then(value => { if (active && !telegramEditing) setTelegramUrl(value); })
      .catch(error => { console.error('Unable to load Telegram support link:', error); toast.error('Failed to load Telegram support link'); });
    const unsubscribe = subscribeTelegramSupportUrl(value => {
      if (!telegramEditing) setTelegramUrl(value);
    });
    return () => { active = false; unsubscribe(); };
  }, [telegramEditing]);

  const handleMaintenanceToggle = async (enabled: boolean) => {
    const previous = maintenance;
    setMaintenance(enabled);
    try {
      await savePlatformSetting('maintenance_mode', { enabled });
      toast.success(enabled ? 'Maintenance mode enabled' : 'Maintenance mode disabled');
    } catch (error) {
      console.error('Unable to update maintenance mode:', error);
      setMaintenance(previous);
      toast.error('Failed to update maintenance mode');
    }
  };

  const handleRegistrationsToggle = async (enabled: boolean) => {
    const previous = registrations;
    setRegistrations(enabled);
    try {
      await savePlatformSetting('registrations_allowed', { enabled });
      toast.success(enabled ? 'Registrations enabled' : 'Registrations disabled');
    } catch (error) {
      console.error('Unable to update registration setting:', error);
      setRegistrations(previous);
      toast.error('Failed to update registration setting');
    }
  };

  const handleBonusToggle = async (enabled: boolean) => {
    const previous = bonus;
    const updated = { ...bonus, enabled };
    setBonus(updated);
    try {
      await saveRegistrationBonusToCloud(updated);
      toast.success(enabled ? 'Registration bonus enabled' : 'Registration bonus disabled');
    } catch (error) {
      console.error('Unable to update registration bonus:', error);
      setBonus(previous);
      toast.error('Failed to update registration bonus');
    }
  };

  const handleBonusSave = async () => {
    const amount = parseFloat(bonusAmount);
    if (isNaN(amount) || amount < 0) { toast.error('Enter a valid amount'); return; }
    const updated = { ...bonus, amount };
    try {
      await saveRegistrationBonusToCloud(updated);
      setBonus(updated);
      setBonusEditing(false);
      toast.success(`Registration bonus updated to $${amount.toFixed(2)}`);
    } catch (error) {
      console.error('Unable to save registration bonus:', error);
      toast.error('Failed to save registration bonus');
    }
  };

  const handleWalletSave = async () => {
    const ok = await saveWalletAddressesToCloud(wallets);
    if (ok) {
      setWalletsEditing(false);
      toast.success('Deposit wallet addresses updated and synced to all users');
    } else {
      toast.error('Failed to save deposit wallet addresses');
    }
  };

  const handleWhatsAppSave = async () => {
    try {
      await saveWhatsAppNumberToCloud(whatsapp);
      setWhatsappEditing(false);
      toast.success('WhatsApp number updated');
    } catch (error) {
      console.error('Unable to save WhatsApp support number:', error);
      toast.error('Failed to save WhatsApp support number');
    }
  };

  const handleTelegramSave = async () => {
    const value = telegramUrl.trim();
    if (value && !/^https?:\/\/(t\.me|telegram\.me)\/[^/\s][^\s]*$/i.test(value)) {
      toast.error('Enter a Telegram link, such as https://t.me/your_support');
      return;
    }
    try {
      await saveTelegramSupportUrlToCloud(value);
      setTelegramUrl(value);
      setTelegramEditing(false);
      toast.success(value ? 'Telegram support link updated' : 'Telegram support link cleared');
    } catch (error) {
      console.error('Unable to save Telegram support link:', error);
      toast.error('Failed to save Telegram support link');
    }
  };

  const walletFields: { key: keyof typeof wallets; label: string; icon: string }[] = [
    { key: 'btc', label: 'Bitcoin (BTC)', icon: '₿' },
    { key: 'eth', label: 'Ethereum (ETH)', icon: 'Ξ' },
    { key: 'usdt_trc', label: 'USDT (TRC-20)', icon: '₮' },
    { key: 'usdt_erc', label: 'USDT (ERC-20)', icon: '₮' },
    { key: 'bnb', label: 'BNB (BSC)', icon: '◆' },
  ];

  return (
    <div className="space-y-5 animate-fade-in">
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate('/admin')}><ArrowLeft className="h-5 w-5" /></Button>
        <h1 className="font-display text-xl font-bold">Platform Settings</h1>
      </div>
      <p className="text-sm text-muted-foreground">Payment methods and platform configuration.</p>

      <div className="space-y-3">
        {/* Closed For The Day */}
        <CollapsibleSection
          title="Close Platform For The Day"
          subtitle="Block all task submissions until reopened"
          icon={<CalendarX className="h-4 w-4 text-red-500" />}
          iconBg="bg-red-500/10"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">Close task submissions today</p>
              <p className="text-xs text-muted-foreground mt-1">When enabled, users tapping Start will see a closed-for-the-day notice.</p>
            </div>
            <Switch checked={closedToday} onCheckedChange={handleClosedToggle} />
          </div>
        </CollapsibleSection>

        {/* Trial Tier */}
        <CollapsibleSection
          title="Trial Tier (Pre-Normal)"
          subtitle="New users start as Trial with a $25 starting bonus and access to entry-level hotel stay reviews"
          icon={<Gift className="h-4 w-4 text-teal-500" />}
          iconBg="bg-teal-500/10"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">Enable Trial for new registrations</p>
              <p className="text-xs text-muted-foreground mt-1">
                When enabled, every newly registered user starts at the <strong>Trial</strong> tier with a <strong>$25 starting bonus</strong>.
                They can complete up to 50 trial hotel stay reviews (2 groups × 25 assignments, $5–$15 stay costs, 0.5% reward rate) before upgrading to Normal.
              </p>
            </div>
            <Switch checked={trialEnabled} onCheckedChange={handleTrialToggle} />
          </div>
        </CollapsibleSection>

        {/* Maintenance Mode */}
        <CollapsibleSection
          title="Maintenance Mode"
          subtitle="Temporarily disable the platform for users"
          icon={<Wrench className="h-4 w-4 text-orange-500" />}
          iconBg="bg-orange-500/10"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm">Enable maintenance mode</p>
            <Switch checked={maintenance} onCheckedChange={handleMaintenanceToggle} />
          </div>
        </CollapsibleSection>

        {/* Allow Registrations */}
        <CollapsibleSection
          title="Allow New Registrations"
          subtitle="Allow new users to sign up"
          icon={<UserPlus className="h-4 w-4 text-blue-500" />}
          iconBg="bg-blue-500/10"
        >
          <div className="flex items-center justify-between">
            <p className="text-sm">Allow registrations</p>
            <Switch checked={registrations} onCheckedChange={handleRegistrationsToggle} />
          </div>
        </CollapsibleSection>

        {/* Registration Bonus */}
        <CollapsibleSection
          title="Registration Bonus"
          subtitle="Give new users a welcome bonus on signup"
          icon={<Gift className="h-4 w-4 text-green-500" />}
          iconBg="bg-green-500/10"
          editable
          editMode={bonusEditing}
          onEditToggle={() => setBonusEditing(true)}
          onSave={handleBonusSave}
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <p className="text-sm">Enable bonus</p>
              <Switch checked={bonus.enabled} onCheckedChange={handleBonusToggle} />
            </div>
            {bonus.enabled && (
              <div className="space-y-2">
                <Label htmlFor="bonus-amount">Bonus Amount ($)</Label>
                {bonusEditing ? (
                  <div className="flex items-center gap-2">
                    <Input id="bonus-amount" type="number" min="0" step="0.01" value={bonusAmount} onChange={e => setBonusAmount(e.target.value)} className="max-w-[160px]" />
                    <Button size="sm" onClick={handleBonusSave}>Save</Button>
                  </div>
                ) : (
                  <p className="text-sm font-semibold">${bonus.amount.toFixed(2)}</p>
                )}
                <p className="text-xs text-muted-foreground">Each new user will receive <strong>${bonus.amount.toFixed(2)}</strong> upon registration.</p>
              </div>
            )}
          </div>
        </CollapsibleSection>

        {/* Deposit Wallet Addresses */}
        <CollapsibleSection
          title="Deposit Wallet Addresses"
          subtitle="Update the crypto wallet addresses users send deposits to"
          icon={<Wallet className="h-4 w-4 text-primary" />}
          iconBg="bg-primary/10"
          editable
          editMode={walletsEditing}
          onEditToggle={() => setWalletsEditing(true)}
          onSave={handleWalletSave}
        >
          <div className="space-y-4">
            {walletFields.map(({ key, label, icon }) => (
              <div key={key} className="space-y-1.5">
                <Label className="text-xs flex items-center gap-2">
                  <span className="text-base">{icon}</span> {label}
                </Label>
                {walletsEditing ? (
                  <Input
                    value={wallets[key]}
                    onChange={e => setWallets(prev => ({ ...prev, [key]: e.target.value }))}
                    placeholder={`Enter ${label} address`}
                    className="font-mono text-xs"
                  />
                ) : (
                  <p className="text-xs font-mono text-muted-foreground bg-muted/50 rounded-md px-3 py-2 break-all">{wallets[key] || '—'}</p>
                )}
              </div>
            ))}
            {walletsEditing && <Button onClick={handleWalletSave} className="w-full sm:w-auto">Save Wallet Addresses</Button>}
          </div>
        </CollapsibleSection>

        {/* WhatsApp Number */}
        <CollapsibleSection
          title="WhatsApp Support Number"
          subtitle="Update the WhatsApp number for customer support"
          icon={<MessageCircle className="h-4 w-4 text-green-500" />}
          iconBg="bg-green-500/10"
          editable
          editMode={whatsappEditing}
          onEditToggle={() => setWhatsappEditing(true)}
          onSave={handleWhatsAppSave}
        >
          <div className="space-y-2">
            <Label className="text-xs">Phone Number (with country code)</Label>
            {whatsappEditing ? (
              <div className="flex items-center gap-2">
                <Input value={whatsapp} onChange={e => setWhatsapp(e.target.value)} placeholder="+1234567890" className="max-w-[250px]" />
                <Button size="sm" onClick={handleWhatsAppSave}>Save</Button>
              </div>
            ) : (
              <p className="text-sm font-semibold">{whatsapp || 'Not set'}</p>
            )}
            <p className="text-xs text-muted-foreground">Include country code, e.g. +1 for US, +44 for UK</p>
          </div>
        </CollapsibleSection>
        <CollapsibleSection
          title="Telegram Support Link"
          subtitle="Add a Telegram link for customer support. Leave blank to keep Telegram unavailable."
          icon={<Send className="h-4 w-4 text-sky-500" />}
          iconBg="bg-sky-500/10"
          editable
          editMode={telegramEditing}
          onEditToggle={() => setTelegramEditing(true)}
          onSave={handleTelegramSave}
        >
          <div className="space-y-2">
            <Label className="text-xs">Telegram URL</Label>
            {telegramEditing ? (
              <div className="flex items-center gap-2">
                <Input value={telegramUrl} onChange={event => setTelegramUrl(event.target.value)} placeholder="https://t.me/your_support" className="max-w-[360px]" />
                <Button size="sm" onClick={handleTelegramSave}>Save</Button>
              </div>
            ) : (
              <p className="text-sm font-semibold break-all">{telegramUrl || 'Not set'}</p>
            )}
            <p className="text-xs text-muted-foreground">Only t.me and telegram.me links are accepted. Leave blank to disable the Telegram chat action.</p>
          </div>
        </CollapsibleSection>
        {/* Carousel Posters */}
        <CollapsibleSection
          title="Carousel Posters"
          subtitle="Manage featured hotel stays and room rates by membership level"
          icon={<Image className="h-4 w-4 text-purple-500" />}
          iconBg="bg-purple-500/10"
        >
          <CarouselPosters />
        </CollapsibleSection>

        {/* Activity Charts */}
        <CollapsibleSection
          title="Activities Management"
          subtitle="Edit hotel stay review benefits and membership levels"
          icon={<BarChart3 className="h-4 w-4 text-blue-500" />}
          iconBg="bg-blue-500/10"
        >
          <ActivityCharts />
        </CollapsibleSection>

        {/* Events & Rewards */}
        <CollapsibleSection
          title="Events & Rewards"
          subtitle="Manage check-in, spin wheel, and magic box events"
          icon={<Gamepad2 className="h-4 w-4 text-pink-500" />}
          iconBg="bg-pink-500/10"
        >
          <EventsRewards />
        </CollapsibleSection>

        {/* Hero Background Video */}
        <HeroVideoSection />

        {/* Business License */}
        <BusinessLicenseSection />
      </div>
    </div>
  );
}
