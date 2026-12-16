import { useState, useEffect } from 'react';
import { ArrowLeft, Gift, Wallet, MessageCircle, ChevronDown, ChevronRight, Pen, Save, Wrench, UserPlus, Image, BarChart3, ShieldCheck, Upload, Trash2, Loader2, Video, Gamepad2, CalendarX } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Switch } from '@/components/ui/switch';
import { useNavigate } from 'react-router-dom';
import { getRegistrationBonus, saveRegistrationBonus, getWalletAddresses, saveWalletAddresses, getWhatsAppNumber, saveWhatsAppNumber, fetchWalletAddressesFromCloud, saveWalletAddressesToCloud } from '@/lib/userStore';
import { fetchPlatformClosed, savePlatformClosed, subscribePlatformClosed, fetchTrialEnabled, saveTrialEnabled, subscribeTrialEnabled } from '@/lib/platformStateStore';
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
                onEditToggle?.();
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
    const { data } = await supabase.storage.from('certificates').list('licenses', { sortBy: { column: 'created_at', order: 'desc' } });
    const items = (data || []).filter(f => !f.name.startsWith('.')).map(f => ({
      name: f.name,
      url: supabase.storage.from('certificates').getPublicUrl(`licenses/${f.name}`).data.publicUrl,
    }));
    setLicenses(items);
    setLoading(false);
  };

  useEffect(() => { fetchLicenses(); }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('image/')) { toast.error('Please upload a JPG or PNG image'); return; }
    setUploading(true);
    const fileName = `${Date.now()}_${file.name}`;
    const { error } = await supabase.storage.from('certificates').upload(`licenses/${fileName}`, file);
    if (error) { toast.error('Upload failed: ' + error.message); }
    else { toast.success('Business license uploaded'); await fetchLicenses(); }
    setUploading(false);
    e.target.value = '';
  };

  const handleDelete = async (name: string) => {
    const { error } = await supabase.storage.from('certificates').remove([`licenses/${name}`]);
    if (error) { toast.error('Delete failed'); }
    else { toast.success('License removed'); setLicenses(prev => prev.filter(l => l.name !== name)); }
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
    const { data } = await supabase.storage.from('hero-videos').list('', { sortBy: { column: 'created_at', order: 'desc' }, limit: 1 });
    const file = (data || []).filter(f => !f.name.startsWith('.'))[0];
    if (file) {
      setVideoUrl(supabase.storage.from('hero-videos').getPublicUrl(file.name).data.publicUrl);
    } else {
      setVideoUrl(null);
    }
    setLoading(false);
  };

  useEffect(() => { fetchVideo(); }, []);

  const handleUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith('video/')) { toast.error('Please upload a video file (MP4, WebM)'); return; }
    if (file.size > 50 * 1024 * 1024) { toast.error('Video must be under 50MB'); return; }
    setUploading(true);

    // Delete existing videos first
    const { data: existing } = await supabase.storage.from('hero-videos').list('');
    if (existing && existing.length > 0) {
      const toRemove = existing.filter(f => !f.name.startsWith('.')).map(f => f.name);
      if (toRemove.length > 0) await supabase.storage.from('hero-videos').remove(toRemove);
    }

    const fileName = `hero-bg-${Date.now()}.${file.name.split('.').pop()}`;
    const { error } = await supabase.storage.from('hero-videos').upload(fileName, file);
    if (error) { toast.error('Upload failed: ' + error.message); }
    else { toast.success('Hero video uploaded successfully'); await fetchVideo(); }
    setUploading(false);
    e.target.value = '';
  };

  const handleDelete = async () => {
    const { data } = await supabase.storage.from('hero-videos').list('');
    const toRemove = (data || []).filter(f => !f.name.startsWith('.')).map(f => f.name);
    if (toRemove.length > 0) {
      const { error } = await supabase.storage.from('hero-videos').remove(toRemove);
      if (error) { toast.error('Delete failed'); }
      else { toast.success('Hero video removed'); setVideoUrl(null); }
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

  useEffect(() => {
    fetchPlatformClosed().then(setClosedToday);
    const unsub = subscribePlatformClosed(setClosedToday);
    return unsub;
  }, []);

  useEffect(() => {
    fetchTrialEnabled().then(setTrialEnabled);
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

  const [bonus, setBonus] = useState(getRegistrationBonus);
  const [bonusAmount, setBonusAmount] = useState(bonus.amount.toString());
  const [bonusEditing, setBonusEditing] = useState(false);

  const [wallets, setWallets] = useState(getWalletAddresses);
  const [walletsEditing, setWalletsEditing] = useState(false);

  useEffect(() => {
    fetchWalletAddressesFromCloud().then(setWallets);
  }, []);

  const [whatsapp, setWhatsapp] = useState(getWhatsAppNumber);
  const [whatsappEditing, setWhatsappEditing] = useState(false);

  const handleBonusToggle = (enabled: boolean) => {
    const updated = { ...bonus, enabled };
    setBonus(updated);
    saveRegistrationBonus(updated);
    toast.success(enabled ? 'Registration bonus enabled' : 'Registration bonus disabled');
  };

  const handleBonusSave = () => {
    const amount = parseFloat(bonusAmount);
    if (isNaN(amount) || amount < 0) { toast.error('Enter a valid amount'); return; }
    const updated = { ...bonus, amount };
    setBonus(updated);
    saveRegistrationBonus(updated);
    setBonusEditing(false);
    toast.success(`Registration bonus updated to $${amount.toFixed(2)}`);
  };

  const handleWalletSave = async () => {
    const ok = await saveWalletAddressesToCloud(wallets);
    setWalletsEditing(false);
    if (ok) toast.success('Deposit wallet addresses updated and synced to all users');
    else toast.error('Saved locally but failed to sync to users');
  };

  const handleWhatsAppSave = () => {
    saveWhatsAppNumber(whatsapp);
    setWhatsappEditing(false);
    toast.success('WhatsApp number updated');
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
          subtitle="New users start as Trial with a $25 starting bonus and access to the trial warehouse"
          icon={<Gift className="h-4 w-4 text-teal-500" />}
          iconBg="bg-teal-500/10"
        >
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm">Enable Trial for new registrations</p>
              <p className="text-xs text-muted-foreground mt-1">
                When enabled, every newly registered user starts at the <strong>Trial</strong> tier with a <strong>$25 starting bonus</strong>.
                They can submit up to 50 trial tasks (2 groups × 25 products, $5–$15 each, 0.5% commission) before upgrading to Normal.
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
            <Switch checked={maintenance} onCheckedChange={(v) => { setMaintenance(v); toast.success(v ? 'Maintenance mode enabled' : 'Maintenance mode disabled'); }} />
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
            <Switch checked={registrations} onCheckedChange={(v) => { setRegistrations(v); toast.success(v ? 'Registrations enabled' : 'Registrations disabled'); }} />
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
          onEditToggle={() => bonusEditing ? handleBonusSave() : setBonusEditing(true)}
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
          onEditToggle={() => walletsEditing ? handleWalletSave() : setWalletsEditing(true)}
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
          onEditToggle={() => whatsappEditing ? handleWhatsAppSave() : setWhatsappEditing(true)}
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
        {/* Carousel Posters */}
        <CollapsibleSection
          title="Carousel Posters"
          subtitle="Manage the moving carousel products per VIP level"
          icon={<Image className="h-4 w-4 text-purple-500" />}
          iconBg="bg-purple-500/10"
        >
          <CarouselPosters />
        </CollapsibleSection>

        {/* Activity Charts */}
        <CollapsibleSection
          title="Activities Management"
          subtitle="Edit check-in program, membership & employee levels"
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
