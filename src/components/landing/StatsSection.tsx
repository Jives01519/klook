import { motion } from 'framer-motion';
import { useTranslation } from 'react-i18next';
import { BedDouble, MapPin, Star, Hotel } from 'lucide-react';

const stats = [
  { icon: BedDouble, label: 'revenueGenerated' },
  { icon: MapPin, label: 'managedBudget' },
  { icon: Star, label: 'experts' },
  { icon: Hotel, label: 'happyBrands' },
];

export default function StatsSection() {
  const { t } = useTranslation();
  return (
    <section className="py-10 md:py-28 bg-white">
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
          {stats.map(({ icon: Icon, label }) => (
            <motion.div
              key={label}
              initial={{ opacity: 0, y: 12 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              className="rounded-xl border border-primary/10 bg-primary/[0.03] p-5 text-center"
            >
              <Icon className="mx-auto h-7 w-7 text-primary" aria-hidden="true" />
              <p className="mt-3 text-primary/80 text-sm font-semibold">{t(`stats.${label}`)}</p>
            </motion.div>
          ))}
        </div>

      </div>
    </section>
  );
}
