import React, { useState } from 'react';
import { useNavigate, Link, useSearchParams } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useAuth } from '@/context/AuthContext';
import { hasAdminAccess } from '@/lib/userStore';
import { toast } from 'sonner';
import { Eye, EyeOff, User, Mail, Lock, Key, ArrowLeft, ArrowRight, Phone } from 'lucide-react';
import KlookLogo from '@/components/KlookLogo';

const COUNTRY_CODES = [
  { code: '+1', iso: 'us', label: 'US' },
  { code: '+44', iso: 'gb', label: 'UK' },
  { code: '+91', iso: 'in', label: 'IN' },
  { code: '+234', iso: 'ng', label: 'NG' },
  { code: '+27', iso: 'za', label: 'ZA' },
  { code: '+254', iso: 'ke', label: 'KE' },
  { code: '+233', iso: 'gh', label: 'GH' },
  { code: '+256', iso: 'ug', label: 'UG' },
  { code: '+255', iso: 'tz', label: 'TZ' },
  { code: '+61', iso: 'au', label: 'AU' },
  { code: '+49', iso: 'de', label: 'DE' },
  { code: '+33', iso: 'fr', label: 'FR' },
  { code: '+86', iso: 'cn', label: 'CN' },
  { code: '+81', iso: 'jp', label: 'JP' },
  { code: '+82', iso: 'kr', label: 'KR' },
  { code: '+55', iso: 'br', label: 'BR' },
  { code: '+52', iso: 'mx', label: 'MX' },
  { code: '+971', iso: 'ae', label: 'UAE' },
  { code: '+966', iso: 'sa', label: 'SA' },
  { code: '+65', iso: 'sg', label: 'SG' },
  { code: '+60', iso: 'my', label: 'MY' },
  { code: '+63', iso: 'ph', label: 'PH' },
  { code: '+62', iso: 'id', label: 'ID' },
  { code: '+39', iso: 'it', label: 'IT' },
  { code: '+34', iso: 'es', label: 'ES' },
  { code: '+7', iso: 'ru', label: 'RU' },
  { code: '+90', iso: 'tr', label: 'TR' },
  { code: '+20', iso: 'eg', label: 'EG' },
  { code: '+92', iso: 'pk', label: 'PK' },
  { code: '+880', iso: 'bd', label: 'BD' },
];

const Flag = ({ iso }: { iso: string }) => (
  <img
    src={`https://flagcdn.com/w40/${iso}.png`}
    srcSet={`https://flagcdn.com/w80/${iso}.png 2x`}
    alt=""
    className="inline-block w-5 h-[14px] object-cover rounded-sm shadow-sm"
    loading="lazy"
  />
);

function PasswordInput({ id, value, onChange, placeholder, icon: Icon = Lock }: {
  id: string; value: string; onChange: (v: string) => void; placeholder: string; icon?: React.ElementType;
}) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Icon className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-muted-foreground stroke-[2.5]" />
      <Input
        id={id}
        type={show ? 'text' : 'password'}
        value={value}
        onChange={e => onChange(e.target.value)}
        placeholder={placeholder}
        className="pl-10 pr-10 h-10 text-sm font-semibold border-2 border-border rounded-lg placeholder:font-normal placeholder:text-muted-foreground/60"
        required
      />
      <button
        type="button"
        onClick={() => setShow(!show)}
        className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground transition-colors"
      >
        {show ? <EyeOff className="h-4 w-4 stroke-[2.5]" /> : <Eye className="h-4 w-4 stroke-[2.5]" />}
      </button>
    </div>
  );
}

