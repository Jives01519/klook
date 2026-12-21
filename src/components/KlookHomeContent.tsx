import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  Compass,
  Gift,
  Home,
  Info,
  MapPin,
  Rocket,
  Search,
  ShieldCheck,
  Star,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import LandingFooter from '@/components/landing/LandingFooter';
import { MembershipBadge } from '@/components/MembershipBadge';
import type { MembershipRow } from '@/context/ActivityContext';
import { MEMBERSHIP_LIMITS, MEMBERSHIP_LABELS, type MembershipLevel } from '@/types/membership';
import { MEMBERSHIP_DEPOSITS } from '@/lib/upgradeStore';
import './KlookHomeContent.css';

const quickActions: { label: string; icon: LucideIcon; path: string }[] = [
  { label: 'Home', icon: Home, path: '/dashboard' },
  { label: 'Starting', icon: Rocket, path: '/dashboard/submit' },
  { label: 'History', icon: Clock3, path: '/dashboard/records' },
  { label: 'Event', icon: CalendarDays, path: '/dashboard/rewards' },
  { label: 'Certificate', icon: BadgeCheck, path: '/dashboard/certificate' },
  { label: 'About', icon: Info, path: '/dashboard/about' },
];

const membershipLevels: MembershipLevel[] = ['trial', 'normal', 'silver', 'gold', 'platinum', 'diamond'];
const defaultRewardRates: Record<MembershipLevel, string> = {
  trial: '—',
  normal: '0.50%',
  silver: '0.75%',
  gold: '1.00%',
  platinum: '1.25%',
  diamond: '1.50%',
};

const offers = [
  {
    title: 'Now on sale',
    detail: 'Find a fresh favorite for your next getaway.',
    image: 'photo-1571896349842-33c89424de2d',
    tag: 'Limited-time hotel offers',
  },
  {
    title: 'Top hotel deals',
    detail: 'Make your travel budget go a little further.',
    image: 'photo-1542314831-068cd1dbfeeb',
    tag: 'Guest-loved stays',
  },
  {
    title: 'Up to 40% off',
    detail: 'Save on stays in the places you want to explore.',
    image: 'photo-1566073771259-6a8506099945',
    tag: 'Discover the offer',
  },
];

const destinations = [
  { name: 'Tokyo', country: 'Japan', image: 'photo-1611892440504-42a792e24d32', price: 89 },
  { name: 'Osaka', country: 'Japan', image: 'photo-1590559899731-a382839e5549', price: 78 },
  { name: 'Hong Kong', country: 'China', image: 'photo-1519501025264-65ba15a82390', price: 104 },
  { name: 'Kyoto', country: 'Japan', image: 'photo-1582719478250-c89cae4dc85b', price: 98 },
  { name: 'Bangkok', country: 'Thailand', image: 'photo-1508009603885-50cf7c579365', price: 54 },
  { name: 'Dubai', country: 'UAE', image: 'photo-1512453979798-5ea266f8880c', price: 129 },
  { name: 'Taipei', country: 'Taiwan', image: 'photo-1505731132164-cca6a4e0ff4d', price: 71 },
  { name: 'Seoul', country: 'South Korea', image: 'photo-1616594039964-ae9021a400a0', price: 83 },
  { name: 'Singapore', country: 'Singapore', image: 'photo-1564501049412-61c2a3083791', price: 112 },
  { name: 'Paris', country: 'France', image: 'photo-1542314831-068cd1dbfeeb', price: 145 },
];

const stays = [
  { name: 'Marina Bay Sands', area: 'Singapore · Marina Bay', type: 'Iconic city stay', price: 388, rating: '4.9', image: 'photo-1564501049412-61c2a3083791' },
  { name: 'Mount Fuji view stays', area: 'Japan · Lake Kawaguchi', type: 'Mountain escape', price: 116, rating: '4.8', image: 'photo-1493976040374-85c8e12f0c0e' },
  { name: 'Universal Studios hotels', area: 'Osaka · Universal City', type: 'Family favorite', price: 142, rating: '4.7', image: 'photo-1511739001486-6bfe10ce785f' },
  { name: 'Burj Khalifa area stays', area: 'Dubai · Downtown', type: 'Skyline views', price: 169, rating: '4.8', image: 'photo-1512453979798-5ea266f8880c' },
  { name: 'Ubud rainforest resorts', area: 'Bali · Ubud', type: 'Resort retreat', price: 121, rating: '4.9', image: 'photo-1571896349842-33c89424de2d' },
  { name: 'Eiffel Tower hotels', area: 'Paris · 7th arrondissement', type: 'Romantic city break', price: 219, rating: '4.7', image: 'photo-1542314831-068cd1dbfeeb' },
];

