import dayjs from 'dayjs';
import { SampleRequest, RequestStatus } from './types';
import { getLang } from '../i18n/context';


// "Hôm nay" = ngày thật (chuẩn hoá về 00:00 để so sánh ngày cho ổn định).
// Mockdata KHÔNG còn ngày cứng: lib/mock/requests.ts dịch toàn bộ ngày theo hôm nay
// (xem DEMO_ANCHOR ở đó), nên cửa sổ nhắc 30 ngày luôn tính từ ngày hiện tại.
export const TODAY = (() => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
})();

// Ngày hiển thị localize theo ngôn ngữ đang chọn (dayjs locale đã set ở AntdProvider).
export const formatShort = (iso: string): string => {
  if (!iso) return '';
  return dayjs(iso).locale(getLang()).format('MMM D');
};

export const formatFull = (iso: string): string => {
  if (!iso) return '';
  return dayjs(iso).locale(getLang()).format('MMM D, YYYY');
};

export const etaReached = (iso: string): boolean => {
  return new Date(iso + 'T00:00:00').getTime() <= TODAY.getTime();
};

// Mốc ngày + giờ (HH:mm) đã tới "hiện tại" (TODAY) chưa. Thiếu ngày → chưa; thiếu/không
// hợp lệ giờ → coi như 00:00 (đầu ngày).
export const dateTimeReached = (date?: string, time?: string): boolean => {
  if (!date) return false;
  const hhmm = time && /^\d{2}:\d{2}$/.test(time) ? time : '00:00';
  return new Date(`${date}T${hhmm}:00`).getTime() <= TODAY.getTime();
};

/**
 * Waiting Fabric/Trim → Waiting Pattern → Ready to Sew → In Sewing → Sewing Done → Waiting SMV → Completed
 */
export const STATUS_ORDER: RequestStatus[] = [
  'Waiting Fabric/Trim', 'Waiting Pattern', 'Ready to Sew', 'In Sewing', 'Sewing Done', 'Waiting SMV', 'Completed',
];

/**
 * Waiting Fabric/Trim is resolved when both fabric and trim are received (confirmed by Sample Manager).
 */
export const materialsReceived = (r: SampleRequest): boolean =>
  !!r.fabricReceivedDate && !!r.trimReceivedDate;

/** Đã xong khâu may / đã hoàn tất thì không còn tính trễ hạn. */
export const FINISHED_STATUSES: RequestStatus[] = ['Sewing Done', 'Completed'];

/**
 * Stage hiện tại của request. Các stage cuối lấy từ ngày + giờ thực tế do Sample Manager
 * nhập ở Manager Input (`sampleManagerInput`):
 *   - đã tới Actual Sample Finish Date + Finish Time (đã may xong):
 *       · SMV chưa xong                → Waiting SMV   (khâu cuối của luồng)
 *       · SMV xong, Pattern chưa xong  → Waiting Pattern
 *       · cả hai đều xong              → Completed
 *   - đã tới Actual Sample Sewing Date + Start Time → In Sewing
 * "Xong" của một phòng: không yêu cầu (không request/assign) hoặc đã upload kết quả.
 * SMV KHÔNG được xét trước khi may xong — đo SMV cần có mẫu thật.
 * 'Waiting Fabric/Trim' mở khoá bằng xác nhận nhận hàng của Sample Manager, KHÔNG theo ETA.
 * Ngày thực tế (sewing/finish) vẫn được xét TRƯỚC: đã bắt đầu may thì hàng hiển nhiên đã về.
 */
export const computeStatus = (r: SampleRequest): RequestStatus => {
  const si = r.sampleManagerInput;
  const smvDone = !r.smvRequested || r.smvUploaded;
  const patternDone = !r.patternAssigned || r.patternUploaded;

  if (dateTimeReached(si?.actualSampleFinishDate, si?.finishTime)) {
    if (!smvDone) return 'Waiting SMV';
    return patternDone ? 'Completed' : 'Waiting Pattern';
  }
  if (dateTimeReached(si?.actualSampleSewingDate, si?.startTime)) return 'In Sewing';
  if (!materialsReceived(r)) return 'Waiting Fabric/Trim';
  if (r.patternAssigned && !r.patternUploaded) return 'Waiting Pattern';
  return 'Ready to Sew';
};

export const getStatusColor = (status: RequestStatus): { dot: string; bg: string; text: string } => {
  const colors: Record<RequestStatus, { dot: string; bg: string; text: string }> = {
    'Waiting Fabric/Trim': { dot: '#c98a2e', bg: '#faf3e6', text: '#8a5f16' },
    'Waiting Pattern': { dot: '#7d5ba6', bg: '#f2eef8', text: '#553b78' },
    'Ready to Sew': { dot: '#1f8f63', bg: '#e9f6ef', text: '#1a6b4b' },
    'In Sewing': { dot: '#8f1f80', bg: '#e9f6ef', text: '#1a6b4b' },
    'Sewing Done': { dot: '#fffc33', bg: '#e9f6ef', text: '#1a6b4b' },
    'Completed': { dot: '#a6e5fc', bg: '#e9f6ef', text: '#1a6b4b' },
    'Waiting SMV': { dot: '#072f66', bg: '#eaf1fa', text: '#2c4c78' },
  };
  return colors[status];
};

/** Chuỗi tiền do MER gõ (cho phép , và .) → số. */
export const parseCost = (s?: string): number =>
  Number(String(s ?? '').replace(/[^\d.]/g, '')) || 0;

/** Tổng chi phí request — 3 hạng mục cùng một loại tiền (requestCurrency). */
export const totalCost = (r: SampleRequest): number =>
  parseCost(r.printCost) + parseCost(r.fabricTrimCost) + (isSubconRoom(r.sampleRoom) ? parseCost(r.samplingCost) : 0);

/** Phòng mẫu subcon — quy ước đặt tên: tên bắt đầu bằng 'SUB'. */
export const isSubconRoom = (name?: string): boolean => !!name && name.startsWith('SUB');

export const PALETTE = ['#1f8f63', '#3f6fb0', '#c98a2e', '#7d5ba6', '#b3372b', '#2c7a86', '#9a7b4f', '#5c6bc0', '#7a8b99', '#c2635a'];

// Bảng màu chart hiện đại (đã validate CVD/contrast trên nền sáng — dataviz skill,
// theme "adopted July 2026"). Gán màu theo thứ tự cố định, không cycle ngẫu nhiên.
export const CHART_PALETTE = ['#2a78d6', '#eb6834', '#1baf7a', '#eda100', '#e87ba4', '#008300', '#4a3aa7', '#e34948'];

export const buildSummaryGroup = (
  title: string,
  labels: string[],
  counts: number[]
): { title: string; rows: Array<{ label: string; count: number; color: string }>; pieGradient: string } => {
  const total = counts.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  const segments: string[] = [];
  const rows = labels.map((label, i) => {
    const color = PALETTE[i % PALETTE.length];
    const start = (acc / total) * 360;
    acc += counts[i];
    const end = (acc / total) * 360;
    segments.push(color + ' ' + start.toFixed(1) + 'deg ' + end.toFixed(1) + 'deg');
    return { label, count: counts[i], color };
  });
  return { title, rows, pieGradient: 'conic-gradient(' + segments.join(', ') + ')' };
};
