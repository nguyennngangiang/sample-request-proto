'use client';

import { useEffect, useState } from 'react';
import { SampleRequest } from '../domain/types';
import { REQUESTS_CHANGED } from '../db';
import { getRequests } from '../api';

/**
 * Reactive read danh sách requests (re-render khi có mutation trong tab, hoặc cross-tab).
 * Dữ liệu lấy qua lib/api (async). Ghi (create/update/delete) gọi trực tiếp lib/api — event
 * `sr:requests-changed` sẽ khiến các hook này refetch.
 */
export function useAllRequests(): SampleRequest[] | null {
  const [reqs, setReqs] = useState<SampleRequest[] | null>(null);
  useEffect(() => {
    let active = true;
    const refresh = () => {
      getRequests().then((r) => { if (active) setReqs(r); });
    };
    refresh();
    window.addEventListener(REQUESTS_CHANGED, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      active = false;
      window.removeEventListener(REQUESTS_CHANGED, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return reqs;
}

export function useRequest(id: string): { request: SampleRequest | undefined; loaded: boolean } {
  const all = useAllRequests();
  if (all === null) return { request: undefined, loaded: false };
  return { request: all.find((r) => r.id === id), loaded: true };
}
