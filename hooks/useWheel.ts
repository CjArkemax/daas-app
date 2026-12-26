'use client';

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';

/**
 * 3C Consumer Notes:
 * - Container CSS: `overflow-y: auto; scroll-snap-type: y mandatory; overscroll-behavior: contain; scrollbar hidden; touch-action: pan-y;`
 * - Rows: absolute positioned at `padPx + i * itemHeight`, `scroll-snap-align: center`,
 *   `scroll-snap-stop: normal` (approved deviation from `always` so 480-row flings remain usable).
 * - Test checklist: if blank gaps appear during fast flings, bump overscan from 6 to 8-10 or render all 480 rows.
 */

export type UseWheelOptions = {
  count: number; // 480 (rows: 1..count)
  value: number; // controlled, 1-based (minutes)
  onChange: (value: number) => void; // commit on settle
  onPreview?: (value: number) => void; // live during scroll (rAF)
  itemHeight?: number; // default 48
  visibleRows?: number; // odd, default 5
  disabled?: boolean;
};

export type UseWheelResult = {
  containerRef: React.RefObject<HTMLDivElement | null>;
  onScroll: () => void; // attach to container
  scrollToValue: (value: number, opts?: { smooth?: boolean }) => void;
  getNearestValue: () => number; // from current scrollTop
  range: { start: number; end: number }; // indices to render (with overscan)
  padPx: number; // = ((visibleRows - 1) / 2) * itemHeight
};

const OVERSCAN = 6;
const SETTLE_DEBOUNCE_MS = 80;

function clampIndex(index: number, count: number): number {
  if (count <= 0) return 0;
  return Math.min(count - 1, Math.max(0, index));
}

