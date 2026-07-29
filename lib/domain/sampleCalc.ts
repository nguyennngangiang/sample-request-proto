// lib/domain/sampleCalc.ts — Các giá trị Auto calculation của tab Sample, tính từ
// Manager_Input + quantity + internalDate. Thuần logic, không I/O.
import { SampleManagerInput } from './types';

const WORKING_HOURS_PER_DAY = 9;

export interface SampleCalc {
  workingDaysPerPcs?: number;
  workingDaysTotalPcs?: number;
  elapseDay?: number;
  estimatedOverDue?: number; // số ngày (dương = còn dư trước hạn)
  sewingTimeOnAverage?: number;
  plannedFinishDateWithSaturday?: string;    // 'YYYY-MM-DD'
  plannedFinishDateWithoutSaturday?: string; // 'YYYY-MM-DD'
  hourBalance?: number;
}

/** Số ngày a − b (theo lịch, có dấu). undefined nếu thiếu. */
export function diffDays(a?: string, b?: string): number | undefined {
  if (!a || !b) return undefined;
  const DAY = 24 * 60 * 60 * 1000;
  const ta = new Date(a + 'T00:00:00').getTime();
  const tb = new Date(b + 'T00:00:00').getTime();
  return Math.round((ta - tb) / DAY);
}

/**
 * Cộng `n` ngày làm việc vào `dateISO`. Luôn nghỉ Chủ nhật; nghỉ thêm Thứ Bảy nếu
 * includeSaturday = false. Trả 'YYYY-MM-DD'.
 */
export function addWorkingDays(dateISO: string, n: number, includeSaturday: boolean): string {
  const d = new Date(dateISO + 'T00:00:00');
  let added = 0;
  while (added < n) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay(); // 0 = CN, 6 = T7
    const isRest = day === 0 || (!includeSaturday && day === 6);
    if (!isRest) added += 1;
  }
  const p = (x: number) => String(x).padStart(2, '0');
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function computeSampleCalc(
  input: SampleManagerInput | undefined,
  quantity: number,
  internalDate?: string
): SampleCalc {
  const i = input ?? {};
  const out: SampleCalc = {};

  if (i.estimatedSmv != null) {
    out.workingDaysPerPcs = i.estimatedSmv / WORKING_HOURS_PER_DAY;
    out.workingDaysTotalPcs = out.workingDaysPerPcs * quantity;
    out.elapseDay = Math.ceil(out.workingDaysTotalPcs);
    // Estimated_SMV_Working_Hours ≈ estimatedSmv (giờ/pcs).
    if (i.totalHoursConsumptionWithoutSaturday != null && quantity > 0) {
      out.hourBalance = i.estimatedSmv - i.totalHoursConsumptionWithoutSaturday / quantity;
    }
  }

  out.estimatedOverDue = diffDays(internalDate, i.estimatedSampleFinishDate);

  if (i.totalHoursConsumptionWithoutSaturday != null && quantity > 0) {
    out.sewingTimeOnAverage = i.totalHoursConsumptionWithoutSaturday / quantity;
  }

  if (i.actualSampleFinishDate && out.elapseDay != null) {
    out.plannedFinishDateWithSaturday = addWorkingDays(i.actualSampleFinishDate, out.elapseDay, true);
    out.plannedFinishDateWithoutSaturday = addWorkingDays(i.actualSampleFinishDate, out.elapseDay, false);
  }

  return out;
}
