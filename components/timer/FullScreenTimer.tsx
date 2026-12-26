'use client';

import { useEffect, useState } from 'react';
import { Oswald } from 'next/font/google';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAutoHideControls } from '@/hooks/useAutoHideControls';
import { useWakeLock } from '@/hooks/useWakeLock';

const flipFont = Oswald({
  subsets: ['latin'],
  weight: ['700'],
  display: 'swap',
});

export type FullScreenTimerProps = {
  remainingSeconds: number;
  isPaused: boolean;
  onPause: () => void;
  onResume: () => void;
  onExit: () => void;
};

const OLED_OFFSETS = [
  { x: 0, y: 0 },
  { x: 2, y: 1 },
  { x: -1, y: 2 },
  { x: 1, y: -2 },
] as const;

function splitHms(totalSeconds: number): { hh: string; mm: string; ss: string } {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return {
    hh: String(hours).padStart(2, '0'),
    mm: String(minutes).padStart(2, '0'),
    ss: String(seconds).padStart(2, '0'),
  };
}

function DigitPair({ value, reduced }: { value: string; reduced: boolean }) {
  return (
    <>
      {value.split('').map((char, index) => (
        <span
          key={`${index}-${char}`}
          className="inline-block"
          style={
            reduced
              ? undefined
              : { animation: 'digitRise 600ms cubic-bezier(0.2, 0.7, 0.2, 1)' }
          }
        >
          {char}
        </span>
      ))}
    </>
  );
}

export function FullScreenTimer({
  remainingSeconds,
  isPaused,
  onPause,
  onResume,
  onExit,
}: FullScreenTimerProps) {
  useWakeLock(!isPaused);

  const { visible, show } = useAutoHideControls();
  const [reducedMotion, setReducedMotion] = useState(false);
  const [offsetIndex, setOffsetIndex] = useState(0);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
      return;
    }
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReducedMotion(mq.matches);
    update();
    mq.addEventListener('change', update);
    return () => mq.removeEventListener('change', update);
  }, []);

  useEffect(() => {
    const id = setInterval(() => {
      setOffsetIndex((prev) => (prev + 1) % OLED_OFFSETS.length);
    }, 60_000);
    return () => clearInterval(id);
  }, []);

  const { hh, mm, ss } = splitHms(remainingSeconds);
  const offset = OLED_OFFSETS[offsetIndex];
  const blocks = [
    { id: 'hrs', value: hh },
    { id: 'min', value: mm },
    { id: 'sec', value: ss },
  ];

  return (
    <div
      onPointerMove={show}
      onPointerDown={show}
      onTouchStart={show}
      className="fixed inset-0 z-50 flex select-none items-center justify-center overflow-hidden bg-black"
    >
      <div
        inert={!visible || undefined}
        className={`absolute right-4 top-4 z-10 flex items-center gap-2 transition-opacity duration-300 motion-reduce:transition-none ${
          visible ? 'opacity-100' : 'pointer-events-none opacity-0'
        }`}
      >
        {isPaused ? (
          <Button size="sm" onClick={onResume}>
            Resume
          </Button>
        ) : (
          <Button size="sm" variant="outline" onClick={onPause}>
            Pause
          </Button>
        )}
        <Button
          type="button"
          variant="ghost"
          size="icon"
          aria-label="Exit full screen"
          onClick={onExit}
          className="h-10 w-10 text-muted-foreground hover:text-foreground"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </Button>
      </div>

      <div className="flex items-center justify-center gap-1.5 px-2 sm:gap-3 md:gap-4 max-md:[@media(orientation:portrait)]:w-[65dvh] max-md:[@media(orientation:portrait)]:-rotate-90 max-md:[@media(orientation:portrait)]:gap-3 max-md:[@media(orientation:portrait)]:px-0">
        <div
          className="flex w-full max-w-full items-center justify-center gap-1.5 sm:gap-3 md:gap-4 max-md:[@media(orientation:portrait)]:gap-3"
          style={{ transform: `translate(${offset.x}px, ${offset.y}px)` }}
        >
          {blocks.map(({ id, value }) => (
            <div
              key={id}
              className="relative flex h-28 w-[30vw] max-w-[140px] min-w-0 items-center justify-center overflow-hidden rounded-[20px] bg-[#1e1e20] sm:h-48 sm:w-44 sm:max-w-none md:h-60 md:w-56 max-md:[@media(orientation:portrait)]:h-[62vw] max-md:[@media(orientation:portrait)]:w-[20dvh] max-md:[@media(orientation:portrait)]:max-h-none max-md:[@media(orientation:portrait)]:max-w-none max-md:[@media(orientation:portrait)]:rounded-[24px]"
              style={
                isPaused || reducedMotion
                  ? undefined
                  : { animation: 'blockBreath 9s ease-in-out infinite' }
              }
            >
              <div
                className={`${flipFont.className} flex items-center justify-center text-[clamp(56px,17vw,86px)] font-bold leading-none tracking-[-0.02em] text-[#c4c4c6] tabular-nums sm:text-[122px] md:text-[168px] max-md:[@media(orientation:portrait)]:text-[clamp(88px,28vw,148px)] ${
                  isPaused ? 'opacity-50' : 'opacity-100'
                }`}
              >
                <DigitPair value={value} reduced={reducedMotion} />
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
