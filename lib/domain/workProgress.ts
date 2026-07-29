// Domain types + màu brand cho Work Progress Timeline (Gantt of sample-making workers).

// Khu/xưởng của công nhân. Mỗi Sample Manager phụ trách đúng 1 khu và chỉ thấy công nhân khu đó.
export type WorkerZone = 'one' | 'ha-nam' | 'linh-dam';

export const WORKER_ZONES: { key: WorkerZone; label: string }[] = [
  { key: 'one', label: 'One' },
  { key: 'ha-nam', label: 'Hà Nam' },
  { key: 'linh-dam', label: 'Linh Đàm' },
];

export const zoneLabel = (z: WorkerZone): string =>
  WORKER_ZONES.find((w) => w.key === z)?.label ?? z;

export interface Worker {
  id: string;
  name: string;
  zone: WorkerZone;
}

export interface WorkTask {
  id: string;
  workerId: string;
  brandKey: string;
  requestId: string; // styleNo of the linked request (for display)
  start: string; // local "YYYY-MM-DDTHH:mm"
  end: string; // local "YYYY-MM-DDTHH:mm"
}

export interface WorkProgressData {
  workers: Worker[];
  tasks: WorkTask[];
}

export type TimelineMode = 'hour' | 'day' | 'month';

export interface BrandColor {
  label: string;
  color: string;
  border: string;
}

// Màu mặc định khi SEED danh mục brand (lib/mock/options.ts dựng BRAND_LIST từ đây).
// Nguồn màu khi CHẠY là FormOptions.brandList — sửa được ở /settings/brands.
export const BRAND_COLORS: Record<string, BrandColor> = {
  VUORI: { label: 'VUORI', color: '#5b8a67', border: '#4d7657' },
  DESCENTE: { label: 'DESCENTE', color: '#2f6f9f', border: '#265a82' },
  COTOPAXI: { label: 'COTOPAXI', color: '#d98a2b', border: '#b87322' },
  FIGS: { label: 'FIGS', color: '#4f9d8a', border: '#3f8171' },
  'KOLON SPORT': { label: 'KOLON SPORT', color: '#8a5bb0', border: '#734a94' },
  'BLACK DIAMOND': { label: 'BLACK DIAMOND', color: '#3f4b5b', border: '#2f3946' },
  HUCKBERRY: { label: 'HUCKBERRY', color: '#c05b5b', border: '#a34a4a' },
  RIDESTORE: { label: 'RIDESTORE', color: '#4a7bd9', border: '#3d66b5' },
  MADROCK: { label: 'MADROCK', color: '#b09a3f', border: '#948133' },
};

export const DEFAULT_BRAND_COLOR: BrandColor = { label: '—', color: '#64748b', border: '#475569' };

/** `map` là bảng màu dựng từ FormOptions.brandList; thiếu thì rơi về màu seed. */
export function brandColorOf(brandKey: string, map?: Record<string, BrandColor>): BrandColor {
  return map?.[brandKey] ?? BRAND_COLORS[brandKey] ?? { ...DEFAULT_BRAND_COLOR, label: brandKey || '—' };
}

/** Bảng màu từ danh mục brand (dùng cho bar ở Work Progress). */
export function brandColorMap(brands: { name: string; color: string; border: string }[]): Record<string, BrandColor> {
  return Object.fromEntries(brands.map((b) => [b.name, { label: b.name, color: b.color, border: b.border }]));
}
