// SSOT màu nhận diện YIC. Đổi brand thì sửa ĐÚNG file này.
//
// Nguyên tắc quan trọng: xanh lá là màu BRAND, chỉ dùng cho logo / item menu đang chọn /
// ô icon module. TUYỆT ĐỐI không dùng cho status badge hay button trong NỘI DUNG app —
// hệ thống đã dùng green làm màu nghiệp vụ (Ready to Sew, Completed, success), dùng lẫn sẽ
// làm "đã xong" và "bấm được" trông giống nhau. Primary tương tác (button/link/focus)
// trong nội dung là xanh dương.
//
// NGOẠI LỆ: màn /login giữ nguyên xanh #1f8f63 (xem ConfigProvider lồng ở app/login/page.tsx).
// Màn login chrome-less, không có badge trạng thái nào nên không gây nhầm.

/** Xanh lá chanh của logo YIC. CHỈ dùng làm NỀN (logo mark) — không dùng làm màu chữ. */
export const BRAND_GREEN = '#A5CE39';

/**
 * Xanh lá đậm — dùng cho CHỮ trên nền sáng.
 * BRAND_GREEN trên nền trắng chỉ ~1.8:1 (không đọc được); màu này ~5.4:1.
 */
export const BRAND_GREEN_DARK = '#4D7C0F';

/** Xanh lá rất nhạt — nền item menu đang chọn / ô icon module trên nền trắng. */
export const BRAND_GREEN_TINT = '#EEF7DC';

/** Nền sidebar (trắng). Cũng là nền flyout submenu khi thu gọn. */
export const SIDER_BG = '#FFFFFF';

/** Nền nổi trên sidebar: hover item. */
export const SIDER_BG_RAISED = '#F1F5F9'; // slate-100

/**
 * Viền phải sidebar. BẮT BUỘC có: sidebar trắng cạnh content slate-50 gần như
 * không thấy ranh giới nếu thiếu viền.
 */
export const SIDER_BORDER = '#E5E7EB'; // gray-200

/** Chữ menu trên sidebar. */
export const SIDER_TEXT = '#334155'; // slate-700

/** Chữ mờ / subtitle trên sidebar. */
export const SIDER_TEXT_DIM = '#64748B'; // slate-500

/** Bề rộng sidebar khi mở. */
export const SIDEBAR_WIDTH = 240;

/**
 * Bề rộng rail khi thu gọn. KHÔNG để 0 — collapsedWidth=0 làm antd bật biến thể
 * `-zero-width` có `overflow: hidden`, sẽ cắt popup/flyout.
 */
export const SIDEBAR_COLLAPSED_WIDTH = 64;

/** Primary tương tác trong nội dung app (button / link / focus ring). */
export const APP_PRIMARY = '#2563EB'; // blue-600
export const APP_PRIMARY_HOVER = '#1D4ED8'; // blue-700

/** Nền layout — khớp với `body { background }` ở app/globals.css. */
export const APP_BG_LAYOUT = '#F8FAFC'; // slate-50
