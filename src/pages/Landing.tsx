import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ArrowUpRight, Check, Menu, X } from 'lucide-react';
import FloatingSupport from '@/components/FloatingSupport';
import { getOrCreateGuestChatId, sendMessage } from '@/lib/chatStore';
import { supabase } from '@/integrations/supabase/client';
import { fetchPlatformSetting, subscribePlatformSetting } from '@/lib/platformStateStore';
import logo from '@/assets/logo-dark.png';
import './Landing.css';

const site = 'https://www.bluetuskr.com';

const services = [
  {
    name: 'Paid search',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/Bluetuskr%202024/RedHouse_SEA_D.jpg?width=1400&height=655&name=RedHouse_SEA_D.jpg',
    alt: 'Red House Tools Google Shopping campaign',
    description: 'Google and Microsoft Ads, Shopping and Performance Max campaigns built around margin, not just ROAS.',
    href: '/ecommerce-search-engine-advertising',
  },
  {
    name: 'Paid social',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/Bluetuskr%202024/MDGlam_Ads_D.jpg?width=1400&height=1094&name=MDGlam_Ads_D.jpg',
    alt: 'MD Glam paid social campaign',
    description: 'Meta and TikTok ads with creative that gets tested before it gets scaled.',
    href: '/ecommerce-social-media-advertising',
  },
  {
    name: 'Email and SMS',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/Bluetuskr%202024/Chomp_Emails_D.jpg?width=1400&height=640&name=Chomp_Emails_D.jpg',
    alt: 'Chomp email campaign',
    description: 'Klaviyo flows, campaigns and SMS that turn first orders into repeat customers.',
    href: '/ecommerce-retention-marketing',
  },
  {
    name: 'Search and AI visibility',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/SEO.jpg?width=844&height=703&name=SEO.jpg',
    alt: 'SEO and AI visibility campaign',
    description: 'SEO, content and off-site mentions that help Google and AI answers recommend your store.',
    href: '/ecommerce-search-engine-optimization-seo',
  },
  {
    name: 'Website design and CRO',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/Blue%20Tusker/Threadfellows-Collection-Cover.png?width=297&height=245&name=Threadfellows-Collection-Cover.png',
    alt: 'Thread Fellows ecommerce website',
    description: 'Shopify, Shopify Plus and BigCommerce sites, UX fixes, landing pages and A/B tests.',
    href: '/ecommerce-website-design-development',
  },
  {
    name: 'Social and creators',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/SOCIAL_D.jpg?width=1400&height=746&name=SOCIAL_D.jpg',
    alt: 'Social content and creator campaign',
    description: 'Organic social, influencer partnerships and UGC that give your brand something real to say.',
    href: '/ecommerce-social-media-marketing',
  },
];

const process = [
  {
    title: 'Diagnose',
    description: 'A Performance Review of your ads, email, search and site. AI digs through the data fast, and people decide what it means.',
  },
  {
    title: 'Plan',
    description: "One roadmap across every channel, built around your goal, whether that's profit, growth or both.",
  },
  {
    title: 'Run',
    description: 'Specialists do the work. AI handles the repetitive parts, so more of our time goes to strategy and creative.',
  },
  {
    title: 'Measure',
    description: "Everything reports into Tusk View, so you can see what each channel drove and what we're changing next.",
  },
];

const workImages = [
  {
    client: 'Red House Tools',
    service: 'Website',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/RedHouse_Featured.jpg?width=720&height=540&name=RedHouse_Featured.jpg',
    alt: 'Red House Tools website',
  },
  {
    client: 'Kegworks',
    service: 'Email',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/R_Kegworks.jpg?width=720&height=540&name=R_Kegworks.jpg',
    alt: 'Kegworks email campaign',
  },
  {
    client: 'Team Fan Apparel',
    service: 'Website',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/TFA-1.jpg?width=720&height=540&name=TFA-1.jpg',
    alt: 'Team Fan Apparel ecommerce website',
  },
  {
    client: 'Deck the Door',
    service: 'Paid search',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/Bluetuskr%202024/Case%20Study/Screens%202%203.jpg?width=720&height=466&name=Screens%202%203.jpg',
    alt: 'Deck the Door campaign results',
  },
];

