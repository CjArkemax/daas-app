'use client';

import type { KeyboardEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { useWheel } from '@/hooks/useWheel';
import { MAX_SESSION_MINUTES } from '@/lib/timer/constants';
import { clampMinutes, minutesToLabel } from '@/lib/timer/duration';
import { WheelArrowButton } from './WheelArrowButton';

export type DurationWheelProps = {
  value: number; // committed minutes 1..480
  onChange: (v: number) => void; // settled commit
  onLiveChange?: (v: number) => void; // live nearest during scroll (rAF)
  disabled?: boolean;
  itemHeight?: number; // default 48
};

function getVisibleRows(): number {
  if (typeof window === 'undefined') return 5;
  const h = window.innerHeight;
  const isLandscape =
    typeof window.matchMedia === 'function' &&
    window.matchMedia('(orientation: landscape)').matches;
  if (isLandscape && h < 500) return 3;
  if (h >= 700) return 7;
  return 5;
}

function useResponsiveVisibleRows(): number {
  const [rows, setRows] = useState<number>(5);

  useEffect(() => {
    const update = () => setRows(getVisibleRows());
    update();
    window.addEventListener('resize', update);
    window.addEventListener('orientationchange', update);
    return () => {
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return rows;
}

function spoken(minutes: number): string {
  const safe = Math.max(0, Math.floor(minutes));
  const hours = Math.floor(safe / 60);
  const mins = safe % 60;
  const parts: string[] = [];

  if (hours > 0) {
    parts.push(`${hours} ${hours === 1 ? 'hour' : 'hours'}`);
  }
  if (mins > 0) {
    parts.push(`${mins} ${mins === 1 ? 'minute' : 'minutes'}`);
  }
  return parts.length > 0 ? parts.join(' ') : '0 minutes';
}

function getRowVisual(dist: number): {
  className: string;
  fontSize?: string;
} {
  if (dist === 0) {
    return {
      className: 'leading-none text-foreground opacity-100',
      fontSize: 'clamp(46px, 7vw, 64px)',
    };
  }
  if (dist === 1) {
    return { className: 'text-[28px] leading-none text-foreground opacity-40' };
  }
  if (dist === 2) {
    return { className: 'text-[20px] leading-none text-foreground opacity-15' };
  }
  return {
    className: 'text-[20px] leading-none text-foreground opacity-0 pointer-events-none',
  };
}

export function DurationWheel({
  value,
  onChange,
  onLiveChange,
  disabled = false,
  itemHeight = 48,
}: DurationWheelProps) {
  const visibleRows = useResponsiveVisibleRows();
  const [liveValue, setLiveValue] = useState<number>(value);

  const lastScrollAtRef = useRef<number>(0);
  const lastVibrateAtRef = useRef<number>(0);

  const onLiveChangeRef = useRef(onLiveChange);
  onLiveChangeRef.current = onLiveChange;

  const onChangeRef = useRef(onChange);
  onChangeRef.current = onChange;

  const maybeVibrate = useCallback(() => {
    if (typeof navigator === 'undefined' || typeof navigator.vibrate !== 'function') return;
    const now = Date.now();
    if (now - lastVibrateAtRef.current < 30) return;
    lastVibrateAtRef.current = now;
    try {
      navigator.vibrate(5);
    } catch {
      // Ignore unsupported environments
    }
  }, []);

  const handlePreview = useCallback((v: number) => {
    setLiveValue(v);
    onLiveChangeRef.current?.(v);
  }, []);

  const handleSettledChange = useCallback(
    (v: number) => {
      maybeVibrate();
      onChangeRef.current(v);
    },
    [maybeVibrate]
  );

  const {
    containerRef,
    onScroll,
    scrollToValue,
    getNearestValue,
    range,
    padPx,
  } = useWheel({
    count: MAX_SESSION_MINUTES,
    value,
    onChange: handleSettledChange,
    onPreview: handlePreview,
    itemHeight,
    visibleRows,
    disabled,
  });

  useEffect(() => {
    setLiveValue(value);
    onLiveChangeRef.current?.(value);
  }, [value]);

  const commit = useCallback(
    (v: number) => {
      const clamped = clampMinutes(v);
      setLiveValue(clamped);
      onLiveChangeRef.current?.(clamped);
      onChangeRef.current(clamped);
      scrollToValue(clamped, { smooth: false });
    },
    [scrollToValue]
  );

  const makeStepper = useCallback(
    (direction: 'up' | 'down') => (amount: 1 | 5) => {
      if (disabled) return;
      const base = getNearestValue();
      const delta = direction === 'up' ? amount : -amount;
      commit(base + delta);
    },
    [commit, disabled, getNearestValue]
  );

  const handleStepUp = makeStepper('up');
  const handleStepDown = makeStepper('down');

  const handleScrollWrapper = useCallback(() => {
    lastScrollAtRef.current = Date.now();
    onScroll();
  }, [onScroll]);

  const handleRowClick = useCallback(
    (rowValue: number) => {
      if (disabled) return;
      if (Date.now() - lastScrollAtRef.current < 150) return;
      commit(rowValue);
    },
    [commit, disabled]
  );

  const handleKeyDown = useCallback(
    (e: KeyboardEvent<HTMLDivElement>) => {
      if (disabled) return;
      const current = getNearestValue();

      switch (e.key) {
        case 'ArrowUp':
          e.preventDefault();
          commit(current + 1);
          break;
        case 'ArrowDown':
          e.preventDefault();
          commit(current - 1);
          break;
        case 'PageUp':
          e.preventDefault();
          commit(current + 10);
          break;
        case 'PageDown':
          e.preventDefault();
          commit(current - 10);
          break;
        case 'Home':
          e.preventDefault();
          commit(1);
          break;
        case 'End':
          e.preventDefault();
          commit(MAX_SESSION_MINUTES);
          break;
        default:
          break;
      }
    },
    [commit, disabled, getNearestValue]
  );

  const containerHeight = visibleRows * itemHeight;
  const spacerHeight = padPx * 2 + MAX_SESSION_MINUTES * itemHeight;

  const rowIndices: number[] = [];
  for (let i = range.start; i <= range.end; i += 1) {
    rowIndices.push(i);
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <span role="status" aria-live="polite" className="sr-only">
        {spoken(value)}
      </span>

      <WheelArrowButton
        direction="up"
        disabled={disabled || value <= 1}
        onStep={handleStepDown}
      />

      <div className="relative w-56 px-2">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 z-10 h-px bg-white/[0.14]"
          style={{ top: padPx }}
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute left-0 right-0 z-10 h-px bg-white/[0.14]"
          style={{ top: padPx + itemHeight }}
        />

        <div
          ref={containerRef}
          onScroll={handleScrollWrapper}
          onKeyDown={handleKeyDown}
          tabIndex={0}
          role="spinbutton"
          aria-label="Duration"
          aria-valuemin={1}
          aria-valuemax={MAX_SESSION_MINUTES}
          aria-valuenow={value}
          aria-valuetext={spoken(value)}
          aria-disabled={disabled}
          className="relative w-full rounded-md outline-none focus-visible:ring-1 focus-visible:ring-ring [scrollbar-width:none] [&::-webkit-scrollbar]:hidden motion-reduce:transition-none"
          style={{
            height: containerHeight,
            overflowY: 'auto',
            scrollSnapType: 'y mandatory',
            overscrollBehavior: 'contain',
            touchAction: 'pan-y',
            WebkitMaskImage:
              'linear-gradient(to bottom, transparent 0%, black 30%, black 70%, transparent 100%)',
            maskImage:
              'linear-gradient(to bottom, transparent 0%, black 30%, black 70%, transparent 100%)',
          }}
        >
          <div style={{ height: spacerHeight, position: 'relative' }}>
            {rowIndices.map((i) => {
              const rowValue = i + 1;
              const dist = Math.abs(rowValue - liveValue);
              const visual = getRowVisual(dist);

              return (
                <div
                  key={i}
                  aria-hidden="true"
                  onClick={() => handleRowClick(rowValue)}
                  className={`absolute left-0 right-0 flex cursor-pointer select-none items-center justify-center whitespace-nowrap font-mono font-medium tabular-nums motion-reduce:transition-none ${visual.className}`}
                  style={{
                    top: padPx + i * itemHeight,
                    height: itemHeight,
                    scrollSnapAlign: 'center',
                    scrollSnapStop: 'normal',
                    ...(visual.fontSize ? { fontSize: visual.fontSize } : {}),
                  }}
                >
                  {minutesToLabel(rowValue)}
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <WheelArrowButton
        direction="down"
        disabled={disabled || value >= MAX_SESSION_MINUTES}
        onStep={handleStepUp}
      />
    </div>
  );
}