function computeRange(nearestIndex: number, count: number): { start: number; end: number } {
  if (count <= 0) return { start: 0, end: 0 };
  return {
    start: Math.max(0, nearestIndex - OVERSCAN),
    end: Math.min(count - 1, nearestIndex + OVERSCAN),
  };
}

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function useWheel({
  count,
  value,
  onChange,
  onPreview,
  itemHeight = 48,
  visibleRows = 5,
  disabled = false,
}: UseWheelOptions): UseWheelResult {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const safeCount = Math.max(0, Math.floor(count));
  const safeItemHeight = itemHeight > 0 ? itemHeight : 48;
  const safeVisibleRows = visibleRows % 2 === 1 && visibleRows >= 1 ? visibleRows : 5;
  const padPx = ((safeVisibleRows - 1) / 2) * safeItemHeight;

  const initialIndex = clampIndex(Math.round(value) - 1, safeCount);
  const [range, setRange] = useState<{ start: number; end: number }>(() =>
    computeRange(initialIndex, safeCount)
  );

  // Latest callbacks & values in refs so scroll/settle handlers stay stable
  const onChangeRef = useRef(onChange);
  const onPreviewRef = useRef(onPreview);
  onChangeRef.current = onChange;
  onPreviewRef.current = onPreview;

  const countRef = useRef(safeCount);
  const itemHeightRef = useRef(safeItemHeight);
  const disabledRef = useRef(disabled);
  countRef.current = safeCount;
  itemHeightRef.current = safeItemHeight;
  disabledRef.current = disabled;

  const rafIdRef = useRef<number | null>(null);
  const settleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastPreviewValueRef = useRef<number>(initialIndex + 1);
  const lastCommittedValueRef = useRef<number>(initialIndex + 1);
  const pendingTargetValueRef = useRef<number | null>(null);
  const hasMountedRef = useRef(false);

  const readNearestIndexFromEl = useCallback((el: HTMLDivElement): number => {
    const currentCount = countRef.current;
    if (currentCount <= 0) return 0;
    const rawIndex = Math.round(el.scrollTop / itemHeightRef.current);
    return clampIndex(rawIndex, currentCount);
  }, []);

  const getNearestValue = useCallback((): number => {
    const el = containerRef.current;
    if (!el) {
      return clampIndex(Math.round(value) - 1, Math.max(1, countRef.current)) + 1;
    }
    return readNearestIndexFromEl(el) + 1;
  }, [readNearestIndexFromEl, value]);

  const clearSettleTimer = useCallback(() => {
    if (settleTimerRef.current !== null) {
      clearTimeout(settleTimerRef.current);
      settleTimerRef.current = null;
    }
  }, []);

  const commitIfSettled = useCallback(() => {
    clearSettleTimer();
    if (disabledRef.current) return;

    const el = containerRef.current;
    if (!el || countRef.current <= 0) return;

    const settledValue = readNearestIndexFromEl(el) + 1;
    const pendingTarget = pendingTargetValueRef.current;

    if (pendingTarget !== null) {
      if (settledValue === pendingTarget) {
        pendingTargetValueRef.current = null;
        lastCommittedValueRef.current = settledValue;
        return;
      }
      // User interrupted programmatic scroll with a different position
      pendingTargetValueRef.current = null;
    }

    if (settledValue !== lastCommittedValueRef.current) {
      lastCommittedValueRef.current = settledValue;
      onChangeRef.current(settledValue);
    }
  }, [clearSettleTimer, readNearestIndexFromEl]);

  const scheduleSettleCommit = useCallback(() => {
    clearSettleTimer();
    settleTimerRef.current = setTimeout(() => {
      commitIfSettled();
    }, SETTLE_DEBOUNCE_MS);
  }, [clearSettleTimer, commitIfSettled]);

  const scrollToValue = useCallback(
    (targetValue: number, opts?: { smooth?: boolean }) => {
      const el = containerRef.current;
      const currentCount = countRef.current;
      if (!el || currentCount <= 0) return;

      const clampedIndex = clampIndex(Math.round(targetValue) - 1, currentCount);
      const clampedValue = clampedIndex + 1;
      const top = clampedIndex * itemHeightRef.current;

      pendingTargetValueRef.current = clampedValue;
      lastPreviewValueRef.current = clampedValue;

      const nextRange = computeRange(clampedIndex, currentCount);
      setRange((prev) =>
        prev.start === nextRange.start && prev.end === nextRange.end ? prev : nextRange
      );

      const useSmooth = Boolean(opts?.smooth) && !prefersReducedMotion();
      el.scrollTo({
        top,
        behavior: useSmooth ? 'smooth' : 'auto',
      });

      if (!useSmooth) {
        lastCommittedValueRef.current = clampedValue;
        pendingTargetValueRef.current = null;
      }
    },
    []
  );

  const onScroll = useCallback(() => {
    if (disabledRef.current) return;

    scheduleSettleCommit();

    if (rafIdRef.current !== null) return;
    rafIdRef.current = requestAnimationFrame(() => {
      rafIdRef.current = null;
      const el = containerRef.current;
      const currentCount = countRef.current;
      if (!el || currentCount <= 0 || disabledRef.current) return;

      const nearestIndex = readNearestIndexFromEl(el);
      const nearestValue = nearestIndex + 1;

      const nextRange = computeRange(nearestIndex, currentCount);
      setRange((prev) =>
        prev.start === nextRange.start && prev.end === nextRange.end ? prev : nextRange
      );

      if (nearestValue !== lastPreviewValueRef.current) {
        lastPreviewValueRef.current = nearestValue;
        onPreviewRef.current?.(nearestValue);
      }
    });
  }, [readNearestIndexFromEl, scheduleSettleCommit]);

  // Mount positioning (instant, no animation)
  useLayoutEffect(() => {
    const el = containerRef.current;
    if (!el || safeCount <= 0) return;

    const index = clampIndex(Math.round(value) - 1, safeCount);
    el.scrollTop = index * safeItemHeight;
    lastPreviewValueRef.current = index + 1;
    lastCommittedValueRef.current = index + 1;
    pendingTargetValueRef.current = null;
    setRange(computeRange(index, safeCount));
    hasMountedRef.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Native scrollend listener on container when supported
  useEffect(() => {
    const el = containerRef.current;
    if (!el || !('onscrollend' in window || 'onscrollend' in el)) return;

    const handleScrollEnd = () => {
      if (disabledRef.current) return;
      commitIfSettled();
    };

    el.addEventListener('scrollend', handleScrollEnd, { passive: true });
    return () => {
      el.removeEventListener('scrollend', handleScrollEnd);
    };
  }, [commitIfSettled]);

  // External value sync
  useEffect(() => {
    if (!hasMountedRef.current || safeCount <= 0) return;

    const targetIndex = clampIndex(Math.round(value) - 1, safeCount);
    const targetValue = targetIndex + 1;
    const el = containerRef.current;

    if (el) {
      const currentScrollIndex = el.scrollTop / safeItemHeight;
      if (Math.abs(currentScrollIndex - targetIndex) <= 0.5) {
        lastCommittedValueRef.current = targetValue;
        return;
      }
    }

    if (targetValue === lastCommittedValueRef.current && pendingTargetValueRef.current === null) {
      return;
    }

    scrollToValue(targetValue, { smooth: true });
  }, [value, safeCount, safeItemHeight, scrollToValue]);

  // Cleanup rAF + debounce timer on unmount
  useEffect(() => {
    return () => {
      if (rafIdRef.current !== null) {
        cancelAnimationFrame(rafIdRef.current);
        rafIdRef.current = null;
      }
      clearSettleTimer();
    };
  }, [clearSettleTimer]);

  return {
    containerRef,
    onScroll,
    scrollToValue,
    getNearestValue,
    range,
    padPx,
  };
}
