const CLOSED_BOX_IMAGE = '/magic-box-closed.svg';
const OPEN_BOX_IMAGE = '/magic-box-open.svg';

interface Props {
  state: 'idle' | 'shaking' | 'opened';
  /** Index (0-2) of the box the user chose. */
  selected?: number | null;
  onSelect?: (index: number) => void;
  /** Prize text revealed above the opened box. */
  prize?: string | null;
  /** Optional custom closed-box image from the Magic Box event configuration. */
  imageUrl?: string | null;
  size?: number;
}

/**
 * Three mystery boxes. Unpicked boxes stay closed forever; the picked box shakes,
 * then flips to the open artwork and stays open (showing the prize money) until
 * the component is reset for the next event.
 */
export default function MagicBoxVisual({ state, selected = null, onSelect, prize, imageUrl, size = 110 }: Props) {
  const sparks = Array.from({ length: 14 });
  const boxes = [0, 1, 2];

  return (
    <div className="relative flex items-end justify-center gap-2 sm:gap-3 py-2">
      {boxes.map((i) => {
        const isPicked = selected === i;
        const isOpen = isPicked && state === 'opened';
        const clickable = !!onSelect && state === 'idle';
        return (
          <button
            key={i}
            type="button"
            disabled={!clickable}
            onClick={() => clickable && onSelect?.(i)}
            className="relative flex items-end justify-center bg-transparent border-0 p-0 disabled:cursor-default"
            style={{ width: size, height: size * 1.05 }}
            aria-label={`Magic box ${i + 1}`}
          >
            {/* Glow */}
            <div
              className="absolute bottom-2 rounded-full transition-all duration-500 pointer-events-none"
              style={{
                width: size * 0.95,
                height: size * 0.95,
                background: 'radial-gradient(circle, rgba(251,191,36,.5), rgba(251,191,36,0) 68%)',
                opacity: isOpen ? 1 : isPicked ? 0.5 : 0.22,
                transform: isOpen ? 'scale(1.2)' : 'scale(1)',
              }}
            />

            {isOpen && (
              <div
                className="absolute pointer-events-none"
                style={{
                  width: size,
                  height: size,
                  background:
                    'conic-gradient(from 0deg, rgba(255,255,255,.55) 0 6deg, transparent 6deg 30deg, rgba(255,255,255,.4) 30deg 34deg, transparent 34deg 60deg)',
                  maskImage: 'radial-gradient(circle, #000 20%, transparent 70%)',
                  WebkitMaskImage: 'radial-gradient(circle, #000 20%, transparent 70%)',
                  animation: 'boxRays 6s linear infinite',
                }}
              />
            )}

            {isOpen && prize && (
              <span
                className="absolute z-30 -top-1 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full bg-amber-400 px-2.5 py-1 text-[11px] font-black text-[hsl(235,60%,12%)] shadow-lg"
                style={{ animation: 'boxPop 500ms cubic-bezier(.2,1.5,.4,1) both' }}
              >
                {prize}
              </span>
            )}

            <img
              src={isOpen ? OPEN_BOX_IMAGE : imageUrl || CLOSED_BOX_IMAGE}
              alt={isOpen ? 'Opened magic box' : 'Closed magic box'}
              onError={event => {
                event.currentTarget.src = isOpen ? OPEN_BOX_IMAGE : CLOSED_BOX_IMAGE;
              }}
              className="relative z-10 drop-shadow-[0_14px_18px_rgba(0,0,0,.45)]"
              style={{
                width: size * 0.9,
                transformOrigin: 'bottom center',
                animation:
                  isPicked && state === 'shaking'
                    ? 'boxShake 420ms ease-in-out infinite'
                    : isOpen
                    ? 'boxPop 600ms cubic-bezier(.2,1.5,.4,1) both'
                    : state === 'idle'
                    ? `boxFloat 3.4s ease-in-out ${i * 0.35}s infinite`
                    : 'none',
                opacity: state !== 'idle' && !isPicked ? 0.55 : 1,
                transition: 'opacity .4s ease',
              }}
            />

            {isOpen &&
              sparks.map((_, s) => (
                <span
                  key={s}
                  className="absolute z-20 rounded-[1px] pointer-events-none"
                  style={{
                    width: 5,
                    height: 9,
                    left: '50%',
                    top: '40%',
                    background: ['#fbbf24', '#ef4444', '#3b82f6', '#22c55e', '#a855f7'][s % 5],
                    ['--cx' as any]: `${(s - sparks.length / 2) * 12}px`,
                    animation: `boxConfetti 900ms ${s * 30}ms ease-out both`,
                  } as React.CSSProperties}
                />
              ))}
          </button>
        );
      })}
    </div>
  );
}