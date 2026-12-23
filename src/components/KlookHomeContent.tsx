import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import {
  ArrowRight,
  BadgeCheck,
  CalendarDays,
  Check,
  Coins,
  ChevronRight,
  Clock3,
  Compass,
  Crown,
  Gift,
  Home,
  Info,
  MapPin,
  Rocket,
  Search,
  ShieldCheck,
  Star,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import LandingFooter from '@/components/landing/LandingFooter';
import { DEFAULT_EMPLOYEE_LEVELS, type EmployeeLevel } from '@/context/activityDefaults';
import type { MembershipRow } from '@/context/ActivityContext';
import { useAuth } from '@/context/AuthContext';
import { MEMBERSHIP_LIMITS, MEMBERSHIP_LABELS, type MembershipLevel } from '@/types/membership';
import { addUpgradeRequest, getUpgradeRequests, MEMBERSHIP_DEPOSITS } from '@/lib/upgradeStore';
import { addTransaction } from '@/lib/transactionStore';
import { toast } from 'sonner';
import './KlookHomeContent.css';

const quickActions: { label: string; icon: LucideIcon; path: string }[] = [
  { label: 'Home', icon: Home, path: '/dashboard' },
  { label: 'Starting', icon: Rocket, path: '/dashboard/submit' },
  { label: 'Records', icon: Clock3, path: '/dashboard/records' },
  { label: 'Event', icon: CalendarDays, path: '/dashboard/rewards' },
  { label: 'Certificate', icon: BadgeCheck, path: '/dashboard/certificate' },
  { label: 'About', icon: Info, path: '/dashboard/about' },
];

const membershipLevels: { level: MembershipLevel; label: string }[] = [
  { level: 'normal', label: 'VIP 1' },
  { level: 'silver', label: 'VIP 2' },
  { level: 'gold', label: 'VIP 3' },
  { level: 'platinum', label: 'VIP 4' },
  { level: 'diamond', label: 'VIP 5' },
];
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
  { title: 'Check out the Klook blog', detail: 'Get inspired by ideas for your next stay.', icon: Compass, accentIcon: MapPin, href: '#explore-more', action: 'Explore the blog', variant: 'inspiration' },
  { title: 'Save on stays with KlookCash', detail: 'Discover member perks and ways to save.', icon: Coins, accentIcon: Star, href: '#membership-levels', action: 'Discover member perks', variant: 'savings' },
  { title: 'Share joy & get rewarded', detail: 'Bring your favorite travel people along.', icon: Users, accentIcon: Gift, href: '#offers-for-you', action: 'See member rewards', variant: 'sharing' },
];

const benefits = [
  { title: 'Discover the possibilities', detail: 'Explore stays for every kind of trip.', icon: Compass },
  { title: 'Enjoy deals & delights', detail: 'Find offers that make each stay sweeter.', icon: Gift },
  { title: 'Booking made easy', detail: 'Plan your stay with clear, simple details.', icon: Check },
  { title: 'Travel you can trust', detail: 'Get support when you need it.', icon: ShieldCheck },
];

const cityLinks = ['Tokyo', 'Osaka', 'Hong Kong', 'Kyoto', 'Bangkok', 'Dubai', 'Taipei', 'Seoul', 'Singapore', 'Paris'];
const stayLinks = ['Hotels', 'Beach resorts', 'Boutique stays', 'Family hotels', 'Serviced apartments', 'City breaks', 'Mountain stays', 'Luxury resorts'];
const topAttractions = [
  'Grand Canyon',
  'Universal Studios Hollywood',
  'Yosemite National Park',
  'Statue of Liberty',
  'Upper Antelope Canyon',
  'Summit One Vanderbilt',
  'Alcatraz Island',
  'Niagara Falls USA',
];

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
  membershipBenefits?: EmployeeLevel[];
  isAuthenticated?: boolean;
  showUserPanelSections?: boolean;
  showMembershipLevels?: boolean;
  announcements?: string[];
}

