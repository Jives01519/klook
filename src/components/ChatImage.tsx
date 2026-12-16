import { useState, useRef } from 'react';
import { Dialog, DialogContent } from '@/components/ui/dialog';
import { X } from 'lucide-react';

interface Props {
  src: string;
  alt?: string;
  className?: string;
}

export default function ChatImage({ src, alt, className }: Props) {
  const [open, setOpen] = useState(false);
  const lastTap = useRef(0);

  const handleTouchEnd = (e: React.TouchEvent) => {
    const now = Date.now();
    if (now - lastTap.current < 300) {
      e.preventDefault();
      setOpen(true);
    }
    lastTap.current = now;
  };

  return (
    <>
      <img
        src={src}
        alt={alt}
        className={className}
        onDoubleClick={() => setOpen(true)}
        onTouchEnd={handleTouchEnd}
        style={{ cursor: 'zoom-in' }}
      />
      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="max-w-[95vw] max-h-[95vh] p-0 bg-black/95 border-none flex items-center justify-center overflow-auto">
          <button
            onClick={() => setOpen(false)}
            className="absolute top-3 right-3 z-50 w-9 h-9 rounded-full bg-black/70 text-white flex items-center justify-center hover:bg-black"
            aria-label="Close"
          >
            <X className="h-5 w-5" />
          </button>
          <img src={src} alt={alt} className="max-w-full max-h-[95vh] object-contain" />
        </DialogContent>
      </Dialog>
    </>
  );
}
