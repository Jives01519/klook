const partnerLogos: { label: React.ReactNode }[] = [
  { label: <><span className="text-[hsl(220,15%,40%)]">⚙</span> <span>Agency Partner</span></> },
  { label: <span className="font-black tracking-wider">META</span> },
  { label: <><span>amazon</span> <span className="text-[hsl(30,90%,50%)]">ads</span></> },
  { label: <><span className="font-black">TikTok</span> <span className="text-[hsl(220,15%,40%)]">Marketing Partner</span></> },
  { label: <><span className="text-[hsl(155,60%,40%)] font-black">✦ PACVUE</span> <span className="text-[hsl(220,15%,40%)] text-[10px]">PARTNERS</span></> },
  { label: <><span className="text-[hsl(215,80%,45%)] font-black">Walmart</span> <span className="text-[hsl(220,15%,40%)]">Advertising Partner</span></> },
  { label: <><span className="text-[hsl(120,60%,40%)] font-black">SHOPIFY PLUS</span> <span className="text-[hsl(220,15%,40%)]">PARTNER</span></> },
  { label: <><span className="text-[hsl(220,80%,55%)]">∞ Meta</span> <span>Business Partners</span></> },
  { label: <><span className="text-[hsl(195,80%,45%)] font-black">◈ KLAVIYO</span></> },
  { label: <><span className="text-[hsl(0,70%,50%)] font-black">G</span> <span className="text-[hsl(220,15%,40%)]">Google Partner</span></> },
  { label: <><span className="text-[hsl(15,80%,55%)] font-black">✉ mailchimp</span> <span className="text-[hsl(220,15%,40%)]">Partner</span></> },
  { label: <><span className="font-black">HubSpot</span> <span className="text-[hsl(220,15%,40%)]">Partner</span></> },
  { label: <><span className="text-[hsl(220,15%,30%)] font-black">BIGCOMMERCE</span> <span className="text-[hsl(220,15%,40%)]">PARTNERS</span></> },
  { label: <><span className="text-[hsl(165,60%,40%)] font-black">⫶⫶ Helium 10</span> <span className="text-[hsl(220,15%,40%)]">PARTNERS</span></> },
  { label: <><span className="text-[hsl(280,60%,50%)] font-black">◎ Unbounce</span> <span className="text-[hsl(220,15%,40%)]">Agency Partner</span></> },
  { label: <><span className="font-black">★ wayfair</span> <span className="text-[hsl(220,15%,40%)]">PARTNER</span></> },
  { label: <><span className="font-black">$</span> <span className="text-[hsl(220,15%,40%)]">Audible Partner</span></> },
  { label: <><span className="text-[hsl(15,80%,55%)] font-black">▤ HubSpot</span></> },
  { label: <><span className="text-[hsl(120,40%,40%)] font-black">Omnisend</span> <span className="text-[hsl(220,15%,40%)]">Partner</span></> },
];

export default function LogoSlider() {
  // Duplicate for seamless marquee loop
  const items = [...partnerLogos, ...partnerLogos];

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
                {logo.label}
              </div>
            ))}
          </div>
        </div>
        <p className="text-center uppercase tracking-[0.25em] text-xs font-bold text-[hsl(220,20%,50%)]">
          Expanding the Reach of E-Commerce Businesses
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