export default function KlookHomeContent({
  currentLevel,
  membershipRows = [],
  membershipBenefits = DEFAULT_EMPLOYEE_LEVELS,
  isAuthenticated = false,
  showUserPanelSections = false,
  showMembershipLevels = false,
  announcements = [],
}: KlookHomeContentProps) {
  const { user } = useAuth();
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

  const handleUpgrade = (targetLevel: MembershipLevel) => {
    if (!user || !isAuthenticated) return;
    const existing = getUpgradeRequests().find(
      request => request.userId === user.id && request.targetLevel === targetLevel && request.status === 'pending',
    );
    if (existing) {
      toast.error('You already have a pending upgrade request for this level.');
      return;
    }

    const requestedAt = new Date().toISOString();
    addTransaction({
      id: Date.now().toString(),
      userId: user.id,
      userName: user.name,
      type: 'upgrade',
      crypto: 'Upgrade',
      amount: MEMBERSHIP_DEPOSITS[targetLevel],
      status: 'pending',
      tracking: '',
      date: requestedAt.split('T')[0],
      txHash: '',
      upgradeTo: MEMBERSHIP_LABELS[targetLevel],
    });
    addUpgradeRequest({
      id: Date.now().toString(),
      userId: user.id,
      userName: user.name,
      currentLevel: user.membership,
      targetLevel,
      status: 'pending',
      requestedAt,
    });
    toast.success(`Upgrade request to ${MEMBERSHIP_LABELS[targetLevel]} submitted! Awaiting admin approval.`);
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
          <nav className="klook-home__quick-actions" aria-label="User panel quick links">
            {quickActions.map(({ label, icon: Icon, path }) => (
              <Link to={actionPath(path, isAuthenticated)} key={label} className="klook-home__quick-card">
                <span><Icon size={24} strokeWidth={2.2} /></span>
                <strong>{label}</strong>
              </Link>
            ))}
          </nav>
        )}

        {showMembershipLevels && (
          <section className="klook-home__section" id="membership-levels">
              <div className="klook-home__section-heading klook-home__membership-heading">
                <div>
                  <h2>Membership Levels</h2>
                  <p>Compare the deposit, daily tasks, profit rate, and benefits for all five VIP levels.</p>
                </div>
              </div>
              <nav className="klook-home__membership-level-nav" aria-label="VIP levels">
                {membershipLevels.map(({ level, label }) => (
                  <a
                    key={level}
                    href={`#membership-${level}`}
                    className={currentLevel === level ? 'is-current' : ''}
                    aria-current={currentLevel === level ? 'true' : undefined}
                  >
                    {label}
                  </a>
                ))}
              </nav>
              <div className="klook-home__membership-grid">
                {membershipLevels.map(({ level, label }) => {
                  const row = membershipRows.find(item => item.level.toLowerCase() === MEMBERSHIP_LABELS[level].toLowerCase());
                  const configuredBenefits = membershipBenefits.find(item => item.level.toLowerCase() === MEMBERSHIP_LABELS[level].toLowerCase())?.perks;
                  const fallbackBenefits = DEFAULT_EMPLOYEE_LEVELS.find(item => item.level.toLowerCase() === MEMBERSHIP_LABELS[level].toLowerCase())?.perks ?? [];
                  const benefits = configuredBenefits?.length ? configuredBenefits : fallbackBenefits;
                  const isCurrent = currentLevel === level;
                  const currentIndex = membershipLevels.findIndex(item => item.level === currentLevel);
                  const levelIndex = membershipLevels.findIndex(item => item.level === level);
                  const isUpgrade = levelIndex > currentIndex;
                  const rate = row?.commission || defaultRewardRates[level];
                  const dailyTasks = MEMBERSHIP_LIMITS[level];
                  const visibleBenefits = [
                    benefits[0] ?? fallbackBenefits[0],
                    benefits[1] ?? fallbackBenefits[1],
                    `Hospitality rewards of ${rate} per completed stay review - ${dailyTasks} reviews per set`,
                    benefits[3] ?? fallbackBenefits[3],
                    ...benefits.slice(4),
                  ].filter((benefit): benefit is string => !!benefit);
                  return (
                    <article
                      id={`membership-${level}`}
                      className={`klook-home__member-card${isCurrent ? ' is-current' : ''}`}
                      key={level}
                    >
                      <div className="klook-home__member-top">
                        <div className="klook-home__member-ribbon">
                          <Crown aria-hidden="true" />
                          <strong>{label}</strong>
                        </div>
                        {isCurrent ? (
                          <span className="klook-home__status is-current"><Check size={16} />Your current level</span>
                        ) : isUpgrade ? (
                          <span className="klook-home__status">Upgrade available</span>
                        ) : null}
                      </div>
                      <div className="klook-home__member-body">
                        <div className="klook-home__member-stats">
                          <div>
                            <span className="klook-home__member-stat-icon"><Coins aria-hidden="true" /></span>
                            <span><span>Deposit</span><strong>${MEMBERSHIP_DEPOSITS[level].toLocaleString('en-US')}</strong></span>
                          </div>
                          <div>
                            <span className="klook-home__member-stat-icon"><CalendarDays aria-hidden="true" /></span>
                            <span><span>Tasks</span><strong>{dailyTasks}/day</strong></span>
                          </div>
                          <div>
                            <span className="klook-home__member-stat-icon"><TrendingUp aria-hidden="true" /></span>
                            <span><span>Profit</span><strong>{rate}</strong></span>
                          </div>
                        </div>
                        <ul className="klook-home__member-benefits">
                          {visibleBenefits.map((benefit, index) => (
                            <li key={`${level}-${index}`}>
                              <span><Check aria-hidden="true" /></span>
                              <span>{benefit}</span>
                            </li>
                          ))}
                        </ul>
                        <div className="klook-home__member-footer">
                          {isCurrent ? (
                            <span className="klook-home__member-cta is-current"><Check size={18} /> Current membership</span>
                          ) : isUpgrade && isAuthenticated ? (
                            <button type="button" className="klook-home__member-cta" onClick={() => handleUpgrade(level)}>
                              Upgrade to {label} <ChevronRight size={18} />
                            </button>
                          ) : isUpgrade ? (
                            <Link to={actionPath('/dashboard#membership-levels', isAuthenticated)} className="klook-home__member-cta">
                              Sign in to upgrade to {label} <ChevronRight size={18} />
                            </Link>
                          ) : (
                            <span className="klook-home__member-cta is-current"><Check size={18} /> Included in your membership</span>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
          </section>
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
            {moreCards.map(({ title, detail, icon: Icon, accentIcon: AccentIcon, href, action, variant }) => {
              const target = !showUserPanelSections && href === '#membership-levels' ? '#offers-for-you' : href;
              return (
                <a href={target} key={title} className={`klook-home__more-card is-${variant}`}>
                  <span className="klook-home__more-art" aria-hidden="true">
                    <span className="klook-home__more-art-glow" />
                    <span className="klook-home__more-art-main"><Icon size={76} strokeWidth={1.5} /></span>
                    <span className="klook-home__more-art-badge"><AccentIcon size={21} strokeWidth={1.8} /></span>
                  </span>
                  <h3>{title}</h3>
                  <p>{detail}</p>
                  <span className="klook-home__more-action">{action}<ArrowRight size={16} /></span>
                </a>
              );
            })}
          </div>
        </section>

        <section className="klook-home__section klook-home__attractions" aria-labelledby="top-attractions-title">
          <div className="klook-home__section-heading">
            <div>
              <p className="klook-home__section-kicker">Unforgettable experiences</p>
              <h2 id="top-attractions-title">Top attractions in United States</h2>
            </div>
          </div>
          <div className="klook-home__attraction-list">
            {topAttractions.map((attraction, index) => (
              <a href="#popular-destinations" className="klook-home__attraction-chip" key={attraction}>
                <span>{index + 1}</span>
                <span>{attraction}</span>
                <ArrowRight size={14} aria-hidden="true" />
              </a>
            ))}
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
