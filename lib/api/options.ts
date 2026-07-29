// lib/api/options — Danh sách dropdown của form (async).
import { FormOptions } from '../domain/types';
import { DB_KEYS, dbRead } from '../db';
import { ensureSeeded, buildFormOptions } from '../db/seed';
import { API_BASE_URL, USE_MOCK, delay } from './client';

export async function getFormOptions(): Promise<FormOptions> {
  await delay();
  if (!USE_MOCK) {
    const res = await fetch(`${API_BASE_URL}/form-options`);
    return res.json();
  }
  ensureSeeded();
  return dbRead<FormOptions>(DB_KEYS.options, buildFormOptions());
}
