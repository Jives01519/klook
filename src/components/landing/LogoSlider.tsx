const hospitalityHighlights = [
  'Boutique Hotels',
  'Beachfront Resorts',
  'City Centre Stays',
  'Mountain Lodges',
  'Family Suites',
  'Heritage Hotels',
  'Private Villas',
  'Guest Favorites',
  'Breakfast Included',
  'Ocean Views',
  'Wellness Retreats',
  'Weekend Escapes',
];

export default function LogoSlider() {
  // Duplicate for seamless marquee loop
  const items = [...hospitalityHighlights, ...hospitalityHighlights];

  return (
    <section className="py-8 bg-white border-b border-gray-100 overflow-hidden">
      <div className="container">
        <div className="relative w-full overflow-hidden mb-6">
          <div className="flex gap-6 w-max animate-[logo-marquee_40s_linear_infinite] items-center">
            {items.map((logo, i) => (
              <div
                key={i}
                className="flex items-center gap-1.5 bg-white text-[hsl(220,20%,25%)] text-xs font-semibold px-4 py-2.5 rounded border border-gray-200 shadow-sm whitespace-nowrap shrink-0 grayscale hover:grayscale-0 transition-all opacity-70 hover:opacity-100"
              >
                {logo}
              </div>
            ))}
          </div>
        </div>
        <p className="text-center uppercase tracking-[0.25em] text-xs font-bold text-[hsl(220,20%,50%)]">
          Find memorable hotel stays for every kind of getaway
        </p>
      </div>
      <style>{`
        @keyframes logo-marquee {
          0% { transform: translateX(0); }
          100% { transform: translateX(-50%); }
        }
      `}</style>
    </section>
  );
}
