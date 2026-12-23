const highlights = [
  {
    title: 'Thoughtful Room Details',
    description: 'Explore room types, views, and amenities before choosing a stay.',
    image: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?w=600&h=400&fit=crop',
  },
  {
    title: 'Guest-Loved Locations',
    description: 'Find welcoming hotels close to the places you want to explore.',
    image: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=600&h=400&fit=crop',
  },
  {
    title: 'Stays for Every Journey',
    description: 'Browse city hotels, beachfront resorts, and relaxing retreats.',
    image: 'https://images.unsplash.com/photo-1571896349842-33c89424de2d?w=600&h=400&fit=crop',
  },
];

export default function ProofSection() {
  return (
    <section className="w-full py-10 md:py-24" style={{ backgroundColor: '#0d2e4a' }}>
      <div className="max-w-6xl mx-auto px-4 text-center">
        <p className="uppercase tracking-[0.25em] text-xs md:text-sm font-semibold mb-3" style={{ color: '#c8e64a' }}>
          Klook Hotel Partnerships
        </p>
        <h2 className="text-3xl md:text-5xl font-bold text-white mb-10 italic" style={{ fontFamily: 'Georgia, serif' }}>
          Find your next memorable stay.
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
          {highlights.map(highlight => (
            <article key={highlight.title} className="overflow-hidden rounded-xl bg-[#12364f] text-left">
              <img src={highlight.image} alt="" loading="lazy" className="h-48 w-full object-cover" />
              <div className="p-5">
                <h3 className="text-lg font-semibold text-white">{highlight.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-white/75">{highlight.description}</p>
              </div>
            </article>
          ))}
        </div>

        <a
          href="/signup"
          className="inline-flex items-center gap-2 border border-white/40 text-white text-sm uppercase tracking-wider px-8 py-3 hover:bg-white/10 transition-colors"
        >
          Explore Hotel Stays →
        </a>
        <p className="text-white/50 text-xs mt-4">Browse hotel details, nightly rates, and guest reviews.</p>
      </div>
    </section>
  );
}
