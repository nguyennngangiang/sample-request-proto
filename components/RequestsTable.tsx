'use client';

import { Table, Tag } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { TableProps } from 'antd';
import { textSearch, valueFilter, distinct, sortText, sortDate } from '@/components/tableFilters';
import { SampleRequest, RequestStatus } from '@/lib/domain/types';
import { computeStatus, formatShort, getStatusColor, TODAY } from '@/lib/domain/utils';
import { deptOf } from '@/lib/domain/permissions';
import type { Role } from '@/lib/domain/session';
import { useI18n } from '@/lib/i18n/context';

// Ngày bắt đầu sớm nhất trong các assignment.
const startDateOf = (r: SampleRequest): string | undefined => {
  const ds = (r.sampleAssignments ?? []).map((a) => a.start).filter(Boolean) as string[];
  if (!ds.length) return undefined;
  return ds.reduce((min, d) => (new Date(d).getTime() < new Date(min).getTime() ? d : min));
};

// Ngày kết thúc (due) muộn nhất trong các assignment.
const endDateOf = (r: SampleRequest): string | undefined => {
  const ds = (r.sampleAssignments ?? []).map((a) => a.due).filter(Boolean) as string[];
  if (!ds.length) return undefined;
  return ds.reduce((max, d) => (new Date(d).getTime() > new Date(max).getTime() ? d : max));
};

// Get all unique makers assigned to a request across all color/size assignments
const assignedOf = (r: SampleRequest): string[] => {
  const makers = (r.sampleAssignments ?? []).flatMap((a) => a.makers ?? []);
  return [...new Set(makers)];
};

const getAssignedDisplay = (r: SampleRequest, role?: Role): string[] => {
  if (!role) return r.inCharge ? [r.inCharge] : [];
  const dept = deptOf(role);
  if (dept === 'pattern') return r.patternPic ? [r.patternPic] : [];
  if (dept === 'smv') return r.smvPic ? [r.smvPic] : [];
  if (dept === 'sample') return assignedOf(r);
  if (dept === 'merchandiser') return r.inCharge ? [r.inCharge] : [];
  return assignedOf(r);
};

const ts = (iso?: string): number => (iso ? new Date(iso + 'T00:00:00').getTime() : 0);

interface RequestsTableProps {
  requests: SampleRequest[];
  onRequestClick?: (id: string) => void;
  expandable?: TableProps<Row>['expandable'];
  role?: Role;
}

type Row = SampleRequest & { status: RequestStatus; overdue: boolean };

const STATUSES: RequestStatus[] = ['Waiting Fabric/Trim', 'Waiting SMV', 'Waiting Pattern', 'Ready to Sew'];

