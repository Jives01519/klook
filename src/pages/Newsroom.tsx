import { useState } from 'react';
import { CalendarDays, ChevronDown, ChevronLeft, ChevronRight, Mail } from 'lucide-react';
import CompanyPageNav from '@/components/landing/CompanyPageNav';
import LandingFooter from '@/components/landing/LandingFooter';

const categories = [
  'All updates',
  'Latest news',
  'Hotel partnerships',
  'Property updates',
  'Travel insights',
  'Other updates',
] as const;

type StoryCategory = Exclude<(typeof categories)[number], 'All updates'>;

type Story = {
  category: StoryCategory;
  title: string;
  summary: string;
  date: string;
  dateLabel: string;
  image: string;
  imageAlt: string;
  author: string;
};

const stories: Story[] = [
  {
    category: 'Latest news',
    title: 'From inspiration to check-in: what travelers value in a hotel stay',
    summary: 'A closer look at the details that help travelers find a stay suited to the way they want to explore.',
    date: '2026-12-03',
    dateLabel: '3 Dec 2026',
    image: 'photo-1505373877841-8d25f7d46678',
    imageAlt: 'Audience listening to a presenter at a travel industry conference',
    author: 'Klook Hotel Partnerships',
  },
  {
    category: 'Hotel partnerships',
    title: 'Distinctive local hotels bring more choice to every journey',
    summary: 'New property partners are helping guests discover welcoming stays in city neighborhoods and beyond.',
    date: '2026-11-28',
    dateLabel: '28 Nov 2026',
    image: 'photo-1590490360182-c33d57733427',
    imageAlt: 'Bright hotel suite with a comfortable bed and sitting area',
    author: 'Klook Hotel Partnerships',
  },
  {
    category: 'Property updates',
    title: 'The room details that help guests plan with confidence',
    summary: 'Clear information about bed types, amenities, and arrival times can make planning a stay feel simpler.',
    date: '2026-11-21',
    dateLabel: '21 Nov 2026',
    image: 'photo-1582719508461-905c673771fd',
    imageAlt: 'Thoughtfully prepared hotel room with a large bed',
    author: 'Klook Travel',
  },
  {
    category: 'Travel insights',
    title: 'Finding a stay that puts you close to the places you love',
    summary: 'Neighborhood character, transport links, and local dining all shape how a destination feels.',
    date: '2026-11-15',
    dateLabel: '15 Nov 2026',
    image: 'photo-1501785888041-af3ef285b470',
    imageAlt: 'Mountain lake and forest landscape at sunrise',
    author: 'Klook Travel',
  },
  {
    category: 'Hotel partnerships',
    title: 'Independent hotels share the welcome only they can offer',
    summary: 'A property’s people, sense of place, and thoughtful touches can turn an overnight stay into a story.',
    date: '2026-11-09',
    dateLabel: '9 Nov 2026',
    image: 'photo-1566073771259-6a8506099945',
    imageAlt: 'Resort hotel with a pool surrounded by greenery',
    author: 'Klook Hotel Partnerships',
  },
  {
    category: 'Other updates',
    title: 'A warmer arrival starts with helpful information',
    summary: 'Simple arrival guidance gives guests a clearer picture of check-in and what to expect on their first day.',
    date: '2026-11-02',
    dateLabel: '2 Nov 2026',
    image: 'photo-1611892440504-42a792e24d32',
    imageAlt: 'Welcoming hotel room with warm interior details',
    author: 'Klook Travel',
  },
  {
    category: 'Travel insights',
    title: 'Planning a more comfortable family hotel stay',
    summary: 'Room layouts, flexible amenities, and nearby transport can make traveling together easier.',
    date: '2026-10-25',
    dateLabel: '25 Oct 2026',
    image: 'photo-1571896349842-33c89424de2d',
    imageAlt: 'Family-friendly resort with a pool and landscaped grounds',
    author: 'Klook Travel',
  },
  {
    category: 'Property updates',
    title: 'A thoughtful guide to comparing nightly rates',
    summary: 'Review stay dates, room details, and included amenities to understand what is covered in a rate.',
    date: '2026-10-18',
    dateLabel: '18 Oct 2026',
    image: 'photo-1566665797739-1674de7a421a',
    imageAlt: 'Modern guest room with a neatly made bed',
    author: 'Klook Hotel Partnerships',
  },
  {
    category: 'Hotel partnerships',
    title: 'Connecting regional resorts with new stay seekers',
    summary: 'Local knowledge and accurate property details help travelers picture the experience before arrival.',
    date: '2026-10-10',
    dateLabel: '10 Oct 2026',
    image: 'photo-1571896349842-33c89424de2d',
    imageAlt: 'Tropical resort pool framed by palm trees',
    author: 'Klook Hotel Partnerships',
  },
  {
    category: 'Latest news',
    title: 'A fresh look at memorable stays along the coast',
    summary: 'From quiet coves to lively waterfronts, coastal properties offer many ways to experience a destination.',
    date: '2026-10-03',
    dateLabel: '3 Oct 2026',
    image: 'photo-1566073771259-6a8506099945',
    imageAlt: 'Coastal resort with an inviting outdoor pool',
    author: 'Klook Travel',
  },
  {
    category: 'Other updates',
    title: 'Hotel teams and local guides share destination tips',
    summary: 'Recommendations from people who know a place can help guests make the most of their time away.',
    date: '2026-09-26',
    dateLabel: '26 Sep 2026',
    image: 'photo-1510798831971-661eb04b3739',
    imageAlt: 'Mountain lodge surrounded by a quiet forest',
    author: 'Klook Hotel Partnerships',
  },
  {
    category: 'Travel insights',
    title: 'Make a weekend stay feel like a true getaway',
    summary: 'A walkable neighborhood, an easy arrival, and a comfortable room can make a short trip feel restorative.',
    date: '2026-09-18',
    dateLabel: '18 Sep 2026',
    image: 'photo-1590490360182-c33d57733427',
    imageAlt: 'Calm hotel suite ready for a weekend stay',
    author: 'Klook Travel',
  },
];

