'use client';

import { Form, Select } from 'antd';
import MasterDataScreen from '@/components/MasterDataScreen';
import { SampleRoom } from '@/lib/domain/types';
import { useFormOptions } from '@/lib/hooks/useOptions';
import { useAllRequests } from '@/lib/hooks/useRequests';
import { saveFormOptions } from '@/lib/api';
import { valueFilter, sortText } from '@/components/tableFilters';
import { useI18n } from '@/lib/i18n/context';

// 'SUB Other' là cờ "nhập tên subcon tự do" trong form tạo request → không cho đổi tên / xoá.
const PROTECTED = ['SUB Other'];

export default function SampleRoomsPage() {
  const { t } = useI18n();
  const { options } = useFormOptions();
  const requests = useAllRequests();

  const usageOf = (name: string) => (requests ?? []).filter((r) => r.sampleRoom === name).length;

  return (
    <MasterDataScreen<SampleRoom>
      title={t('admin.roomsTitle')}
      subtitle={t('admin.roomsSubtitle')}
      addLabel={t('admin.addRoom')}
      editLabel={t('admin.editRoom')}
      items={options?.roomList ?? null}
      protectedNames={PROTECTED}
      usageOf={usageOf}
      makeNew={() => ({ name: '', kind: 'internal', active: true })}
      columns={[
        {
          title: t('admin.kind'),
          dataIndex: 'kind',
          width: 150,
          sorter: sortText<SampleRoom>((r) => r.kind),
          ...valueFilter<SampleRoom>(['internal', 'subcon'], (r) => r.kind, {
            label: (k) => t(k === 'subcon' ? 'admin.subcon' : 'admin.internal'),
            multiple: false,
          }),
          // Chữ in hoa nhỏ, nhạt hơn tên phòng — mắt đọc tên trước, loại sau.
          render: (kind: SampleRoom['kind']) => (
            <span
              className="text-[11px] font-semibold uppercase tracking-wider"
              style={{ color: kind === 'subcon' ? '#c98a2e' : '#4b5560' }}
            >
              {t(kind === 'subcon' ? 'admin.subcon' : 'admin.internal')}
            </span>
          ),
        },
      ]}
      renderFields={() => (
        <Form.Item name="kind" label={t('admin.kind')}>
          <Select
            options={[
              { value: 'internal', label: t('admin.internal') },
              { value: 'subcon', label: t('admin.subcon') },
            ]}
          />
        </Form.Item>
      )}
      onSave={(next) => saveFormOptions({ roomList: next })}
    />
  );
}