export default function SignUp() {
  const [searchParams] = useSearchParams();
  const inviteCodeFromUrl = searchParams.get('ref')?.trim() ?? '';
  const [name, setName] = useState('');
  const [username, setUsername] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [countryCode, setCountryCode] = useState('+1');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [transactionPassword, setTransactionPassword] = useState('');
  const [confirmTransactionPassword, setConfirmTransactionPassword] = useState('');
  const [referralCode, setReferralCode] = useState(inviteCodeFromUrl);
  const [agreedToTerms, setAgreedToTerms] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const { signup, isAuthenticated, user } = useAuth();
  const navigate = useNavigate();

  React.useEffect(() => {
    if (inviteCodeFromUrl) setReferralCode(inviteCodeFromUrl);
  }, [inviteCodeFromUrl]);

  React.useEffect(() => {
    if (isAuthenticated) {
      navigate(hasAdminAccess(user?.email, user?.role) ? '/admin' : '/dashboard', { replace: true });
    }
  }, [isAuthenticated, user, navigate]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (!name.trim()) { toast.error('Full name is required'); return; }
    if (!username.trim()) { toast.error('Username is required'); return; }
    if (!email.trim()) { toast.error('Email is required'); return; }
    if (!password) { toast.error('Password is required'); return; }
    if (password !== confirmPassword) { toast.error('Passwords do not match'); return; }
    if (transactionPassword !== confirmTransactionPassword) { toast.error('Transaction passwords do not match'); return; }
    if (!referralCode.trim()) { toast.error('Invitation code is required'); return; }
    if (!agreedToTerms) { toast.error('You must agree to the Terms of Service and Privacy Policy'); return; }

    setIsSubmitting(true);
    try {
      const phone = phoneNumber ? `${countryCode}${phoneNumber}` : '';
      const result = await signup({ name, username, email, password, transactionPassword, referralCode, phone });
      if (result.success) {
        toast.success(
          result.emailConfirmationRequired
            ? 'Account created. Confirm your email from the link we sent before signing in.'
            : 'Account created successfully. Please sign in.',
        );
        navigate('/signin', { replace: true });
      } else {
        toast.error(result.error || 'Signup failed');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const inputClass = "pl-10 h-10 text-sm font-semibold border-2 border-border rounded-lg placeholder:font-normal placeholder:text-muted-foreground/60";

  return (
    <div className="bt-app-theme min-h-screen flex flex-col items-center justify-center bg-background px-4 py-4 text-foreground">
      {/* Back Button */}
      <div className="w-full max-w-3xl mb-2">
        <Button
          variant="ghost"
          size="sm"
          onClick={() => navigate('/')}
          className="font-bold text-sm gap-1.5 hover:bg-muted"
        >
          <ArrowLeft className="h-4 w-4 stroke-[3]" />
          Back
        </Button>
      </div>

      {/* Card Box */}
      <div className="w-full max-w-3xl rounded-2xl border-2 border-border bg-card shadow-xl p-5 sm:p-6 space-y-4">
        <div className="text-center space-y-1">
          <KlookLogo imageClassName="mx-auto h-10" />
          <p className="text-xs font-bold text-muted-foreground tracking-wide uppercase">Create your account</p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <Label htmlFor="name" className="text-xs font-extrabold text-foreground tracking-wide">Full Name</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground stroke-[2.5]" />
                <Input id="name" value={name} onChange={e => setName(e.target.value)} placeholder="Enter your full name" className={inputClass} required />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="username" className="text-xs font-extrabold text-foreground tracking-wide">Username</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground stroke-[2.5]" />
                <Input id="username" value={username} onChange={e => setUsername(e.target.value)} placeholder="Choose a username" className={inputClass} required />
              </div>
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="email" className="text-xs font-extrabold text-foreground tracking-wide">Email Address</Label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground stroke-[2.5]" />
                <Input id="email" type="email" value={email} onChange={e => setEmail(e.target.value)} placeholder="Enter your email address" className={inputClass} required />
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="password" className="text-xs font-extrabold text-foreground tracking-wide">Password</Label>
              <PasswordInput id="password" value={password} onChange={setPassword} placeholder="Create a password" />
            </div>

            <div className="space-y-1">
              <Label htmlFor="confirm-password" className="text-xs font-extrabold text-foreground tracking-wide">Confirm Password</Label>
              <PasswordInput id="confirm-password" value={confirmPassword} onChange={setConfirmPassword} placeholder="Confirm your password" />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label className="text-xs font-extrabold text-foreground tracking-wide">Phone Number</Label>
              <div className="flex gap-2">
                <Select value={countryCode} onValueChange={setCountryCode}>
                  <SelectTrigger className="w-[110px] h-10 border-2 border-border rounded-lg font-semibold text-sm">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent className="max-h-60">
                    {COUNTRY_CODES.map(c => (
                      <SelectItem key={c.code} value={c.code} className="font-semibold">
                        <span className="inline-flex items-center gap-2">
                          <Flag iso={c.iso} />
                          <span>{c.label}</span>
                          <span className="text-muted-foreground">{c.code}</span>
                        </span>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                <div className="relative flex-1">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground stroke-[2.5]" />
                  <Input
                    value={phoneNumber}
                    onChange={e => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                    placeholder="Phone number"
                    className="pl-10 h-10 text-sm font-semibold border-2 border-border rounded-lg placeholder:font-normal placeholder:text-muted-foreground/60"
                  />
                </div>
              </div>
            </div>

            <div className="space-y-1">
              <Label htmlFor="transaction-password" className="text-xs font-extrabold text-foreground tracking-wide">Transaction Password</Label>
              <PasswordInput id="transaction-password" value={transactionPassword} onChange={setTransactionPassword} placeholder="Create a transaction password" icon={Key} />
            </div>

            <div className="space-y-1">
              <Label htmlFor="confirm-transaction-password" className="text-xs font-extrabold text-foreground tracking-wide">Confirm Trans. Password</Label>
              <PasswordInput id="confirm-transaction-password" value={confirmTransactionPassword} onChange={setConfirmTransactionPassword} placeholder="Confirm transaction password" icon={Key} />
            </div>

            <div className="space-y-1 sm:col-span-2">
              <Label htmlFor="referral-code" className="text-xs font-extrabold text-foreground tracking-wide">Invitation Code</Label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground stroke-[2.5]" />
                <Input id="referral-code" value={referralCode} onChange={e => setReferralCode(e.target.value)} placeholder="Enter invitation code" className={inputClass} required />
              </div>
            </div>
          </div>

            <div className="flex items-center space-x-2">
              <Checkbox id="terms" checked={agreedToTerms} onCheckedChange={(checked) => setAgreedToTerms(checked === true)} className="h-4 w-4 border-2" />
              <label htmlFor="terms" className="text-xs font-semibold text-muted-foreground leading-none">
                I agree to the <span className="text-primary font-bold cursor-pointer hover:underline">Terms of Service</span> and <span className="text-primary font-bold cursor-pointer hover:underline">Privacy Policy</span>
              </label>
            </div>

            <Button type="submit" disabled={isSubmitting} className="w-full h-10 text-sm font-black tracking-wide rounded-lg shadow-lg">
              {isSubmitting ? 'Creating...' : 'Create Account'}
            </Button>
          </form>

        <p className="text-center text-xs font-bold text-muted-foreground">
          Already have an account?{' '}
          <Link to="/signin" className="text-primary font-extrabold hover:underline">Sign In</Link>
        </p>
      </div>
    </div>
  );
}
