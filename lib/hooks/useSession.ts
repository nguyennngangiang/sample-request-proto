'use client';

import { useEffect, useState } from 'react';
import { Session, STORAGE_KEY, parseSession } from '../domain/session';

/**
 * Reads the login session from localStorage (client only).
 * `loaded` is false until the first read completes (avoids SSR mismatch).
 */
export function useSession(): { session: Session | null; loaded: boolean } {
  const [session, setSession] = useState<Session | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    const read = () => {
      setSession(parseSession(window.localStorage.getItem(STORAGE_KEY)));
      setLoaded(true);
    };
    read();
    window.addEventListener('storage', read);
    return () => window.removeEventListener('storage', read);
  }, []);

  return { session, loaded };
}

export function logout() {
  try {
    window.localStorage.removeItem(STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function saveSession(session: Session) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(session));
  } catch {
    // ignore
  }
}
