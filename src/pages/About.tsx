import { ArrowRight, Compass, Headphones, MapPin, ShieldCheck, Sparkles } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import FloatingSupport from '@/components/FloatingSupport';
import KlookHeader from '@/components/KlookHeader';
import LandingFooter from '@/components/landing/LandingFooter';

const values = [
  { title: 'Discover more', text: 'Find thoughtful stays in destinations around the world.', icon: Compass },
  { title: 'Travel with confidence', text: 'Clear details and friendly help make planning easier.', icon: ShieldCheck },
  { title: 'Support when it matters', text: 'Our team is here to help make your trip smoother.', icon: Headphones },
];

export default function About() {
  const isDashboard = useLocation().pathname.startsWith('/dashboard');

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {!isDashboard && <KlookHeader />}
      <main className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <section className="overflow-hidden rounded-3xl border border-klook-line bg-gradient-to-br from-white via-orange-50/60 to-white p-7 sm:p-12">
          <p className="mb-3 inline-flex items-center gap-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary"><Sparkles size={15} /> About Klook</p>
          <h1 className="max-w-3xl text-4xl font-black tracking-tight sm:text-6xl">Make room for a little more joy.</h1>
          <p className="mt-5 max-w-2xl text-base leading-7 text-slate-600 sm:text-lg">
            Klook helps travelers discover welcoming hotels and memorable places to stay, bringing inspiration and easy planning together for every journey.
          </p>
          <Link to="/" className="mt-7 inline-flex items-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-white transition hover:bg-orange-700">
            Explore hotel stays <ArrowRight size={17} />
          </Link>
        </section>

        <section className="grid gap-8 py-12 md:grid-cols-[.8fr_1.2fr] md:items-center">
          <div>
            <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">Your world of joy</p>
            <h2 className="text-3xl font-extrabold tracking-tight">A better stay starts with finding the right place.</h2>
          </div>
          <p className="text-base leading-7 text-slate-600">
            From city breaks and family trips to peaceful resort escapes, explore stays that make it easier to feel at home wherever you go.
          </p>
        </section>

        <section className="grid gap-4 md:grid-cols-3">
          {values.map(({ title, text, icon: Icon }) => (
            <article key={title} className="rounded-2xl border border-klook-line bg-white p-6 shadow-sm">
              <span className="mb-5 grid h-12 w-12 place-items-center rounded-xl bg-orange-50 text-primary"><Icon size={23} /></span>
              <h3 className="text-lg font-bold">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
            </article>
          ))}
        </section>

        <section className="mt-10 flex flex-col gap-5 rounded-2xl border border-orange-100 bg-orange-50/60 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
          <div className="flex items-start gap-3">
            <MapPin className="mt-1 shrink-0 text-primary" />
            <div><h2 className="text-xl font-bold">Where will your next stay take you?</h2><p className="mt-1 text-sm text-slate-600">Explore popular cities and find a stay that feels right.</p></div>
          </div>
          <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-primary">Browse destinations <ArrowRight size={16} /></Link>
        </section>
      </main>
      {!isDashboard && <><LandingFooter /><FloatingSupport /></>}
    </div>
  );
}