const pageSize = 6;

function imageUrl(image: string, width: number) {
  return `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=85`;
}

export default function Newsroom() {
  const [activeCategory, setActiveCategory] = useState<(typeof categories)[number]>(categories[0]);
  const [currentPage, setCurrentPage] = useState(1);
  const filteredStories = activeCategory === categories[0]
    ? stories
    : stories.filter(story => story.category === activeCategory);
  const pageCount = Math.max(1, Math.ceil(filteredStories.length / pageSize));
  const visibleStories = filteredStories.slice((currentPage - 1) * pageSize, currentPage * pageSize);

  const selectCategory = (category: (typeof categories)[number]) => {
    setActiveCategory(category);
    setCurrentPage(1);
  };

  return (
    <div className="min-h-screen bg-white text-slate-900">
      <CompanyPageNav />
      <main>
        <section className="bg-white">
          <div className="mx-auto w-full max-w-[1440px] px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
            <div className="mb-6 flex flex-wrap items-center gap-3">
              <h1 className="text-4xl font-black tracking-tight sm:text-5xl">Newsroom</h1>
              <span aria-label="Newsroom region: Global" className="inline-flex items-center gap-1 rounded-full border border-slate-400 px-3 py-1.5 text-xs font-semibold text-slate-800">
                Global <ChevronDown aria-hidden="true" size={14} />
              </span>
            </div>

            <article className="grid overflow-hidden rounded-xl bg-slate-100 md:min-h-[320px] md:grid-cols-[1.25fr_.9fr]">
              <div className="relative min-h-56 overflow-hidden bg-slate-200 sm:min-h-72 md:min-h-80">
                <img
                  src={imageUrl(stories[0].image, 1500)}
                  alt={stories[0].imageAlt}
                  className="absolute inset-0 h-full w-full object-cover"
                />
              </div>
              <div className="flex flex-col items-start p-5 sm:p-8 lg:p-10">
                <time dateTime={stories[0].date} className="inline-flex items-center gap-2 text-xs text-slate-500">
                  <CalendarDays aria-hidden="true" size={14} /> {stories[0].dateLabel}
                </time>
                <h2 className="mt-3 max-w-xl text-xl font-extrabold leading-tight text-slate-900 sm:text-2xl lg:text-3xl">
                  {stories[0].title}
                </h2>
                <a href="#latest-updates" className="mt-auto inline-flex items-center rounded-lg border border-slate-500 px-3 py-2 text-xs font-bold text-slate-900 transition hover:border-primary hover:text-primary sm:mt-8">
                  Read this article
                </a>
              </div>
            </article>
          </div>
        </section>

        <section id="latest-updates" aria-label="Newsroom updates" className="mx-auto w-full max-w-[1440px] px-4 pb-12 sm:px-6 sm:pb-16 lg:px-8">
          <div className="grid gap-7 lg:grid-cols-[minmax(0,1fr)_260px] lg:gap-10">
            <div>
              <div className="mb-5 flex gap-2 overflow-x-auto pb-2" role="group" aria-label="Filter newsroom stories">
                {categories.map(category => (
                  <button
                    key={category}
                    type="button"
                    aria-pressed={activeCategory === category}
                    onClick={() => selectCategory(category)}
                    className={`shrink-0 rounded-full border px-3.5 py-2 text-xs font-semibold transition ${
                      activeCategory === category
                        ? 'border-primary bg-primary text-white'
                        : 'border-klook-line bg-white text-slate-600 hover:border-orange-300 hover:text-primary'
                    }`}
                  >
                    {category}
                  </button>
                ))}
              </div>

              <div className="space-y-4" aria-live="polite">
                {visibleStories.map(story => (
                  <article key={story.title} className="grid grid-cols-[96px_minmax(0,1fr)] gap-3 sm:grid-cols-[140px_minmax(0,1fr)] sm:gap-4">
                    <img
                      src={imageUrl(story.image, 480)}
                      alt={story.imageAlt}
                      loading="lazy"
                      className="aspect-[4/3] w-full rounded-lg object-cover"
                    />
                    <div className="min-w-0">
                      <p className="mb-1 text-[10px] font-bold uppercase tracking-wide text-primary">{story.category}</p>
                      <h2 className="text-sm font-bold leading-snug text-slate-900 sm:text-base">{story.title}</h2>
                      <p className="mt-1 line-clamp-2 text-xs leading-5 text-slate-600 sm:text-sm">{story.summary}</p>
                      <div className="mt-2 flex flex-wrap items-center gap-x-2 gap-y-1 text-[10px] text-slate-500 sm:text-xs">
                        <span className="grid h-5 w-5 place-items-center rounded-full bg-orange-100 font-bold text-primary" aria-hidden="true">
                          {story.author.startsWith('Klook Hotel') ? 'H' : 'K'}
                        </span>
                        <span>{story.author}</span>
                        <span aria-hidden="true">·</span>
                        <time dateTime={story.date}>{story.dateLabel}</time>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              <nav className="mt-8 flex items-center gap-1.5" aria-label="Newsroom pagination">
                <button
                  type="button"
                  aria-label="Go to previous page"
                  disabled={currentPage === 1}
                  onClick={() => setCurrentPage(page => Math.max(1, page - 1))}
                  className="grid h-8 w-8 place-items-center rounded-md border border-klook-line text-slate-600 transition enabled:hover:border-primary enabled:hover:text-primary disabled:cursor-not-allowed disabled:text-slate-300"
                >
                  <ChevronLeft aria-hidden="true" size={16} />
                </button>
                {Array.from({ length: pageCount }, (_, index) => index + 1).map(page => (
                  <button
                    key={page}
                    type="button"
                    aria-label={`Page ${page}`}
                    aria-current={currentPage === page ? 'page' : undefined}
                    onClick={() => setCurrentPage(page)}
                    className={`grid h-8 min-w-8 place-items-center rounded-md border px-2 text-xs font-semibold transition ${
                      currentPage === page
                        ? 'border-primary bg-primary text-white'
                        : 'border-klook-line text-slate-700 hover:border-primary hover:text-primary'
                    }`}
                  >
                    {page}
                  </button>
                ))}
                <button
                  type="button"
                  aria-label="Go to next page"
                  disabled={currentPage === pageCount}
                  onClick={() => setCurrentPage(page => Math.min(pageCount, page + 1))}
                  className="grid h-8 w-8 place-items-center rounded-md border border-klook-line text-slate-600 transition enabled:hover:border-primary enabled:hover:text-primary disabled:cursor-not-allowed disabled:text-slate-300"
                >
                  <ChevronRight aria-hidden="true" size={16} />
                </button>
              </nav>
            </div>

            <aside className="h-fit rounded-xl border border-klook-line p-4 sm:p-5">
              <h2 className="text-sm font-bold text-slate-900">Contact us</h2>
              <p className="mt-2 text-xs leading-5 text-slate-500">
                For hotel partnership and media inquiries, please get in touch with our team.
              </p>
              <a
                href="mailto:support@klook.com?subject=Newsroom%20inquiry"
                className="mt-3 inline-flex items-center gap-2 text-xs font-semibold text-primary hover:underline"
              >
                <Mail aria-hidden="true" size={14} /> Email our team
              </a>
            </aside>
          </div>
        </section>
      </main>
      <LandingFooter />
    </div>
  );
}