const results = [
  {
    client: 'Deck the Door',
    channel: 'Paid search',
    metric: '968%',
    detail: 'more conversion value from Google Ads',
    image: workImages[3].image,
    href: '/case-studies/deck-the-door',
  },
  {
    client: 'Bragg',
    channel: 'Search and AI',
    metric: '38%',
    detail: 'growth in organic revenue',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/Case%20Studies%202026/Placeholder%20%E2%80%93%20SEO%20Image%20%281%29.png?width=1400&height=1037&name=Placeholder%20%E2%80%93%20SEO%20Image%20%281%29.png',
    href: '/case-studies/bragg',
  },
  {
    client: 'Recchiuti Confections',
    channel: 'Search and AI',
    metric: '310%',
    detail: 'growth in organic revenue year over year',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/Case%20Studies%202026/Placeholder%20%E2%80%93%20SEO%20Image.png?width=1059&height=785&name=Placeholder%20%E2%80%93%20SEO%20Image.png',
    href: '/case-studies/recchiuti',
  },
  {
    client: 'Microvisor',
    channel: 'Paid search',
    metric: '43%',
    detail: 'more conversion value from Google Ads',
    image: 'https://www.bluetuskr.com/hs-fs/hubfs/Microvisor_Thumbnail.png?width=1200&height=960&name=Microvisor_Thumbnail.png',
    href: '/case-studies/microvisor',
  },
];

const questions = [
  {
    question: 'What does BlueTuskr do?',
    answer: "We're an e-commerce marketing firm. We run paid search, paid social, email and SMS, search and AI visibility, social and creators, and the website experience they all lead to. You can start with one channel, but they work best planned together.",
  },
  {
    question: 'Do you only work with DTC brands?',
    answer: 'No. We work with any company that sells on its own website, including DTC brands, B2B sellers, manufacturers and distributors. If you sell online, we can help you sell more.',
  },
  {
    question: 'Do I have to hire you for everything?',
    answer: "No. Plenty of brands start with one channel. We'll still look at the others in your Performance Review and tell you where the next dollar is best spent.",
  },
  {
    question: 'Which platforms do you work with?',
    answer: 'Shopify and Shopify Plus, BigCommerce and most custom builds. For email and SMS, usually Klaviyo. For ads, Google, Microsoft, Meta and TikTok.',
  },
  {
    question: 'Can you help us show up in ChatGPT and AI search?',
    answer: 'Yes. Our search and AI visibility work covers the content, product data, technical SEO and off-site mentions that AI answers pull from, and we track how often your store shows up.',
  },
  {
    question: 'How do you use AI?',
    answer: 'AI helps us dig through data, spot problems early and handle repetitive work. People set the strategy, make the creative calls and talk to you.',
  },
  {
    question: 'How will I know what is working?',
    answer: 'Every client gets Tusk View, a live dashboard with every channel in one place and a log of what we changed and why, plus regular calls with your strategist.',
  },
];

const clientLogos = [
  { name: 'Canon', src: 'https://www.bluetuskr.com/hubfs/marketplaces-site/canon-facf45.webp' },
  { name: 'Amazfit', src: 'https://www.bluetuskr.com/hubfs/marketplaces-site/amazfit-915a72.webp' },
  { name: 'Bragg', src: 'https://www.bluetuskr.com/hubfs/marketplaces-site/bragg-d8b08f.webp' },
  { name: 'Pet Honesty', src: 'https://www.bluetuskr.com/hubfs/marketplaces-site/pet-honesty-2def86.webp' },
  { name: 'Mauviel 1830', src: 'https://www.bluetuskr.com/hubfs/marketplaces-site/mauviel-1830-0bcccb.webp' },
];

