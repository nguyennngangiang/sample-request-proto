// Dữ liệu ảo (seed) — nhân sự theo phòng ban (distinct pools).
// CHỈ lib/db/seed.ts và lib/api/* nên import file này.

export const MERCHANDISERS = ['Mer A', 'Mer B', 'Mer C'];
export const PATTERN_STAFF = ['Pattern Staff A', 'Pattern Staff B', 'Pattern Staff C'];
export const PATTERN_MANAGERS = ['Pattern Manager'];
export const SMV_STAFF = ['SMV Staff A', 'SMV Staff B', 'SMV Staff C'];
export const SMV_MANAGERS = ['SMV Manager'];

// Công nhân may mẫu — pool để Sample Manager giao việc (KHÔNG dùng để đăng nhập).
// Đây cũng là các hàng trên Sewing Schedule. Chỉ phòng mẫu NỘI BỘ mới có người của mình:
//   A–D: YIC ONE · E–G: YIC HA NAM · H–I: YIC QUY NINH · J–L: LINH DAM
// (hàng gia công ở subcon do bên đó tự tổ chức nên không lên timeline)
export const SAMPLE_STAFF = [
  'Sample Staff A', 'Sample Staff B', 'Sample Staff C', 'Sample Staff D',
  'Sample Staff E', 'Sample Staff F', 'Sample Staff G', 'Sample Staff H',
  'Sample Staff I', 'Sample Staff J', 'Sample Staff K', 'Sample Staff L',
];

// Quản trị danh mục (brand, sample room) — không tham gia luồng request.
export const SAMPLE_ADMINS = ['Tuan Admin'];

// Sample Manager, mỗi người phụ trách 1 phòng mẫu (chỉ sửa được lịch may của phòng đó).
export const SAMPLE_MANAGERS = ['Cuc (One)'];
export const SAMPLE_MANAGER_ROOMS: Record<string, string> = {
  'Cuc (One)': 'YIC ONE',
};
