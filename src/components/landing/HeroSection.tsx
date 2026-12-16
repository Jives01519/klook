import { useState, useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import heroGlobe from '@/assets/hero-globe.png';
import { useIsMobile } from '@/hooks/use-mobile';
import person1 from '@/assets/avatars/person1.jpg';
import person2 from '@/assets/avatars/person2.jpg';
import person3 from '@/assets/avatars/person3.jpg';
import person4 from '@/assets/avatars/person4.jpg';
import person5 from '@/assets/avatars/person5.jpg';
import person6 from '@/assets/avatars/person6.jpg';
import person7 from '@/assets/avatars/person7.jpg';
import person8 from '@/assets/avatars/person8.jpg';
import person9 from '@/assets/avatars/person9.jpg';
import person10 from '@/assets/avatars/person10.jpg';
import person11 from '@/assets/avatars/person11.jpg';
import person12 from '@/assets/avatars/person12.jpg';

const allPhotos = [person1, person2, person3, person4, person5, person6, person7, person8, person9, person10, person11, person12];

const personRatings = [4.9, 4.8, 5.0, 4.7, 4.9, 4.8, 5.0, 4.6, 4.9, 4.7, 4.8, 5.0];

// Shared hook: cycles photos across N slots from the shared pool
function useCyclingPhotos(count: number, offsetStart: number, intervalMs: number) {
  const [indices, setIndices] = useState(() =>
    Array.from({ length: count }, (_, i) => (offsetStart + i) % allPhotos.length)
  );
  useEffect(() => {
    const interval = setInterval(() => {
      setIndices(prev => {
        const used = new Set(prev);
        const available = allPhotos.map((_, i) => i).filter(i => !used.has(i));
        if (available.length === 0) return prev;
        const slot = Math.floor(Math.random() * count);
        const next = [...prev];
        next[slot] = available[Math.floor(Math.random() * available.length)];
        return next;
      });
    }, intervalMs);
    return () => clearInterval(interval);
  }, [count, intervalMs]);
  return indices;
}

function MiniStars({ rating }: { rating: number }) {
  return (
    <div className="flex items-center gap-0.5">
      <svg className="h-3 w-3 text-amber-400 fill-amber-400" viewBox="0 0 20 20">
        <path d="M9.049 2.927c.3-.921 1.603-.921 1.902 0l1.07 3.292a1 1 0 00.95.69h3.462c.969 0 1.371 1.24.588 1.81l-2.8 2.034a1 1 0 00-.364 1.118l1.07 3.292c.3.921-.755 1.688-1.54 1.118l-2.8-2.034a1 1 0 00-1.175 0l-2.8 2.034c-.784.57-1.838-.197-1.539-1.118l1.07-3.292a1 1 0 00-.364-1.118L2.98 8.72c-.783-.57-.38-1.81.588-1.81h3.461a1 1 0 00.951-.69l1.07-3.292z" />
      </svg>
      <span className="text-white/60 text-[10px] font-semibold">{rating}</span>
    </div>
  );
}

function CyclingAvatars() {
  const indices = useCyclingPhotos(3, 0, 2000);
  const { t } = useTranslation();
  return (
    <div className="flex items-center gap-4">
      <div className="flex gap-3">
        {indices.map((idx, i) => (
          <div key={i} className="flex flex-col items-center gap-1 transition-all duration-700">
            <img
              src={allPhotos[idx]}
              alt="Happy client"
              className="h-10 w-10 rounded-full border-2 border-white/20 object-cover shadow-md transition-all duration-700"
              width={40}
              height={40}
            />
            <MiniStars rating={personRatings[idx]} />
          </div>
        ))}
      </div>
      <span className="text-white/70 text-sm font-medium">{t('hero.happyBrands')}</span>
    </div>
  );
}


export const floatingLogos: {
  label: React.ReactNode;
  top: string;
  left?: string;
  right?: string;
  bg?: string;
  reverse?: boolean;
}[] = [
  {
    label: <><span>BigCommerce</span><svg viewBox="0 0 24 24" className="h-3.5 w-3.5" fill="none"><path d="M4 4h6v6H4V4zm10 0h6v6h-6V4zM4 14h6v6H4v-6zm10 0h6v6h-6v-6z" fill="white"/></svg></>,
    top: '16%', left: '14%', reverse: true,
  },
  {
    label: <><span className="font-black text-[hsl(270,70%,60%)]">Woo</span><span>Commerce</span></>,
    top: '16%', right: '14%',
    bg: 'hsl(270,50%,25%)',
  },
  {
    label: <><span>shopify</span><span className="text-[hsl(95,70%,45%)] text-sm">🛍</span></>,
    top: '32%', left: '8%', reverse: true,
  },
  {
    label: <span className="text-white font-bold tracking-wide text-xs">amazon</span>,
    top: '32%', right: '8%',
  },
  {
    label: <><span>Walmart</span><span className="text-[hsl(45,90%,55%)] text-sm">✦</span></>,
    top: '56%', left: '6%', reverse: true,
  },
  {
    label: <><span className="text-[hsl(0,70%,50%)]">e</span><span className="text-[hsl(220,70%,50%)]">b</span><span className="text-[hsl(45,90%,50%)]">a</span><span className="text-[hsl(120,50%,40%)]">y</span></>,
    top: '56%', right: '6%',
  },
  {
    label: <><span>wayfair</span><span className="text-[hsl(270,60%,55%)] text-sm font-black">#</span></>,
    top: '82%', left: '8%', reverse: true,
  },
  {
    label: <><span>Hub</span><span className="text-[hsl(20,80%,55%)]">Sp</span><span className="text-[hsl(20,80%,55%)]">●</span><span>t</span></>,
    top: '82%', right: '8%',
  },
];

export default function HeroSection() {
  const { t } = useTranslation();
  const isMobile = useIsMobile();
  return (
    <section className="relative isolate flex w-full items-center justify-center overflow-hidden bg-[hsl(225,45%,8%)] min-h-[70vh] md:min-h-[88vh] pt-16">
      <img
        src={heroGlobe}
        alt=""
        aria-hidden="true"
        className="absolute inset-0 h-full w-full object-cover object-center"
        style={{
          animation: 'globe-glow 3s ease-in-out infinite',
        }}
      />

      {/* Overlay for text readability */}
      <div className="absolute inset-0 bg-[hsl(225,45%,8%)]/40" />

      {/* Floating brand logos around the globe */}
      {floatingLogos.map((logo, i) => (
        <div
          key={i}
          dir={logo.reverse ? 'rtl' : undefined}
          className={`absolute z-10 flex items-center gap-1 md:gap-1.5 backdrop-blur-sm text-white font-semibold rounded-full border border-white/10 shadow-lg whitespace-nowrap text-[9px] md:text-xs px-2 py-1 md:px-3.5 md:py-2`}
          style={{
            top: logo.top,
            left: logo.left,
            right: logo.right,
            backgroundColor: logo.bg || 'hsl(220,30%,12%)',
            animation: `float-logo-${i} ${3 + (i % 3)}s ease-in-out infinite`,
          }}
        >
          {logo.label}
        </div>
      ))}

      {/* Floating person avatars - desktop only */}
      

      {/* Center content */}
      <div className="relative z-20 flex flex-col items-center text-center px-4 max-w-4xl mx-auto py-8 md:py-0">
        <h1
          className="text-3xl sm:text-5xl md:text-6xl lg:text-7xl font-black uppercase leading-[1.05] mb-4 md:mb-6 hero-orbit-fade"
          style={{ fontFamily: "'Space Grotesk', sans-serif", animationDelay: '0.2s' }}
        >
          <span className="text-white">{t('hero.title1')}</span>
          <br />
          <span className="text-[hsl(265,80%,65%)]">{t('hero.title2')}</span>
        </h1>

        <p className="text-white/75 text-xs sm:text-sm md:text-base max-w-lg mx-auto mb-6 md:mb-8 leading-relaxed hero-orbit-fade" style={{ animationDelay: '0.5s' }}>
          {t('hero.subtitle')}
        </p>


        {/* Avatars + Happy Brands */}
        <div className="hero-orbit-fade" style={{ animationDelay: '0.7s' }}>
          <CyclingAvatars />
        </div>
      </div>

      {/* Floating animation keyframes + globe glow */}
      <style>{`
        ${floatingLogos.map((_, i) => `
          @keyframes float-logo-${i} {
            0%, 100% { transform: translateY(0px); }
            50% { transform: translateY(${Math.floor(i / 2) % 2 === 0 ? '-8' : '8'}px); }
          }
        `).join('')}
        @keyframes globe-glow {
          0%, 100% { filter: brightness(1) drop-shadow(0 0 8px hsla(200,80%,60%,0.3)); }
          50% { filter: brightness(1.4) drop-shadow(0 0 25px hsla(200,80%,60%,0.7)); }
        }
        .hero-orbit-fade {
          animation: hero-fade-in 0.8s ease-out forwards;
          opacity: 0;
        }
      `}</style>
    </section>
  );
}
