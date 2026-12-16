import { useState } from 'react';
import { Headset } from 'lucide-react';
import SupportModal from './SupportModal';

export default function FloatingSupport() {
  const [open, setOpen] = useState(false);

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-24 md:bottom-6 right-6 z-50 flex items-center justify-center h-14 w-14 rounded-full bg-primary text-primary-foreground shadow-lg hover:scale-110 transition-transform cursor-pointer"
        style={{ boxShadow: '0 4px 20px hsl(var(--primary) / 0.4)' }}
        aria-label="Customer Support"
      >
        <Headset className="h-6 w-6" />
      </button>
      <SupportModal open={open} onOpenChange={setOpen} />
    </>
  );
}
