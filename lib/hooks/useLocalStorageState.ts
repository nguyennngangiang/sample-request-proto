'use client';

import { useEffect, useRef, useState } from 'react';

/**
 * State backed by localStorage. Reads once on mount (after hydration, to avoid
 * SSR mismatch) and writes on every change.
 */
export function useLocalStorageState<T>(key: string, initial: T) {
  const [state, setState] = useState<T>(initial);
  const loaded = useRef(false);

  useEffect(() => {
    loaded.current = false;
    try {
      const raw = window.localStorage.getItem(key);
      if (raw !== null) setState(JSON.parse(raw) as T);
      else setState(initial);
    } catch {
      // ignore corrupt / unavailable storage
    }
    loaded.current = true;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

  useEffect(() => {
    if (!loaded.current) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(state));
    } catch {
      // ignore quota / unavailable storage
    }
  }, [key, state]);

  return [state, setState] as const;
}

/** Read the current session role synchronously (client only). Returns null on server. */
export function readSessionRaw(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem('sr:session');
  } catch {
    return null;
  }
}
