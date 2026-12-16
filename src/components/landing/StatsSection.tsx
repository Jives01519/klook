import { motion, useInView } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import { ArrowUpRight } from 'lucide-react';
import { useRef, useEffect, useState } from 'react';

const stats = [
  { value: 100, prefix: '$', suffix: 'M+', sub: '/YEAR', label: 'Revenue Generated' },
  { value: 10, prefix: '$', suffix: 'M+', sub: '/Year', label: 'Managed Advertising Budget' },
  { value: 30, prefix: '', suffix: '+', sub: '', label: 'In-House Marketing Experts' },
  { value: 250, prefix: '', suffix: '+', sub: '', label: 'Happy Digital Brands' },
];

function CountUp({ target, prefix, suffix, sub, inView }: { target: number; prefix: string; suffix: string; sub: string; inView: boolean }) {
  const [count, setCount] = useState(0);

  useEffect(() => {
    if (!inView) {
      setCount(0);
      return;
    }
    let start = 0;
    const duration = 2000;
    const steps = 60;
    const increment = target / steps;
    const stepTime = duration / steps;

    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, stepTime);

    return () => clearInterval(timer);
  }, [inView, target]);

  return (
    <p className="text-2xl md:text-4xl font-black text-primary">
      {prefix}{count}{suffix}<span className="text-sm md:text-lg font-bold text-primary/60">{sub}</span>
    </p>
  );
}

export default function StatsSection() {
  const navigate = useNavigate();
  const { t } = useTranslation();
  const ref = useRef(null);
  const inView = useInView(ref, { once: false, margin: '-100px' });

  return (
    <section ref={ref} className="py-10 md:py-28 bg-white">
      <div className="container">
        <motion.h2
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: false }}
          className="text-2xl md:text-4xl font-black text-primary uppercase tracking-tight text-center mb-4 md:mb-6"
          style={{ fontFamily: "'Space Grotesk', sans-serif" }}
        >
          {t('stats.heading')}
        </motion.h2>
        <motion.p
          initial={{ opacity: 0 }}
          whileInView={{ opacity: 1 }}
          transition={{ delay: 0.15 }}
          viewport={{ once: false }}
          className="text-primary/80 text-sm md:text-base text-center max-w-2xl mx-auto mb-6 md:mb-14 px-2"
        >
          {t('stats.subtitle')}
        </motion.p>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-8 max-w-4xl mx-auto mb-6 md:mb-12">
          {stats.map((s) => (
            <div key={s.label} className="text-center">
              <CountUp target={s.value} prefix={s.prefix} suffix={s.suffix} sub={s.sub} inView={inView} />
              <p className="text-primary/70 text-sm mt-2">{s.label}</p>
            </div>
          ))}
        </div>

      </div>
    </section>
  );
}
