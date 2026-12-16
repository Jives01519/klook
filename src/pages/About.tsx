import { useState, useEffect, useRef } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { ChevronDown, Search, Monitor, Megaphone, Palette, ShoppingCart, Star, ArrowUpRight } from 'lucide-react';
import { Button } from '@/components/ui/button';
import FloatingSupport from '@/components/FloatingSupport';
import SupportModal from '@/components/SupportModal';
import logo from '@/assets/logo.png';
import footerLogo from '@/assets/footer-logo.png';
import aboutTeam from '@/assets/about-team.jpg';
import aboutDifference from '@/assets/about-difference.png';
import aboutLeader from '@/assets/about-leader.jpg';
import aboutTeamSection from '@/assets/about-team-section.png';
import seoLeaderSection from '@/assets/seo-leader-section.png';
import teamPhoto from '@/assets/team-photo-clean.png';
import locationsMap from '@/assets/locations-map.png';
import aboutHeroExperts from '@/assets/about-hero-experts.png';
import aboutCommitment from '@/assets/about-commitment.png';
import aboutSpecialists from '@/assets/about-specialists.png';
import aboutBusiness from '@/assets/about-business.png';
import aboutFounder from '@/assets/about-founder.png';


export default function About() {
  const navigate = useNavigate();
  const location = useLocation();
  const isDashboard = location.pathname.startsWith('/dashboard');
  const [aboutOpen, setAboutOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const [activeTab, setActiveTab] = useState<'about' | 'services'>('about');
  const [supportOpen, setSupportOpen] = useState(false);

  return (
    <div className={isDashboard ? 'bg-background' : 'min-h-screen bg-background'}>
      {!isDashboard && (
        <nav className="fixed top-0 left-0 right-0 z-50 bg-white shadow-sm">
          <div className="container flex h-16 items-center justify-between">
            <img src={logo} alt="Intero Digital" className="h-12 md:h-14 object-contain cursor-pointer" onClick={() => navigate('/')} />
            <div className="hidden md:flex items-center gap-6">
              <button onClick={() => navigate('/signin')} className="text-sm font-semibold tracking-wider uppercase text-[hsl(230,40%,25%)] hover:text-primary transition-colors">Sign In</button>
              <Button onClick={() => navigate('/signup')} className="rounded-full px-6 bg-[hsl(15,90%,58%)] hover:bg-[hsl(15,90%,50%)] text-white font-bold">Get Started</Button>
            </div>
          </div>
        </nav>
      )}

      {/* Dashboard tabs */}
      {isDashboard && (
        <div className="flex gap-6 border-b border-border px-4 pt-4">
          <button onClick={() => setActiveTab('about')} className={`pb-3 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'about' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}>About</button>
          <button onClick={() => setActiveTab('services')} className={`pb-3 text-sm font-bold uppercase tracking-wider transition-colors ${activeTab === 'services' ? 'text-primary border-b-2 border-primary' : 'text-muted-foreground hover:text-foreground'}`}>Services</button>
        </div>
      )}

      {(!isDashboard || activeTab === 'about') && (<>
      {/* Hero: Smart, Strategic */}
      <section className={`${isDashboard ? 'pt-8' : 'pt-28'} pb-16 bg-background relative overflow-hidden`}>
        {/* Subtle geometric lines */}
        <div className="absolute top-0 left-0 w-64 h-64 opacity-10">
          <svg viewBox="0 0 200 200" fill="none" stroke="hsl(195,90%,40%)" strokeWidth="0.5">
            <polygon points="100,10 190,60 160,150 40,150 10,60" />
            <polygon points="100,30 170,70 150,140 50,140 30,70" />
            <line x1="0" y1="80" x2="200" y2="80" />
            <line x1="100" y1="0" x2="100" y2="200" />
          </svg>
        </div>
        <div className="container text-center max-w-4xl mx-auto relative z-10">
          <p className="text-lg italic text-[hsl(230,20%,40%)] mb-2 font-body">Smart, Strategic, and Seriously</p>
          <h1 className="font-display text-5xl md:text-7xl font-black text-[hsl(230,50%,15%)] mb-6 leading-tight">
            Effective Digital Marketing
          </h1>
          <p className="text-[hsl(230,15%,40%)] text-lg max-w-3xl mx-auto mb-8 leading-relaxed">
            At Intero Digital, strategy is at the heart of everything we do. We team up with our clients to craft and execute a digital marketing plan that's not just smart but actually gets results. No fluff, no guesswork — just real, measurable growth for your business.
          </p>
          <Button className="rounded-full px-8 py-6 bg-[hsl(15,90%,58%)] hover:bg-[hsl(15,90%,50%)] text-white font-bold text-lg shadow-lg">
            See the Results for Yourself <ArrowUpRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </section>

      {/* Extension of Experts */}
      <section className="py-0">
        <img src={aboutHeroExperts} alt="An Extension of Experts for Your E-Commerce Marketing Team" className="w-full block" loading="lazy" />
      </section>

      {/* Our Commitment */}
      <section className="py-0">
        <img src={aboutCommitment} alt="Our Commitment - Clutch Awards" className="w-full block" loading="lazy" />
      </section>

      {/* The Specialists */}
      <section className="py-0">
        <img src={aboutSpecialists} alt="The Specialists Driving Measurable Results" className="w-full block" loading="lazy" />
      </section>

      {/* What Can We Do */}
      <section className="py-0">
        <img src={aboutBusiness} alt="What Can We Do For Your E-Commerce Business" className="w-full block" loading="lazy" />
      </section>

      {/* About The Founder */}
      <section className="py-0">
        <img src={aboutFounder} alt="About The Founder" className="w-full block" loading="lazy" />
      </section>

      </>)}

      {/* Services Tab Content */}
      {isDashboard && activeTab === 'services' && (
        <div className="p-6 space-y-8">
          <section>
            <h2 className="font-display text-2xl font-bold mb-2">Our Services</h2>
            <p className="text-muted-foreground text-sm mb-6">Comprehensive digital solutions to grow your business.</p>
          </section>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
            {[
              { icon: Search, title: 'SEO & GEO', color: 'hsl(210,70%,45%)', items: ['SEO services', 'AI Search (GEO)', 'National SEO', 'eCommerce SEO Services', 'Local SEO'] },
              { icon: Monitor, title: 'Paid Media', color: 'hsl(210,70%,45%)', items: ['Paid Media (SEM/PPC)', 'Bing Ads', 'Google Ads', 'Programmatic Buying', 'Social Media Advertising'] },
              { icon: Palette, title: 'Web Development', color: 'hsl(210,70%,45%)', items: ['Web Design and Development', 'eCommerce Integration', 'Conversion Rate Optimization', 'UI & UX'] },
              { icon: Megaphone, title: 'Content & PR', color: 'hsl(210,70%,45%)', items: ['Content Auditing', 'Content Marketing', 'Digital PR', 'Guest Posting'] },
              { icon: Star, title: 'Branding & Creative', color: 'hsl(210,70%,45%)', items: ['Brand Strategy and Design', 'Email Marketing', 'Video Marketing', 'Creative Marketing', 'Graphic Design'] },
              { icon: ShoppingCart, title: 'Amazon', color: 'hsl(210,70%,45%)', items: ['Amazon Marketing', 'Amazon Seller Central', 'Amazon Vendor Central', 'Demand Side Platform (DSP)'] },
              { icon: ShoppingCart, title: 'Walmart', color: 'hsl(210,70%,45%)', items: ['Walmart Marketing', 'Walmart Seller Central', 'Walmart Vendor Central', 'Demand Side Platform (DSP)'] },
              { icon: ShoppingCart, title: 'eBay', color: 'hsl(210,70%,45%)', items: ['eBay Marketing', 'eBay Seller Central', 'eBay Vendor Central', 'Demand Side Platform (DSP)'] },
            ].map((service) => (
              <div key={service.title} className="rounded-xl border bg-card p-5">
                <div className="flex items-center gap-3 mb-4">
                  <div className="h-9 w-9 rounded-lg flex items-center justify-center" style={{ backgroundColor: service.color }}>
                    <service.icon className="h-4 w-4 text-white" />
                  </div>
                  <h3 className="font-display font-bold text-base text-primary">{service.title}</h3>
                </div>
                <ul className="space-y-1.5 mb-4">
                  {service.items.map((item) => (
                    <li key={item} className="text-muted-foreground text-sm flex items-start gap-1.5">
                      <span className="mt-1.5 shrink-0">·</span>
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <button className="text-primary text-sm font-bold hover:underline flex items-center gap-1">
                  All {service.title} Services <ArrowUpRight className="h-3.5 w-3.5" />
                </button>
              </div>
            ))}
          </div>

          <section className="rounded-xl bg-primary/5 border border-primary/20 p-8 text-center">
            <h3 className="font-display text-xl font-bold mb-2">Ready to get started?</h3>
            <p className="text-muted-foreground text-sm mb-4">Contact our team to discuss how we can help your business grow.</p>
            <Button onClick={() => setSupportOpen(true)} className="rounded-full px-8 bg-primary hover:bg-primary/90 text-primary-foreground font-bold">
              Talk To Our Team <ArrowUpRight className="ml-2 h-4 w-4" />
            </Button>
          </section>
        </div>
      )}

      {!isDashboard && (
        <>
          <footer className="bg-[hsl(230,50%,10%)] border-t border-white/10 pt-16 pb-8">
            <div className="container">
              <div className="grid grid-cols-1 md:grid-cols-4 gap-10 mb-12">
                <div>
                  <img src={footerLogo} alt="Intero Digital" className="h-10 mb-4 object-contain" />
                  <p className="text-white/50 text-sm leading-relaxed">
                    Intero Digital is a globally acclaimed digital marketing agency that helps businesses fulfill their potential by leveraging integrated digital marketing solutions executed by top industry talent.
                  </p>
                </div>
                <div>
                  <h4 className="font-display font-bold text-white mb-4">Where to?</h4>
                  {['About', 'Services', 'Blog', 'Whitepapers', 'Work With Us'].map(link => (
                    <a key={link} href="#" className="block text-white/50 text-sm hover:text-white transition-colors py-1">{link}</a>
                  ))}
                </div>
                <div>
                  <h4 className="font-display font-bold text-white mb-4">Get in Touch</h4>
                  <p className="text-white/50 text-sm mb-3">Ready to talk? We'd love to hear from you. Email us or fill out the contact form.</p>
                  <a href="mailto:support@bluetuskr-work.com" className="text-white/50 text-sm underline hover:text-white">support@bluetuskr-work.com</a>
                </div>
                <div>
                  <h4 className="font-display font-bold text-white mb-4">Newsletter</h4>
                  <p className="text-white/50 text-sm mb-3">Subscribe to our weekly newsletter today!</p>
                  <input type="email" placeholder="Enter your email address here" className="w-full rounded-lg bg-white/10 border border-white/20 px-4 py-2 text-sm text-white placeholder:text-white/40 mb-3" />
                  <Button className="w-full rounded-full bg-[hsl(15,90%,58%)] hover:bg-[hsl(15,90%,50%)] text-white font-bold">SUBMIT</Button>
                </div>
              </div>
              <div className="border-t border-white/10 pt-6 text-center text-white/30 text-xs">
                © {new Date().getFullYear()} Intero Digital. All rights reserved.
              </div>
            </div>
          </footer>
          <FloatingSupport />
        </>
      )}
      <SupportModal open={supportOpen} onOpenChange={setSupportOpen} />
    </div>
  );
}
