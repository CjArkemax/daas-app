'use client';

import type { MouseEvent, PointerEvent } from 'react';
import { useCallback, useEffect, useRef } from 'react';
import { ChevronDown, ChevronUp } from 'lucide-react';

/**
 * 3C Caller Contract:
 * ```ts
 * const next = clampMinutes(getNearestValue() + (direction === 'up' ? amount : -amount));
 * onChange(next);
 * scrollToValue(next, { smooth: true });
 * ```
 */

export type WheelArrowButtonProps = {
  direction: 'up' | 'down';
  disabled?: boolean;
  onStep: (amount: 1 | 5) => void;
  className?: string;
};

const HOLD_START_DELAY_MS = 400;
const MEDIUM_STAGE_OFFSET_MS = 1200;
const FAST_STAGE_OFFSET_MS = 2000;
const MEDIUM_INTERVAL_MS = 200; // ~5/sec
const FAST_INTERVAL_MS = 66; // ~15/sec

export function WheelArrowButton({
  direction,
  disabled = false,
  onStep,
  className = '',
}: WheelArrowButtonProps) {
  const onStepRef = useRef(onStep);
  onStepRef.current = onStep;

  const startTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const repeatTimerRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const stageTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const jumpTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const activePointerIdRef = useRef<number | null>(null);
  const isHoldingRef = useRef(false);

  const clearTimers = useCallback(() => {
    if (startTimerRef.current !== null) {
      clearTimeout(startTimerRef.current);
      startTimerRef.current = null;
    }
    if (repeatTimerRef.current !== null) {
      clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
    if (stageTimerRef.current !== null) {
      clearTimeout(stageTimerRef.current);
      stageTimerRef.current = null;
    }
    if (jumpTimerRef.current !== null) {
      clearTimeout(jumpTimerRef.current);
      jumpTimerRef.current = null;
    }
  }, []);

  const stopHold = useCallback(() => {
    clearTimers();
    activePointerIdRef.current = null;
    isHoldingRef.current = false;
  }, [clearTimers]);

  useEffect(() => {
    if (disabled) {
      stopHold();
    }
  }, [disabled, stopHold]);

  useEffect(() => {
    const handleWindowBlur = () => {
      stopHold();
    };

    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('blur', handleWindowBlur);
      stopHold();
    };
  }, [stopHold]);

  const startRepeatInterval = useCallback((intervalMs: number, amount: 1 | 5) => {
    if (repeatTimerRef.current !== null) {
      clearInterval(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
    repeatTimerRef.current = setInterval(() => {
      onStepRef.current(amount);
    }, intervalMs);
  }, []);

  const handlePointerDown = (e: PointerEvent<HTMLButtonElement>) => {
    if (disabled) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();
    stopHold();

    activePointerIdRef.current = e.pointerId;
    isHoldingRef.current = true;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unavailable in synthetic/embedded environments
    }

    const t0 = performance.now();
    onStepRef.current(1);

    const remainingToStart = Math.max(0, HOLD_START_DELAY_MS - (performance.now() - t0));
    startTimerRef.current = setTimeout(() => {
      if (!isHoldingRef.current) return;
      onStepRef.current(1);
      startRepeatInterval(MEDIUM_INTERVAL_MS, 1);

      const elapsedFromStart = performance.now() - t0;
      const remainingToMedium = Math.max(0, MEDIUM_STAGE_OFFSET_MS - elapsedFromStart);
      stageTimerRef.current = setTimeout(() => {
        if (!isHoldingRef.current) return;
        startRepeatInterval(FAST_INTERVAL_MS, 1);

        const elapsedFromJump = performance.now() - t0;
        const remainingToJump = Math.max(0, FAST_STAGE_OFFSET_MS - elapsedFromJump);
        jumpTimerRef.current = setTimeout(() => {
          if (!isHoldingRef.current) return;
          onStepRef.current(5);
          startRepeatInterval(FAST_INTERVAL_MS, 5);
        }, remainingToJump);
      }, remainingToMedium);
    }, remainingToStart);
  };

  const handlePointerEnd = (e: PointerEvent<HTMLButtonElement>) => {
    if (activePointerIdRef.current !== null && e.pointerId !== activePointerIdRef.current) {
      return;
    }
    stopHold();
  };

  const handleContextMenu = (e: MouseEvent<HTMLButtonElement>) => {
    e.preventDefault();
  };

  const handleClick = (e: MouseEvent<HTMLButtonElement>) => {
    if (disabled) return;
    // Keyboard activation (Enter/Space) produces detail === 0; pointer presses already stepped on pointerdown
    if (e.detail === 0) {
      onStepRef.current(1);
    }
  };

  const Icon = direction === 'up' ? ChevronUp : ChevronDown;
  const ariaLabel =
    direction === 'up' ? 'Increase minutes by 1' : 'Decrease minutes by 1';

  return (
    <button
      type="button"
      disabled={disabled}
      aria-label={ariaLabel}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onPointerLeave={handlePointerEnd}
      onContextMenu={handleContextMenu}
      onClick={handleClick}
      style={{ WebkitTouchCallout: 'none' }}
      className={`inline-flex h-11 w-11 items-center justify-center rounded-md bg-transparent text-muted-foreground transition-colors select-none touch-none hover:text-foreground active:text-foreground disabled:pointer-events-none disabled:opacity-40 ${className}`.trim()}
    >
      <Icon className="h-5 w-5" aria-hidden="true" />
    </button>
  );
}
