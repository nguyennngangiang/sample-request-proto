'use client';

import { useEffect, useState } from 'react';
import { WorkProgressData } from './types';
import { getSampleWorkProgress } from './sampleData';

// localStorage-backed store cho Work Progress Timeline (fake-data backend).
const KEY = 'wp:data:v1';
const CHANGED_EVENT = 'wp-changed';

function isValid(d: unknown): d is WorkProgressData {
  return !!d && Array.isArray((d as WorkProgressData).workers) && Array.isArray((d as WorkProgressData).tasks);
}

export function loadWorkProgress(): WorkProgressData {
  if (typeof window === 'undefined') return getSampleWorkProgress();
  try {
    const raw = window.localStorage.getItem(KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (isValid(parsed)) return parsed;
    }
  } catch {
    // ignore & re-seed
  }
  const seed = getSampleWorkProgress();
  saveWorkProgress(seed);
  return seed;
}

export function saveWorkProgress(data: WorkProgressData) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(data));
    window.dispatchEvent(new Event(CHANGED_EVENT));
  } catch {
    // ignore
  }
}

export function resetWorkProgress(): WorkProgressData {
  const seed = getSampleWorkProgress();
  saveWorkProgress(seed);
  return seed;
}

/** Reactive store: trả [data, commit]. */
export function useWorkProgress(): [WorkProgressData | null, (next: WorkProgressData) => void] {
  const [data, setData] = useState<WorkProgressData | null>(null);

  useEffect(() => {
    const refresh = () => setData(loadWorkProgress());
    refresh();
    window.addEventListener(CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  const commit = (next: WorkProgressData) => {
    setData(next);
    saveWorkProgress(next);
  };

  return [data, commit];
}
