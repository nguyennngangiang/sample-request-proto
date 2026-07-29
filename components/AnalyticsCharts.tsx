'use client';

import { useMemo } from 'react';
import { Card, Empty } from 'antd';
import dayjs from 'dayjs';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';
import type { ChartOptions } from 'chart.js';
import { SampleRequest } from '@/lib/domain/types';
import { CHART_PALETTE, computeStatus, getStatusColor, STATUS_ORDER } from '@/lib/domain/utils';
import type { RequestStatus } from '@/lib/domain/types';
import { useI18n } from '@/lib/i18n/context';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, Tooltip, Legend);

/** Khoảng ngày lọc (theo Buyer's requested date). `null` = không lọc. */
export type DateRange = [string, string] | null;

// Lọc request theo khoảng ngày (bao gồm cả 2 đầu), dựa trên buyerDate.
function filterByRange(requests: SampleRequest[], range: DateRange): SampleRequest[] {
  if (!range) return requests;
  const [from, to] = range;
  return requests.filter((r) => {
    if (!r.buyerDate) return false;
    const d = dayjs(r.buyerDate);
    return d.isValid() && !d.isBefore(dayjs(from), 'day') && !d.isAfter(dayjs(to), 'day');
  });
}

// Đếm số request theo một khóa phân loại, giữ thứ tự labels truyền vào.
function countBy(requests: SampleRequest[], labels: string[], pick: (r: SampleRequest) => string) {
  return labels.map((l) => requests.filter((r) => pick(r) === l).length);
}

// Tổng số lượng (colorMatrix qty) theo style, lấy top N.
function topStylesByQty(requests: SampleRequest[], topN = 10) {
  const agg = new Map<string, number>();
  for (const r of requests) {
    const style = r.styleNo || '—';
    const qty = (r.colorMatrix ?? []).reduce((a, c) => a + (c.qty || 0), 0);
    agg.set(style, (agg.get(style) ?? 0) + qty);
  }
  const sorted = [...agg.entries()]
    .filter(([, v]) => v > 0)
    .sort((a, b) => b[1] - a[1])
    .slice(0, topN);
  return { labels: sorted.map((s) => s[0]), counts: sorted.map((s) => s[1]) };
}

const STATUSES: RequestStatus[] = STATUS_ORDER;

const tooltipStyle = {
  backgroundColor: '#1f2937',
  padding: 10,
  cornerRadius: 6,
  titleFont: { size: 12 },
  bodyFont: { size: 12 },
};

// Bar dọc (cột đứng).
const barOptions = (): ChartOptions<'bar'> => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: tooltipStyle },
  scales: {
    x: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#6b7280' } },
    y: {
      beginAtZero: true,
      ticks: { precision: 0, font: { size: 11 }, color: '#6b7280' },
      grid: { color: '#f0f0f0' },
    },
  },
});

// Bar ngang (dễ đọc nhãn dài như tên phòng mẫu / merchandiser).
const horizontalBarOptions = (): ChartOptions<'bar'> => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: { legend: { display: false }, tooltip: tooltipStyle },
  scales: {
    x: {
      beginAtZero: true,
      ticks: { precision: 0, font: { size: 11 }, color: '#6b7280' },
      grid: { color: '#f0f0f0' },
    },
    y: { grid: { display: false }, ticks: { font: { size: 11 }, color: '#6b7280' } },
  },
});

// Doughnut: legend bên phải.
const doughnutOptions = (): ChartOptions<'doughnut'> => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      position: 'right',
      labels: { font: { size: 11 }, color: '#6b7280', boxWidth: 12, padding: 8 },
    },
    tooltip: tooltipStyle,
  },
});

const CHART_H = 240;

const ChartCard = ({
  title,
  total,
  hasData,
  noDataText,
  children,
}: {
  title: string;
  total: number;
  hasData: boolean;
  noDataText: string;
  children: React.ReactNode;
}) => (
  <Card
    size="small"
    title={<span className="text-xs font-bold uppercase tracking-wide text-gray-600">{title}</span>}
    extra={
      <span className="text-xs font-bold text-gray-500 tabular-nums">
        {total.toLocaleString()}
      </span>
    }
  >
    <div style={{ height: CHART_H }}>
      {hasData ? children : <Empty description={noDataText} image={Empty.PRESENTED_IMAGE_SIMPLE} />}
    </div>
  </Card>
);

