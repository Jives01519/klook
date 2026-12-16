import { motion } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ArrowRight } from 'lucide-react';

export default function FounderSection() {
  const navigate = useNavigate();

  return (
    <section className="py-24 bg-[hsl(195,80%,15%)] relative overflow-hidden">
      <div className="absolute inset-0 opacity-5" style={{
        backgroundImage: 'radial-gradient(circle, hsl(195,60%,40%) 1px, transparent 1px)',
        backgroundSize: '24px 24px',
      }} />

      <div className="container relative z-10">
        <div className="grid lg:grid-cols-2 gap-16 items-center">
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <p className="text-[hsl(65,70%,55%)] uppercase tracking-[0.25em] font-semibold text-sm mb-4">
              Talk directly to leadership
            </p>
            <h2
              className="text-3xl md:text-4xl font-bold text-[hsl(45,20%,95%)] leading-tight mb-6"
              style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
            >
              Access To Senior Strategy, Not Just Juniors
            </h2>
            <p className="text-[hsl(195,20%,70%)] leading-relaxed mb-8">
              You'll have direct access to executives and senior strategists who are involved from plan to execution. When something important happens, you speak with people who can actually change the outcome.
            </p>
          </motion.div>

          <motion.div
            initial={{ opacity: 0 }}
            whileInView={{ opacity: 1 }}
            viewport={{ once: true }}
            className="bg-[hsl(195,50%,18%)] rounded-2xl p-10 border border-[hsl(195,40%,25%)]"
          >
            <blockquote>
              <p
                className="text-xl md:text-2xl text-[hsl(45,20%,95%)] italic leading-relaxed mb-6"
                style={{ fontFamily: "'Georgia', 'Times New Roman', serif" }}
              >
                "Digital marketing is competitive, and visibility isn't optional — it's survival. If you want to succeed, you need to be seen."
              </p>
              <footer className="flex items-center gap-4">
                <div className="h-12 w-12 rounded-full bg-[hsl(65,70%,55%)] flex items-center justify-center text-[hsl(195,80%,15%)] font-bold text-lg">
                  ID
                </div>
                <div>
                  <p className="text-[hsl(45,20%,95%)] font-bold">BlueTuskr</p>
                  <p className="text-[hsl(195,20%,60%)] text-sm">CEO and Founder</p>
                </div>
              </footer>
            </blockquote>
          </motion.div>
        </div>

        <div className="text-center mt-16">
          <Button
            size="lg"
            onClick={() => navigate('/signup')}
            className="bg-[hsl(65,70%,55%)] hover:bg-[hsl(65,70%,45%)] text-[hsl(195,80%,15%)] rounded-full px-10 py-6 text-base font-bold uppercase tracking-widest"
          >
            Reach out to us <ArrowRight className="ml-2 h-5 w-5" />
          </Button>
        </div>
      </div>
    </section>
  );
}
