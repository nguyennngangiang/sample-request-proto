/**
 * lib/db — Tầng "database ảo" nằm trong localStorage.
 *
 * Đây là nơi duy nhất chạm trực tiếp vào localStorage. Toàn bộ dữ liệu ảo (requests,
 * option lists, person pools, work progress) được SEED vào đây một lần (xem ./seed) rồi CRUD
 * trực tiếp, mô phỏng một database thật. Lớp lib/api gọi các hàm ở đây (mock) hoặc gọi API thật.
 *
 * Mỗi "collection" = một khoá localStorage chứa JSON.
 */

export const DB_KEYS = {
  seeded: 'db:seeded',          // string phiên bản đã seed
  requests: 'db:requests',      // SampleRequest[]
  options: 'db:options',        // FormOptions (các danh sách dropdown)
  pools: 'db:pools',            // PeoplePools (người theo phòng ban)
  workProgress: 'db:workProgress', // WorkProgressData
} as const;

// Event phát ra khi một collection thay đổi — giữ tên cũ để các hook hiện có vẫn reactive.
export const REQUESTS_CHANGED = 'sr:requests-changed';
export const WORKPROGRESS_CHANGED = 'wp-changed';
export const OPTIONS_CHANGED = 'sr:options-changed';

/** Đọc một collection từ localStorage (SSR-safe). Trả `fallback` nếu chưa có / lỗi. */
export function dbRead<T>(key: string, fallback: T): T {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = window.localStorage.getItem(key);
    return raw ? (JSON.parse(raw) as T) : fallback;
  } catch {
    return fallback;
  }
}

/** Ghi một collection xuống localStorage và (tuỳ chọn) phát event để UI cập nhật. */
export function dbWrite<T>(key: string, value: T, event?: string): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(key, JSON.stringify(value));
    if (event) window.dispatchEvent(new Event(event));
  } catch {
    // ignore (ví dụ hết quota) — prototype nên bỏ qua.
  }
}

/** Có khoá này trong localStorage chưa? */
export function dbHas(key: string): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.localStorage.getItem(key) !== null;
  } catch {
    return false;
  }
}
