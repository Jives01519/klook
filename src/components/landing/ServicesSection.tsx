import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useTranslation } from 'react-i18next';
import {
  Building2, Waves, Sparkles, Users, Mountain, House,
  Landmark, TreePine, BedDouble,
} from 'lucide-react';

const services = [
  { icon: Building2, label: 'seo' },
  { icon: Waves, label: 'paidMedia' },
  { icon: Sparkles, label: 'socialMedia' },
  { icon: Users, label: 'webDev' },
  { icon: BedDouble, label: 'emailMarketing' },
  { icon: Mountain, label: 'videoMarketing' },
  { icon: House, label: 'conversionOpt' },
  { icon: TreePine, label: 'influencerMarketing' },
  { icon: Landmark, label: 'contentStrategy' },
];

export default function ServicesSection() {
  const navigate = useNavigate();
  const { t } = useTranslation();

  return (
    <section className="py-12 md:py-24 bg-[hsl(195,80%,15%)]">
      <div className="container px-4">
        <p className="text-[hsl(65,70%,55%)] uppercase tracking-[0.25em] font-semibold text-xs md:text-sm text-center mb-4">
          {t('services.whoWeHelp')}
        </p>
        <h2
          className="text-2xl md:text-5xl font-bold text-[hsl(45,20%,95%)] text-center mb-4 md:mb-6"
          style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
        >
          {t('services.heading')}
        </h2>
        <p className="text-[hsl(195,20%,70%)] text-sm md:text-base text-center max-w-2xl mx-auto mb-8 md:mb-16">
          {t('services.subtitle')}
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 md:gap-4 max-w-4xl mx-auto mb-8 md:mb-12">
          {services.map((s, i) => (
            <motion.div
              key={s.label}
              initial={{ opacity: 0, scale: 0.9 }}
              whileInView={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.05 }}
              viewport={{ once: true }}
              className="group flex items-center gap-2 md:gap-3 bg-[hsl(195,50%,20%)] hover:bg-[hsl(195,50%,25%)] border border-[hsl(195,40%,28%)] rounded-xl p-3 md:p-5 cursor-pointer transition-colors"
            >
              <s.icon className="h-5 w-5 md:h-6 md:w-6 text-[hsl(65,70%,55%)] shrink-0" />
              <span className="text-[hsl(45,20%,95%)] font-semibold text-xs md:text-sm">{t(`services.${s.label}`)}</span>
            </motion.div>
          ))}
        </div>

        <div className="text-center">
          <button
            onClick={() => navigate('/about')}
            className="text-[hsl(65,70%,55%)] hover:text-[hsl(65,70%,65%)] font-semibold underline underline-offset-4 uppercase tracking-wider text-sm transition-colors"
          >
            {t('services.viewAll')}
          </button>
        </div>
      </div>
    </section>
  );
}
