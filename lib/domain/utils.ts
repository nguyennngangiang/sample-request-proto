import dayjs from 'dayjs';
import { SampleRequest, RequestStatus } from './types';
import { getLang } from '../i18n/context';

export const TODAY = new Date('2026-07-04T00:00:00');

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

// Thứ tự luồng việc — dùng để sort cột Status và tính progress dots.
export const STATUS_ORDER: RequestStatus[] = [
  'Waiting Fabric/Trim', 'Waiting SMV', 'Waiting Pattern', 'Ready to Sew', 'In Sewing', 'Done',
];

/**
 * Stage hiện tại của request. Hai stage cuối lấy từ ngày thực tế do Sample Manager
 * nhập ở Manager Input (`sampleManagerInput`) — nhập ngày là stage tự nhảy:
 *   - có Actual Sample Finish Date  → Done
 *   - có Actual Sample Sewing Date (đã tới ngày) → In Sewing
 */
export const computeStatus = (r: SampleRequest): RequestStatus => {
  const si = r.sampleManagerInput;
  if (si?.actualSampleFinishDate && etaReached(si.actualSampleFinishDate)) return 'Done';
  if (si?.actualSampleSewingDate && etaReached(si.actualSampleSewingDate)) return 'In Sewing';
  if (!etaReached(r.fabricEta) || !etaReached(r.trimEta)) return 'Waiting Fabric/Trim';
  if (r.smvRequested && !r.smvUploaded && !r.patternUploaded) return 'Waiting SMV';
  if (r.patternAssigned && !r.patternUploaded) return 'Waiting Pattern';
  return 'Ready to Sew';
};

/** Đã sẵn sàng may / đang may xong thì không tính trễ nữa. */
export const isOverdue = (r: SampleRequest, status: RequestStatus): boolean => {
  if (status === 'Ready to Sew' || status === 'Done') return false;
  return new Date(r.buyerDate + 'T00:00:00').getTime() < TODAY.getTime();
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
