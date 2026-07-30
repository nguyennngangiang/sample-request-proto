/**
 * lib/db/seed — Nạp dữ liệu khởi tạo (từ lib/mock) vào localStorage lần đầu.
 */
import { FormOptions, PeoplePools } from '../domain/types';
import { SAMPLE_REQUESTS } from '../mock/requests';
import {
  BRAND_LIST, ROOM_LIST, MAIN_CATEGORIES, CONSTRUCTION_TYPES, SIZES,
  SUB_CATEGORY_MAP, SAMPLE_TYPE_GROUPS, REQUEST_SCOPE_OPTIONS, PATTERN_OPTIONS, CODE_MAP,
} from '../mock/options';
import {
  MERCHANDISERS, PATTERN_STAFF, PATTERN_MANAGERS, SMV_STAFF, SMV_MANAGERS, SAMPLE_STAFF, SAMPLE_MANAGERS, SAMPLE_MANAGER_ZONES, SAMPLE_ADMINS,
} from '../mock/people';
import { getSampleWorkProgress } from '../mock/workProgress';
import { DB_KEYS, dbRead, dbWrite } from './index';

// Đổi version để buộc seed lại (reset toàn bộ dữ liệu ảo về mock ban đầu).
// v2: công nhân có 'zone' + 3 Sample Manager theo khu.
// v3: brand/sample room thành danh mục có màu + trạng thái (CRUD ở /settings/*), thêm Sample Admin.
// v4: request có requestCost + requestCurrency (cho chart Cost ở dashboard).
// v5: bỏ 9 record trùng (cùng styleNo, khác id) + MỌI request đều có cost/currency.
export const SEED_VERSION = 'v5';

export function buildFormOptions(): FormOptions {
  return {
    brandList: BRAND_LIST,
    roomList: ROOM_LIST,
    // Hai trường dẫn xuất — getFormOptions() tính lại từ brandList/roomList khi đọc.
    brands: BRAND_LIST.filter((b) => b.active).map((b) => b.name),
    sampleRooms: ROOM_LIST.filter((r) => r.active).map((r) => r.name),
    mainCategories: MAIN_CATEGORIES,
    constructionTypes: CONSTRUCTION_TYPES,
    sizes: SIZES,
    subCategoryMap: SUB_CATEGORY_MAP,
    sampleTypeGroups: SAMPLE_TYPE_GROUPS,
    requestScopeOptions: REQUEST_SCOPE_OPTIONS,
    patternOptions: PATTERN_OPTIONS,
    codeMap: CODE_MAP,
  };
}

export function buildPeoplePools(): PeoplePools {
  return {
    merchandisers: MERCHANDISERS,
    patternStaff: PATTERN_STAFF,
    patternManagers: PATTERN_MANAGERS,
    smvStaff: SMV_STAFF,
    smvManagers: SMV_MANAGERS,
    sampleStaff: SAMPLE_STAFF,
    sampleManagers: SAMPLE_MANAGERS,
    sampleAdmins: SAMPLE_ADMINS,
    sampleManagerZones: SAMPLE_MANAGER_ZONES,
  };
}

/**
 * Nạp dữ liệu khởi tạo vào localStorage nếu chưa seed (hoặc SEED_VERSION đổi).
 * - Chạy ở client, idempotent: sau lần đầu chỉ là no-op.
 * - Nếu người dùng đã CRUD (cùng version) thì KHÔNG ghi đè.
 */
export function ensureSeeded(): void {
  if (typeof window === 'undefined') return;
  if (dbRead<string | null>(DB_KEYS.seeded, null) === SEED_VERSION) return;
  dbWrite(DB_KEYS.requests, SAMPLE_REQUESTS);
  dbWrite(DB_KEYS.options, buildFormOptions());
  dbWrite(DB_KEYS.pools, buildPeoplePools());
  dbWrite(DB_KEYS.workProgress, getSampleWorkProgress());
  dbWrite(DB_KEYS.seeded, SEED_VERSION);
}
