'use client';

import { useEffect, useState } from 'react';
import { SampleRequest } from './types';
import { TODAY, etaReached } from './utils';

// Cửa sổ nhắc: fabric chưa về và trong vòng 30 ngày tới (theo mốc demo TODAY).
export const DAYS_AHEAD = 30;

const CONFIRMED_KEY = 'notif:confirmed';
const CHANGED_EVENT = 'notif-changed';

const DAY_MS = 24 * 60 * 60 * 1000;

export interface AppNotification {
  id: string;
  requestId: string;
  styleNo: string;
  brand: string;
  days: number;
  fabricEta: string;
}

/** Số ngày từ TODAY tới ngày `iso` (làm tròn lên). */
export function daysUntil(iso: string): number {
  const target = new Date(iso + 'T00:00:00').getTime();
  return Math.ceil((target - TODAY.getTime()) / DAY_MS);
}

/** Sinh thông báo "hàng sắp về" từ danh sách request. */
export function buildNotifications(requests: SampleRequest[]): AppNotification[] {
  return requests
    // Đã xác nhận vải về thì thôi nhắc, kể cả khi ETA còn ở tương lai (về sớm).
    .filter((r) => !r.fabricReceivedDate && !etaReached(r.fabricEta) && daysUntil(r.fabricEta) <= DAYS_AHEAD)
    .map((r) => ({
      id: r.id,
      requestId: r.id,
      styleNo: r.styleNo,
      brand: r.brand,
      days: daysUntil(r.fabricEta),
      fabricEta: r.fabricEta,
    }))
    .sort((a, b) => a.days - b.days);
}

function readConfirmed(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(CONFIRMED_KEY);
    return raw ? (JSON.parse(raw) as string[]) : [];
  } catch {
    return [];
  }
}

export function confirmNotif(requestId: string) {
  if (typeof window === 'undefined') return;
  const list = readConfirmed();
  if (!list.includes(requestId)) list.push(requestId);
  try {
    window.localStorage.setItem(CONFIRMED_KEY, JSON.stringify(list));
    window.dispatchEvent(new Event(CHANGED_EVENT));
  } catch {
    // ignore
  }
}

/** Đọc reactive tập id đã Confirm (re-render khi thay đổi). */
export function useConfirmedIds(): Set<string> {
  const [ids, setIds] = useState<Set<string>>(new Set());
  useEffect(() => {
    const refresh = () => setIds(new Set(readConfirmed()));
    refresh();
    window.addEventListener(CHANGED_EVENT, refresh);
    window.addEventListener('storage', refresh);
    return () => {
      window.removeEventListener(CHANGED_EVENT, refresh);
      window.removeEventListener('storage', refresh);
    };
  }, []);
  return ids;
}
