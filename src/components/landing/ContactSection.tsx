import { motion } from 'framer-motion';
import { useState } from 'react';
import logo from '@/assets/logo.png';

export default function ContactSection() {
  const [formData, setFormData] = useState({
    firstName: '',
    lastName: '',
    email: '',
    phone: '',
    website: '',
    message: '',
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const subject = encodeURIComponent('New Contact Form Submission');
    const body = encodeURIComponent(
      `Name: ${formData.firstName} ${formData.lastName}\nEmail: ${formData.email}\nPhone: ${formData.phone}\nWebsite: ${formData.website}\n\nMessage:\n${formData.message}`
    );
    window.location.href = `mailto:support@bluetuskr-work.com?subject=${subject}&body=${body}`;
  };

  return (
    <section id="contact" className="py-20 md:py-28 bg-[hsl(220,35%,8%)]">
      <div className="container">
        <div className="max-w-3xl mx-auto">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-12"
          >
            <img src={logo} alt="BlueTuskr" className="h-10 mx-auto mb-6 invert brightness-200" />
            <h2
              className="text-3xl md:text-4xl font-black text-white uppercase tracking-tight mb-4"
              style={{ fontFamily: "'Space Grotesk', sans-serif" }}
            >
              Ready to scale your brand?<br />Contact Us Today!
            </h2>
            <p className="text-white/60">
              Speak with one of our specialists to discuss your brand's potential.
            </p>
          </motion.div>

          <motion.form
            initial={{ opacity: 0, y: 20 }}
            whileInView={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.15 }}
            viewport={{ once: true }}
            onSubmit={handleSubmit}
            className="grid sm:grid-cols-2 gap-4"
          >
            <input
              type="text"
              required
              placeholder="First Name *"
              value={formData.firstName}
              onChange={e => setFormData(p => ({ ...p, firstName: e.target.value }))}
              className="bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-[hsl(225,70%,55%)]"
            />
            <input
              type="text"
              placeholder="Last Name"
              value={formData.lastName}
              onChange={e => setFormData(p => ({ ...p, lastName: e.target.value }))}
              className="bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-[hsl(225,70%,55%)]"
            />
            <input
              type="email"
              required
              placeholder="Email *"
              value={formData.email}
              onChange={e => setFormData(p => ({ ...p, email: e.target.value }))}
              className="bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-[hsl(225,70%,55%)]"
            />
            <input
              type="tel"
              required
              placeholder="Phone *"
              value={formData.phone}
              onChange={e => setFormData(p => ({ ...p, phone: e.target.value }))}
              className="bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-[hsl(225,70%,55%)]"
            />
            <input
              type="url"
              placeholder="Company Website URL"
              value={formData.website}
              onChange={e => setFormData(p => ({ ...p, website: e.target.value }))}
              className="sm:col-span-2 bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-[hsl(225,70%,55%)]"
            />
            <textarea
              placeholder="What would you like to focus on?"
              rows={4}
              value={formData.message}
              onChange={e => setFormData(p => ({ ...p, message: e.target.value }))}
              className="sm:col-span-2 bg-white/5 border border-white/15 rounded-xl px-4 py-3 text-white text-sm placeholder:text-white/30 focus:outline-none focus:border-[hsl(225,70%,55%)] resize-none"
            />
            <div className="sm:col-span-2">
              <button
                type="submit"
                className="w-full bg-[hsl(225,70%,55%)] hover:bg-[hsl(225,70%,48%)] text-white py-4 rounded-full text-sm font-bold uppercase tracking-wider transition-colors"
              >
                Submit
              </button>
            </div>
          </motion.form>
        </div>
      </div>
    </section>
  );
}
