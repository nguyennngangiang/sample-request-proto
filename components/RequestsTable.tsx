'use client';

import { Table, Tag, Input } from 'antd';
import { SearchOutlined } from '@ant-design/icons';
import type { ColumnsType } from 'antd/es/table';
import type { TableProps } from 'antd';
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

  const brands = [...new Set(requests.map((r) => r.brand))].sort();
  const seasons = [...new Set(requests.map((r) => r.season))].sort();

  const columnTitle = !role || (role && deptOf(role) === 'merchandiser') ? t('table.createBy') : t('table.assignedList');

  const columns: ColumnsType<Row> = [
    {
      title: t('table.style'),
      dataIndex: 'styleNo',
      width: 300,
      filterIcon: (filtered) => <SearchOutlined style={{ color: filtered ? '#1f8f63' : undefined }} />,
      filterDropdown: ({ setSelectedKeys, selectedKeys, confirm, clearFilters }) => (
        <div style={{ padding: 4 }} onKeyDown={(e) => e.stopPropagation()}>
          <Input
            autoFocus
            allowClear
            placeholder={t('table.searchStyle')}
            value={selectedKeys[0] as string}
            onChange={(e) => { setSelectedKeys(e.target.value ? [e.target.value] : []); confirm({ closeDropdown: false }); }}
            onPressEnter={() => confirm()}
            onClear={() => { clearFilters?.(); confirm(); }}
            style={{ width: 180 }}
          />
        </div>
      ),
      onFilter: (value, r) => r.styleNo.toLowerCase().includes(String(value).toLowerCase()) || r.brand.toLowerCase().includes(String(value).toLowerCase()),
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
      filters: brands.map((b) => ({ text: b, value: b })),
      filterMultiple: false,
      onFilter: (value, r) => r.brand === value,
      render: (v) => <span className="text-xs text-gray-700">{v}</span>,
    },
    {
      title: t('table.season'),
      dataIndex: 'season',
      width: 100,
      filters: seasons.map((s) => ({ text: s, value: s })),
      filterMultiple: false,
      onFilter: (value, r) => r.season === value,
      render: (s) => <span className="text-xs text-gray-700">{s}</span>,
    },
    {
      title: t('table.status'),
      dataIndex: 'status',
      width: 180,
      filters: STATUSES.filter((s) => s !== 'Waiting SMV').map((s) => ({ text: t('status.' + s), value: s })),
      filterMultiple: false,
      onFilter: (value, r) => r.status === value,
      render: (status: RequestStatus) => {
        const c = getStatusColor(status);
        return <Tag style={{ backgroundColor: c.bg, color: c.text, border: 'none', borderRadius: 20, fontWeight: 600 }}>{t('status.' + status)}</Tag>;
      },
    },
    {
      title: t('table.startDate'),
      width: 120,
      sorter: (a, b) => ts(startDateOf(a)) - ts(startDateOf(b)),
      render: (_, r) => {
        const d = startDateOf(r);
        return <span className="text-xs text-gray-700">{d ? formatShort(d) : '—'}</span>;
      },
    },
    {
      title: t('table.endDate'),
      width: 120,
      sorter: (a, b) => ts(endDateOf(a)) - ts(endDateOf(b)),
      render: (_, r) => {
        const d = endDateOf(r);
        return <span className="text-xs text-gray-700">{d ? formatShort(d) : '—'}</span>;
      },
    },
    {
      title: columnTitle,
      width: 200,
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
      sorter: (a, b) => ts(a.internalDate) - ts(b.internalDate),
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
