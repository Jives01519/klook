import { useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, ChevronDown, Clock3, Search } from 'lucide-react';
import { Link, useParams } from 'react-router-dom';
import KlookLogo from '@/components/KlookLogo';
import LanguageSelector from '@/components/LanguageSelector';
import LandingFooter from '@/components/landing/LandingFooter';

const blogStories = [
  {
    slug: 'where-to-stay-in-kyoto',
    title: 'Where to stay in Kyoto: find a neighborhood that feels like you',
    category: 'Destination guides',
    date: '18 Dec 2026',
    readTime: '6 min read',
    excerpt: 'From quiet lanes near historic temples to lively downtown streets, choose a base that fits the rhythm of your trip.',
    image: 'photo-1493976040374-85c8e12f0c0e',
    imageAlt: 'Traditional Kyoto streets and rooftops',
    sections: [
      { heading: 'Start with the kind of trip you want', body: 'Kyoto rewards slow exploring. Decide whether you want peaceful evenings, easy access to rail connections, or a lively mix of shops and restaurants before you choose your hotel area.' },
      { heading: 'Look beyond the map pin', body: 'Check walking distances, transit options, room details, and guest stay reviews together. A little context can make it easier to choose a place that feels right when you arrive.' },
      { heading: 'Leave room for discovery', body: 'A comfortable base makes it easier to enjoy early mornings, unplanned detours, and the small neighborhood moments that stay with you after the trip.' },
    ],
  },
  {
    slug: 'singapore-weekend-stay',
    title: 'A weekend in Singapore: choose a stay close to your plans',
    category: 'Destination guides',
    date: '12 Dec 2026',
    readTime: '5 min read',
    excerpt: 'Make a short city break feel easy with a hotel base that keeps the places you want to see within reach.',
    image: 'photo-1564501049412-61c2a3083791',
    imageAlt: 'A bright hotel pool overlooking the city',
    sections: [
      { heading: 'Pick your neighborhood first', body: 'Think about how you will spend your days, then compare areas for convenient transport, nearby dining, and the atmosphere you want after a full day out.' },
      { heading: 'Compare the details that matter', body: 'Review check-in times, room size, included amenities, and the full nightly rate before confirming your stay.' },
      { heading: 'Keep your plans flexible', body: 'A well-placed hotel can leave more time for the city and less time getting between the moments you came for.' },
    ],
  },
  {
    slug: 'family-hotel-stay',
    title: 'How to find a more comfortable hotel stay for the whole family',
    category: 'Hotel inspiration',
    date: '6 Dec 2026',
    readTime: '4 min read',
    excerpt: 'Room layouts, useful amenities, and a little extra space can make traveling together feel more relaxed.',
    image: 'photo-1511739001486-6bfe10ce785f',
    imageAlt: 'A welcoming hotel entrance for a family trip',
    sections: [
      { heading: 'Check the room setup', body: 'Look closely at bed types, occupancy limits, and whether the room gives everyone enough space to rest.' },
      { heading: 'Plan around everyday needs', body: 'Breakfast options, laundry, nearby transit, and clear arrival information can make a meaningful difference during a family trip.' },
      { heading: 'Read recent guest feedback', body: 'Guest stay reviews can offer helpful context about noise, service, and the details families notice most.' },
    ],
  },
  {
    slug: 'ubud-slower-escape',
    title: 'A slower Bali escape: finding a stay that helps you unwind',
    category: 'Hotel inspiration',
    date: '28 Nov 2026',
    readTime: '5 min read',
    excerpt: 'Create space to recharge by choosing a resort or retreat that matches your own idea of a slower holiday.',
    image: 'photo-1571896349842-33c89424de2d',
    imageAlt: 'A peaceful resort surrounded by tropical greenery',
    sections: [
      { heading: 'Decide what a slower stay means to you', body: 'For some travelers that means a quiet pool and a long breakfast; for others it means local walks and a comfortable room to return to.' },
      { heading: 'Check how the property is set up', body: 'Review location, transport, meal options, and room amenities to understand what your days might look like.' },
      { heading: 'Choose comfort over a packed schedule', body: 'A stay that suits your pace can be the best part of taking time away.' },
    ],
  },
  {
    slug: 'compare-hotel-room-details',
    title: 'The hotel room details worth checking before you book',
    category: 'Travel tips',
    date: '20 Nov 2026',
    readTime: '4 min read',
    excerpt: 'A practical checklist for comparing room descriptions, policies, amenities, and nightly rates.',
    image: 'photo-1542314831-068cd1dbfeeb',
    imageAlt: 'A classic hotel building prepared for arriving guests',
    sections: [
      { heading: 'Read the full room description', body: 'Confirm the bed configuration, occupancy, view, and any accessibility details that are important for your stay.' },
      { heading: 'Understand the rate and policies', body: 'Check what is included, when payment is due, and the cancellation terms associated with the room.' },
      { heading: 'Use reviews as extra context', body: 'Recent guest stay reviews may help clarify how the property feels beyond the listing details.' },
    ],
  },
  {
    slug: 'city-break-hotel-checklist',
    title: 'A simple hotel checklist for your next city break',
    category: 'Travel tips',
    date: '14 Nov 2026',
    readTime: '3 min read',
    excerpt: 'Make arrival day smoother by checking location, check-in, luggage, and late-night options in advance.',
    image: 'photo-1512453979798-5ea266f8880c',
    imageAlt: 'A bright city skyline at dusk',
    sections: [
      { heading: 'Think about your arrival', body: 'Check the route from the airport or station and confirm when you can access your room.' },
      { heading: 'Choose a useful home base', body: 'Compare transit access and the distance to the neighborhoods you plan to visit most.' },
      { heading: 'Save the key details', body: 'Keep the property address, contact information, and booking details somewhere easy to find.' },
    ],
  },
];

