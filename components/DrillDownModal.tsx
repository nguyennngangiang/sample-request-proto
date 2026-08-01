'use client';

import { useMemo } from 'react';
import { Modal, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { SampleRequest } from '@/lib/domain/types';
import { textSearch, sortText, sortNumber } from '@/components/tableFilters';
import { useI18n } from '@/lib/i18n/context';

/** Chiều phân tích mở được bảng tổng hợp. */
export type DrillDim = 'brand' | 'season' | 'sampleRoom';

export interface DrillState {
  dim: DrillDim;
  value: string;
}

// Mỗi dòng là một giá trị của chiều (brand / season / sample room) với 2 chỉ số:
// số style phân biệt và tổng số lượng (pcs).
type Row = {
  key: string;
  label: string;
  styles: number; // số style phân biệt
  qty: number;    // tổng số lượng (pcs)
};

export const qtyOf = (r: SampleRequest) => (r.colorMatrix ?? []).reduce((a, c) => a + (c.qty || 0), 0);

export default function DrillDownModal({
  state, requests, onClose,
}: { state: DrillState | null; requests: SampleRequest[]; onClose: () => void }) {
  const { t } = useI18n();

  // Nhãn cột theo chiều đang xem.
  const dimLabel =
    state?.dim === 'brand' ? t('table.brand')
      : state?.dim === 'season' ? t('table.season')
        : t('detail.sampleRoom');

  const rows: Row[] = useMemo(() => {
    if (!state) return [];
    const dim = state.dim;
    const agg = new Map<string, { styles: Set<string>; qty: number }>();
    for (const r of requests) {
      const k = (r[dim] ?? '—') as string;
      const cur = agg.get(k) ?? { styles: new Set<string>(), qty: 0 };
      cur.styles.add(r.styleNo || '—');
      cur.qty += qtyOf(r);
      agg.set(k, cur);
    }
    return [...agg.entries()]
      .map(([label, v]) => ({ key: label, label, styles: v.styles.size, qty: v.qty }))
      .sort((a, b) => b.qty - a.qty || a.label.localeCompare(b.label));
  }, [state, requests]);

  const totalStyles = useMemo(() => new Set(requests.map((r) => r.styleNo || '—')).size, [requests]);
  const totalQty = rows.reduce((a, r) => a + r.qty, 0);

  const columns: ColumnsType<Row> = [
    {
      title: dimLabel,
      dataIndex: 'label',
      sorter: sortText<Row>((r) => r.label),
      ...textSearch<Row>('Search', (r) => r.label),
      render: (v: string) => <span className="text-sm font-semibold text-gray-900">{v}</span>,
    },
    {
      title: 'Styles', dataIndex: 'styles', width: 160, align: 'right',
      sorter: sortNumber<Row>((r) => r.styles),
      render: (n: number) => <span className="text-sm tabular-nums text-gray-700">{n}</span>,
    },
    {
      title: 'Quantity', dataIndex: 'qty', width: 160, align: 'right',
      defaultSortOrder: 'descend',
      sorter: sortNumber<Row>((r) => r.qty),
      render: (q: number) => <span className="text-sm font-semibold tabular-nums text-gray-900">{q}</span>,
    },
  ];

  return (
    <Modal
      open={state !== null}
      onCancel={onClose}
      footer={null}
      width={720}
      title={
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            {t('home.dim.' + (state?.dim ?? 'brand'))}
          </p>
          <p className="text-lg font-semibold text-gray-900">{dimLabel}</p>
        </div>
      }
    >
      <Table<Row>
        rowKey="key"
        size="small"
        dataSource={rows}
        columns={columns}
        pagination={false}
        scroll={{ y: 420 }}
        locale={{ emptyText: t('home.noData') }}
        rowClassName={(r) => (state && r.label === state.value ? 'bg-gray-50' : '')}
        summary={() => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0}>
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">{t('home.totalRow')}</span>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={1} align="right">
              <span className="text-sm font-bold tabular-nums text-gray-900">{totalStyles}</span>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={2} align="right">
              <span className="text-sm font-bold tabular-nums text-gray-900">{totalQty}</span>
            </Table.Summary.Cell>
          </Table.Summary.Row>
        )}
      />
    </Modal>
  );
}
