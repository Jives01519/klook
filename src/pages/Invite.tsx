import { useEffect, useState } from 'react';
import { ArrowRight, Check, Copy, Gift, UsersRound } from 'lucide-react';
import { Link, useSearchParams } from 'react-router-dom';
import { toast } from 'sonner';
import KlookHeader from '@/components/KlookHeader';
import LandingFooter from '@/components/landing/LandingFooter';
import { useAuth } from '@/context/AuthContext';
import { fetchProfile } from '@/lib/profileStore';
import { getSuperAdmin, hasSuperAdminAccess } from '@/lib/userStore';

const inviteSteps = [
  { title: 'Share your invitation', text: 'Send your personal code or invite link to someone planning their next hotel stay.' },
  { title: 'They join Klook', text: 'Your friend can enter the code while creating an account on this site.' },
  { title: 'Eligible rewards follow the rules', text: 'Any referral reward depends on the settings and terms shown for your account.' },
];

const photoUrl = (image: string, width = 1400) => `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=85`;

export default function Invite() {
  const [searchParams] = useSearchParams();
  const incomingCode = searchParams.get('ref')?.trim() ?? '';
  const { user, isAuthenticated, isAuthReady } = useAuth();
  const [invitationCode, setInvitationCode] = useState('');
  const [referralEnabled, setReferralEnabled] = useState(false);
  const [isLoadingCode, setIsLoadingCode] = useState(false);
  const [codeError, setCodeError] = useState('');

  useEffect(() => {
    if (!isAuthReady) return;
    if (!isAuthenticated || !user) {
      setInvitationCode('');
      setReferralEnabled(false);
      setIsLoadingCode(false);
      setCodeError('');
      return;
    }

    let active = true;
    setIsLoadingCode(true);
    setCodeError('');

    const loadInvitation = async () => {
      try {
        if (hasSuperAdminAccess(user.email, user.role)) {
          if (active) setInvitationCode(getSuperAdmin().invitationCode);
          return;
        }
        const profile = await fetchProfile(user.id);
        if (!active) return;
        const code = profile?.invitation_code?.trim() || user.referralCode?.trim() || '';
        setInvitationCode(code);
        setReferralEnabled(!!profile?.referral_commission_enabled);
        if (!code) setCodeError('Your invitation code is not available yet. Please contact support.');
      } catch (error) {
        console.error('Unable to load the invitation code:', error);
        if (active) setCodeError('We could not load your invitation code. Please try again later.');
      } finally {
        if (active) setIsLoadingCode(false);
      }
    };

    void loadInvitation();
    return () => { active = false; };
  }, [isAuthReady, isAuthenticated, user]);

  const inviteUrl = invitationCode
    ? `${window.location.origin}/invite?ref=${encodeURIComponent(invitationCode)}`
    : '';

  const copyInviteLink = async () => {
    if (!inviteUrl) {
      toast.error('Your invite link is not available yet.');
      return;
    }
    try {
      await navigator.clipboard.writeText(inviteUrl);
      toast.success('Invite link copied!');
    } catch (error) {
      console.error('Unable to copy the invite link:', error);
      toast.error('Invite link could not be copied. Please copy it manually.');
    }
  };

  const signupLink = incomingCode ? `/signup?ref=${encodeURIComponent(incomingCode)}` : '/signup';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <KlookHeader user={user} />
      <main>
        <section className="relative isolate min-h-[420px] overflow-hidden bg-slate-900 text-white">
          <img src={photoUrl('photo-1564501049412-61c2a3083791')} alt="" className="absolute inset-0 -z-20 h-full w-full object-cover" />
          <div className="absolute inset-0 -z-10 bg-gradient-to-r from-slate-950/90 via-slate-950/70 to-slate-950/20" />
          <div className="mx-auto grid min-h-[420px] w-full max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 md:grid-cols-[1fr_.8fr] lg:px-8">
            <div>
              <p className="mb-3 text-xs font-extrabold uppercase tracking-[.14em] text-orange-200">Invite and share</p>
              <h1 className="max-w-2xl text-4xl font-black tracking-tight sm:text-6xl">Share joy. Make the next stay even better.</h1>
              <p className="mt-5 max-w-xl text-base leading-7 text-white/90 sm:text-lg">
                Bring your travel people to Klook, share hotel inspiration, and check your account for any eligible hospitality referral rewards.
              </p>
            </div>

            <div className="rounded-2xl bg-white p-6 text-slate-900 shadow-2xl sm:p-8">
              {isAuthReady && isAuthenticated ? (
                <>
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-orange-50 text-primary"><Gift size={24} /></span>
                  <h2 className="mt-4 text-xl font-extrabold">Your invitation code</h2>
                  {isLoadingCode ? (
                    <p role="status" className="mt-3 text-sm text-slate-600">Loading your invitation code…</p>
                  ) : invitationCode ? (
                    <>
                      <p className="mt-2 text-sm leading-6 text-slate-600">Share this local invite link with a friend:</p>
                      <div className="mt-4 flex gap-2">
                        <input aria-label="Your invite link" readOnly value={inviteUrl} className="min-w-0 flex-1 rounded-lg border border-klook-line bg-slate-50 px-3 py-2 text-xs text-slate-700" />
                        <button type="button" onClick={copyInviteLink} className="inline-flex shrink-0 items-center gap-2 rounded-lg bg-primary px-3 py-2 text-sm font-bold text-white transition hover:bg-orange-700">
                          <Copy size={16} /><span className="hidden sm:inline">Copy</span>
                        </button>
                      </div>
                      <p className="mt-3 font-mono text-xs text-slate-500">Code: {invitationCode}</p>
                      <p className="mt-4 text-xs leading-5 text-slate-500">
                        {referralEnabled
                          ? 'Referral rewards are subject to the eligibility and terms shown in your account.'
                          : 'Referral rewards are not currently enabled for this account. Any rewards depend on your account settings and terms.'}
                      </p>
                    </>
                  ) : (
                    <p role="alert" className="mt-3 text-sm text-rose-700">{codeError || 'Your invitation code is not available yet.'}</p>
                  )}
                  {codeError && invitationCode && <p role="alert" className="mt-3 text-sm text-rose-700">{codeError}</p>}
                </>
              ) : isAuthReady && incomingCode ? (
                <>
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-orange-50 text-primary"><Check size={24} /></span>
                  <h2 className="mt-4 text-xl font-extrabold">You have an invitation</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Your code <strong className="font-mono text-slate-900">{incomingCode}</strong> will be ready on the sign-up form.</p>
                  <Link to={signupLink} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-700">
                    Continue to sign up <ArrowRight size={16} />
                  </Link>
                </>
              ) : isAuthReady ? (
                <>
                  <span className="grid h-12 w-12 place-items-center rounded-full bg-orange-50 text-primary"><UsersRound size={24} /></span>
                  <h2 className="mt-4 text-xl font-extrabold">Ready to share?</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">Sign in to see your invitation code, or create an account with a code from a Klook member.</p>
                  <div className="mt-5 flex flex-col gap-3 sm:flex-row">
                    <Link to="/signin" className="inline-flex flex-1 items-center justify-center rounded-lg bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-700">Sign in</Link>
                    <Link to={signupLink} className="inline-flex flex-1 items-center justify-center rounded-lg border border-klook-line px-5 py-3 text-sm font-bold text-slate-700 transition hover:border-orange-300 hover:text-primary">Create account</Link>
                  </div>
                </>
              ) : (
                <p role="status" className="text-sm text-slate-600">Loading your account…</p>
              )}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">How inviting works</p>
            <h2 className="text-3xl font-extrabold tracking-tight">A little travel joy goes a long way.</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {inviteSteps.map(({ title, text }, index) => (
              <article key={title} className="rounded-xl border border-klook-line p-6">
                <span className="grid h-10 w-10 place-items-center rounded-full bg-orange-50 text-sm font-extrabold text-primary">{index + 1}</span>
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
              </article>
            ))}
          </div>
          <p className="mt-6 text-xs leading-5 text-slate-500">Referral rewards, when enabled, are subject to account eligibility and the current platform terms. No reward is guaranteed for a booking alone.</p>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
