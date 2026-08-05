'use client';

import { createContext, useContext, useEffect, useState } from 'react';
import { en } from './en';
import { vi } from './vi';
import { zh } from './zh';
import { ko } from './ko';

export type Lang = 'en' | 'vi' | 'zh' | 'ko';
/** zh/ko mới dịch phần chrome; khoá thiếu tự fallback sang en trong translate(). */
type PartialDict = Record<string, unknown>;

const DICTS: Record<Lang, PartialDict> = { en, vi, zh, ko };
const STORAGE_KEY = 'sr:lang';

/** Danh sách ngôn ngữ hiển thị trong menu. Mặc định là 'en' (phần tử đầu). */
export const LANGS: { value: Lang; label: string }[] = [
  { value: 'en', label: 'English' },
  { value: 'vi', label: 'Tiếng Việt' },
  { value: 'zh', label: '中文' },
  { value: 'ko', label: '한국어' },
];

const isLang = (v: unknown): v is Lang => LANGS.some((l) => l.value === v);

// Ngôn ngữ hiện tại ở cấp module — để các hàm thuần (vd format ngày) đọc được mà không cần hook.
let currentLang: Lang = 'en';
export function getLang(): Lang {
  return currentLang;
}

/** Tra chuỗi theo dot-path (vd 'detail.back'); nội suy {param}; fallback en → key. */
export function translate(lang: Lang, path: string, params?: Record<string, string | number>): string {
  const pick = (d: PartialDict) => path.split('.').reduce<any>((o, k) => (o == null ? undefined : o[k]), d);
  let val = pick(DICTS[lang]);
  if (typeof val !== 'string') val = pick(DICTS.en);
  if (typeof val !== 'string') return path;
  if (params) {
    for (const [k, v] of Object.entries(params)) val = (val as string).replace(new RegExp(`\\{${k}\\}`, 'g'), String(v));
  }
  return val as string;
}

interface I18nCtx {
  lang: Lang;
  setLang: (l: Lang) => void;
  t: (path: string, params?: Record<string, string | number>) => string;
}

const Ctx = createContext<I18nCtx>({ lang: 'en', setLang: () => {}, t: (p) => p });

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Lang>('en');

  // Đọc lựa chọn đã lưu sau khi mount (tránh lệch SSR).
  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(STORAGE_KEY);
      if (isLang(saved)) {
        setLangState(saved);
        currentLang = saved;
      }
    } catch {
      // ignore
    }
  }, []);

  const setLang = (l: Lang) => {
    currentLang = l;
    setLangState(l);
    try { window.localStorage.setItem(STORAGE_KEY, l); } catch { /* ignore */ }
  };

  currentLang = lang;
  const t = (path: string, params?: Record<string, string | number>) => translate(lang, path, params);

  return <Ctx.Provider value={{ lang, setLang, t }}>{children}</Ctx.Provider>;
}

export function useI18n() {
  return useContext(Ctx);
}
