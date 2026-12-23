import { useState } from 'react';
import { ArrowRight, Building2, Globe2, Headphones, Megaphone, TrendingUp } from 'lucide-react';
import CompanyPageNav from '@/components/landing/CompanyPageNav';
import LandingFooter from '@/components/landing/LandingFooter';

const partnerBenefits = [
  {
    title: 'Reach more guests',
    text: 'Showcase your hotel to travelers searching for welcoming stays in destinations around the world.',
    icon: Globe2,
  },
  {
    title: 'Local hospitality insight',
    text: 'Bring your knowledge of guest preferences and regional travel patterns to a thoughtful partnership.',
    icon: Building2,
  },
  {
    title: 'Partner-ready technology',
    text: 'Present room types, availability, nightly rates, and property details clearly in one place.',
    icon: TrendingUp,
  },
  {
    title: 'Integrated hotel marketing',
    text: 'Share your property through relevant campaigns and stories that help guests picture their stay.',
    icon: Megaphone,
  },
  {
    title: 'A team by your side',
    text: 'Get practical guidance from people who understand hotel operations and local markets.',
    icon: Headphones,
  },
];

const markets = [
  { label: 'USA', x: 145, y: 108, dx: -42, dy: 5 },
  { label: 'France', x: 458, y: 112, dx: -54, dy: -16 },
  { label: 'Italy', x: 493, y: 132, dx: 12, dy: 4 },
  { label: 'UAE', x: 600, y: 187, dx: -38, dy: 5 },
  { label: 'India', x: 656, y: 220, dx: -42, dy: 8 },
  { label: 'Thailand', x: 720, y: 226, dx: -58, dy: 24 },
  { label: 'Singapore', x: 735, y: 274, dx: -74, dy: 25 },
  { label: 'China', x: 790, y: 133, dx: -48, dy: -12 },
  { label: 'Japan', x: 883, y: 108, dx: 12, dy: -3 },
  { label: 'Indonesia', x: 795, y: 294, dx: 13, dy: 13 },
];

type PartnerType = 'independent-hotel' | 'hotel-group';

