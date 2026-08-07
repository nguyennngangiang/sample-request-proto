'use client';

import { useEffect, useState } from 'react';
import { App, Button, ColorPicker, Form } from 'antd';
import MasterDataScreen from '@/components/MasterDataScreen';
import { Brand } from '@/lib/domain/types';
import { useFormOptions } from '@/lib/hooks/useOptions';
import { useAllRequests } from '@/lib/hooks/useRequests';
import { saveFormOptions } from '@/lib/api';
import { textSearch, sortText } from '@/components/tableFilters';
import { useI18n } from '@/lib/i18n/context';

// 'OTHER', 'ODM', 'YIC' là cờ "nhập tên brand tự do" trong form tạo request → không cho đổi tên / xoá.
const PROTECTED = ['OTHER', 'ODM', 'YIC'];

const darken = (hex: string) => {
  const n = parseInt(hex.replace('#', ''), 16);
  const mix = (c: number) => Math.max(0, Math.round(c * 0.82));
  return `#${[mix((n >> 16) & 255), mix((n >> 8) & 255), mix(n & 255)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
};

const PRESETS = ['#5b8a67', '#2f6f9f', '#d98a2b', '#c05b5b', '#8a5bb0', '#3f4b5b', '#4a7bd9', '#b09a3f'];

/**
 * Ô màu sửa được ngay trên bảng. Màu đang chọn chỉ là bản nháp — phải bấm OK mới
 * áp dụng (Cancel hoặc bấm ra ngoài thì bỏ), tránh lỡ tay đổi màu của brand.
 */
function ColorCell({
  value, onApply, presetLabel, cancelText,
}: { value: string; onApply: (hex: string) => void; presetLabel: string; cancelText: string }) {
  const [open, setOpen] = useState(false);
  const [draft, setDraft] = useState(value);

  // Đồng bộ lại khi màu đổi từ bên ngoài (vừa lưu xong, hoặc tab khác sửa).
  useEffect(() => { setDraft(value); }, [value]);

  return (
    <ColorPicker
      size="small"
      showText
      open={open}
      // antd chỉ gọi callback này khi người dùng thao tác, nên setOpen(false) ở nút OK
      // không kích hoạt nhánh reset bên dưới.
      onOpenChange={(o) => { setDraft(value); setOpen(o); }}
      value={draft}
      onChange={(c) => setDraft(c.toHexString())}
      presets={[{ label: presetLabel, colors: PRESETS }]}
      panelRender={(panel) => (
        <div>
          {panel}
          <div className="flex justify-end gap-2 pt-2 mt-2 border-t border-gray-100">
            <Button size="small" onClick={() => { setDraft(value); setOpen(false); }}>{cancelText}</Button>
            <Button size="small" type="primary" onClick={() => { setOpen(false); onApply(draft); }}>OK</Button>
          </div>
        </div>
      )}
    />
  );
}

export default function BrandsPage() {
  const { t } = useI18n();
  const { message } = App.useApp();
  const { options } = useFormOptions();
  const requests = useAllRequests();

  const usageOf = (name: string) => (requests ?? []).filter((r) => r.brand === name).length;

  // `border` (màu viền bar ở Sewing Schedule) luôn suy ra từ màu chính, không bắt người dùng nhập.
  const withBorder = (list: Brand[]) => list.map((b) => ({ ...b, border: darken(b.color) }));
  const save = (list: Brand[]) => saveFormOptions({ brandList: withBorder(list) });

  // Áp dụng màu mới cho một brand. Gantt đổi màu theo nhờ event `sr:options-changed`
  // (xem lib/hooks/useOptions.ts).
  const setColor = async (name: string, color: string) => {
    if ((options?.brandList ?? []).find((b) => b.name === name)?.color === color) return;
    await save((options?.brandList ?? []).map((b) => (b.name === name ? { ...b, color } : b)));
    message.success(t('admin.saved'));
  };

  return (
    <MasterDataScreen<Brand>
      title={t('admin.brandsTitle')}
      subtitle={t('admin.brandsSubtitle')}
      addLabel={t('admin.addBrand')}
      editLabel={t('admin.editBrand')}
      items={options?.brandList ?? null}
      protectedNames={PROTECTED}
      usageOf={usageOf}
      footnote={t('admin.colorHint')}
      makeNew={() => ({ name: '', color: '#5b7fa8', border: darken('#5b7fa8'), active: true })}
      columns={[
        {
          title: t('admin.color'),
          dataIndex: 'color',
          width: 180,
          sorter: sortText<Brand>((b) => b.color),
          ...textSearch<Brand>('#hex', (b) => b.color),
          // Trigger của ColorPicker đã là "ô màu + mã hex" → bấm vào là chọn màu được ngay.
          render: (color: string, row) => (
            <ColorCell
              value={color}
              onApply={(hex) => setColor(row.name, hex)}
              presetLabel={t('admin.color')}
              cancelText={t('common.cancel')}
            />
          ),
        },
      ]}
      renderFields={() => (
        <Form.Item name="color" label={t('admin.color')} extra={t('admin.colorHint')} getValueFromEvent={(c) => (typeof c === 'string' ? c : c.toHexString())}>
          <ColorPicker showText />
        </Form.Item>
      )}
      onSave={save}
    />
  );
}
