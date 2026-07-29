// Dữ liệu ảo (seed) cho Work Progress Timeline (Gantt công nhân xưởng mẫu).
import { SAMPLE_REQUESTS } from './requests';
import { WorkProgressData, WorkTask, Worker, WORKER_ZONES } from '../domain/workProgress';

// 50 công nhân xưởng (pool riêng — KHÔNG dùng cho đăng nhập).
export const SAMPLE_WORKERS: string[] = [
  'Nguyễn Văn An', 'Trần Thị Bình', 'Lê Văn Cường', 'Phạm Thị Dung', 'Hoàng Văn Em',
  'Vũ Thị Phương', 'Đặng Văn Giang', 'Bùi Thị Hoa', 'Đỗ Văn Hùng', 'Ngô Thị Lan',
  'Dương Văn Khoa', 'Lý Thị Mai', 'Phan Văn Nam', 'Võ Thị Oanh', 'Đinh Văn Phúc',
  'Trương Thị Quyên', 'Hồ Văn Sơn', 'Tạ Thị Thu', 'Chu Văn Tùng', 'Mai Thị Uyên',
  'Lâm Văn Vinh', 'Cao Thị Xuân', 'Kiều Văn Yên', 'Tô Thị Ánh', 'Hà Văn Bắc',
  'Lương Thị Cẩm', 'Trịnh Văn Đạt', 'Quách Thị Hà', 'Thái Văn Kiên', 'Từ Thị Linh',
  'Nguyễn Thị Ngọc', 'Trần Văn Ơn', 'Lê Thị Phượng', 'Phạm Văn Quang', 'Hoàng Thị Rạng',
  'Vũ Văn Sang', 'Đặng Thị Tâm', 'Bùi Văn Thành', 'Đỗ Thị Vân', 'Ngô Văn Xuyên',
  'Dương Thị Yến', 'Lý Văn Anh', 'Phan Thị Bích', 'Võ Văn Chương', 'Đinh Thị Diệu',
  'Trương Văn Đông', 'Hồ Thị Hằng', 'Tạ Văn Học', 'Chu Thị Kim', 'Mai Văn Lộc',
];

// Các brand/styleNo có thật để gắn màu cho thanh.
const BRAND_STYLES = SAMPLE_REQUESTS.map((r) => ({ brand: r.brand, styleNo: r.styleNo }));
// Mốc cố định: thứ Hai 2026-07-06. Deterministic — không dùng Date.now()/Math.random().
const BASE = new Date(2026, 6, 6, 0, 0, 0);

function pad(n: number): string {
  return String(n).padStart(2, '0');
}

// dayOffset ngày kể từ BASE, giờ "HH:mm" → chuỗi local "YYYY-MM-DDTHH:mm".
function at(dayOffset: number, hh: number, mm = 0): string {
  const d = new Date(BASE.getFullYear(), BASE.getMonth(), BASE.getDate() + dayOffset, hh, mm);
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function getSampleWorkProgress(): WorkProgressData {
  // Chia đều 50 công nhân vào 3 khu theo chỉ số (deterministic).
  const workers: Worker[] = SAMPLE_WORKERS.map((name, i) => ({
    id: `w${i + 1}`,
    name,
    zone: WORKER_ZONES[i % WORKER_ZONES.length].key,
  }));

  const tasks: WorkTask[] = [];
  let seq = 0;

  // Mỗi công nhân có 2–3 task rải trên ~3 tuần, xác định theo chỉ số.
  workers.forEach((w, i) => {
    const count = 2 + (i % 2); // 2 hoặc 3 task
    for (let k = 0; k < count; k++) {
      const pick = (i * 3 + k * 7) % BRAND_STYLES.length;
      const bs = BRAND_STYLES[pick];
      // Rải ngày bắt đầu trong khoảng 0..18, độ dài 1..3 ngày.
      const startDay = (i + k * 5) % 19;
      const lenDays = 1 + ((i + k) % 3);
      const startHour = 8 + ((i + k) % 2) * 4; // 8h hoặc 12h
      const endHour = startHour === 8 ? 12 : 17;
      seq += 1;
      tasks.push({
        id: `t${seq}`,
        workerId: w.id,
        brandKey: bs.brand,
        requestId: bs.styleNo,
        start: at(startDay, startHour),
        end: at(startDay + lenDays, endHour),
      });
    }
  });

  return { workers, tasks };
}
