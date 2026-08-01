/**
 * Sewing Schedule (Gantt) — dữ liệu SUY RA TRỰC TIẾP từ danh sách Sample Request.
 *
 * Không còn collection riêng cho timeline: mỗi thanh là một request thuộc phạm vi 'Sample'
 * ĐÃ ĐƯỢC XẾP LỊCH — tức Sample Manager đã nhập cả ngày + giờ bắt đầu và kết thúc may
 * (`sampleManagerInput`). Chưa đủ hai mốc thì không lên Gantt. Trục trái: phòng mẫu → người may.
 * Sửa thanh trên timeline = ghi ngược vào chính request (lib/api/requests → localStorage).
 */
import { SampleRequest } from './types';

export type TimelineMode = 'hour' | 'day' | 'month';

// ---- Màu brand cho thanh timeline ----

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

/** Bảng màu từ danh mục brand (dùng cho bar ở Sewing Schedule). */
export function brandColorMap(brands: { name: string; color: string; border: string }[]): Record<string, BrandColor> {
  return Object.fromEntries(brands.map((b) => [b.name, { label: b.name, color: b.color, border: b.border }]));
}

// ---- Task suy ra từ request ----

/** Giờ mặc định khi manager mới nhập NGÀY may mà chưa nhập giờ. */
export const DEFAULT_START_TIME = '08:00';
export const DEFAULT_FINISH_TIME = '17:00';

/** Hàng "chưa giao" trên trục trái: task của request chưa có người may. */
export const UNASSIGNED = '';

export interface ScheduleTask {
  /** `${requestId}::${maker}` — ổn định giữa các lần render, parse ngược được. */
  id: string;
  requestId: string;
  styleNo: string;
  brandKey: string;
  /** Phòng mẫu của request = hàng cha trên trục trái. */
  room: string;
  /** Người may; '' = chưa giao. */
  maker: string;
  /** Local 'YYYY-MM-DDTHH:mm' (không dùng ISO/UTC để khỏi lệch múi giờ). */
  start: string;
  end: string;
}

export const taskId = (requestId: string, maker: string): string => `${requestId}::${maker}`;

export function parseTaskId(id: string): { requestId: string; maker: string } {
  const i = id.indexOf('::');
  return i < 0 ? { requestId: id, maker: UNASSIGNED } : { requestId: id.slice(0, i), maker: id.slice(i + 2) };
}

const isTime = (v?: string): v is string => !!v && /^\d{2}:\d{2}$/.test(v);

/** 'YYYY-MM-DD' + 'HH:mm' → 'YYYY-MM-DDTHH:mm'. */
const at = (date: string, time: string | undefined, fallback: string): string =>
  `${date}T${isTime(time) ? time : fallback}`;

/** Tách 'YYYY-MM-DDTHH:mm' → ['YYYY-MM-DD', 'HH:mm']. */
export function splitLocal(dt: string): [string, string] {
  const [d, t] = dt.split('T');
  return [d, isTime(t) ? t : DEFAULT_START_TIME];
}

const addDays = (date: string, n: number): string => {
  const [y, m, d] = date.split('-').map(Number);
  const dt = new Date(y, m - 1, d + n);
  const p = (x: number) => String(x).padStart(2, '0');
  return `${dt.getFullYear()}-${p(dt.getMonth() + 1)}-${p(dt.getDate())}`;
};

/**
 * Khoảng thời gian của một request trên timeline — CHỈ lấy mốc may do Sample Manager nhập:
 * actualSampleSewingDate + startTime → actualSampleFinishDate + finishTime.
 * Thiếu một trong hai mốc = chưa được xếp lịch → không hiện trên timeline (trả null).
 * Ngày kế hoạch ở sampleAssignments / estimatedSampleFinishDate KHÔNG lên Gantt.
 */
