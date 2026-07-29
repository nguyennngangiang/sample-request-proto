'use client';

import '@ant-design/v5-patch-for-react-19';
import { useMemo } from 'react';
import { useServerInsertedHTML } from 'next/navigation';
import { createCache, extractStyle, StyleProvider } from '@ant-design/cssinjs';
import { App, ConfigProvider } from 'antd';
import enUS from 'antd/locale/en_US';
import viVN from 'antd/locale/vi_VN';
import dayjs from 'dayjs';
import 'dayjs/locale/vi';
import { LanguageProvider, useI18n } from '@/lib/i18n/context';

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

// Đặt locale cho antd + dayjs theo ngôn ngữ đang chọn.
function LocalizedConfig({ children }: { children: React.ReactNode }) {
  const { lang } = useI18n();
  dayjs.locale(lang === 'vi' ? 'vi' : 'en');
  return (
    <ConfigProvider
      locale={lang === 'vi' ? viVN : enUS}
      theme={{
        token: {
          colorPrimary: '#1f8f63',
          fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
        },
      }}
    >
      <App>{children}</App>
    </ConfigProvider>
  );
}
