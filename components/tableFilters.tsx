'use client';

import { Checkbox, Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import type { ColumnType } from 'antd/es/table';

/**
 * Bộ lọc/sort dùng chung cho mọi bảng antd trong app.
 *
 * Quy ước: KHÔNG có ô tìm kiếm ngoài bảng — mỗi cột tự lo phần của nó.
 * - Cột dạng chữ tự do (mã style, tên file…) → `textSearch()`.
 * - Cột có tập giá trị hữu hạn (brand, season, trạng thái…) → `valueFilter()`.
 * - Mọi cột đều có `sorter` (xem các helper `sortText` / `sortNumber`).
 */

type FilterProps<T> = Pick<ColumnType<T>, 'filterIcon' | 'filterDropdown' | 'onFilter'>;

/** Ô search ngay trên header cột. `get` trả về (các) chuỗi để so khớp. */
export function textSearch<T>(placeholder: string, get: (row: T) => string | string[]): FilterProps<T> {
  return {
    filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1f8f63' : undefined }} />,
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
      <div style={{ padding: 4 }} onKeyDown={(e) => e.stopPropagation()}>
        <Input
          autoFocus
          allowClear
          placeholder={placeholder}
          value={selectedKeys[0] as string}
          onChange={(e) => { setSelectedKeys(e.target.value ? [e.target.value] : []); confirm({ closeDropdown: false }); }}
          onPressEnter={() => confirm()}
          onClear={() => { clearFilters?.(); confirm(); }}
          style={{ width: 200 }}
        />
      </div>
    ),
    onFilter: (value, row) => {
      const needle = String(value).toLowerCase();
      const hay = get(row);
      return (Array.isArray(hay) ? hay : [hay]).some((s) => (s ?? '').toLowerCase().includes(needle));
    },
  };
}

/**
 * Ô search tên + vài lựa chọn nhanh (checkbox) trong CÙNG một dropdown lọc của cột.
 * Search và lựa chọn nhanh kết hợp kiểu AND (gõ tên xong tick "Chưa giao" là lọc cả hai).
 *
 * antd lọc theo kiểu OR giữa các selectedKeys, nên toàn bộ trạng thái được gói vào
 * MỘT key JSON duy nhất và tự so khớp trong `onFilter`.
 */
export function textSearchWithOptions<T>(
  placeholder: string,
  get: (row: T) => string | string[],
  options: { value: string; label: string; test: (row: T) => boolean }[],
): FilterProps<T> {
  type State = { q?: string; opts?: string[] };
  const parse = (key: unknown): State => {
    try {
      const v = JSON.parse(String(key));
      return v && typeof v === 'object' ? (v as State) : {};
    } catch {
      return {};
    }
  };
  // Không còn điều kiện nào thì trả mảng rỗng để antd tự tắt trạng thái "đang lọc".
  const build = (s: State): string[] => (s.q || s.opts?.length ? [JSON.stringify(s)] : []);

  return {
    filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1f8f63' : undefined }} />,
    filterDropdown: ({ setSelectedKeys, selectedKeys, confirm }) => {
      const cur = parse(selectedKeys[0]);
      const apply = (next: State) => { setSelectedKeys(build(next)); confirm({ closeDropdown: false }); };
      return (
        <div style={{ padding: 4 }} onKeyDown={(e) => e.stopPropagation()}>
          <Input
            autoFocus
            allowClear
            placeholder={placeholder}
            value={cur.q ?? ''}
            onChange={(e) => apply({ ...cur, q: e.target.value })}
            onPressEnter={() => confirm()}
            style={{ width: 200 }}
          />
          <div className="mt-2 pt-2 border-t border-gray-100">
            <Checkbox.Group
              value={cur.opts ?? []}
              onChange={(vals) => apply({ ...cur, opts: vals as string[] })}
              options={options.map((o) => ({ label: o.label, value: o.value }))}
              style={{ display: 'flex', flexDirection: 'column', gap: 4 }}
            />
          </div>
        </div>
      );
    },
    onFilter: (value, row) => {
      const { q, opts } = parse(value);
      if (q) {
        const needle = q.toLowerCase();
        const hay = get(row);
        if (!(Array.isArray(hay) ? hay : [hay]).some((s) => (s ?? '').toLowerCase().includes(needle))) return false;
      }
      // Nhiều lựa chọn nhanh cùng lúc → OR với nhau (giống valueFilter nhiều giá trị).
      if (opts?.length && !options.filter((o) => opts.includes(o.value)).some((o) => o.test(row))) return false;
      return true;
    },
  };
}

/** Danh sách checkbox trên header cột, dựng từ chính dữ liệu đang có. */
export function valueFilter<T>(
  values: string[],
  get: (row: T) => string | string[],
  opts: { label?: (v: string) => string; multiple?: boolean } = {},
): Pick<ColumnType<T>, 'filters' | 'filterMultiple' | 'onFilter' | 'filterSearch'> {
  const { label = (v: string) => v, multiple = true } = opts;
  return {
    filters: values.map((v) => ({ text: label(v), value: v })),
    filterMultiple: multiple,
    // Danh sách dài (brand, người phụ trách…) thì cho tìm ngay trong panel lọc.
    filterSearch: values.length > 8,
    onFilter: (value, row) => {
      const v = get(row);
      return Array.isArray(v) ? v.includes(String(value)) : v === value;
    },
  };
}

/** Các giá trị khác nhau (đã sort, bỏ rỗng) của một trường — để dựng valueFilter. */
export function distinct<T>(rows: T[], get: (row: T) => string | string[] | undefined): string[] {
  const out = new Set<string>();
  for (const r of rows) {
    const v = get(r);
    for (const s of Array.isArray(v) ? v : [v]) if (s) out.add(s);
  }
  return [...out].sort((a, b) => a.localeCompare(b));
}

export const sortText = <T,>(get: (row: T) => string | undefined) => (a: T, b: T) =>
  (get(a) ?? '').localeCompare(get(b) ?? '');

export const sortNumber = <T,>(get: (row: T) => number | undefined) => (a: T, b: T) =>
  (get(a) ?? 0) - (get(b) ?? 0);

/** Sort theo ngày ISO ('YYYY-MM-DD'); giá trị rỗng xuống cuối khi tăng dần. */
export const sortDate = <T,>(get: (row: T) => string | undefined) => (a: T, b: T) => {
  const ta = get(a) ? new Date(get(a) + 'T00:00:00').getTime() : 0;
  const tb = get(b) ? new Date(get(b) + 'T00:00:00').getTime() : 0;
  return ta - tb;
};
