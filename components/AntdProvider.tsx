'use client';

import '@ant-design/v5-patch-for-react-19';
import { useMemo } from 'react';
import { useServerInsertedHTML } from 'next/navigation';
import { createCache, extractStyle, StyleProvider } from '@ant-design/cssinjs';
import { App, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import viVN from 'antd/locale/vi_VN';
import zhCN from 'antd/locale/zh_CN';
import koKR from 'antd/locale/ko_KR';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import 'dayjs/locale/zh-cn';
import 'dayjs/locale/ko';
import { LanguageProvider, useI18n, type Lang } from '@/lib/i18n/context';
import {
  APP_BG_LAYOUT,
  APP_PRIMARY,
  APP_PRIMARY_HOVER,
  BRAND_GREEN_DARK,
  BRAND_GREEN_TINT,
  SIDER_BG,
  SIDER_BG_RAISED,
  SIDER_TEXT,
  SIDER_TEXT_DIM,
} from '@/lib/theme/brand';

/**
 * antd SSR registry for the Next.js App Router.
 *
 * `hashPriority="high"` makes antd emit real class selectors (instead of the
 * default zero-specificity `:where(...)`) so antd component styles win over
 * Tailwind's Preflight reset (e.g. `button { background: transparent }`).
 */
export default function AntdProvider({ children }: { children: React.ReactNode }) {
  const cache = useMemo(() => createCache(), []);

  useServerInsertedHTML(() => (
    <style id="antd-cssinjs" dangerouslySetInnerHTML={{ __html: extractStyle(cache, true) }} />
  ));

  return (
    <StyleProvider cache={cache} hashPriority="high">
      <LanguageProvider>
        <LocalizedConfig>{children}</LocalizedConfig>
      </LanguageProvider>
    </StyleProvider>
  );
}

/**
 * Theme YIC Operation Platform. Đây là NƠI DUY NHẤT đổi màu / bo góc / chiều cao của antd —
 * `hashPriority="high"` ở trên làm antd emit class thật, nên class Tailwind KHÔNG đè được
 * lên component antd. Sửa ở đây, đừng sửa bằng utility class.
 *
 * Xanh lá chỉ xuất hiện ở Menu (item đang chọn); primary tương tác là xanh dương —
 * xem ghi chú nguyên tắc ở lib/theme/brand.ts.
 */
const yicTheme = {
  token: {
    colorPrimary: APP_PRIMARY,
    colorLink: APP_PRIMARY,
    colorInfo: '#0891B2',
    colorSuccess: '#16A34A',
    colorWarning: '#D97706',
    colorError: '#DC2626',
    colorBgLayout: APP_BG_LAYOUT,
    colorBorder: '#E5E7EB',
    colorText: '#111827',
    colorTextSecondary: '#6B7280',
    colorTextPlaceholder: '#94A3B8',
    borderRadius: 8,
    borderRadiusLG: 12,
    controlHeight: 36,
    controlHeightLG: 44,
    fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
    fontSize: 14,
  },
  components: {
    Menu: {
      itemBg: 'transparent', // để nền sider lộ qua
      subMenuItemBg: 'transparent',
      popupBg: SIDER_BG, // flyout trắng khi thu gọn
      itemColor: SIDER_TEXT,
      itemHoverBg: SIDER_BG_RAISED,
      itemHoverColor: '#0F172A',
      // Item đang chọn = nền xanh lá RẤT NHẠT + chữ xanh ĐẬM.
      // KHÔNG dùng BRAND_GREEN làm màu chữ: trên nền sáng chỉ ~1.8:1, không đọc được.
      itemSelectedBg: BRAND_GREEN_TINT,
      itemSelectedColor: BRAND_GREEN_DARK,
      itemActiveBg: BRAND_GREEN_TINT,
      subMenuItemSelectedColor: BRAND_GREEN_DARK, // parent của section đang chọn
      groupTitleColor: SIDER_TEXT_DIM,
      itemHeight: 36,
      itemBorderRadius: 8,
      iconSize: 16,
      collapsedIconSize: 18,
    },
    Button: {
      primaryShadow: 'none',
      colorPrimaryHover: APP_PRIMARY_HOVER,
    },
    Card: {
      borderRadiusLG: 12,
    },
  },
} as const;

// Đặt locale cho antd + dayjs theo ngôn ngữ đang chọn.
const ANTD_LOCALE: Record<Lang, typeof enUS> = { en: enUS, vi: viVN, zh: zhCN, ko: koKR };
const DAYJS_LOCALE: Record<Lang, string> = { en: 'en', vi: 'vi', zh: 'zh-cn', ko: 'ko' };

function LocalizedConfig({ children }: { children: React.ReactNode }) {
  const { lang } = useI18n();
  dayjs.locale(DAYJS_LOCALE[lang]);
  return (
    <ConfigProvider locale={ANTD_LOCALE[lang]} theme={yicTheme}>
      <App>{children}</App>
    </ConfigProvider>
  );
}
