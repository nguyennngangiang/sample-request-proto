'use client';

import { useEffect, useState } from 'react';
import { WorkProgressData } from '../domain/workProgress';
import { getSampleWorkProgress } from '../mock/workProgress';
import { DB_KEYS, WORKPROGRESS_CHANGED, dbRead, dbWrite } from '../db';

// Work Progress Timeline dùng chung "DB ảo" trong localStorage (khoá db:workProgress).
// Hook đồng bộ (đọc thẳng localStorage); lib/api cũng phục vụ cùng khoá này.
const KEY = DB_KEYS.workProgress;
const CHANGED_EVENT = WORKPROGRESS_CHANGED;

function isValid(d: unknown): d is WorkProgressData {
  return !!d && Array.isArray((d as WorkProgressData).workers) && Array.isArray((d as WorkProgressData).tasks);
}

export function loadWorkProgress(): WorkProgressData {
  if (typeof window === 'undefined') return getSampleWorkProgress();
  const parsed = dbRead<WorkProgressData | null>(KEY, null);
  if (isValid(parsed)) return parsed;
  const seed = getSampleWorkProgress();
  saveWorkProgress(seed);
  return seed;
}

export function saveWorkProgress(data: WorkProgressData) {
  dbWrite(KEY, data, CHANGED_EVENT);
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