export default function Partner() {
  const [partnerType, setPartnerType] = useState<PartnerType>('independent-hotel');
  const partnerLabel = partnerType === 'independent-hotel' ? 'Independent hotel' : 'Hotel group';
  const contactHref = `mailto:support@klook.com?subject=${encodeURIComponent(`Hotel partnership inquiry - ${partnerLabel}`)}`;

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <CompanyPageNav />
      <main>
        <section aria-label="Hotel partnership" className="relative h-[260px] overflow-hidden bg-slate-200 sm:h-[360px] lg:h-[440px]">
          <img
            src="https://images.unsplash.com/photo-1521737711867-e3b97375f902?auto=format&fit=crop&w=2200&h=900&q=85"
            alt="Hospitality partners collaborating around a meeting table"
            className="absolute inset-0 h-full w-full object-cover"
          />
          <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-r from-slate-900/10 via-transparent to-slate-900/10" />
        </section>

        <section id="partner-benefits" aria-labelledby="partner-benefits-heading" className="bg-[#fafafa] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-6xl">
            <h1 id="partner-benefits-heading" className="text-center text-3xl font-semibold tracking-tight text-primary sm:text-4xl">
              Why Partner with Us
            </h1>
            <div className="mx-auto mt-8 max-w-3xl text-center">
              <p className="text-lg font-semibold leading-8 text-slate-800">
                Let’s make it easier for travelers to discover a stay that feels right.
              </p>
              <p className="mt-3 text-sm leading-7 text-slate-600 sm:text-base">
                We work with hotels and hospitality teams to share clear property information, thoughtful stay options, and a warm welcome from the very first search.
              </p>
            </div>

            <div className="relative mt-12 grid gap-8 sm:grid-cols-2 lg:grid-cols-5 lg:gap-6">
              <div aria-hidden="true" className="absolute left-[10%] right-[10%] top-5 hidden border-t-2 border-dashed border-orange-300 lg:block" />
              {partnerBenefits.map(({ title, text, icon: Icon }) => (
                <article key={title} className="relative flex gap-4 lg:block lg:px-2">
                  <span className="relative z-10 grid h-11 w-11 shrink-0 place-items-center rounded-full bg-primary text-white shadow-sm ring-8 ring-[#fafafa] lg:mx-auto lg:mb-5">
                    <Icon aria-hidden="true" size={20} />
                  </span>
                  <div className="lg:text-center">
                    <h2 className="text-base font-bold text-slate-900">{title}</h2>
                    <p className="mt-2 text-sm leading-6 text-slate-600">{text}</p>
                  </div>
                </article>
              ))}
            </div>
          </div>
        </section>

        <section aria-labelledby="partner-markets-heading" className="bg-white px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-7xl">
            <div className="mb-8 text-center">
              <p className="text-xs font-extrabold uppercase tracking-[.14em] text-primary">A world of welcoming stays</p>
              <h2 id="partner-markets-heading" className="mt-2 text-3xl font-extrabold tracking-tight sm:text-4xl">
                Local hospitality, connected worldwide
              </h2>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-7 text-slate-600 sm:text-base">
                Build connections with travelers across established and emerging destinations.
              </p>
            </div>

            <figure className="overflow-hidden rounded-2xl bg-[#f4f4f4]">
              <svg
                aria-hidden="true"
                className="block h-auto w-full"
                viewBox="0 0 1000 380"
                role="presentation"
              >
                <defs>
                  <pattern id="partner-map-dots" width="7" height="7" patternUnits="userSpaceOnUse">
                    <circle cx="2" cy="2" r="1.5" fill="#cbd1d7" />
                  </pattern>
                </defs>
                <rect width="1000" height="380" fill="#f4f4f4" />
                <g fill="url(#partner-map-dots)">
                  <path d="M75 76 112 56 160 60 187 77 218 79 242 103 220 124 196 126 186 151 164 161 149 190 130 183 122 156 97 143 84 116 64 106Z" />
                  <path d="M219 194 246 201 262 226 253 253 241 282 225 307 214 286 218 258 204 232Z" />
                  <path d="M407 94 435 80 466 84 478 101 465 116 439 118 428 135 409 127 396 109Z" />
                  <path d="M440 140 471 131 492 148 496 175 482 201 475 238 457 267 442 248 447 215 432 185Z" />
                  <path d="M493 91 536 73 589 79 621 92 660 88 694 106 730 100 761 119 803 118 840 137 858 159 832 172 799 163 773 183 747 178 728 199 697 195 680 216 652 202 641 178 613 167 599 144 570 149 552 130 523 126 508 110Z" />
                  <path d="M716 221 743 216 760 231 752 250 727 251 709 239Z" />
                  <path d="M776 256 812 250 842 267 831 285 802 286 781 274Z" />
                  <path d="M856 282 886 276 909 288 899 304 871 304Z" />
                </g>
                <g fill="#ff5b35" fontFamily="Arial, sans-serif" fontSize="13">
                  {markets.map(({ label, x, y, dx, dy }) => (
                    <g key={label}>
                      <path d={`M${x} ${y - 11}c-7 0-12 5-12 12 0 9 12 21 12 21s12-12 12-21c0-7-5-12-12-12z`} />
                      <circle cx={x} cy={y + 1} r="4" fill="white" />
                      <text x={x + dx} y={y + dy} fill="#475569">{label}</text>
                    </g>
                  ))}
                </g>
              </svg>
              <figcaption className="border-t border-slate-200 px-5 py-4 text-center text-sm text-slate-600">
                Hotel partnerships that bring more of the world within reach.
              </figcaption>
            </figure>
          </div>
        </section>

        <section id="partner-contact" aria-labelledby="partner-contact-heading" className="bg-[#fafafa] px-4 py-14 sm:px-6 sm:py-20 lg:px-8">
          <div className="mx-auto max-w-4xl text-center">
            <p className="text-xs font-extrabold uppercase tracking-[.14em] text-primary">Start a conversation</p>
            <h2 id="partner-contact-heading" className="mt-3 text-3xl font-semibold leading-tight tracking-tight text-primary sm:text-4xl">
              Ready to welcome more guests?
            </h2>
            <p className="mt-3 text-lg text-primary">Let’s build a partnership that helps every stay start well.</p>

            <fieldset className="mt-8 text-left">
              <legend className="mb-3 text-sm font-bold text-slate-800">What best describes your business?</legend>
              <div className="grid gap-3 sm:grid-cols-2">
                <label className={`flex cursor-pointer items-start gap-4 rounded-xl border bg-white p-4 transition focus-within:ring-2 focus-within:ring-orange-500 focus-within:ring-offset-2 ${partnerType === 'independent-hotel' ? 'border-primary ring-2 ring-orange-100' : 'border-slate-300 hover:border-orange-300'}`}>
                  <input
                    className="sr-only"
                    type="radio"
                    name="partner-type"
                    value="independent-hotel"
                    checked={partnerType === 'independent-hotel'}
                    onChange={() => setPartnerType('independent-hotel')}
                  />
                  <Building2 aria-hidden="true" className="mt-1 shrink-0 text-primary" size={24} />
                  <span>
                    <span className="block font-bold text-slate-900">Independent hotel</span>
                    <span className="mt-1 block text-sm leading-5 text-slate-600">I represent a hotel, resort, or boutique stay.</span>
                  </span>
                  <span aria-hidden="true" className={`ml-auto mt-1 h-4 w-4 shrink-0 rounded-full border ${partnerType === 'independent-hotel' ? 'border-[5px] border-primary' : 'border-slate-400'}`} />
                </label>
                <label className={`flex cursor-pointer items-start gap-4 rounded-xl border bg-white p-4 transition focus-within:ring-2 focus-within:ring-orange-500 focus-within:ring-offset-2 ${partnerType === 'hotel-group' ? 'border-primary ring-2 ring-orange-100' : 'border-slate-300 hover:border-orange-300'}`}>
                  <input
                    className="sr-only"
                    type="radio"
                    name="partner-type"
                    value="hotel-group"
                    checked={partnerType === 'hotel-group'}
                    onChange={() => setPartnerType('hotel-group')}
                  />
                  <Globe2 aria-hidden="true" className="mt-1 shrink-0 text-primary" size={24} />
                  <span>
                    <span className="block font-bold text-slate-900">Hotel group</span>
                    <span className="mt-1 block text-sm leading-5 text-slate-600">I represent a hotel group or hospitality manager.</span>
                  </span>
                  <span aria-hidden="true" className={`ml-auto mt-1 h-4 w-4 shrink-0 rounded-full border ${partnerType === 'hotel-group' ? 'border-[5px] border-primary' : 'border-slate-400'}`} />
                </label>
              </div>
            </fieldset>

            <a href={contactHref} className="mt-7 inline-flex min-w-64 items-center justify-center gap-2 rounded-lg bg-primary px-6 py-3.5 text-sm font-bold text-white transition hover:bg-orange-700">
              Join our hotel network <ArrowRight aria-hidden="true" size={16} />
            </a>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
