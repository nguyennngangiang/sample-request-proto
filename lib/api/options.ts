// lib/api/options — Danh sách dropdown của form (async).
import { FormOptions } from '../domain/types';
import { DB_KEYS, dbRead, dbWrite, OPTIONS_CHANGED } from '../db';
import { ensureSeeded, buildFormOptions } from '../db/seed';
import { API_BASE_URL, USE_MOCK, delay } from './client';

// `brands` / `sampleRooms` là trường dẫn xuất: luôn tính lại từ brandList/roomList
// (chỉ mục active) để form không bao giờ thấy danh mục đã tắt.
function withDerived(opts: FormOptions): FormOptions {
  return {
    ...opts,
    brands: (opts.brandList ?? []).filter((b) => b.active).map((b) => b.name),
    sampleRooms: (opts.roomList ?? []).filter((r) => r.active).map((r) => r.name),
  };
}

export async function getFormOptions(): Promise<FormOptions> {
  await delay();
  if (!USE_MOCK) {
    const res = await fetch(`${API_BASE_URL}/form-options`);
    return withDerived(await res.json());
  }
  ensureSeeded();
  return withDerived(dbRead<FormOptions>(DB_KEYS.options, buildFormOptions()));
}

/** Cập nhật một phần danh mục (ví dụ `{ brandList }`) rồi phát event cho UI refetch. */
export async function saveFormOptions(patch: Partial<FormOptions>): Promise<void> {
  await delay();
  if (!USE_MOCK) {
    await fetch(`${API_BASE_URL}/form-options`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(patch),
    });
    return;
  }
  ensureSeeded();
  const current = dbRead<FormOptions>(DB_KEYS.options, buildFormOptions());
  dbWrite(DB_KEYS.options, withDerived({ ...current, ...patch }), OPTIONS_CHANGED);
}