const moreCards = [
  { title: 'Check out the Klook blog', detail: 'Get inspired by ideas for your next stay.', icon: Compass, href: '#explore-more' },
  { title: 'Save on stays with KlookCash', detail: 'Discover member perks and ways to save.', icon: Gift, href: '#membership-levels' },
  { title: 'Share joy & get rewarded', detail: 'Bring your favorite travel people along.', icon: Users, href: '#offers-for-you' },
];

const benefits = [
  { title: 'Discover the possibilities', detail: 'Explore stays for every kind of trip.', icon: Compass },
  { title: 'Enjoy deals & delights', detail: 'Find offers that make each stay sweeter.', icon: Gift },
  { title: 'Booking made easy', detail: 'Plan your stay with clear, simple details.', icon: Check },
  { title: 'Travel you can trust', detail: 'Get support when you need it.', icon: ShieldCheck },
];

const cityLinks = ['Tokyo', 'Osaka', 'Hong Kong', 'Kyoto', 'Bangkok', 'Dubai', 'Taipei', 'Seoul', 'Singapore', 'Paris'];
const stayLinks = ['Hotels', 'Beach resorts', 'Boutique stays', 'Family hotels', 'Serviced apartments', 'City breaks', 'Mountain stays', 'Luxury resorts'];

function photoUrl(image: string, width = 620) {
  return `https://images.unsplash.com/${image}?auto=format&fit=crop&w=${width}&q=85`;
}

function actionPath(path: string, isAuthenticated: boolean) {
  if (isAuthenticated) return path;
  if (path === '/dashboard/about') return '/about';
  return `/signin?next=${encodeURIComponent(path)}`;
}

interface KlookHomeContentProps {
  currentLevel?: MembershipLevel;
  membershipRows?: MembershipRow[];
  isAuthenticated?: boolean;
  showUserPanelSections?: boolean;
  announcements?: string[];
}

