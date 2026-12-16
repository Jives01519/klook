import { useTranslation } from 'react-i18next';
import partnersRow1 from '@/assets/partners-row1.png';
import partnersRow2 from '@/assets/partners-row2.png';

export default function FeaturesSection() {
  const { t } = useTranslation();
  return (
    <section className="w-full">
      <div className="bg-white py-6 md:py-20 px-4">
        <h2
          className="text-lg sm:text-2xl md:text-5xl font-black text-[hsl(220,40%,10%)] uppercase tracking-tight text-center leading-tight"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          {t('features.heading')}
        </h2>
      </div>

      <div className="bg-white py-5 md:py-20 overflow-hidden">
        <div className="marquee-track flex items-center w-max">
          <div className="marquee-group flex items-center shrink-0">
            <img src={partnersRow1} alt="Partner logos" className="h-10 md:h-24 lg:h-28 w-auto max-w-none object-contain shrink-0" />
            <img src={partnersRow2} alt="Partner logos" className="h-10 md:h-24 lg:h-28 w-auto max-w-none object-contain shrink-0" />
          </div>
          <div className="marquee-group flex items-center shrink-0" aria-hidden="true">
            <img src={partnersRow1} alt="" className="h-10 md:h-24 lg:h-28 w-auto max-w-none object-contain shrink-0" />
            <img src={partnersRow2} alt="" className="h-10 md:h-24 lg:h-28 w-auto max-w-none object-contain shrink-0" />
          </div>
        </div>
      </div>

      <style>{`
        .marquee-track {
          animation: marquee-scroll 55s linear infinite;
          will-change: transform;
        }

        @keyframes marquee-scroll {
          0% { transform: translate3d(0, 0, 0); }
          100% { transform: translate3d(-50%, 0, 0); }
        }
      `}</style>
    </section>
  );
}
