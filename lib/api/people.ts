// lib/api/people — Person pools theo phòng ban (async).
import { PeoplePools } from '../domain/types';
import { DB_KEYS, dbRead } from '../db';
import { ensureSeeded, buildPeoplePools } from '../db/seed';
import { API_BASE_URL, USE_MOCK, delay } from './client';

export async function getPeoplePools(): Promise<PeoplePools> {
  await delay();
  if (!USE_MOCK) {
    const res = await fetch(`${API_BASE_URL}/people`);
    return res.json();
  }
  ensureSeeded();
  return dbRead<PeoplePools>(DB_KEYS.pools, buildPeoplePools());
}