const RequestsTable = ({ requests, onRequestClick, expandable, role }: RequestsTableProps) => {
  const { t } = useI18n();
  const rows: Row[] = requests.map((r) => {
    const status = computeStatus(r);
    // Overdue tính theo Internal Requested Date (cột Due mới).
    const overdue = status !== 'Ready to Sew' && ts(r.internalDate) > 0 && ts(r.internalDate) < TODAY.getTime();
    return { ...r, status, overdue };
  });

  const columnTitle = !role || (role && deptOf(role) === 'merchandiser') ? t('table.createBy') : t('table.assignedList');

  // Mọi cột đều sort được; cột chữ tự do thì search trên header, cột tập giá trị thì lọc.
  const columns: ColumnsType<Row> = [
    {
      title: t('table.style'),
      dataIndex: 'styleNo',
      width: 300,
      sorter: sortText<Row>((r) => r.styleNo),
      ...textSearch<Row>(t('table.searchStyle'), (r) => [r.styleNo, r.id, r.brand]),
      render: (_, r) => (
        <div>
          <div className="text-sm font-semibold text-gray-900">{r.styleNo}</div>
          <div className="text-xs text-gray-500 font-mono">{r.id}</div>
        </div>
      ),
    },
    {
      title: t('table.brand'),
      dataIndex: 'brand',
      width: 150,
      sorter: sortText<Row>((r) => r.brand),
      ...valueFilter<Row>(distinct(rows, (r) => r.brand), (r) => r.brand),
      render: (v) => <span className="text-xs text-gray-700">{v}</span>,
    },
    {
      title: t('table.season'),
      dataIndex: 'season',
      width: 100,
      sorter: sortText<Row>((r) => r.season),
      ...valueFilter<Row>(distinct(rows, (r) => r.season), (r) => r.season),
      render: (s) => <span className="text-xs text-gray-700">{s}</span>,
    },
    {
      title: t('table.status'),
      dataIndex: 'status',
      width: 180,
      // Sort theo thứ tự luồng công việc, không theo alphabet.
      sorter: (a, b) => STATUSES.indexOf(a.status) - STATUSES.indexOf(b.status),
      ...valueFilter<Row>(STATUSES.filter((s) => s !== 'Waiting SMV'), (r) => r.status, { label: (s) => t('status.' + s) }),
      render: (status: RequestStatus) => {
        const c = getStatusColor(status);
        return <Tag style={{ backgroundColor: c.bg, color: c.text, border: 'none', borderRadius: 20, fontWeight: 600 }}>{t('status.' + status)}</Tag>;
      },
    },
    {
      title: t('table.startDate'),
      width: 120,
      sorter: sortDate<Row>((r) => startDateOf(r)),
      ...valueFilter<Row>(distinct(rows, (r) => startDateOf(r)), (r) => startDateOf(r) ?? '', { label: formatShort }),
      render: (_, r) => {
        const d = startDateOf(r);
        return <span className="text-xs text-gray-700">{d ? formatShort(d) : '—'}</span>;
      },
    },
    {
      title: t('table.endDate'),
      width: 120,
      sorter: sortDate<Row>((r) => endDateOf(r)),
      ...valueFilter<Row>(distinct(rows, (r) => endDateOf(r)), (r) => endDateOf(r) ?? '', { label: formatShort }),
      render: (_, r) => {
        const d = endDateOf(r);
        return <span className="text-xs text-gray-700">{d ? formatShort(d) : '—'}</span>;
      },
    },
    {
      title: columnTitle,
      width: 200,
      // Sort theo tên người đầu tiên hiển thị trong ô.
      sorter: sortText<Row>((r) => getAssignedDisplay(r, role)[0]),
      ...textSearch<Row>(t('table.searchPerson'), (r) => getAssignedDisplay(r, role)),
      render: (_, r) => {
        const people = getAssignedDisplay(r, role);
        if (!people.length) return <span className="text-xs text-gray-400">—</span>;
        return (
          <span style={{ display: 'flex', flexWrap: 'wrap', gap: 4 }}>
            {people.map((p) => (
              <Tag key={p} color="green" style={{ margin: 0 }}>{p}</Tag>
            ))}
          </span>
        );
      },
    },
    {
      title: t('table.internalDueDate'),
      dataIndex: 'internalDate',
      width: 200,
      defaultSortOrder: 'ascend',
      sorter: sortDate<Row>((r) => r.internalDate),
      ...valueFilter<Row>([t('table.overdueOnly'), t('table.onTime')], (r) => (r.overdue ? t('table.overdueOnly') : t('table.onTime')), { multiple: false }),
      render: (_, r) => (
        <span className={`text-xs font-medium ${r.overdue ? 'font-bold text-red-700' : 'text-gray-500'}`}>
          {r.overdue ? t('table.overdue') : ''}{r.internalDate ? formatShort(r.internalDate) : '—'}
        </span>
      ),
    },
  ];

  return (
    <Table<Row>
      rowKey="id"
      columns={columns}
      dataSource={rows}
      pagination={false}
      expandable={expandable}
      rowClassName={(r) => (r.overdue ? 'sr-row-overdue' : '')}
      onRow={onRequestClick ? (r) => ({ onClick: () => onRequestClick(r.id), style: { cursor: 'pointer' } }) : undefined}
      locale={{ emptyText: t('table.empty') }}
    />
  );
};

export default RequestsTable;
