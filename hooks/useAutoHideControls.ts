'use client';

import { useCallback, useEffect, useRef, useState } from 'react';

const DEFAULT_TIMEOUT_MS = 3000;

export function useAutoHideControls(options?: { timeoutMs?: number }): {
  visible: boolean;
  show: () => void;
} {
  const timeoutMs = options?.timeoutMs ?? DEFAULT_TIMEOUT_MS;
  const [visible, setVisible] = useState(true);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const clearTimer = useCallback(() => {
    if (timerRef.current !== null) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  }, []);

  const show = useCallback(() => {
    setVisible(true);
    clearTimer();
    timerRef.current = setTimeout(() => {
      timerRef.current = null;
      setVisible(false);
    }, timeoutMs);
  }, [clearTimer, timeoutMs]);

  useEffect(() => {
    show();
    return () => {
      clearTimer();
    };
  }, [show, clearTimer]);

  return { visible, show };
}