const categories = ['All stories', 'Destination guides', 'Hotel inspiration', 'Travel tips'];
const destinations = [
  { value: 'Kyoto', label: 'Kyoto, Japan' },
  { value: 'Singapore', label: 'Singapore' },
  { value: 'Bali', label: 'Bali, Indonesia' },
];
const photoUrl = (image: string, width = 900) => `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=85`;

export default function Blog() {
  const { slug } = useParams();
  const [activeCategory, setActiveCategory] = useState(categories[0]);
  const [search, setSearch] = useState('');
  const [destination, setDestination] = useState('');
  const story = blogStories.find(item => item.slug === slug);

  if (slug) {
    return (
      <div className="min-h-screen bg-white text-slate-900">
        <BlogHeader
          destination={destination}
          onDestinationChange={setDestination}
          search={search}
          onSearchChange={setSearch}
        />
        <main className="mx-auto w-full max-w-5xl px-4 py-8 sm:px-6 sm:py-12 lg:px-8">
          <Link to="/blog" className="inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition hover:text-primary"><ArrowLeft size={16} /> Klook blog</Link>
          {story ? (
            <article className="mt-7">
              <div className="mb-5 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
                <span className="font-bold text-primary">{story.category}</span>
                <span className="inline-flex items-center gap-1.5"><CalendarDays size={15} />{story.date}</span>
                <span className="inline-flex items-center gap-1.5"><Clock3 size={15} />{story.readTime}</span>
              </div>
              <h1 className="max-w-4xl text-3xl font-black tracking-tight sm:text-5xl">{story.title}</h1>
              <p className="mt-4 max-w-3xl text-lg leading-7 text-slate-600">{story.excerpt}</p>
              <img src={photoUrl(story.image, 1400)} alt={story.imageAlt} className="mt-8 max-h-[520px] w-full rounded-2xl object-cover" />
              <div className="mx-auto mt-9 max-w-3xl space-y-8">
                {story.sections.map(section => (
                  <section key={section.heading}>
                    <h2 className="text-2xl font-extrabold tracking-tight">{section.heading}</h2>
                    <p className="mt-3 text-base leading-7 text-slate-600">{section.body}</p>
                  </section>
                ))}
                <aside className="rounded-xl bg-orange-50 p-5">
                  <p className="font-bold">Ready to find your next stay?</p>
                  <Link to="/" className="mt-2 inline-flex items-center gap-2 text-sm font-bold text-primary">Explore hotel stays <ArrowRight size={15} /></Link>
                </aside>
              </div>
            </article>
          ) : (
            <section className="py-20 text-center">
              <h1 className="text-3xl font-extrabold">Story not found</h1>
              <p className="mt-3 text-slate-600">That hotel travel story may have moved.</p>
              <Link to="/blog" className="mt-5 inline-flex items-center gap-2 font-bold text-primary">Browse the blog <ArrowRight size={16} /></Link>
            </section>
          )}
        </main>
        <LandingFooter />
      </div>
    );
  }

  const normalizedSearch = search.trim().toLowerCase();
  const visibleStories = blogStories.filter(item => {
    const matchesCategory = activeCategory === categories[0] || item.category === activeCategory;
    const matchesSearch = !normalizedSearch || `${item.title} ${item.excerpt} ${item.category}`.toLowerCase().includes(normalizedSearch);
    const matchesDestination = !destination || `${item.title} ${item.excerpt}`.toLowerCase().includes(destination.toLowerCase());
    return matchesCategory && matchesSearch && matchesDestination;
  });

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <BlogHeader
        destination={destination}
        onDestinationChange={setDestination}
        search={search}
        onSearchChange={setSearch}
      />
      <main>
        <section
          className="relative isolate flex min-h-[410px] items-center overflow-hidden bg-slate-900 bg-cover bg-center text-white sm:min-h-[475px]"
          style={{ backgroundImage: 'linear-gradient(180deg, rgb(4 24 48 / .18), rgb(4 24 48 / .42)), url(https://images.unsplash.com/photo-1531366936337-7c912a4589a7?auto=format&fit=crop&w=2400&q=85)' }}
        >
          <div className="mx-auto w-full max-w-6xl px-4 py-16 text-center sm:px-6 sm:py-20">
            <h1 className="mx-auto max-w-5xl text-4xl font-black tracking-tight sm:text-6xl lg:text-7xl">Your guide to everywhere</h1>
            <p className="mx-auto mt-4 max-w-3xl text-base leading-7 text-white sm:text-lg">Find inspiration, hotel guides and stories for wherever you&apos;re going.</p>
            <label className="mx-auto mt-8 block max-w-[285px]">
              <select
                aria-label="Choose a destination"
                value={destination}
                onChange={event => setDestination(event.target.value)}
                className="h-14 w-full appearance-none rounded-full border border-slate-400 bg-white px-5 text-left text-base font-bold text-slate-900 shadow-lg outline-none focus:ring-2 focus:ring-orange-300"
              >
                <option value="">Select a destination</option>
                {destinations.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
              <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-5 top-1/2 h-5 w-5 -translate-y-1/2 text-slate-800" />
            </label>
          </div>
        </section>

        <section className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="mb-6 flex items-end justify-between gap-4">
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">Go a little further</p>
              <h2 className="text-3xl font-extrabold tracking-tight">Featured posts</h2>
            </div>
            <a href="#all-stories" className="hidden items-center gap-2 text-sm font-bold text-primary sm:inline-flex">See all stories <ArrowRight size={15} /></a>
          </div>
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {blogStories.slice(0, 3).map(item => (
              <article key={item.slug} className="overflow-hidden rounded-xl border border-klook-line bg-white transition hover:-translate-y-1 hover:shadow-lg">
                <Link to={`/blog/${item.slug}`} className="group block h-full">
                  <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                    <img src={photoUrl(item.image, 800)} alt={item.imageAlt} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                  </div>
                  <div className="p-5">
                    <p className="text-xs font-bold uppercase tracking-wide text-primary">{item.category}</p>
                    <h3 className="mt-2 text-lg font-bold leading-snug">{item.title}</h3>
                    <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">Read story <ArrowRight size={15} /></span>
                  </div>
                </Link>
              </article>
            ))}
          </div>
        </section>

        <section id="all-stories" className="bg-slate-50">
        <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
          <div className="flex flex-col gap-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-2 text-xs font-extrabold uppercase tracking-[.14em] text-primary">Made for your next trip</p>
              <h2 className="text-3xl font-extrabold tracking-tight">Explore all stories</h2>
            </div>
          </div>

          <div className="mt-6 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter hotel stories">
            {categories.map(category => (
              <button
                key={category}
                type="button"
                aria-pressed={activeCategory === category}
                onClick={() => setActiveCategory(category)}
                className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
                  activeCategory === category
                    ? 'border-slate-900 bg-slate-900 text-white'
                    : 'border-klook-line bg-white text-slate-600 hover:border-orange-300 hover:text-primary'
                }`}
              >
                {category}
              </button>
            ))}
          </div>

          {visibleStories.length ? (
            <div className="mt-5 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {visibleStories.map(item => (
                <article key={item.slug} className="overflow-hidden rounded-xl border border-klook-line bg-white transition hover:-translate-y-1 hover:shadow-lg">
                  <Link to={`/blog/${item.slug}`} className="group block h-full">
                    <div className="aspect-[16/10] overflow-hidden bg-slate-100">
                      <img src={photoUrl(item.image, 700)} alt={item.imageAlt} loading="lazy" className="h-full w-full object-cover transition duration-500 group-hover:scale-105" />
                    </div>
                    <div className="p-5">
                      <div className="flex items-center justify-between gap-3 text-xs font-semibold text-primary">
                        <span>{item.category}</span>
                        <span className="inline-flex shrink-0 items-center gap-1 text-slate-500"><Clock3 size={13} />{item.readTime}</span>
                      </div>
                      <h3 className="mt-3 text-lg font-bold leading-snug">{item.title}</h3>
                      <p className="mt-2 line-clamp-3 text-sm leading-6 text-slate-600">{item.excerpt}</p>
                      <span className="mt-4 inline-flex items-center gap-2 text-sm font-bold text-primary">Read story <ArrowRight size={15} /></span>
                    </div>
                  </Link>
                </article>
              ))}
            </div>
          ) : (
            <p role="status" className="mt-8 rounded-xl border border-dashed border-slate-300 p-8 text-center text-sm text-slate-600">No hotel stories match that search. Try a different destination or topic.</p>
          )}
        </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}

interface BlogHeaderProps {
  destination: string;
  onDestinationChange: (destination: string) => void;
  search: string;
  onSearchChange: (search: string) => void;
}

function BlogHeader({ destination, onDestinationChange, search, onSearchChange }: BlogHeaderProps) {
  return (
    <header className="sticky top-0 z-30 border-b border-klook-line bg-white">
      <div className="mx-auto grid w-full max-w-[1440px] grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 gap-y-3 px-4 py-3 sm:px-6 lg:grid-cols-[auto_minmax(200px,1fr)_auto] lg:gap-x-6 lg:px-8">
        <div className="col-start-1 row-start-1 flex min-w-0 items-center gap-3 sm:gap-4">
          <KlookLogo imageClassName="h-9 sm:h-10" />
          <span aria-hidden="true" className="h-8 w-px shrink-0 bg-slate-300" />
          <span className="rounded-lg border border-slate-900 px-2.5 py-1 text-sm font-semibold text-slate-900">Blog</span>
        </div>

        <label className="relative col-span-2 row-start-2 block min-w-0 lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <span className="sr-only">Search destinations or hotel stories</span>
          <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500" aria-hidden="true" />
          <input
            type="search"
            value={search}
            onChange={event => onSearchChange(event.target.value)}
            placeholder="Search destinations or hotel stories"
            className="h-11 w-full rounded-full bg-slate-100 pl-11 pr-4 text-sm outline-none transition focus:bg-white focus:ring-2 focus:ring-orange-200"
          />
        </label>

        <div className="col-start-2 row-start-1 flex shrink-0 items-center gap-3 sm:gap-5 lg:col-start-3">
          <LanguageSelector />
          <label className="relative hidden sm:block">
            <span className="sr-only">Select a destination</span>
            <select
              aria-label="Header destination"
              value={destination}
              onChange={event => onDestinationChange(event.target.value)}
              className="h-10 max-w-36 appearance-none bg-transparent pr-5 text-sm font-semibold text-slate-800 outline-none"
            >
              <option value="">Select a destination</option>
              {destinations.map(option => <option key={option.value} value={option.value}>{option.label}</option>)}
            </select>
            <ChevronDown aria-hidden="true" className="pointer-events-none absolute right-0 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-600" />
          </label>
          <Link to="/signin" aria-label="Sign in" className="flex shrink-0 items-center gap-2 text-sm font-semibold text-slate-800">
            <span className="hidden md:inline">Sign in</span>
            <img src="/profile-avatar.png" alt="" className="h-9 w-9 rounded-full object-cover" />
          </Link>
        </div>
      </div>
    </header>
  );
}
