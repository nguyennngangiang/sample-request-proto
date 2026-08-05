'use client';
// Các module / khu vực khác của nền tảng YIC: CHỈ hiển thị, prototype này chưa có route.
//
// CỐ TÌNH không dùng antd Menu với `disabled: true` — token `itemDisabledColor` làm mờ chữ,
// còn yêu cầu là "hiển thị bình thường, chỉ không điều hướng được". Vì vậy render bằng <ul>
// thường, khớp hình học item antd (h-9 / rounded-lg / icon 16px / cùng màu chữ).
//
// Nhóm có con (Payment Requests, System Settings) BẤM ĐƯỢC để bung/thu — mặc định đóng —
// nhưng bản thân dòng và các con không dẫn đi đâu.

import { useState } from 'react';
import { Tooltip } from 'antd';
import { DownOutlined, RightOutlined } from '@ant-design/icons';
import { SIDER_TEXT } from '@/lib/theme/brand';

export interface StaticNavItem {
  key: string;
  label: string;
  icon: React.ReactNode;
  children?: { key: string; label: string; icon: React.ReactNode }[];
}

// my-1 = itemMarginBlock mặc định của antd Menu; px-6 + gap-[13px] canh chữ/icon KHỚP ĐÚNG
// item antd (đo được: icon 28px, chữ 57px).
const ROW = 'mx-1 my-1 flex h-9 items-center gap-[13px] rounded-lg px-6 text-sm select-none';
const ROW_COLLAPSED = 'mx-1 my-1 flex h-9 items-center justify-center rounded-lg select-none';
/** Cấp 2: thụt thêm ~inlineIndent của antd (24px) so với cấp 1. */
const ROW_CHILD = 'mx-1 my-1 flex h-9 items-center gap-[13px] rounded-lg pr-6 pl-12 text-sm select-none';

const SidebarStaticNav = ({ items, collapsed }: { items: StaticNavItem[]; collapsed: boolean }) => {
  const [open, setOpen] = useState<Record<string, boolean>>({});

  return (
    <ul className="mt-1 list-none" style={{ color: SIDER_TEXT }}>
      {items.map((it) => {
        const expandable = !collapsed && !!it.children?.length;
        const isOpen = expandable && !!open[it.key];

        const row = expandable ? (
          <button
            type="button"
            aria-expanded={isOpen}
            onClick={() => setOpen((s) => ({ ...s, [it.key]: !s[it.key] }))}
            // Nhóm bung/thu được là tương tác thật → có hover, khác các nhãn tĩnh bên dưới.
            className={`${ROW} w-[calc(100%-0.5rem)] text-left transition hover:bg-slate-100`}
            style={{ color: SIDER_TEXT }}
          >
            <span className="flex-none text-base leading-none">{it.icon}</span>
            <span className="min-w-0 flex-1 truncate">{it.label}</span>
            <span className="flex-none text-[10px] leading-none opacity-60">
              {isOpen ? <DownOutlined /> : <RightOutlined />}
            </span>
          </button>
        ) : (
          <div
            aria-disabled="true"
            className={`${collapsed ? ROW_COLLAPSED : ROW} cursor-default`}
            style={{ color: SIDER_TEXT }}
          >
            <span className="flex-none text-base leading-none">{it.icon}</span>
            {!collapsed && <span className="truncate">{it.label}</span>}
          </div>
        );

        return (
          <li key={it.key}>
            {collapsed ? (
              <Tooltip title={it.label} placement="right">
                {row}
              </Tooltip>
            ) : (
              row
            )}
            {isOpen && (
              <ul className="list-none">
                {it.children!.map((c) => (
                  <li
                    key={c.key}
                    aria-disabled="true"
                    className={`${ROW_CHILD} cursor-default`}
                    style={{ color: SIDER_TEXT }}
                  >
                    <span className="flex-none text-base leading-none">{c.icon}</span>
                    <span className="truncate">{c.label}</span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        );
      })}
    </ul>
  );
};

export default SidebarStaticNav;