export function taskSpan(r: SampleRequest): { start: string; end: string } | null {
  const si = r.sampleManagerInput;
  const startDate = si?.actualSampleSewingDate;
  const finishDate = si?.actualSampleFinishDate;
  if (!startDate || !finishDate) return null;

  const start = at(startDate, si?.startTime, DEFAULT_START_TIME);
  let end = at(finishDate, si?.finishTime, DEFAULT_FINISH_TIME);
  // Kết thúc không được trước lúc bắt đầu — dữ liệu lệch thì kéo về đúng 1 ngày công.
  if (end <= start) end = at(addDays(startDate, 1), undefined, DEFAULT_FINISH_TIME);

  return { start, end };
}

const distinct = (xs: string[]): string[] => Array.from(new Set(xs));

/** Người may của request (gộp từ mọi dòng colorMatrix); rỗng → 1 hàng "chưa giao". */
export function makersOf(r: SampleRequest): string[] {
  const makers = distinct((r.sampleAssignments ?? []).flatMap((a) => a.makers ?? []).filter(Boolean));
  return makers.length ? makers : [UNASSIGNED];
}

/**
 * Dựng toàn bộ thanh Gantt từ danh sách request.
 * Một request giao cho N người → N thanh (cùng requestId, khác hàng) để nhìn được tải của
 * từng người; kéo một thanh sẽ đổi lịch của cả request (mốc may là của cả request).
 */
export function buildScheduleTasks(requests: SampleRequest[]): ScheduleTask[] {
  const tasks: ScheduleTask[] = [];
  for (const r of requests) {
    if (!(r.requestScope ?? []).includes('Sample')) continue;
    const span = taskSpan(r);
    if (!span) continue;
    for (const maker of makersOf(r)) {
      tasks.push({
        id: taskId(r.id, maker),
        requestId: r.id,
        styleNo: r.styleNo,
        brandKey: r.brand,
        room: r.sampleRoom,
        maker,
        ...span,
      });
    }
  }
  return tasks;
}

// ---- Ghi ngược vào request ----

/** Kéo / resize thanh → ghi mốc may THỰC TẾ (ngày + giờ) vào sampleManagerInput. */
export function withScheduleTimes(r: SampleRequest, start: string, end: string): SampleRequest {
  const [startDate, startTime] = splitLocal(start);
  const [finishDate, finishTime] = splitLocal(end);
  return {
    ...r,
    sampleManagerInput: {
      ...r.sampleManagerInput,
      actualSampleSewingDate: startDate,
      startTime,
      actualSampleFinishDate: finishDate,
      finishTime,
    },
  };
}

/** Xoá mốc may — request rời khỏi timeline (coi như chưa xếp lịch). */
export function withoutScheduleTimes(r: SampleRequest): SampleRequest {
  const si = { ...r.sampleManagerInput };
  delete si.actualSampleSewingDate;
  delete si.startTime;
  delete si.actualSampleFinishDate;
  delete si.finishTime;
  return { ...r, sampleManagerInput: si };
}

/**
 * Chuyển việc sang người khác ngay trên timeline.
 * - `from` rỗng (hàng chưa giao) → giao MỌI dòng chưa có người cho `to`.
 * - ngược lại → thay `from` bằng `to` ở mọi dòng, tránh trùng tên trong cùng dòng.
 * Request chưa có sampleAssignments thì dựng theo số dòng colorMatrix.
 */
export function withMakerReplaced(r: SampleRequest, from: string, to: string): SampleRequest {
  if (from === to) return r;
  const rows = r.sampleAssignments?.length
    ? r.sampleAssignments
    : (r.colorMatrix ?? [{ color: '', size: '', qty: 0 }]).map(() => ({ makers: [] as string[] }));

  const sampleAssignments = rows.map((a) => {
    const makers = a.makers ?? [];
    if (from === UNASSIGNED) return makers.length ? a : { ...a, makers: [to] };
    if (!makers.includes(from)) return a;
    return { ...a, makers: distinct(makers.map((m) => (m === from ? to : m))) };
  });

  return { ...r, sampleAssignments };
}
