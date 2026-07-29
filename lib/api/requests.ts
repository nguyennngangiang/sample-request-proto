// lib/api/requests — CRUD Sample Request (async, giống gọi API thật).
import { SampleRequest } from '../domain/types';
import { DB_KEYS, REQUESTS_CHANGED, dbRead, dbWrite } from '../db';
import { ensureSeeded } from '../db/seed';
import { API_BASE_URL, USE_MOCK, delay } from './client';

export async function getRequests(): Promise<SampleRequest[]> {
  await delay();
  if (!USE_MOCK) {
    const res = await fetch(`${API_BASE_URL}/requests`);
    return res.json();
  }
  ensureSeeded();
  return dbRead<SampleRequest[]>(DB_KEYS.requests, []);
}

export async function getRequestById(id: string): Promise<SampleRequest | undefined> {
  await delay();
  if (!USE_MOCK) {
    const res = await fetch(`${API_BASE_URL}/requests/${id}`);
    return res.ok ? res.json() : undefined;
  }
  ensureSeeded();
  return dbRead<SampleRequest[]>(DB_KEYS.requests, []).find((r) => r.id === id);
}

export async function createRequest(payload: Omit<SampleRequest, 'id'>): Promise<string> {
  await delay();
  if (!USE_MOCK) {
    const res = await fetch(`${API_BASE_URL}/requests`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload),
    });
    const created = await res.json();
    return created.id as string;
  }
  ensureSeeded();
  const all = dbRead<SampleRequest[]>(DB_KEYS.requests, []);
  // Sinh id kế tiếp trong dải 6001+ (tránh trùng dù có xoá record trước đó).
  const seqs = all
    .map((r) => parseInt(r.id.replace('SR-2026-', ''), 10))
    .filter((n) => !Number.isNaN(n) && n >= 6001);
  const seq = seqs.length ? Math.max(...seqs) + 1 : 6001;
  const id = `SR-2026-${seq}`;
  dbWrite(DB_KEYS.requests, [{ ...payload, id } as SampleRequest, ...all], REQUESTS_CHANGED);
  return id;
}

/** Tạo mới nếu chưa có id, hoặc cập nhật (thay thế) record theo id. */
export async function updateRequest(req: SampleRequest): Promise<void> {
  await delay();
  if (!USE_MOCK) {
    await fetch(`${API_BASE_URL}/requests/${req.id}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(req),
    });
    return;
  }
  ensureSeeded();
  const all = dbRead<SampleRequest[]>(DB_KEYS.requests, []);
  const idx = all.findIndex((r) => r.id === req.id);
  if (idx >= 0) all[idx] = req;
  else all.unshift(req);
  dbWrite(DB_KEYS.requests, all, REQUESTS_CHANGED);
}

export async function deleteRequest(id: string): Promise<void> {
  await delay();
  if (!USE_MOCK) {
    await fetch(`${API_BASE_URL}/requests/${id}`, { method: 'DELETE' });
    return;
  }
  ensureSeeded();
  const all = dbRead<SampleRequest[]>(DB_KEYS.requests, []);
  dbWrite(DB_KEYS.requests, all.filter((r) => r.id !== id), REQUESTS_CHANGED);
}
