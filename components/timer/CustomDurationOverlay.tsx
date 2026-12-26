'use client';

import type { KeyboardEvent as ReactKeyboardEvent } from 'react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { clampMinutes, formatPreview, getEndClock, minutesToLabel } from '@/lib/timer/duration';
import { useSetupStore } from '@/lib/timer/setup-store';
import { useTimerStore } from '@/lib/timer/store';
import { DurationWheel } from './DurationWheel';

const MORPH_DURATION_MS = 250;

function prefersReducedMotion(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export function CustomDurationOverlay() {
  const setup = useSetupStore((s) => s.setup);
  const closeSetup = useSetupStore((s) => s.closeSetup);
  const status = useTimerStore((s) => s.status);

  const [liveMinutes, setLiveMinutes] = useState<number>(() =>
    clampMinutes(useTimerStore.getState().lastCustomMinutes)
  );
  const [isStarting, setIsStarting] = useState<boolean>(false);

  const dialogRef = useRef<HTMLDivElement | null>(null);
  const previouslyFocusedRef = useRef<HTMLElement | null>(null);
  const closedRef = useRef<boolean>(false);
  const pushedHistoryRef = useRef<boolean>(false);
  const morphTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const busy = status === 'running' || status === 'paused';

  const closeNow = useCallback(() => {
    if (closedRef.current) return;
    closedRef.current = true;
    closeSetup();
  }, [closeSetup]);

  const popHistoryIfNeeded = useCallback(() => {
    if (!pushedHistoryRef.current) return;
    pushedHistoryRef.current = false;
    if (typeof window !== 'undefined' && window.history.state?.daasCustomSetup) {
      window.history.back();
    }
  }, []);

  const handleClose = useCallback(() => {
    if (closedRef.current) return;
    closeNow();
    popHistoryIfNeeded();
  }, [closeNow, popHistoryIfNeeded]);

  const handleStart = useCallback(() => {
    if (busy || isStarting) return;

    const currentSetup = useSetupStore.getState().setup;
    if (!currentSetup) return;

    const minutes = clampMinutes(liveMinutes);

    const store = useTimerStore.getState();
    if (store.status === 'running' || store.status === 'paused') return;

    store.setLastCustomMinutes(minutes);
    store.start({
      projectId: currentSetup.projectId,
      taskId: currentSetup.taskId,
      projectName: currentSetup.projectName,
      taskTitle: currentSetup.taskTitle,
      plannedSeconds: minutes * 60,
      sessionType: 'focus',
    });

    if (prefersReducedMotion()) {
      closeNow();
      popHistoryIfNeeded();
      return;
    }

    setIsStarting(true);
    if (morphTimerRef.current !== null) {
      clearTimeout(morphTimerRef.current);
    }
    morphTimerRef.current = setTimeout(() => {
      morphTimerRef.current = null;
      closeNow();
      popHistoryIfNeeded();
    }, MORPH_DURATION_MS);
  }, [busy, closeNow, isStarting, liveMinutes, popHistoryIfNeeded]);

  const handleCloseRef = useRef(handleClose);
  const handleStartRef = useRef(handleStart);
  handleCloseRef.current = handleClose;
  handleStartRef.current = handleStart;

  const handleWheelValue = useCallback((v: number) => {
    setLiveMinutes(clampMinutes(v));
  }, []);

  // Lifecycle effects while overlay is mounted (runs once per open/close boundary)
  useEffect(() => {
    if (!setup) return;

    closedRef.current = false;
    setIsStarting(false);
    setLiveMinutes(clampMinutes(useTimerStore.getState().lastCustomMinutes));

    previouslyFocusedRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    try {
      window.history.pushState({ ...window.history.state, daasCustomSetup: true }, '');
      pushedHistoryRef.current = true;
    } catch {
      pushedHistoryRef.current = false;
    }

    const focusFrame = requestAnimationFrame(() => {
      const spinbutton = dialogRef.current?.querySelector<HTMLElement>('[role="spinbutton"]');
      spinbutton?.focus();
    });

    const handlePopState = () => {
      pushedHistoryRef.current = false;
      closeNow();
    };

    const handleDocumentKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (e.defaultPrevented) return;
        e.preventDefault();
        handleCloseRef.current();
        return;
      }

      if (e.key === 'Enter') {
        if (e.defaultPrevented) return;
        const target = e.target as HTMLElement | null;
        if (
          target &&
          (target.tagName === 'INPUT' ||
            target.tagName === 'TEXTAREA' ||
            target.tagName === 'BUTTON' ||
            target.tagName === 'A' ||
            target.closest('button, a, input, textarea'))
        ) {
          return;
        }
        e.preventDefault();
        handleStartRef.current();
      }
    };

    window.addEventListener('popstate', handlePopState);
    document.addEventListener('keydown', handleDocumentKeyDown);

    return () => {
      cancelAnimationFrame(focusFrame);
      window.removeEventListener('popstate', handlePopState);
      document.removeEventListener('keydown', handleDocumentKeyDown);
      document.body.style.overflow = prevOverflow;

      if (morphTimerRef.current !== null) {
        clearTimeout(morphTimerRef.current);
        morphTimerRef.current = null;
      }

      const prevEl = previouslyFocusedRef.current;
      previouslyFocusedRef.current = null;
      if (prevEl && prevEl.isConnected) {
        requestAnimationFrame(() => {
          prevEl.focus?.();
        });
      }
    };
  }, [setup, closeNow]);

  const handleTrapKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    if (e.key !== 'Tab') return;
    const container = dialogRef.current;
    if (!container) return;

    const candidates = Array.from(
      container.querySelectorAll<HTMLElement>(
        'button:not([disabled]), [href], input:not([disabled]), [tabindex]:not([tabindex="-1"])'
      )
    ).filter((el) => {
      if (el.offsetParent === null && getComputedStyle(el).position !== 'fixed') return false;
      const style = getComputedStyle(el);
      return style.visibility !== 'hidden' && style.display !== 'none';
    });

    if (candidates.length === 0) return;

    const first = candidates[0];
    const last = candidates[candidates.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (e.shiftKey) {
      if (!active || active === first || !container.contains(active)) {
        e.preventDefault();
        last.focus();
      }
    } else if (!active || active === last || !container.contains(active)) {
      e.preventDefault();
      first.focus();
    }
  };

  if (!setup) return null;

  return (
    <div
      ref={dialogRef}
      role="dialog"
      aria-modal="true"
      aria-label="Set custom timer"
      onKeyDown={handleTrapKeyDown}
      className="fixed inset-0 z-50 flex flex-col overflow-hidden bg-background"
    >
      <header className="relative px-6 pt-6">
        <button
          type="button"
          aria-label="Close"
          onClick={handleClose}
          className="absolute right-4 top-4 inline-flex h-11 w-11 items-center justify-center rounded-md text-muted-foreground transition-colors hover:text-foreground"
        >
          <X className="h-5 w-5" aria-hidden="true" />
        </button>

        <div className="mx-auto max-w-md pr-8 text-center">
          <p className="truncate font-mono text-[11px] tracking-widest text-muted-foreground uppercase">
            {setup.projectName}
          </p>
          <h2 className="mt-1 line-clamp-2 text-base font-medium text-foreground">
            {setup.taskTitle}
          </h2>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center gap-6 px-6">
        <DurationWheel
          value={liveMinutes}
          onChange={handleWheelValue}
          onLiveChange={handleWheelValue}
          disabled={isStarting}
        />

        <p
          className={`font-mono text-sm text-muted-foreground tabular-nums transition-all duration-250 ease-out motion-reduce:transition-none ${
            isStarting ? 'scale-110 opacity-0' : 'scale-100 opacity-100'
          }`}
        >
          {formatPreview(liveMinutes)} · ends {getEndClock(Date.now(), liveMinutes)}
        </p>

        {busy && (
          <p className="font-mono text-[11px] text-muted-foreground">
            Another session is running
          </p>
        )}
      </main>

      <footer className="px-6 pb-8">
        <div className="mx-auto max-w-md">
          <Button
            type="button"
            onClick={handleStart}
            disabled={busy || isStarting}
            className="h-13 w-full font-mono text-base disabled:opacity-40"
          >
            Start {minutesToLabel(liveMinutes)}
          </Button>
        </div>
      </footer>
    </div>
  );
}
