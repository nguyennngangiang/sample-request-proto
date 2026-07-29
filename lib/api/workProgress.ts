// lib/api/workProgress — Dữ liệu Gantt work progress (async).
import { WorkProgressData } from '../domain/workProgress';
import { DB_KEYS, WORKPROGRESS_CHANGED, dbRead, dbWrite } from '../db';
import { ensureSeeded } from '../db/seed';
import { getSampleWorkProgress } from '../mock/workProgress';
import { API_BASE_URL, USE_MOCK, delay } from './client';

export async function getWorkProgress(): Promise<WorkProgressData> {
  await delay();
  if (!USE_MOCK) {
    const res = await fetch(`${API_BASE_URL}/work-progress`);
    return res.json();
  }
  ensureSeeded();
  return dbRead<WorkProgressData>(DB_KEYS.workProgress, getSampleWorkProgress());
}

export async function saveWorkProgress(data: WorkProgressData): Promise<void> {
  await delay();
  if (!USE_MOCK) {
    await fetch(`${API_BASE_URL}/work-progress`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(data),
    });
    return;
  }
  dbWrite(DB_KEYS.workProgress, data, WORKPROGRESS_CHANGED);
}

export async function resetWorkProgress(): Promise<WorkProgressData> {
  const seed = getSampleWorkProgress();
  await saveWorkProgress(seed);
  return seed;
}
