// Dữ liệu ảo (seed) — nhân sự theo phòng ban (distinct pools).
// CHỈ lib/db/seed.ts và lib/api/* nên import file này.
import { WorkerZone } from '../domain/workProgress';

export const MERCHANDISERS = ['Anna Pham', 'Bao Tran', 'Chi Do'];
export const PATTERN_STAFF = ['Hung Vu', 'Mai Le', 'Son Pham'];
export const PATTERN_MANAGERS = ['Dung Pattern'];
export const SMV_STAFF = ['Linh Ngo', 'Tu Bui', 'Ha Vuong'];
export const SMV_MANAGERS = ['Khoa SMV'];
export const SAMPLE_STAFF = ['Minh Tran', 'Lan Pham', 'Huy Nguyen'];

// Quản trị danh mục (brand, sample room) — không tham gia luồng request.
export const SAMPLE_ADMINS = ['Tuan Admin', 'Nga Admin'];

// 3 Sample Manager, mỗi người phụ trách 1 khu (One / Hà Nam / Linh Đàm).
export const SAMPLE_MANAGERS = ['Quang (One)', 'Duc (Hà Nam)', 'Minh (Linh Đàm)'];
export const SAMPLE_MANAGER_ZONES: Record<string, WorkerZone> = {
  'Quang (One)': 'one',
  'Duc (Hà Nam)': 'ha-nam',
  'Minh (Linh Đàm)': 'linh-dam',
};
