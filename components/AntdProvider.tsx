'use client';

import '@ant-design/v5-patch-for-react-19';
import { useMemo } from 'react';
import { useServerInsertedHTML } from 'next/navigation';
import { createCache, extractStyle, StyleProvider } from '@ant-design/cssinjs';
import { App, ConfigProvider } from 'antd';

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
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#1f8f63',
            fontFamily: "'IBM Plex Sans', system-ui, sans-serif",
          },
        }}
      >
        <App>{children}</App>
      </ConfigProvider>
    </StyleProvider>
  );
}
