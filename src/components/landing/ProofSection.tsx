import amazonLogo from '@/assets/logo-amazon.png';
import walmartLogo from '@/assets/logo-walmart.png';
import ebayLogo from '@/assets/logo-ebay.png';

const logos = [
  { src: amazonLogo, alt: 'Amazon' },
  { src: walmartLogo, alt: 'Walmart' },
  { src: ebayLogo, alt: 'eBay' },
];

const stats = [
  { value: '400 %', label: 'increase in qualified case inquiries' },
  { value: '72 %', label: 'increase in search engine traffic' },
  { value: '300 %', label: 'increase in signed cases per month' },
];

export default function ProofSection() {
  return (
    <section className="w-full py-10 md:py-24" style={{ backgroundColor: '#0d2e4a' }}>
      <div className="max-w-6xl mx-auto px-4 text-center">
        <p className="uppercase tracking-[0.25em] text-xs md:text-sm font-semibold mb-3" style={{ color: '#c8e64a' }}>
          We Deliver Real Case Growth
        </p>
        <h2 className="text-3xl md:text-5xl font-bold text-white mb-14 italic" style={{ fontFamily: 'Georgia, serif' }}>
          Proof over promises.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-14">
          {stats.map((stat, i) => (
            <div
              key={i}
              className="rounded-lg px-6 py-10 flex flex-col items-center gap-4"
              style={{
                backgroundColor: i === 1 ? '#0a1f33' : '#12364f',
                border: i === 1 ? '1px solid rgba(255,255,255,0.1)' : 'none',
              }}
            >
              <span className="text-4xl md:text-5xl font-bold" style={{ color: '#c8e64a' }}>
                {stat.value}
              </span>
              <p className="text-white/80 text-sm">{stat.label}</p>
              <div className="flex items-center justify-center gap-4 mt-2">
                {logos.map((logo, j) => (
                  <img
                    key={j}
                    src={logo.src}
                    alt={logo.alt}
                    loading="lazy"
                    className="h-8 w-auto object-contain"
                    style={{ filter: 'brightness(0) invert(1)', opacity: 0.7 }}
                  />
                ))}
              </div>
            </div>
          ))}
        </div>

        <a
          href="#"
          className="inline-flex items-center gap-2 border border-white/40 text-white text-sm uppercase tracking-wider px-8 py-3 hover:bg-white/10 transition-colors"
        >
          View Proof →
        </a>
        <p className="text-white/40 text-xs mt-4">No Download or Email required</p>
      </div>
    </section>
  );
}
