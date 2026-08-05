// Logo YIC vẽ bằng inline SVG — KHÔNG dùng file ảnh (miễn nhiễm với basePath / thư mục public).
// Không có hook nên dùng được ở mọi component.
import { BRAND_GREEN, BRAND_GREEN_DARK, SIDER_TEXT_DIM } from '@/lib/theme/brand';

const FONT = "'IBM Plex Sans', system-ui, sans-serif";

/** Ô vuông bo góc nền xanh lá + chữ "YIC" trắng. Dùng riêng khi thu gọn sidebar. */
export function YicMark({ size = 24, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" role="img" aria-label="YIC" className={className}>
      <rect width="48" height="48" rx="10" fill={BRAND_GREEN} />
      <text
        x="24"
        y="25"
        textAnchor="middle"
        dominantBaseline="central"
        fill="#FFFFFF"
        fontFamily={FONT}
        fontSize="17"
        fontWeight={800}
        letterSpacing="-0.5"
      >
        YIC
      </text>
    </svg>
  );
}

/**
 * Mark + wordmark, dùng ở brand row sidebar (trạng thái mở rộng).
 * Cỡ chữ để vừa 240px sau khi trừ mark + nút thu gọn: wordmark 14px, subtitle 10.5px.
 * Wordmark 2 màu: "YIC" xanh đậm + "Operation" đậm (BRAND_GREEN quá sáng để làm màu chữ).
 */
export function YicLogo({ subtitle = true, markSize = 24 }: { subtitle?: boolean; markSize?: number }) {
  return (
    <div className="flex min-w-0 items-center gap-2">
      <YicMark size={markSize} className="flex-none" />
      <div className="min-w-0">
        <div className="truncate text-[14px] font-semibold leading-tight">
          <span style={{ color: BRAND_GREEN_DARK }}>YIC</span> <span className="text-slate-900">Operation</span>
        </div>
        {subtitle && (
          <div className="truncate text-[10.5px] leading-tight" style={{ color: SIDER_TEXT_DIM }}>
            Service Platform
          </div>
        )}
      </div>
    </div>
  );
}
