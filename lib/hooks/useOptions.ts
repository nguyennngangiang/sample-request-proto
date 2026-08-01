'use client';

import { useEffect, useState } from 'react';
import { FormOptions } from '../domain/types';
import { OPTIONS_CHANGED } from '../db';
import { getFormOptions } from '../api';

/**
 * Reactive read các danh mục (brand, sample room, …). Refetch khi có mutation trong tab
 * (event `sr:options-changed` do saveFormOptions phát) hoặc khi tab khác ghi (`storage`).
 * Cùng mẫu với useAllRequests().
 */
export function useFormOptions(): { options: FormOptions | null; loaded: boolean } {
  const [options, setOptions] = useState<FormOptions | null>(null);

  useEffect(() => {
    let active = true;
    const refresh = () => {
      getFormOptions().then((o) => { if (active) setOptions(o); });
    };
    refresh();
    window.addEventListener(OPTIONS_CHANGED, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      active = false;
      window.removeEventListener(OPTIONS_CHANGED, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);

  return { options, loaded: options !== null };
}
