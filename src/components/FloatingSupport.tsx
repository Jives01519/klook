import { useState } from 'react';
import { createPortal } from 'react-dom';
import { Headset, MessageSquare } from 'lucide-react';
import SupportModal from './SupportModal';

export default function FloatingSupport({ bottomNavVisible = false }: { bottomNavVisible?: boolean }) {
  const [open, setOpen] = useState(false);
  if (typeof document === 'undefined') return null;

  return createPortal(
    <>
      <button
        onClick={() => setOpen(true)}
        className={`group fixed right-5 z-[99] flex h-[68px] w-[68px] items-center justify-center rounded-full bg-[#100b78] text-white shadow-lg transition-transform hover:scale-105 ${
          bottomNavVisible ? 'bottom-[calc(6rem+env(safe-area-inset-bottom))] md:bottom-6' : 'bottom-6'
        }`}
        style={{ boxShadow: '0 4px 20px rgba(16, 11, 120, 0.4)' }}
        aria-label="Customer Support"
        aria-expanded={open}
      >
        <MessageSquare className="h-6 w-6 group-hover:hidden" />
        <Headset className="hidden h-6 w-6 group-hover:block" />
      </button>
      <SupportModal open={open} onOpenChange={setOpen} bottomNavVisible={bottomNavVisible} />
    </>,
    document.body,
  );
}