const partners = [
  'Google Partner',
  'Meta Business Partner',
  'Shopify Plus Partner',
  'Klaviyo Partner',
  'Microsoft Advertising',
  'BigCommerce Partner',
  'TikTok Partner',
  'Semrush Partner',
  'VWO Partner',
  'HubSpot Partner',
];

function SiteLink({ href, children }: { href: string; children: React.ReactNode }) {
  return <a href={`${site}${href}`}>{children}</a>;
}

export default function Landing() {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [contactStatus, setContactStatus] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [heroVideoUrl, setHeroVideoUrl] = useState('');

  const closeMenu = () => setMobileOpen(false);

  useEffect(() => {
    let active = true;
    const loadVideo = async () => {
      try {
        const setting = await fetchPlatformSetting<{ url?: string }>('hero_video', {});
        if (setting.url) {
          if (active) setHeroVideoUrl(setting.url);
          return;
        }
      } catch (error) {
        console.error('Unable to load hero video setting:', error);
      }

      const { data, error } = await supabase.storage.from('hero-videos').list('', {
        sortBy: { column: 'created_at', order: 'desc' },
        limit: 1,
      });
      if (error) {
        console.error('Unable to load hero video from storage:', error);
        return;
      }
      const file = (data || []).find(item => !item.name.startsWith('.'));
      if (active) {
        setHeroVideoUrl(file ? supabase.storage.from('hero-videos').getPublicUrl(file.name).data.publicUrl : '');
      }
    };
    void loadVideo();
    const unsubscribe = subscribePlatformSetting<{ url?: string }>('hero_video', value => {
      if (active) setHeroVideoUrl(value?.url || '');
    });
    return () => { active = false; unsubscribe(); };
  }, []);

  const submitContact = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formElement = event.currentTarget;
    const form = new FormData(formElement);
    const name = String(form.get('name') || '').trim();
    const email = String(form.get('email') || '').trim();
    const conversationId = getOrCreateGuestChatId();
    const message = [
      'New website enquiry',
      `Name: ${name}`,
      `Email: ${email}`,
      `Phone: ${form.get('phone') || 'Not provided'}`,
      `Website: ${form.get('website') || 'Not provided'}`,
      `Source: ${window.location.origin}`,
      '',
      `Message: ${form.get('message')}`,
    ].join('\n');

    setContactStatus(null);
    setIsSubmitting(true);
    try {
      const sent = await sendMessage({
        conversationId,
        senderId: conversationId,
        senderName: name,
        text: message,
      });
      if (!sent) {
        throw new Error('Chat service did not confirm the message.');
      }

      formElement.reset();
      setContactStatus({ type: 'success', message: 'Thanks! Your message has been sent to our team.' });
    } catch (error) {
      console.error('Unable to deliver website enquiry to live chat:', error);
      setContactStatus({
        type: 'error',
        message: 'We could not send your message. Please try again or email support@bluetuskr-work.com.',
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <main className="bt-home">
      <div className="bt-topbar">
        <div className="bt-wrap bt-topbar-inner">
          <a href="/">BlueTuskr</a>
          <SiteLink href="/marketplaces">BlueTuskr Marketplaces</SiteLink>
          <span><strong>4.9</strong> on Google and Clutch · 500+ brands served</span>
        </div>
      </div>

      <header className="bt-header">
        <div className="bt-wrap bt-header-inner">
          <a className="bt-brand" href="/" aria-label="BlueTuskr home">
            <img src={logo} alt="BlueTuskr" />
          </a>
          <nav className="bt-nav" aria-label="Main navigation">
            <a href="#services">Services</a>
            <a href="#work">Case Studies</a>
            <a href="#tusk-view">Tusk View</a>
            <a href="#faq">Resources</a>
            <a href="#about">About</a>
          </nav>
          <div className="bt-header-actions">
            <Link className="bt-login" to="/signin">Login</Link>
            <Link className="bt-button bt-button-primary bt-header-start" to="/signup">Get Started</Link>
            <a className="bt-button bt-button-primary bt-header-contact" href="#contact">Contact us</a>
          </div>
          <button
            type="button"
            className="bt-menu-toggle"
            aria-label={mobileOpen ? 'Close menu' : 'Open menu'}
            aria-expanded={mobileOpen}
            onClick={() => setMobileOpen(open => !open)}
          >
            {mobileOpen ? <X size={22} /> : <Menu size={22} />}
          </button>
        </div>
        {mobileOpen && (
          <div className="bt-mobile-menu">
            <a href="#services" onClick={closeMenu}>Services</a>
            <a href="#work" onClick={closeMenu}>Case Studies</a>
            <a href="#tusk-view" onClick={closeMenu}>Tusk View</a>
            <a href="#faq" onClick={closeMenu}>Resources</a>
            <a href="#about" onClick={closeMenu}>About</a>
            <a href="#contact" onClick={closeMenu}>Contact us</a>
            <Link to="/signin" onClick={closeMenu}>Login</Link>
            <Link className="bt-button bt-button-primary" to="/signup" onClick={closeMenu}>Get Started</Link>
          </div>
        )}
      </header>

      <section className="bt-hero">
        {heroVideoUrl && <video className="bt-hero-video" src={heroVideoUrl} autoPlay loop muted playsInline aria-hidden="true" />}
        <div className="bt-wrap bt-hero-inner">
          <div className="bt-hero-copy">
            <span className="bt-chip"><i />For businesses that sell online</span>
            <h1>Your e-commerce marketing agency and <span>growth partner.</span></h1>
            <p className="bt-lead">Ads, email and SMS, search, social and the website it all lands on, planned and run by one senior team. We use AI to do the heavy lifting, so our people spend their time on strategy and creative.</p>
            <div className="bt-hero-actions">
              <a className="bt-button bt-button-blue" href="#contact">Talk to the team <ArrowUpRight size={17} /></a>
              <a className="bt-button bt-button-outline" href="#work">See our work <ArrowRight size={17} /></a>
            </div>
            <div className="bt-awards">
              <span className="bt-award">Clutch <b>Top E-commerce<br />Marketing Company</b></span>
              <span className="bt-award">Clutch <b>Consumer Products<br />2026</b></span>
              <span className="bt-award">Clutch <b>Retail<br />2026</b></span>
              <span className="bt-rating"><span>★★★★★</span><strong>4.9 on Google and Clutch</strong><small>from the businesses we work with</small></span>
            </div>
          </div>
          <div className="bt-project-stage" aria-label="BlueTuskr client results">
            <figure className="bt-project bt-project-one">
              <img src="https://www.bluetuskr.com/hs-fs/hubfs/Bluetuskr%202024/Case%20Study/Screens%202%203.jpg?width=1000&height=650&name=Screens%202%203.jpg" alt="Deck the Door work" />
              <figcaption><b>+968%</b><span>Google Ads conversion value</span><small>Deck the Door</small></figcaption>
            </figure>
            <figure className="bt-project bt-project-two">
              <img src="https://www.bluetuskr.com/hs-fs/hubfs/TFA-1.jpg?width=620&height=510&name=TFA-1.jpg" alt="Team Fan Apparel work" />
              <figcaption><b>+327%</b><span>organic revenue</span><small>Team Fan Apparel</small></figcaption>
            </figure>
            <figure className="bt-project bt-project-three">
              <img src="https://www.bluetuskr.com/hs-fs/hubfs/R_Kegworks.jpg?width=840&height=640&name=R_Kegworks.jpg" alt="Kegworks work" />
              <figcaption><b>+263%</b><span>email revenue</span><small>Kegworks</small></figcaption>
            </figure>
            <figure className="bt-project bt-project-four">
              <img src="https://www.bluetuskr.com/hs-fs/hubfs/RedHouse_Featured.jpg?width=900&height=680&name=RedHouse_Featured.jpg" alt="Red House Tools work" />
              <figcaption><b>+341%</b><span>conversions</span><small>Red House Tools</small></figcaption>
            </figure>
          </div>
        </div>
      </section>

      <section className="bt-press">
        <div className="bt-wrap bt-press-inner">
          <span className="bt-eyebrow">As featured in</span>
          <span className="bt-press-word">PR Newswire</span>
          <span className="bt-press-word bt-press-serif">Authority Magazine</span>
          <span className="bt-press-word bt-press-italic">Voyage Miami</span>
          <span className="bt-press-word">Forbes <small>BUSINESS COUNCIL</small></span>
        </div>
      </section>

      <section className="bt-clients">
        <div className="bt-wrap">
          <p className="bt-eyebrow">Trusted by 500+ growing brands</p>
          <div className="bt-client-logos">
            {clientLogos.map(client => (
              <img key={client.name} src={client.src} alt={client.name} />
            ))}
          </div>
        </div>
      </section>

      <section className="bt-section bt-services" id="services">
        <div className="bt-wrap">
          <div className="bt-section-heading">
            <div>
              <span className="bt-eyebrow">What we do</span>
              <h2>E-commerce marketing services that grow your own store.</h2>
              <p>Paid ads, email, SEO, social and your website, run by one team. Start with one channel or bring us all of them.</p>
            </div>
            <SiteLink href="/case-studies">See all our work <ArrowRight size={16} /></SiteLink>
          </div>
          <div className="bt-service-grid">
            {services.map(service => (
              <a className="bt-service-card" key={service.name} href={`${site}${service.href}`}>
                <div className="bt-service-image">
                  <img src={service.image} alt={service.alt} loading="lazy" />
                  <span>{service.alt.split(' ').slice(0, 3).join(' ')}</span>
                </div>
                <div className="bt-service-body">
                  <h3>{service.name}</h3>
                  <p>{service.description}</p>
                  <strong>See {service.name.toLowerCase()} <ArrowRight size={15} /></strong>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="bt-section bt-process">
        <div className="bt-wrap">
          <div className="bt-section-heading bt-section-heading-center">
            <div>
              <span className="bt-eyebrow">How we work</span>
              <h2>Senior people, with AI doing the heavy lifting.</h2>
              <p>Every channel gets planned together, so your ads, emails and site all push the same direction.</p>
            </div>
          </div>
          <div className="bt-process-grid">
            {process.map((step, index) => (
              <article className="bt-process-step" key={step.title}>
                <span>{`0${index + 1}`}</span>
                <div>
                  <h3>{step.title}</h3>
                  <p>{step.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section className="bt-section bt-tusk-view" id="tusk-view">
        <div className="bt-wrap bt-tusk-grid">
          <div className="bt-tusk-copy">
            <span className="bt-eyebrow">Tusk View</span>
            <h2>Every channel in one place, so you know what is actually working.</h2>
            <p>Every client gets Tusk View, a live dashboard our team builds and keeps up to date. Your store, ads, email and search numbers sit side by side, next to a log of what we changed and why.</p>
            <SiteLink href="/tusk-view">Take a look at Tusk View <ArrowRight size={16} /></SiteLink>
          </div>
          <div className="bt-dashboard">
            <div className="bt-dashboard-sidebar">
              <img src={logo} alt="" />
              <span className="bt-dashboard-active">Overview</span>
              <span>Paid search</span>
              <span>Paid social</span>
              <span>Email and SMS</span>
              <span>SEO &amp; AI</span>
            </div>
            <div className="bt-dashboard-content">
              <div className="bt-dashboard-title"><span>Store performance</span><small>Last 30 days</small></div>
              <div className="bt-dashboard-stats">
                <div><small>Revenue</small><strong>$248,930</strong><em>↑ 18.4%</em></div>
                <div><small>Ad spend</small><strong>$31,480</strong><em>↑ 6.2%</em></div>
                <div><small>ROAS</small><strong>7.9x</strong><em>↑ 11.6%</em></div>
              </div>
              <div className="bt-chart">
                <span>Revenue across channels</span>
                <svg viewBox="0 0 640 160" role="img" aria-label="Revenue trend chart">
                  <path d="M0 130 C45 120 48 90 95 102 S145 124 190 92 S246 84 288 98 S339 50 384 70 S435 47 480 61 S530 35 570 49 S610 17 640 22" />
                  <path className="bt-chart-fill" d="M0 130 C45 120 48 90 95 102 S145 124 190 92 S246 84 288 98 S339 50 384 70 S435 47 480 61 S530 35 570 49 S610 17 640 22 V160 H0Z" />
                </svg>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="bt-section bt-about" id="about">
        <div className="bt-wrap">
          <div className="bt-section-heading">
            <div>
              <span className="bt-eyebrow">Why BlueTuskr</span>
              <h2>An e-commerce marketing firm that has been in your shoes.</h2>
            </div>
            <p>Built by people who ran marketing in-house at multiple 8-figure e-commerce brands. We run your marketing the way we would want ours run.</p>
          </div>
          <div className="bt-reasons">
            <article><span>01</span><h3>Built only for e-commerce</h3><p>Every campaign ties back to revenue, margin and repeat customers, not clicks and impressions.</p></article>
            <article><span>02</span><h3>Every channel planned together</h3><p>Google Ads, Meta and TikTok, Klaviyo, SEO and your website share one plan and one set of numbers.</p></article>
            <article><span>03</span><h3>Ready for AI search</h3><p>We build the content, product data and mentions that help AI answers recommend your store.</p></article>
            <article><span>04</span><h3>Senior people, honest reporting</h3><p>A dedicated Account Strategist owns your account, and you see the numbers in Tusk View.</p></article>
          </div>
        </div>
      </section>

      <section className="bt-section bt-work" id="work">
        <div className="bt-wrap">
          <div className="bt-section-heading">
            <div>
              <span className="bt-eyebrow">The work</span>
              <h2>Emails, ads, social and sites we have built for brands like yours.</h2>
            </div>
            <SiteLink href="/case-studies">See the case studies <ArrowRight size={16} /></SiteLink>
          </div>
        </div>
        <div className="bt-work-marquee">
          {[...workImages, ...workImages].map((item, index) => (
            <figure key={`${item.client}-${index}`}>
              <img src={item.image} alt={item.alt} loading="lazy" />
              <figcaption>{item.client} <span>· {item.service}</span></figcaption>
            </figure>
          ))}
        </div>
        <div className="bt-wrap">
          <div className="bt-results-heading">
            <span className="bt-eyebrow">Results</span>
            <h2>Real numbers, not promises.</h2>
          </div>
          <div className="bt-result-grid">
            {results.map(result => (
              <a className="bt-result-card" key={result.client} href={`${site}${result.href}`}>
                <img src={result.image} alt={`${result.client} work`} loading="lazy" />
                <div>
                  <span className="bt-result-channel">{result.channel}</span>
                  <small>{result.client}</small>
                  <strong>{result.metric}</strong>
                  <p>{result.detail}</p>
                  <span className="bt-result-link">Read the case study <ArrowRight size={15} /></span>
                </div>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="bt-partners">
        <div className="bt-wrap">
          <span className="bt-eyebrow">Certified partners</span>
          <div className="bt-partner-grid">
            {partners.map(partner => <span key={partner}>{partner}</span>)}
          </div>
        </div>
      </section>

      <section className="bt-section bt-reviews">
        <div className="bt-wrap bt-reviews-inner">
          <div>
            <span className="bt-eyebrow">Reviews</span>
            <h2>4.9 on Google and Clutch. Here is why.</h2>
          </div>
          <blockquote>
            <span>★★★★★</span>
            <p>“Currently my sales are up over 35% from the same time a year ago. The portal that is used to monitor all activities is always updated and factual.”</p>
            <cite>George T., Microvisor Products · Google review</cite>
          </blockquote>
        </div>
      </section>

      <section className="bt-section bt-faq" id="faq">
        <div className="bt-wrap bt-faq-inner">
          <div>
            <span className="bt-eyebrow">FAQ</span>
            <h2>Questions brands ask before they hire us.</h2>
          </div>
          <div className="bt-faq-list">
            {questions.map(item => (
              <details key={item.question}>
                <summary>{item.question}<span>+</span></summary>
                <p>{item.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      <section className="bt-section bt-contact" id="contact">
        <div className="bt-wrap bt-contact-grid">
          <div className="bt-contact-copy">
            <span className="bt-eyebrow">Contact us</span>
            <h2>Tell us what is going on with your store.</h2>
            <p>A real person on our team reads every message and points you to the right next step.</p>
            <ul>
              <li><Check size={17} /> A Performance Review of your ads, email, search or site</li>
              <li><Check size={17} /> A second opinion on what your current agency is doing</li>
              <li><Check size={17} /> A plan for the channel you have not started yet</li>
            </ul>
            <p className="bt-contact-note">For general support, you can also email <a href="mailto:support@bluetuskr-work.com">support@bluetuskr-work.com</a>.</p>
          </div>
          <form className="bt-contact-form" onSubmit={submitContact}>
            <h3>Get in touch with BlueTuskr</h3>
            <label>Name<input name="name" autoComplete="name" required /></label>
            <label>Email<input name="email" type="email" autoComplete="email" required /></label>
            <label>Phone<input name="phone" type="tel" autoComplete="tel" /></label>
            <label>Company website<input name="website" type="url" placeholder="https://" /></label>
            <label className="bt-contact-message">What would you like to focus on?<textarea name="message" rows={4} required /></label>
            <button className="bt-button bt-button-blue" type="submit" disabled={isSubmitting}>
              {isSubmitting ? 'Sending...' : 'Send message'} <ArrowUpRight size={17} />
            </button>
            {contactStatus && (
              <p className={`bt-contact-status bt-contact-status-${contactStatus.type}`} role="status" aria-live="polite">
                {contactStatus.message}
              </p>
            )}
            <small>Pitching links, guest posts, software or services? Email <a href="mailto:support@bluetuskr-work.com">support@bluetuskr-work.com</a>.</small>
          </form>
        </div>
      </section>

      <footer className="bt-footer">
        <div className="bt-wrap">
          <div className="bt-footer-main">
            <div className="bt-footer-brand">
              <a href="/" aria-label="BlueTuskr home"><img src={logo} alt="BlueTuskr" /></a>
              <p>Growth marketing for e-commerce brands.</p>
              <a href="mailto:support@bluetuskr-work.com">support@bluetuskr-work.com</a>
              <a href="tel:+16107535722">610-753-5722</a>
            </div>
            <div>
              <h3>Services</h3>
              {services.map(service => <a key={service.name} href={`${site}${service.href}`}>{service.name}</a>)}
            </div>
            <div>
              <h3>Company</h3>
              <SiteLink href="/about">About</SiteLink>
              <SiteLink href="/case-studies">Case Studies</SiteLink>
              <SiteLink href="/tusk-view">Tusk View</SiteLink>
              <a href="#contact">Contact us</a>
            </div>
            <div className="bt-footer-account">
              <h3>Your account</h3>
              <Link to="/signin">Login</Link>
              <Link to="/signup">Get Started</Link>
            </div>
          </div>
          <div className="bt-footer-bottom">
            <span>© 2026 BlueTuskr. All rights reserved.</span>
            <div>
              <SiteLink href="/terms-conditions">Terms &amp; Conditions</SiteLink>
              <SiteLink href="/privacy-policy">Privacy Policy</SiteLink>
            </div>
          </div>
        </div>
      </footer>
      <FloatingSupport />
    </main>
  );
}
