import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';
import meetingImg from '@/assets/business-meeting.jpg';

export default function TeamSection() {
  const navigate = useNavigate();

  return (
    <section className="py-24 bg-[hsl(45,20%,95%)]">
      <div className="container">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, x: -30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
          >
            <p className="text-[hsl(195,80%,25%)] uppercase tracking-[0.25em] font-semibold text-sm mb-4">
              Collectively working for you
            </p>
            <h2
              className="text-3xl md:text-4xl font-bold text-[hsl(195,80%,15%)] leading-tight mb-6"
              style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
            >
              A Specialized Team Behind Your Business
            </h2>
            <p className="text-[hsl(195,20%,40%)] leading-relaxed mb-8">
              You don't get a generalist "account person." You get a cross-disciplinary team of SEO, content, analytics, and paid specialists whose only job is to deliver results that drive your best opportunities.
            </p>
            <Button
              onClick={() => navigate('/signup')}
              className="bg-[hsl(195,80%,15%)] hover:bg-[hsl(195,80%,20%)] text-[hsl(45,20%,95%)] rounded-full px-8 uppercase tracking-wider font-bold"
            >
              Talk to our team <ArrowRight className="ml-2 h-4 w-4" />
            </Button>
          </motion.div>

          <motion.div
            initial={{ opacity: 0, x: 30 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            className="rounded-2xl overflow-hidden shadow-2xl"
          >
            <img src={meetingImg} alt="Our team collaborating" className="w-full h-full object-cover" loading="lazy" />
          </motion.div>
        </div>
      </div>
    </section>
  );
}
