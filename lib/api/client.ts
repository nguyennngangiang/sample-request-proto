/**
 * lib/api/client — Cấu hình chuyển đổi mock <-> API thật (điểm đổi DUY NHẤT).
 *
 * ==> KHI CÓ API THẬT: đặt USE_MOCK = false và điền API_BASE_URL. Mỗi hàm trong lib/api đã có
 *     sẵn nhánh fetch mẫu; sửa endpoint cho khớp backend là xong. Không component nào phải đổi.
 */
export const API_BASE_URL = ''; // ví dụ: 'https://api.yic.rocks'
export const USE_MOCK = true;   // đổi false để gọi API thật qua fetch
export const NETWORK_DELAY = 0; // ms, tăng lên (vd 300) để mô phỏng độ trễ mạng

export const delay = (ms: number = NETWORK_DELAY) =>
  ms > 0 ? new Promise((r) => setTimeout(r, ms)) : Promise.resolve();
