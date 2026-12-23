import { ArrowRight, BedDouble, Compass, Headphones, MapPin } from 'lucide-react';
import { Link, useLocation } from 'react-router-dom';
import CompanyPageNav from '@/components/landing/CompanyPageNav';
import LandingFooter from '@/components/landing/LandingFooter';

const values = [
  { title: 'Inspiration for every trip', text: 'Find a welcoming place to stay, whether you are planning a city break or a quiet escape.', icon: Compass },
  { title: 'Details you can rely on', text: 'Explore clear room information, nightly rates, amenities, and guest stay reviews.', icon: BedDouble },
  { title: 'Support that feels human', text: 'Get friendly help with your hotel plans, before and during your stay.', icon: Headphones },
];

export default function About() {
  const isDashboard = useLocation().pathname.startsWith('/dashboard');

  return (
    <div className="min-h-screen bg-white text-slate-900">
      {!isDashboard && <CompanyPageNav />}
      <main>
        <section
          className="relative isolate flex min-h-[430px] items-center overflow-hidden bg-slate-900 bg-cover bg-center text-center text-white sm:min-h-[500px]"
          style={{ backgroundImage: 'linear-gradient(180deg, rgb(7 20 35 / .24), rgb(7 20 35 / .34)), url(https://images.unsplash.com/photo-1614614098579-7167dd3f4c07?auto=format&fit=crop&w=2200&q=85)' }}
        >
          <span aria-hidden="true" className="absolute -left-32 top-[30%] z-0 h-56 w-80 rotate-[-24deg] rounded-[45%_55%_35%_45%] bg-amber-400 sm:-left-28 sm:h-64 sm:w-96" />
          <span aria-hidden="true" className="absolute -right-32 -top-8 z-0 h-[115%] w-[28%] rotate-[-7deg] rounded-bl-[35%] bg-orange-600" />
          <svg aria-hidden="true" viewBox="0 0 180 170" className="absolute right-[11%] top-[12%] z-0 hidden w-36 text-cyan-400 sm:block sm:w-48">
            <path d="M92 8c-3 28 31 56 34 85 3 29-34 61-70 46-31-13-34-48-13-67 20-18 59-10 67 15 9 28-14 54-41 64" fill="none" stroke="currentColor" strokeLinecap="round" strokeWidth="9" />
          </svg>
          <div className="relative z-10 mx-auto w-full max-w-5xl px-5 py-24 sm:px-8 sm:py-32">
            <h1 className="text-4xl font-black tracking-tight sm:text-6xl">Looking for joy?</h1>
            <p className="mt-5 text-lg font-medium leading-7 text-white sm:text-2xl">You&apos;re in the right place</p>
          </div>
        </section>

        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          <section className="grid gap-7 border-b border-klook-line py-12 md:grid-cols-2 md:gap-12 md:py-16">
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">What is Klook?</p>
              <h2 className="text-3xl font-extrabold tracking-tight">A better stay starts with finding the right place.</h2>
            </div>
            <p className="text-base leading-7 text-slate-600">
              Klook brings hotel stays together in one place, so travelers can compare property details, explore nightly rates, and discover options that suit the way they want to travel.
            </p>
          </section>

          <section className="grid gap-7 border-b border-klook-line py-12 md:grid-cols-2 md:gap-12 md:py-16">
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">What we do</p>
              <h2 className="text-3xl font-extrabold tracking-tight">Bring travelers and welcoming stays closer together.</h2>
            </div>
            <p className="text-base leading-7 text-slate-600">
              From lively city breaks to peaceful resort escapes, we make it easier to find the details that matter and plan a stay that feels right for every journey.
            </p>
          </section>

          <section className="py-12 sm:py-16">
            <div className="mb-8 max-w-2xl">
              <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">Our promise</p>
              <h2 className="text-3xl font-extrabold tracking-tight">Thoughtful details make a better stay.</h2>
            </div>
            <div className="grid gap-8 md:grid-cols-3">
              {values.map(({ title, text, icon: Icon }) => (
                <article key={title} className="border-t-2 border-orange-200 pt-5">
                  <span className="mb-4 grid h-12 w-12 place-items-center rounded-full bg-orange-50 text-primary"><Icon size={23} /></span>
                  <h3 className="text-lg font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                </article>
              ))}
            </div>
          </section>

          <section className="mb-12 flex flex-col gap-5 rounded-2xl bg-orange-50 p-6 sm:flex-row sm:items-center sm:justify-between sm:p-8">
            <div className="flex items-start gap-3">
              <MapPin className="mt-1 shrink-0 text-primary" />
              <div><h2 className="text-xl font-bold">Where will your next stay take you?</h2><p className="mt-1 text-sm text-slate-600">Explore popular destinations and find a stay that feels right.</p></div>
            </div>
            <Link to="/" className="inline-flex items-center gap-2 text-sm font-bold text-primary">Browse destinations <ArrowRight size={16} /></Link>
          </section>
        </div>
      </main>
      {!isDashboard && <LandingFooter />}
    </div>
  );
}