const AnalyticsCharts = ({ requests, range }: { requests: SampleRequest[]; range: DateRange }) => {
  const { t } = useI18n();

  // Bộ lọc thời gian áp cho CẢ 5 chart: lọc tập request theo khoảng ngày trước.
  const filtered = useMemo(() => filterByRange(requests, range), [requests, range]);

  const brands = useMemo(() => [...new Set(filtered.map((r) => r.brand))].sort(), [filtered]);
  const rooms = useMemo(() => [...new Set(filtered.map((r) => r.sampleRoom))].sort(), [filtered]);
  const mers = useMemo(() => [...new Set(filtered.map((r) => r.inCharge))].sort(), [filtered]);

  const statusCounts = useMemo(
    () => STATUSES.map((s) => filtered.filter((r) => computeStatus(r) === s).length),
    [filtered],
  );
  const brandCounts = useMemo(() => countBy(filtered, brands, (r) => r.brand), [filtered, brands]);
  const roomCounts = useMemo(() => countBy(filtered, rooms, (r) => r.sampleRoom), [filtered, rooms]);
  const merCounts = useMemo(() => countBy(filtered, mers, (r) => r.inCharge), [filtered, mers]);
  const style = useMemo(() => topStylesByQty(filtered), [filtered]);

  const statusData = {
    labels: STATUSES.map((s) => t('status.' + s)),
    datasets: [
      {
        data: statusCounts,
        backgroundColor: STATUSES.map((s) => getStatusColor(s).dot),
        borderColor: '#fff',
        borderWidth: 2,
      },
    ],
  };

  const brandData = {
    labels: brands,
    datasets: [
      {
        data: brandCounts,
        backgroundColor: brands.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]),
        borderColor: '#fff',
        borderWidth: 2,
      },
    ],
  };

  const roomData = {
    labels: rooms,
    datasets: [
      {
        label: t('home.requestCount'),
        data: roomCounts,
        backgroundColor: rooms.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]),
        borderRadius: 4,
        maxBarThickness: 28,
      },
    ],
  };

  const merData = {
    labels: mers,
    datasets: [
      {
        label: t('home.requestCount'),
        data: merCounts,
        backgroundColor: mers.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]),
        borderRadius: 4,
        maxBarThickness: 28,
      },
    ],
  };

  const styleData = {
    labels: style.labels,
    datasets: [
      {
        label: t('home.quantity'),
        data: style.counts,
        backgroundColor: style.labels.map((_, i) => CHART_PALETTE[i % CHART_PALETTE.length]),
        borderRadius: 4,
        maxBarThickness: 36,
      },
    ],
  };

  return (
    <div className="mb-4">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        <ChartCard title={t('home.byStatus')} total={filtered.length} hasData={statusCounts.some((c) => c > 0)} noDataText={t('home.noData')}>
          <Doughnut data={statusData} options={doughnutOptions()} />
        </ChartCard>
        <ChartCard title={t('home.byBrand')} total={filtered.length} hasData={brands.length > 0} noDataText={t('home.noData')}>
          <Doughnut data={brandData} options={doughnutOptions()} />
        </ChartCard>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3">
        <ChartCard title={t('home.bySampleRoom')} total={filtered.length} hasData={rooms.length > 0} noDataText={t('home.noData')}>
          <Bar data={roomData} options={horizontalBarOptions()} />
        </ChartCard>
        <ChartCard title={t('home.byMerchandiser')} total={filtered.length} hasData={mers.length > 0} noDataText={t('home.noData')}>
          <Bar data={merData} options={horizontalBarOptions()} />
        </ChartCard>
        <ChartCard title={t('home.chartStyleTitle')} total={style.counts.reduce((a, b) => a + b, 0)} hasData={style.labels.length > 0} noDataText={t('home.noData')}>
          <Bar data={styleData} options={barOptions()} />
        </ChartCard>
      </div>
    </div>
  );
};

export default AnalyticsCharts;
