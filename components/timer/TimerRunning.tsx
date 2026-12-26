'use client';

import { useEffect, useState } from 'react';
import { Maximize2, Minimize2, Pause, Play, Palette, Square } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { useAutoHideControls } from '@/hooks/useAutoHideControls';
import { useTimerStore } from '@/lib/timer/store';
import { getTheme, THEMES } from '@/lib/timer/themes';
import { ThemeBackground } from './ThemeBackground';

export type TimerRunningProps = {
  remainingSeconds: number;
  projectName: string;
  taskTitle: string;
  isPaused: boolean;
  onMinimize: () => void;
  onStop: () => void;
  onPause: () => void;
  onResume: () => void;
  onFullScreen: () => void;
};

function formatHms(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hours = Math.floor(safe / 3600);
  const minutes = Math.floor((safe % 3600) / 60);
  const seconds = safe % 60;
  return [hours, minutes, seconds]
    .map((part) => String(part).padStart(2, '0'))
    .join(':');
}

function DigitSpan({ char, reduced }: { char: string; reduced: boolean }) {
  return (
    <span
      className="inline-block"
      style={
        reduced
          ? undefined
          : { animation: 'digitRise 600ms cubic-bezier(0.2, 0.7, 0.2, 1)' }
      }
    >
      {char}
    </span>
  );
}

export default function TimerRunning({
  remainingSeconds,
  projectName,
  taskTitle,
  isPaused,
  onMinimize,
  onStop,
  onPause,
  onResume,
  onFullScreen,
}: TimerRunningProps) {
  const themeId = useTimerStore((s) => s.themeId);
  const setThemeId = useTimerStore((s) => s.setThemeId);

  const [reducedMotion, setReducedMotion] = useState(false);
  const { visible, show } = useAutoHideControls();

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

  const currentTheme = getTheme(themeId);
  const chars = formatHms(remainingSeconds).split('');

  function cycleTheme() {
    const idx = THEMES.findIndex((t) => t.id === themeId);
    const nextIdx = idx === -1 ? 0 : (idx + 1) % THEMES.length;
    setThemeId(THEMES[nextIdx].id);
  }

  const controlsClass = `transition-opacity duration-300 motion-reduce:transition-none ${
    visible ? 'opacity-100' : 'pointer-events-none opacity-0'
  }`;

  return (
    <div
      onPointerMove={show}
      onPointerDown={show}
      onTouchStart={show}
      className="fixed inset-0 z-50 overflow-hidden bg-black text-white"
    >
      <ThemeBackground themeId={themeId} paused={isPaused} />

      {/* Subtle radial + edge vignette so bright skies/water never wash out the timer */}
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-[1] bg-[radial-gradient(circle_at_center,rgba(0,0,0,0.52)_0%,rgba(0,0,0,0.22)_55%,rgba(0,0,0,0.65)_100%)]"
      />

      {/* Top bar: session label + Stop */}
      <div
        inert={!visible || undefined}
        className={`fixed inset-x-0 top-0 z-20 flex items-center justify-between px-5 py-4 sm:px-8 ${controlsClass}`}
      >
        <div className="flex items-center gap-2 rounded-full border border-white/10 bg-black/45 px-3.5 py-1.5 backdrop-blur-md">
          <span
            className={`h-2 w-2 rounded-full ${
              isPaused ? 'bg-amber-400' : 'bg-emerald-400 animate-pulse'
            }`}
          />
          <span className="text-[11px] font-medium uppercase tracking-widest text-white/80">
            {isPaused ? 'Paused' : 'Focus session'}
          </span>
        </div>

        <Button
          type="button"
          size="sm"
          variant="ghost"
          onClick={onStop}
          className="h-9 rounded-full border border-white/10 bg-black/45 px-3.5 text-white/80 backdrop-blur-md hover:bg-red-500/20 hover:text-red-200"
        >
          <Square className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
          Stop
        </Button>
      </div>

      {/* Center stage: project, task, timer, and primary row below */}
      <div className="relative z-10 flex h-full flex-col items-center justify-center px-6 text-center">
        <div className="flex max-w-[85vw] flex-col items-center gap-1.5">
          <p className="truncate font-mono text-xs uppercase tracking-[0.22em] text-white/65">
            {projectName}
          </p>
          <p className="truncate text-base font-medium text-white/90 sm:text-lg">
            {taskTitle}
          </p>
        </div>

        <div
          className={`mt-5 rounded-3xl  px-6 py-5  sm:px-10 sm:py-7 ${
            isPaused ? 'opacity-65' : 'opacity-100'
          }`}
        >
          <div className="font-mono text-[52px] font-light leading-none tracking-[0.06em] text-white tabular-nums drop-shadow-[0_4px_24px_rgba(0,0,0,0.65)] sm:text-[84px] md:text-[104px]">
            {chars.map((char, index) =>
              char === ':' ? (
                <span
                  key={`colon-${index}`}
                  className={`mx-0.5 inline-block text-white/55 sm:mx-1 ${
                    isPaused ? '' : 'animate-pulse'
                  }`}
                >
                  :
                </span>
              ) : (
                <DigitSpan
                  key={`${index}-${char}`}
                  char={char}
                  reduced={reducedMotion}
                />
              )
            )}
          </div>
        </div>

        {/* Action row directly below the timer: Pause/Resume, Full screen, Minimize */}
        <div
          inert={!visible || undefined}
          className={`mt-7 flex flex-wrap items-center justify-center gap-2.5 ${controlsClass}`}
        >
          {isPaused ? (
            <Button
              type="button"
              size="sm"
              onClick={onResume}
              className="h-10 rounded-full bg-white px-5 text-black hover:bg-white/90"
            >
              <Play className="mr-1.5 h-3.5 w-3.5 fill-current" aria-hidden="true" />
              Resume
            </Button>
          ) : (
            <Button
              type="button"
              size="sm"
              onClick={onPause}
              className="h-10 rounded-full border border-white/20 bg-white/15 px-5 text-white backdrop-blur-md hover:bg-white/25"
            >
              <Pause className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
              Pause
            </Button>
          )}

          <Button
            type="button"
            size="sm"
            onClick={onFullScreen}
            className="h-10 rounded-full border border-white/15 bg-black/55 px-4 text-white backdrop-blur-md hover:bg-black/75"
          >
            <Maximize2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Full screen
          </Button>

          <Button
            type="button"
            size="sm"
            variant="ghost"
            onClick={onMinimize}
            className="h-10 rounded-full border border-white/10 bg-black/45 px-4 text-white/85 backdrop-blur-md hover:bg-black/70 hover:text-white"
          >
            <Minimize2 className="mr-1.5 h-3.5 w-3.5" aria-hidden="true" />
            Minimize
          </Button>
        </div>
      </div>

      {/* Bottom-right theme switcher */}
      <div
        inert={!visible || undefined}
        className={`fixed bottom-5 right-5 z-20 flex items-center gap-1.5 sm:bottom-7 sm:right-7 ${controlsClass}`}
      >
        <Button
          type="button"
          size="sm"
          onClick={cycleTheme}
          aria-label={`Switch theme, current theme ${currentTheme.label}`}
          className="h-10 rounded-full border border-white/15 bg-black/55 px-4 text-white/90 backdrop-blur-md hover:bg-black/75 hover:text-white"
        >
          <Palette className="mr-2 h-3.5 w-3.5 text-white/75" aria-hidden="true" />
          <span className="text-xs text-white/60">Theme</span>
          <span className="ml-1.5 text-xs font-medium text-white">
            {currentTheme.label}
          </span>
        </Button>
      </div>
    </div>
  );
}
