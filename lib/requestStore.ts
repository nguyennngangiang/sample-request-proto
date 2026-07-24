'use client';

import { useEffect, useState } from 'react';
import { SampleRequest } from './types';
import { SAMPLE_REQUESTS } from './data';

/**
 * A localStorage overlay on top of the mock SAMPLE_REQUESTS so that
 * create / update / delete actually persist (fake-data backend).
 *
 *   req:overrides  -> Record<id, Partial<SampleRequest>>  (edits to base or new)
 *   req:new        -> SampleRequest[]                      (created requests)
 *   req:deleted    -> string[]                             (deleted ids)
 */
const OVERRIDES_KEY = 'req:overrides';
const NEW_KEY = 'req:new';
const DELETED_KEY = 'req:deleted';
const CHANGED_EVENT = 'sr:requests-changed';

function read<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

function write(key: string, value: unknown) {
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    window.dispatchEvent(new Event(CHANGED_EVENT));
  } catch {
    // ignore
  }
}

export function getAllRequests(): SampleRequest[] {
  const overrides = read<Record<string, Partial<SampleRequest>>>(OVERRIDES_KEY, {});
  const created = read<SampleRequest[]>(NEW_KEY, []);
  const deleted = new Set(read<string[]>(DELETED_KEY, []));

  const merged = [...created, ...SAMPLE_REQUESTS]
    .filter((r) => !deleted.has(r.id))
    .map((r) => (overrides[r.id] ? { ...r, ...overrides[r.id] } : r));

  // De-dup by id (created taking precedence — already first).
  const seen = new Set<string>();
  return merged.filter((r) => (seen.has(r.id) ? false : (seen.add(r.id), true)));
}

export function getRequest(id: string): SampleRequest | undefined {
  return getAllRequests().find((r) => r.id === id);
}

const isBaseId = (id: string) => SAMPLE_REQUESTS.some((r) => r.id === id);

/** Persist an edit to an existing request (base or created). */
export function saveRequest(req: SampleRequest) {
  if (isBaseId(req.id)) {
    const overrides = read<Record<string, Partial<SampleRequest>>>(OVERRIDES_KEY, {});
    overrides[req.id] = { ...overrides[req.id], ...req };
    write(OVERRIDES_KEY, overrides);
  } else {
    const created = read<SampleRequest[]>(NEW_KEY, []);
    const idx = created.findIndex((r) => r.id === req.id);
    if (idx >= 0) created[idx] = req;
    else created.unshift(req);
    write(NEW_KEY, created);
  }
}

/** Create a brand-new request. Returns the new id. */
export function createRequest(req: Omit<SampleRequest, 'id'>): string {
  const created = read<SampleRequest[]>(NEW_KEY, []);
  const seq = 6000 + created.length + 1;
  const id = `SR-2026-${seq}`;
  created.unshift({ ...req, id } as SampleRequest);
  write(NEW_KEY, created);
  return id;
}

export function deleteRequest(id: string) {
  if (isBaseId(id)) {
    const deleted = read<string[]>(DELETED_KEY, []);
    if (!deleted.includes(id)) deleted.push(id);
    write(DELETED_KEY, deleted);
  } else {
    const created = read<SampleRequest[]>(NEW_KEY, []);
    write(NEW_KEY, created.filter((r) => r.id !== id));
  }
}

/** Reactive read of all requests (re-renders on any mutation in this tab). */
export function useAllRequests(): SampleRequest[] | null {
  const [reqs, setReqs] = useState<SampleRequest[] | null>(null);
  useEffect(() => {
    const refresh = () => setReqs(getAllRequests());
    refresh();
    window.addEventListener(CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(CHANGED_EVENT, refresh);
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
