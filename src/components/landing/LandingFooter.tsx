import { useTranslation } from 'react-i18next';
import logo from '@/assets/logo.png';
import { Facebook, Instagram, Youtube, Linkedin } from 'lucide-react';

const solutions1 = [
  'Market Research & Analysis',
  'Content Marketing',
  'Retention Marketing',
  'Social Media Marketing',
  'Paid Media',
  'Search Engine Advertising',
  'Social Media Advertising',
];

const solutions2 = [
  'Marketplace Marketing',
  'Marketplace Store & Listing Optimization',
  'Marketplace Advertising',
  'Website Optimization',
  'Website Design & Development',
  'Conversion Rate Optimization',
  'Search Engine Optimization',
];

const resources = [
  'Blog',
  'E-Commerce Tutorials',
  'The E-Comm Show Podcast',
  'About',
  'Contact Us',
];

export default function LandingFooter() {
  const { t } = useTranslation();
  return (
    <footer className="border-t border-border/70 bg-card text-card-foreground">
      <div className="mx-auto w-full max-w-7xl px-4 py-10 sm:px-6 lg:px-8 lg:py-14">
        <div className="grid grid-cols-1 gap-10 sm:grid-cols-2 sm:gap-x-8 sm:gap-y-12 lg:grid-cols-[minmax(150px,0.75fr)_minmax(240px,2fr)_minmax(140px,0.7fr)] lg:gap-x-10">
          <div className="min-w-0 sm:col-span-2 lg:col-span-1">
            <img src={logo} alt="BlueTuskr" className="mb-4 h-auto w-44 max-w-full object-contain object-left brightness-0 invert" />
            <p className="max-w-xs text-sm leading-6 text-muted-foreground">
              Growth marketing for e-commerce brands.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <a href="#" aria-label="Facebook" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[hsl(220,70%,50%)] transition-transform hover:-translate-y-0.5">
                <Facebook className="h-4 w-4 md:h-5 md:w-5 text-white" />
              </a>
              <a href="#" aria-label="Instagram" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-500 via-pink-500 to-orange-400 transition-transform hover:-translate-y-0.5">
                <Instagram className="h-4 w-4 md:h-5 md:w-5 text-white" />
              </a>
              <a href="#" aria-label="YouTube" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-600 transition-transform hover:-translate-y-0.5">
                <Youtube className="h-4 w-4 md:h-5 md:w-5 text-white" />
              </a>
              <a href="#" aria-label="X" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[hsl(220,5%,30%)] transition-transform hover:-translate-y-0.5">
                <svg className="h-4 w-4 text-white" viewBox="0 0 24 24" fill="currentColor"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z"/></svg>
              </a>
              <a href="#" aria-label="LinkedIn" className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[hsl(200,75%,45%)] transition-transform hover:-translate-y-0.5">
                <Linkedin className="h-4 w-4 md:h-5 md:w-5 text-white" />
              </a>
            </div>
          </div>

          <div className="min-w-0">
            <h4 className="mb-4 text-sm font-bold uppercase tracking-[0.14em] text-foreground">{t('footer.solutions')}</h4>
            <div className="grid grid-cols-1 gap-x-8 gap-y-3 sm:grid-cols-2">
              <ul className="min-w-0 space-y-3">
                {solutions1.map(item => (
                  <li key={item}>
                    <a href="#" className="block break-words text-sm leading-5 text-muted-foreground transition-colors hover:text-foreground">{item}</a>
                  </li>
                ))}
              </ul>
              <ul className="min-w-0 space-y-3">
                {solutions2.map(item => (
                  <li key={item}>
                    <a href="#" className="block break-words text-sm leading-5 text-muted-foreground transition-colors hover:text-foreground">{item}</a>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <div className="min-w-0">
            <h4 className="mb-4 text-sm font-bold uppercase tracking-[0.14em] text-foreground">{t('footer.resources')}</h4>
            <ul className="space-y-3">
              {resources.map(item => (
                <li key={item}>
                  <a href="#" className="block break-words text-sm leading-5 text-muted-foreground transition-colors hover:text-foreground">{item}</a>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>

      <div className="border-t border-border/70">
        <div className="mx-auto flex w-full max-w-7xl flex-col items-start gap-4 px-4 py-5 pb-24 text-left md:flex-row md:items-center md:justify-between md:pb-5 md:pl-6 md:pr-24 lg:pl-8">
          <p className="text-xs leading-5 text-muted-foreground">{t('footer.copyright')}</p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <a href="#" className="text-xs font-bold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground">{t('footer.termsConditions')}</a>
            <a href="#" className="text-xs font-bold uppercase tracking-wider text-muted-foreground transition-colors hover:text-foreground">{t('footer.privacyPolicy')}</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
