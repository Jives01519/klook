import { ArrowRight, BadgeCheck, ClipboardCheck, Star, Wallet } from 'lucide-react';
import { Link } from 'react-router-dom';
import KlookHeader from '@/components/KlookHeader';
import LandingFooter from '@/components/landing/LandingFooter';
import { useActivity } from '@/context/ActivityContext';
import { useAuth } from '@/context/AuthContext';
import cashIllustration from '@/assets/more-explore-cash.png';

const rewardSteps = [
  { title: 'Complete eligible stay reviews', text: 'Submit the hotel stay activities assigned to your account and follow the review requirements.', icon: ClipboardCheck },
  { title: 'Earn by your member tier', text: 'Eligible rewards use the membership rate and activity rules currently configured for the platform.', icon: BadgeCheck },
  { title: 'Track your account balance', text: 'See credited rewards and account activity from your member dashboard.', icon: Wallet },
];

const questions = [
  {
    question: 'Do hotel bookings automatically earn KlookCash?',
    answer: 'No. Rewards on this platform are tied to eligible hotel stay review activities and other enabled account rewards; a hotel booking by itself does not automatically earn a reward.',
  },
  {
    question: 'Where can I see my current balance?',
    answer: 'Sign in and open Balance in your dashboard to review your current balance and transaction history.',
  },
  {
    question: 'Can reward rates and activity limits change?',
    answer: 'The values shown for your membership and account are the current platform settings. Check your dashboard and the terms for the latest eligibility details.',
  },
];

export default function KlookCash() {
  const { data } = useActivity();
  const { user, isAuthenticated } = useAuth();
  const balancePath = isAuthenticated ? '/dashboard/balance' : '/signin';

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <KlookHeader user={user} />
      <main>
        <section className="relative isolate overflow-hidden bg-[#fff0e6]">
          <Star aria-hidden="true" className="absolute left-[7%] top-0 h-14 w-14 -rotate-12 fill-amber-400 text-amber-400 sm:h-16 sm:w-16" />
          <Star aria-hidden="true" className="absolute left-[12%] top-16 h-7 w-7 rotate-12 fill-white text-white" />
          <Star aria-hidden="true" className="absolute right-[17%] top-12 hidden h-8 w-8 rotate-12 fill-amber-400 text-amber-400 md:block" />
          <svg aria-hidden="true" viewBox="0 0 300 90" className="absolute bottom-8 left-[48%] hidden w-64 text-white md:block">
            <path d="M4 20c18 60 78 48 104 28 20-16-2-32-22-21-26 14-17 42 17 51 35 9 54-20 78-46 17-18 37-6 28 9-10 15-25 34-7 43 23 12 57-1 94-33" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="8" />
          </svg>
          <div className="relative mx-auto grid min-h-[390px] w-full max-w-[1440px] items-center gap-5 px-4 py-12 sm:px-6 sm:py-14 md:min-h-[430px] md:grid-cols-[1.2fr_.8fr] lg:px-8">
            <div className="relative z-10">
              <h1 className="max-w-3xl text-4xl font-black tracking-tight text-slate-900 sm:text-5xl lg:text-[3.5rem] xl:whitespace-nowrap">Get more out of KlookCash</h1>
              <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
                Learn how to earn KlookCash and save on your next adventure.
              </p>
              <Link to={balancePath} className="mt-7 inline-flex items-center gap-2 rounded-xl bg-primary px-6 py-4 text-base font-bold text-white transition hover:bg-orange-700">
                See my KlookCash <ArrowRight size={17} />
              </Link>
            </div>
            <div className="relative mx-auto flex w-full max-w-[480px] items-center justify-center">
              <img src={cashIllustration} alt="Traveler celebrating a KlookCash reward" className="relative z-10 w-full object-contain mix-blend-multiply" />
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
          <div className="mb-8 max-w-2xl">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">How it works</p>
            <h2 className="text-3xl font-extrabold tracking-tight">Earn and follow your hospitality rewards.</h2>
          </div>
          <div className="grid gap-5 md:grid-cols-3">
            {rewardSteps.map(({ title, text, icon: Icon }, index) => (
              <article key={title} className="rounded-xl border border-klook-line p-6">
                <div className="flex items-center justify-between">
                  <span className="grid h-12 w-12 place-items-center rounded-xl bg-orange-50 text-primary"><Icon size={24} /></span>
                  <span className="text-4xl font-black text-orange-100">0{index + 1}</span>
                </div>
                <h3 className="mt-5 text-lg font-bold">{title}</h3>
                <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="bg-slate-50">
          <div className="mx-auto w-full max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8">
            <div className="mb-8 max-w-2xl">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">Member benefits</p>
              <h2 className="text-3xl font-extrabold tracking-tight">Rewards are based on your membership.</h2>
              <p className="mt-3 text-sm leading-6 text-slate-600">These locally configured rates and activity limits reflect the current platform settings. Eligible activity and account terms apply.</p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
              {data.membershipData.map((membership, index) => (
                <article key={`${membership.level}-${index}`} className="rounded-xl border border-klook-line bg-white p-5">
                  <p className="text-sm font-bold text-slate-500">{membership.level}</p>
                  <p className="mt-3 text-3xl font-black tracking-tight text-slate-900">{membership.commission}</p>
                  <p className="mt-1 text-xs font-semibold text-primary">per eligible stay review</p>
                  <div className="mt-4 border-t border-klook-line pt-3 text-xs leading-5 text-slate-600">
                    Up to {membership.dailyTasks} eligible reviews per set
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
          <div className="mb-6">
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">Good to know</p>
            <h2 className="text-3xl font-extrabold tracking-tight">Frequently asked questions</h2>
          </div>
          <div className="divide-y divide-slate-200 border-y border-slate-200">
            {questions.map(({ question, answer }) => (
              <details key={question} className="group py-5">
                <summary className="cursor-pointer list-none pr-8 text-base font-bold marker:hidden">
                  <span className="flex items-center justify-between gap-4">{question}<span className="text-xl text-primary transition group-open:rotate-45">+</span></span>
                </summary>
                <p className="mt-3 max-w-3xl text-sm leading-6 text-slate-600">{answer}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
