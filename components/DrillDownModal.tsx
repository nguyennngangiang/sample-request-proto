'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { Modal, Table } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import { SampleRequest, RequestStatus } from '@/lib/domain/types';
import { computeStatus, getStatusColor } from '@/lib/domain/utils';
import { textSearch, valueFilter, distinct, sortText, sortNumber } from '@/components/tableFilters';
import { useI18n } from '@/lib/i18n/context';

/** Chiều phân tích mở được bảng chi tiết (chỉ 3 chiều có liên quan tới style qty). */
export type DrillDim = 'brand' | 'season' | 'sampleRoom';

export interface DrillState {
  dim: DrillDim;
  value: string;
}

type Row = {
  id: string;
  styleNo: string;
  brand: string;
  season: string;
  sampleRoom: string;
  qty: number;
  status: RequestStatus;
};

export const qtyOf = (r: SampleRequest) => (r.colorMatrix ?? []).reduce((a, c) => a + (c.qty || 0), 0);

export default function DrillDownModal({
  state, requests, onClose,
}: { state: DrillState | null; requests: SampleRequest[]; onClose: () => void }) {
  const { t } = useI18n();
  const router = useRouter();

  const rows: Row[] = useMemo(() => {
    if (!state) return [];
    return requests
      .filter((r) => (r[state.dim] ?? '') === state.value)
      .map((r) => ({
        id: r.id,
        styleNo: r.styleNo,
        brand: r.brand,
        season: r.season,
        sampleRoom: r.sampleRoom,
        qty: qtyOf(r),
        status: computeStatus(r),
      }))
      .sort((a, b) => b.qty - a.qty);
  }, [state, requests]);

  const totalQty = rows.reduce((a, r) => a + r.qty, 0);

  const columns: ColumnsType<Row> = [
    {
      title: t('table.style'),
      dataIndex: 'styleNo',
      sorter: sortText<Row>((r) => r.styleNo),
      ...textSearch<Row>(t('table.searchStyle'), (r) => [r.styleNo, r.id]),
      render: (_, r) => (
        <div>
          <div className="text-sm font-semibold text-gray-900">{r.styleNo}</div>
          <div className="text-xs text-gray-500 font-mono">{r.id}</div>
        </div>
      ),
    },
    {
      title: t('table.brand'), dataIndex: 'brand', width: 130,
      sorter: sortText<Row>((r) => r.brand),
      ...valueFilter<Row>(distinct(rows, (r) => r.brand), (r) => r.brand),
      render: (v) => <span className="text-xs text-gray-700">{v}</span>,
    },
    {
      title: t('table.season'), dataIndex: 'season', width: 100,
      sorter: sortText<Row>((r) => r.season),
      ...valueFilter<Row>(distinct(rows, (r) => r.season), (r) => r.season),
      render: (v) => <span className="text-xs text-gray-700">{v}</span>,
    },
    {
      title: t('detail.sampleRoom'), dataIndex: 'sampleRoom', width: 150,
      sorter: sortText<Row>((r) => r.sampleRoom),
      ...valueFilter<Row>(distinct(rows, (r) => r.sampleRoom), (r) => r.sampleRoom),
      render: (v) => <span className="text-xs text-gray-700">{v}</span>,
    },
    {
      title: t('detail.qty'), dataIndex: 'qty', width: 90, align: 'right',
      defaultSortOrder: 'descend',
      sorter: sortNumber<Row>((r) => r.qty),
      render: (q: number) => <span className="text-sm font-semibold tabular-nums text-gray-900">{q}</span>,
    },
    {
      title: t('table.status'), dataIndex: 'status', width: 170,
      sorter: sortText<Row>((r) => r.status),
      ...valueFilter<Row>(distinct(rows, (r) => r.status), (r) => r.status, { label: (s) => t('status.' + s) }),
      // Pill bằng span (không dùng antd Tag) — giống RequestsTable.
      render: (status: RequestStatus) => {
        const c = getStatusColor(status);
        return (
          <span
            className="inline-block text-xs font-semibold"
            style={{ backgroundColor: c.bg, color: c.text, borderRadius: 20, padding: '2px 10px', whiteSpace: 'nowrap' }}
          >
            {t('status.' + status)}
          </span>
        );
      },
    },
  ];

  return (
    <Modal
      open={state !== null}
      onCancel={onClose}
      footer={null}
      width={980}
      title={
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            {t('home.dim.' + (state?.dim ?? 'brand'))}
          </p>
          <p className="text-lg font-semibold text-gray-900">{state?.value}</p>
        </div>
      }
    >
      <p className="text-xs font-semibold uppercase tracking-widest text-gray-500 mb-3">
        {t('home.drillSummary', { requests: String(rows.length), qty: String(totalQty) })}
      </p>
      <Table<Row>
        rowKey="id"
        size="small"
        dataSource={rows}
        columns={columns}
        pagination={false}
        scroll={{ y: 420 }}
        locale={{ emptyText: t('home.noData') }}
        onRow={(r) => ({ onClick: () => router.push('/requests/' + r.id), style: { cursor: 'pointer' } })}
        summary={() => (
          <Table.Summary.Row>
            <Table.Summary.Cell index={0} colSpan={4}>
              <span className="text-xs font-semibold uppercase tracking-wider text-gray-500">{t('home.totalRow')}</span>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={4} align="right">
              <span className="text-sm font-bold tabular-nums text-gray-900">{totalQty}</span>
            </Table.Summary.Cell>
            <Table.Summary.Cell index={5} />
          </Table.Summary.Row>
        )}
      />
    </Modal>
  );
}
