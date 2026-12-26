'use client';

import { useEffect, useRef } from 'react';

type WakeLockSentinelLike = {
  release?: () => Promise<void>;
};

type NavigatorWithWakeLock = Navigator & {
  wakeLock?: {
    request: (type: 'screen') => Promise<WakeLockSentinelLike>;
  };
};

export function useWakeLock(active: boolean): void {
  const sentinelRef = useRef<WakeLockSentinelLike | null>(null);

  useEffect(() => {
    if (typeof navigator === 'undefined' || !('wakeLock' in navigator)) {
      return;
    }

    const wakeLockApi = (navigator as NavigatorWithWakeLock).wakeLock;
    if (!wakeLockApi) return;

    let cancelled = false;

    const releaseSentinel = async () => {
      const current = sentinelRef.current;
      sentinelRef.current = null;
      if (current?.release) {
        try {
          await current.release();
        } catch {
          // Ignore release errors
        }
      }
    };

    const requestLock = async () => {
      if (cancelled || document.visibilityState !== 'visible') return;
      if (sentinelRef.current) return;
      try {
        const sentinel = await wakeLockApi.request('screen');
        if (cancelled) {
          await sentinel?.release?.().catch(() => {});
          return;
        }
        sentinelRef.current = sentinel;
      } catch {
        // Unsupported or denied
      }
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        if (active && !sentinelRef.current) {
          void requestLock();
        }
      } else {
        void releaseSentinel();
      }
    };

    if (active) {
      void requestLock();
      document.addEventListener('visibilitychange', handleVisibilityChange);
    } else {
      void releaseSentinel();
    }

    return () => {
      cancelled = true;
      document.removeEventListener('visibilitychange', handleVisibilityChange);
      void releaseSentinel();
    };
  }, [active]);
}
