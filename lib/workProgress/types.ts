// Domain types for the Work Progress Timeline (Gantt of sample-making workers).

export interface Worker {
  id: string;
  name: string;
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

// Brand → bar color. Keys are the brand names used in lib/data.ts (SAMPLE_REQUESTS).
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

export function brandColorOf(brandKey: string): BrandColor {
  return BRAND_COLORS[brandKey] ?? { ...DEFAULT_BRAND_COLOR, label: brandKey || '—' };
}
