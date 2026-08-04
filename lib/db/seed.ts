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
  MERCHANDISERS, PATTERN_STAFF, PATTERN_MANAGERS, SMV_STAFF, SMV_MANAGERS, SAMPLE_STAFF, SAMPLE_MANAGERS, SAMPLE_MANAGER_ROOMS, SAMPLE_ADMINS,
} from '../mock/people';
import { DB_KEYS, dbRead, dbWrite } from './index';

// Đổi version để buộc seed lại (reset toàn bộ dữ liệu ảo về mock ban đầu).
// v2: công nhân có 'zone' + 3 Sample Manager theo khu.
// v3: brand/sample room thành danh mục có màu + trạng thái (CRUD ở /settings/*), thêm Sample Admin.
// v4: request có requestCost + requestCurrency (cho chart Cost ở dashboard).
// v5: bỏ 9 record trùng (cùng styleNo, khác id) + MỌI request đều có cost/currency.
// v6: cost tách 3 hạng mục (printCost / fabricTrimCost / samplingCost), bỏ requestCost.
// v7: thêm fabricReceivedDate / trimReceivedDate (status 'Waiting Fabric/Trim' giờ do
//     Sample Manager xác nhận nhận hàng, không suy ra từ ETA). 4 record để chưa nhận đủ.
// v8: BỎ collection db:workProgress — Sewing Schedule (Gantt) nay suy ra từ chính request
//     (sampleAssignments + sampleManagerInput). Pool công nhân may mẫu đổi thành người thật,
//     PeoplePools.sampleManagerZones → sampleManagerRooms (tên phòng mẫu).
// v9: mockdata không còn ngày cứng — lib/mock/requests.ts dịch toàn bộ ngày theo hôm nay
//     (TODAY dùng đồng hồ thật), nên ETA vải luôn rơi trong cửa sổ nhắc 30 ngày.
// v10: 6 request "vải sắp về" — ETA rải từ ngày mai tới hết tháng (cho chuông 30 ngày).
export const SEED_VERSION = 'v10';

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
    sampleManagerRooms: SAMPLE_MANAGER_ROOMS,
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
  dbWrite(DB_KEYS.seeded, SEED_VERSION);
}