export default function KlookHomeContent({
  currentLevel,
  membershipRows = [],
  isAuthenticated = false,
  showUserPanelSections = false,
  announcements = [],
}: KlookHomeContentProps) {
  const [destination, setDestination] = useState('');
  const [checkIn, setCheckIn] = useState('');
  const [checkOut, setCheckOut] = useState('');
  const [guestCount, setGuestCount] = useState('2 guests, 1 room');
  const [searchedDestination, setSearchedDestination] = useState('');
  const [searchStatus, setSearchStatus] = useState('');
  const [exploreTab, setExploreTab] = useState<'cities' | 'stays'>('cities');

  const visibleStays = useMemo(() => stays.filter(stay =>
    !searchedDestination || `${stay.name} ${stay.area} ${stay.type}`.toLowerCase().includes(searchedDestination.toLowerCase()),
  ), [searchedDestination]);

  const handleSearch = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const term = destination.trim();
    if (!term) {
      setSearchStatus('Enter a city or hotel to explore matching stays.');
      return;
    }
    if (checkIn && checkOut && checkOut <= checkIn) {
      setSearchStatus('Check-out must be after check-in.');
      return;
    }
    setSearchedDestination(term);
    const matchingCount = stays.filter(stay =>
      `${stay.name} ${stay.area} ${stay.type}`.toLowerCase().includes(term.toLowerCase()),
    ).length;
    const dateText = checkIn && checkOut ? ` · ${checkIn} to ${checkOut}` : '';
    setSearchStatus(`Showing ${matchingCount} featured ${matchingCount === 1 ? 'stay' : 'stays'} for “${term}”${dateText}. ${guestCount}.`);
    document.getElementById('popular-stays')?.scrollIntoView?.({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="klook-home">
      <section
        className="klook-home__hero"
        aria-labelledby="klook-home-title"
        style={{
          backgroundImage: 'linear-gradient(90deg, rgba(17,24,39,.48) 0%, rgba(17,24,39,.14) 60%, rgba(17,24,39,.02) 100%), url("https://images.unsplash.com/photo-1507608616759-54f48f0af0ee?auto=format&fit=crop&w=2400&q=88")',
        }}
      >
        <div className="klook-home__hero-inner">
          <p className="klook-home__eyebrow"><span /> KLOOK HOTELS &amp; STAYS</p>
          <h1 id="klook-home-title">Your world of joy</h1>
          <p className="klook-home__hero-copy">
            From local escapes to far-flung adventures, find what makes you happy anytime, anywhere
          </p>
          <form className="klook-home__search" onSubmit={handleSearch}>
            <label>
              <span><MapPin size={16} /> Destination</span>
              <input aria-label="Destination" value={destination} onChange={event => setDestination(event.target.value)} placeholder="City, hotel, or neighborhood" />
            </label>
            <label>
              <span><CalendarDays size={16} /> Check-in</span>
              <input aria-label="Check-in date" type="date" value={checkIn} onChange={event => setCheckIn(event.target.value)} />
            </label>
            <label>
              <span><CalendarDays size={16} /> Check-out</span>
              <input aria-label="Check-out date" type="date" value={checkOut} onChange={event => setCheckOut(event.target.value)} />
            </label>
            <label>
              <span><Users size={16} /> Guests &amp; rooms</span>
              <select aria-label="Guests & rooms" value={guestCount} onChange={event => setGuestCount(event.target.value)}>
                <option>1 guest, 1 room</option>
                <option>2 guests, 1 room</option>
                <option>2 guests, 2 rooms</option>
                <option>4 guests, 2 rooms</option>
              </select>
            </label>
            <button type="submit" aria-label="Search stays"><Search size={18} /><span>Search</span></button>
          </form>
          {searchStatus && <p className="klook-home__search-status" role="status">{searchStatus}</p>}
        </div>
      </section>

      <div className="klook-home__content">
        {showUserPanelSections && (
          <>
            <nav className="klook-home__quick-actions" aria-label="User panel quick links">
              {quickActions.map(({ label, icon: Icon, path }) => (
                <Link to={actionPath(path, isAuthenticated)} key={label} className="klook-home__quick-card">
                  <span><Icon size={24} strokeWidth={2.2} /></span>
                  <strong>{label}</strong>
                </Link>
              ))}
            </nav>

            <section className="klook-home__section" id="membership-levels">
              <div className="klook-home__section-heading">
                <div>
                  <p className="klook-home__section-kicker">More value in every journey</p>
                  <h2>Membership Levels</h2>
                  <p>See your current tier and the rewards available at every level.</p>
                </div>
                <Link to={actionPath('/dashboard/activities', isAuthenticated)} className="klook-home__text-link">
                  Membership details <ArrowRight size={16} />
                </Link>
              </div>
              <div className="klook-home__membership-grid">
                {membershipLevels.map(level => {
                  const row = membershipRows.find(item => item.level.toLowerCase() === MEMBERSHIP_LABELS[level].toLowerCase());
                  const isCurrent = currentLevel === level;
                  const isUpgrade = currentLevel ? membershipLevels.indexOf(level) > membershipLevels.indexOf(currentLevel) : false;
                  const rate = row?.commission || defaultRewardRates[level];
                  return (
                    <article className={`klook-home__member-card${isCurrent ? ' is-current' : ''}`} key={level}>
                      <div className="klook-home__member-top">
                        <MembershipBadge level={level} size="md" />
                        {isCurrent ? <span className="klook-home__status is-current">Your current level</span>
                          : isUpgrade ? <span className="klook-home__status">Upgrade available</span>
                            : currentLevel ? <span className="klook-home__status is-muted">Membership tier</span>
                              : <span className="klook-home__status is-muted">Member benefit</span>}
                      </div>
                      <div className="klook-home__member-stats">
                        <div><span>Minimum balance</span><strong>${MEMBERSHIP_DEPOSITS[level].toLocaleString('en-US')}</strong></div>
                        <div><span>Reward rate</span><strong>{rate}</strong></div>
                        <div><span>Daily activity limit</span><strong>{row?.dailyTasks ?? MEMBERSHIP_LIMITS[level]}</strong></div>
                      </div>
                      <p className="klook-home__member-perk">
                        {level === 'trial'
                          ? 'Start exploring member features and learn how rewards work.'
                          : `${rate} rewards on eligible activity, with member support and progress tracking.`}
                      </p>
                      {isCurrent ? (
                        <span className="klook-home__member-cta"><Check size={15} /> Current membership</span>
                      ) : (
                        <Link to={actionPath('/dashboard/activities', isAuthenticated)} className="klook-home__member-cta">
                          {isUpgrade ? 'See upgrade options' : isAuthenticated ? 'View level details' : 'Sign in to explore'} <ChevronRight size={16} />
                        </Link>
                      )}
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}

        {announcements.length > 0 && (
          <aside className="klook-home__announcements" aria-label="Announcements">
            <span>Latest</span>
            <div>{announcements.slice(0, 3).map((announcement, index) => <p key={`${announcement}-${index}`}>{announcement}</p>)}</div>
          </aside>
        )}

        <section className="klook-home__section" id="offers-for-you">
          <div className="klook-home__section-heading">
            <div><p className="klook-home__section-kicker">A little inspiration</p><h2>Offers for you</h2></div>
            <a href="#popular-stays" className="klook-home__text-link">Explore hotel deals <ArrowRight size={16} /></a>
          </div>
          <div className="klook-home__offer-grid">
            {offers.map(offer => (
              <a className="klook-home__offer-card" href="#popular-stays" key={offer.title}>
                <img src={photoUrl(offer.image, 900)} alt="" loading="lazy" onError={event => { event.currentTarget.src = '/hotels/room-placeholder.svg'; }} />
                <span className="klook-home__offer-shade" />
                <span className="klook-home__offer-content">
                  <small>{offer.tag}</small><strong>{offer.title}</strong><span>{offer.detail}</span>
                </span>
                <ArrowRight className="klook-home__offer-arrow" size={18} />
              </a>
            ))}
          </div>
        </section>

        <section className="klook-home__section" id="popular-destinations">
          <div className="klook-home__section-heading">
            <div><p className="klook-home__section-kicker">Start with a favorite</p><h2>Popular regions &amp; destinations</h2><p>Find a welcoming stay in the cities you can’t wait to explore.</p></div>
            <a href="#explore-more" className="klook-home__text-link">Explore destinations <ArrowRight size={16} /></a>
          </div>
          <div className="klook-home__destination-row">
            {destinations.map(city => (
              <a className="klook-home__destination-card" href="#popular-stays" key={city.name}>
                <img src={photoUrl(city.image, 520)} alt={`Hotels in ${city.name}`} loading="lazy" onError={event => { event.currentTarget.src = '/hotels/room-placeholder.svg'; }} />
                <span className="klook-home__destination-meta"><strong>{city.name}</strong><span>{city.country}</span></span>
                <small>Stays from <b>${city.price}</b> / night</small>
              </a>
            ))}
          </div>
        </section>

        <section className="klook-home__section" id="popular-stays">
          <div className="klook-home__section-heading">
            <div><p className="klook-home__section-kicker">Places worth checking in to</p><h2>Popular landmarks &amp; stays</h2></div>
            <a href="#popular-destinations" className="klook-home__text-link">Browse more stays <ArrowRight size={16} /></a>
          </div>
          <div className="klook-home__stay-grid">
            {visibleStays.map(stay => (
              <article className="klook-home__stay-card" key={stay.name}>
                <div className="klook-home__stay-image">
                  <img src={photoUrl(stay.image, 760)} alt={stay.name} loading="lazy" onError={event => { event.currentTarget.src = '/hotels/room-placeholder.svg'; }} />
                  <span><Star size={13} fill="currentColor" /> {stay.rating}</span>
                </div>
                <div className="klook-home__stay-copy">
                  <small>{stay.type} · {stay.area}</small>
                  <h3>{stay.name}</h3>
                  <p>From <strong>${stay.price}</strong> / night</p>
                  <a href="#offers-for-you">Explore stay <ArrowRight size={14} /></a>
                </div>
              </article>
            ))}
          </div>
          {searchedDestination && visibleStays.length === 0 && (
            <p className="klook-home__empty">No featured stays matched “{searchedDestination}”. Try another city.</p>
          )}
        </section>

        <section className="klook-home__section klook-home__more">
          <div className="klook-home__section-heading">
            <div><p className="klook-home__section-kicker">A little more to love</p><h2>More to explore</h2></div>
          </div>
          <div className="klook-home__more-grid">
            {moreCards.map(({ title, detail, icon: Icon, href }) => {
              const target = !showUserPanelSections && href === '#membership-levels' ? '#offers-for-you' : href;
              return (
                <a href={target} key={title} className="klook-home__more-card">
                  <span><Icon size={22} /></span><div><h3>{title}</h3><p>{detail}</p></div><ArrowRight size={17} />
                </a>
              );
            })}
          </div>
        </section>

        <section className="klook-home__trust">
          <div className="klook-home__trust-heading"><p className="klook-home__section-kicker">A better way to stay</p><h2>Why choose Klook</h2></div>
          <div className="klook-home__trust-grid">
            {benefits.map(({ title, detail, icon: Icon }) => (
              <article key={title}><span><Icon size={22} /></span><h3>{title}</h3><p>{detail}</p></article>
            ))}
          </div>
        </section>

        <section className="klook-home__section klook-home__explore" id="explore-more">
          <div className="klook-home__section-heading">
            <div><p className="klook-home__section-kicker">Plan your next escape</p><h2>Explore more on Klook</h2></div>
          </div>
          <div className="klook-home__explore-tabs" role="tablist" aria-label="Explore hotel links">
            <button type="button" role="tab" aria-selected={exploreTab === 'cities'} onClick={() => setExploreTab('cities')}>Top hotel cities</button>
            <button type="button" role="tab" aria-selected={exploreTab === 'stays'} onClick={() => setExploreTab('stays')}>Popular stays</button>
          </div>
          <div className="klook-home__link-list">
            {(exploreTab === 'cities' ? cityLinks : stayLinks).map(label => (
              <a href={exploreTab === 'cities' ? '#popular-destinations' : '#popular-stays'} key={label}>{label}<ArrowRight size={13} /></a>
            ))}
          </div>
        </section>
      </div>
      <LandingFooter />
    </div>
  );
}
