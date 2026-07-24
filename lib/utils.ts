import { SampleRequest, RequestStatus } from './types';

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
export const TODAY = new Date('2026-07-04T00:00:00');

export const formatShort = (iso: string): string => {
  const d = new Date(iso + 'T00:00:00');
  return MONTHS[d.getMonth()] + ' ' + d.getDate();
};

export const formatFull = (iso: string): string => {
  const d = new Date(iso + 'T00:00:00');
  return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
};

export const etaReached = (iso: string): boolean => {
  return new Date(iso + 'T00:00:00').getTime() <= TODAY.getTime();
};

export const computeStatus = (r: SampleRequest): RequestStatus => {
  if (!etaReached(r.fabricEta) || !etaReached(r.trimEta)) return 'Waiting Fabric/Trim';
  if (r.smvRequested && !r.smvUploaded && !r.patternUploaded) return 'Waiting SMV';
  if (r.patternAssigned && !r.patternUploaded) return 'Waiting Pattern';
  return 'Ready to Sew';
};

export const isOverdue = (r: SampleRequest, status: RequestStatus): boolean => {
  if (status === 'Ready to Sew') return false;
  return new Date(r.buyerDate + 'T00:00:00').getTime() < TODAY.getTime();
};

export const getStatusColor = (status: RequestStatus): { dot: string; bg: string; text: string } => {
  const colors: Record<RequestStatus, { dot: string; bg: string; text: string }> = {
    'Waiting Fabric/Trim': { dot: '#c98a2e', bg: '#faf3e6', text: '#8a5f16' },
    'Waiting SMV': { dot: '#3f6fb0', bg: '#eaf1fa', text: '#2c4c78' },
    'Waiting Pattern': { dot: '#7d5ba6', bg: '#f2eef8', text: '#553b78' },
    'Ready to Sew': { dot: '#1f8f63', bg: '#e9f6ef', text: '#1a6b4b' },
  };
  return colors[status];
};

export const PALETTE = ['#1f8f63', '#3f6fb0', '#c98a2e', '#7d5ba6', '#b3372b', '#2c7a86', '#9a7b4f', '#5c6bc0', '#7a8b99', '#c2635a'];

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
