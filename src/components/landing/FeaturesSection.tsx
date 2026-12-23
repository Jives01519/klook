import { useTranslation } from 'react-i18next';

const stayTypes = ['City hotels', 'Beach resorts', 'Boutique stays', 'Family suites', 'Mountain lodges', 'Private villas'];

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

      <div className="bg-white px-4 pb-8 md:pb-16">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-center gap-3">
          {stayTypes.map(stayType => (
            <span key={stayType} className="rounded-full border border-orange-100 bg-orange-50 px-5 py-3 text-sm font-semibold text-slate-700">
              {stayType}
            </span>
          ))}
        </div>
      </div>
    </section>
  );
}
