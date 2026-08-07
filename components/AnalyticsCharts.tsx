'use client';

import { useMemo, useState } from 'react';
import { Card, Empty, Select } from 'antd';
import dayjs from 'dayjs';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  BarElement,
  ArcElement,
  PointElement,
  LineElement,
  Filler,
  Tooltip,
  Legend,
} from 'chart.js';
import { Bar, Doughnut, Line, Pie } from 'react-chartjs-2';
import type { ChartOptions, Plugin, ChartEvent, ActiveElement } from 'chart.js';
import { SampleRequest } from '@/lib/domain/types';
import { CHART_PALETTE, computeStatus, getStatusColor, isSubconRoom, parseCost, STATUS_ORDER, totalCost } from '@/lib/domain/utils';
import type { RequestStatus } from '@/lib/domain/types';
import DrillDownModal, { qtyOf, type DrillState, type DrillDim } from '@/components/DrillDownModal';
import { useI18n } from '@/lib/i18n/context';
import { useSession } from '@/lib/hooks/useSession';
import { can } from '@/lib/domain/permissions';

ChartJS.register(CategoryScale, LinearScale, BarElement, ArcElement, PointElement, LineElement, Filler, Tooltip, Legend);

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

// Gom theo một chiều: trả về nhãn + số request + tổng pcs, sắp theo pcs giảm dần.
function groupBy(requests: SampleRequest[], pick: (r: SampleRequest) => string) {
  const agg = new Map<string, { count: number; qty: number }>();
  for (const r of requests) {
    const k = pick(r) || '—';
    const cur = agg.get(k) ?? { count: 0, qty: 0 };
    agg.set(k, { count: cur.count + 1, qty: cur.qty + qtyOf(r) });
  }
  return [...agg.entries()]
    .sort((a, b) => b[1].qty - a[1].qty || a[0].localeCompare(b[0]))
    .map(([label, v]) => ({ label, ...v }));
}

// ---- Màu ----
// Một series = một hue (sequential). Nhãn trục đã mang danh tính nên không cần
// nhiều màu; giữ hue cố định để bộ lọc thay đổi số cột cũng không đổi màu.
const ONE_HUE = CHART_PALETTE[0];

const tooltipStyle = {
  backgroundColor: '#1f2937',
  padding: 10,
  cornerRadius: 6,
  titleFont: { size: 12 },
  bodyFont: { size: 12 },
};

/**
 * Nhãn giá trị vẽ trực tiếp cạnh đầu mỗi cột — bắt buộc vì palette có cặp màu
 * dưới ngưỡng 3:1 so với nền (dataviz: WARN contrast phải bù bằng nhãn hoặc bảng).
 * Tự vẽ bằng plugin ~20 dòng, không thêm dependency.
 */
/** Số tiền lớn rút gọn để nhãn/trục không bị chen nhau (185.000.000 → 185M). */
const compact = (v: number) => {
  const a = Math.abs(v);
  if (a >= 1e9) return `${(v / 1e9).toFixed(a >= 1e10 ? 0 : 1)}B`;
  if (a >= 1e6) return `${(v / 1e6).toFixed(a >= 1e7 ? 0 : 1)}M`;
  if (a >= 1e4) return `${Math.round(v / 1e3)}K`;
  return v.toLocaleString();
};

const valueLabels: Plugin<'bar'> = {
  id: 'valueLabels',
  afterDatasetsDraw(chart) {
    const { ctx } = chart;
    const horizontal = chart.options.indexAxis === 'y';
    // Stacked: mỗi phân khúc nằm giữa `base` và `x` → vẽ nhãn ở giữa phân khúc,
    // nếu vẽ ở đầu thì nhãn của phân khúc cuối bị đẩy ra ngoài vùng chart.
    const stacked = !!chart.options.scales?.x?.stacked;
    ctx.save();
    ctx.font = '600 11px "IBM Plex Sans", system-ui, sans-serif';
    ctx.textBaseline = 'middle';
    chart.data.datasets.forEach((ds, di) => {
      const meta = chart.getDatasetMeta(di);
      if (meta.hidden) return;
      meta.data.forEach((el, i) => {
        const v = Number(ds.data[i] ?? 0);
        if (!v) return;
        const text = compact(v);
        const bar = el as unknown as { x: number; y: number; base: number };
        if (stacked) {
          // Phân khúc quá hẹp thì bỏ nhãn, tránh các số đè lên nhau.
          if (Math.abs(bar.x - bar.base) < 24) return;
          // Trên nền màu đậm → chữ trắng để vẫn đọc được.
          ctx.fillStyle = '#fff';
          ctx.textAlign = 'center';
          ctx.fillText(text, (bar.base + bar.x) / 2, bar.y);
          return;
        }
        ctx.fillStyle = '#4b5560';
        if (horizontal) {
          ctx.textAlign = 'left';
          ctx.fillText(text, bar.x + 6, bar.y);
        } else {
          ctx.textAlign = 'center';
          ctx.fillText(text, bar.x, bar.y - 9);
        }
      });
    });
    ctx.restore();
  },
};

const axisTicks = { font: { size: 11 }, color: '#6b7280' } as const;

// Bar dọc (cột đứng) — chừa chỗ trên cùng cho nhãn giá trị.
const columnOptions = (onClick?: ChartOptions<'bar'>['onClick']): ChartOptions<'bar'> => ({
  responsive: true,
  maintainAspectRatio: false,
  onClick,
  layout: { padding: { top: 18 } },
  plugins: { legend: { display: false }, tooltip: tooltipStyle },
  scales: {
    x: { grid: { display: false }, ticks: axisTicks },
    y: { beginAtZero: true, ticks: { ...axisTicks, precision: 0 }, grid: { color: '#f0f0f0' } },
  },
});

// Bar ngang — dễ đọc nhãn dài (tên phòng mẫu, trạng thái, brand).
const barOptions = (onClick?: ChartOptions<'bar'>['onClick']): ChartOptions<'bar'> => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  onClick,
  layout: { padding: { right: 34 } },
  plugins: { legend: { display: false }, tooltip: tooltipStyle },
  scales: {
    x: { beginAtZero: true, ticks: { ...axisTicks, precision: 0 }, grid: { color: '#f0f0f0' } },
    y: { grid: { display: false }, ticks: axisTicks },
  },
});

/**
 * Stacked bar ngang MỘT dòng — part-to-whole cho ít hạng mục (chi phí theo hạng mục).
 * Không trục, không legend riêng: danh sách số tiền bên dưới vừa là legend vừa là chỗ
 * đọc số chính xác (bắt buộc, vì nhãn trong phân khúc chỉ ghi dạng rút gọn 185M).
 */
const stackedShareOptions = (label: (i: number) => string): ChartOptions<'bar'> => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
    tooltip: { ...tooltipStyle, callbacks: { title: () => '', label: (ctx) => label(ctx.datasetIndex) } },
  },
  scales: {
    x: { stacked: true, beginAtZero: true, display: false },
    y: { stacked: true, display: false },
  },
});

// Pie — part-to-whole cho trạng thái (tỉ lệ request ở từng khâu).
const pieOptions = (total: number): ChartOptions<'pie'> => ({
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'right', labels: { font: { size: 11 }, color: '#6b7280', boxWidth: 12, padding: 8 } },
    tooltip: {
      ...tooltipStyle,
      callbacks: {
        label: (ctx: { label?: string; parsed: number }) => {
          const pct = total ? Math.round((ctx.parsed / total) * 100) : 0;
          return `${ctx.label}: ${ctx.parsed} (${pct}%)`;
        },
      },
    },
  },
});

// Doughnut — part-to-whole với ít hạng mục, nhãn dài (phòng mẫu).
const doughnutOptions = (onClick?: ChartOptions<'doughnut'>['onClick']): ChartOptions<'doughnut'> => ({
  responsive: true,
  maintainAspectRatio: false,
  onClick,
  cutout: '58%',
  plugins: {
    legend: { position: 'right', labels: { font: { size: 11 }, color: '#6b7280', boxWidth: 12, padding: 8 } },
    tooltip: tooltipStyle,
  },
});

// Area line — mùa là một trục có thứ tự thời gian, xem xu hướng tăng/giảm.
const areaOptions = (onClick?: ChartOptions<'line'>['onClick']): ChartOptions<'line'> => ({
  responsive: true,
  maintainAspectRatio: false,
  onClick,
  // Vùng bấm/hover rộng bằng cả cột chứ không phải đúng cái điểm 5px.
  interaction: { mode: 'index', intersect: false },
  layout: { padding: { top: 18, right: 12 } },
  plugins: { legend: { display: false }, tooltip: tooltipStyle },
  scales: {
    x: { grid: { display: false }, ticks: axisTicks },
    y: { beginAtZero: true, ticks: { ...axisTicks, precision: 0 }, grid: { color: '#f0f0f0' } },
  },
});

const CHART_H = 240;

const ChartCard = ({
  title, meta, hasData, noDataText, children, action, height = CHART_H,
}: {
  title: string;
  meta: string;
  hasData: boolean;
  noDataText: string;
  children: React.ReactNode;
  action?: React.ReactNode;
  // Card cần chỗ cho danh sách (không phải canvas) thì cao hơn mặc định.
  height?: number;
}) => (
  <Card
    size="small"
    title={<span className="text-xs font-bold uppercase tracking-wide text-gray-600">{title}</span>}
    extra={action ?? <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 tabular-nums">{meta}</span>}
  >
    <div style={{ height }}>
      {hasData ? children : <Empty description={noDataText} image={Empty.PRESENTED_IMAGE_SIMPLE} />}
    </div>
  </Card>
);

const AnalyticsCharts = ({ requests, range }: { requests: SampleRequest[]; range: DateRange }) => {
  const { t } = useI18n();
  const [drill, setDrill] = useState<DrillState | null>(null);

  // Bộ lọc thời gian áp cho TẤT CẢ chart: lọc tập request theo khoảng ngày trước.
  const filtered = useMemo(() => filterByRange(requests, range), [requests, range]);

  const totalQty = useMemo(() => filtered.reduce((a, r) => a + qtyOf(r), 0), [filtered]);
  const pcs = (n: number) => `${n.toLocaleString()} ${t('home.pcs')}`;
  const reqs = (n: number) => `${n.toLocaleString()} ${t('home.requests')}`;

  const statusSlices = useMemo(
    () =>
      STATUS_ORDER.map((s) => ({
        status: s as RequestStatus,
        count: filtered.filter((r) => computeStatus(r) === s).length,
      })).filter((s) => s.count > 0),
    [filtered],
  );
  const byBrand = useMemo(() => groupBy(filtered, (r) => r.brand), [filtered]);
  const bySeason = useMemo(
    // Mùa sắp theo thứ tự thời gian (26SS trước 26FW) chứ không theo số lượng.
    () => groupBy(filtered, (r) => r.season).sort((a, b) => a.label.localeCompare(b.label)),
    [filtered],
  );
  const byRoom = useMemo(() => groupBy(filtered, (r) => r.sampleRoom), [filtered]);

  /**
   * Màu gắn với ĐỐI TƯỢNG, không gắn với thứ hạng: khoá màu theo vị trí trong danh
   * sách tên (lấy từ tập CHƯA lọc) nên đổi bộ lọc, đổi thứ tự cột thì màu vẫn giữ nguyên.
   */
  const hueOf = useMemo(() => {
    const keys = (pick: (r: SampleRequest) => string) => [...new Set(requests.map(pick))].sort();
    const roomKeys = keys((r) => r.sampleRoom);
    return {
      room: (name: string) => CHART_PALETTE[Math.max(0, roomKeys.indexOf(name)) % CHART_PALETTE.length],
    };
  }, [requests]);

  // ---- Cost: tách theo loại tiền, không bao giờ cộng gộp ----
  const currencies = useMemo(() => {
    const agg = new Map<string, number>();
    for (const r of filtered) {
      const c = totalCost(r);
      if (!c) continue;
      const cur = r.requestCurrency || '—';
      agg.set(cur, (agg.get(cur) ?? 0) + c);
    }
    return [...agg.entries()].sort((a, b) => b[1] - a[1]);
  }, [filtered]);
  const [currency, setCurrency] = useState<string | null>(null);
  const activeCurrency = currency && currencies.some(([c]) => c === currency) ? currency : currencies[0]?.[0] ?? null;
  /**
   * Tiền gom theo BRAND, xếp hạng giảm dần (chỉ loại tiền đang chọn).
   * Nhiều hạng mục mà số nào cũng cần đọc chính xác (tiền) → bảng + bar nền,
   * không phải bar chart với nhãn rút gọn kiểu 216M.
   */
  const costByBrand = useMemo(() => {
    if (!activeCurrency) return [];
    const agg = new Map<string, { cost: number; count: number }>();
    for (const r of filtered) {
      if ((r.requestCurrency || '—') !== activeCurrency) continue;
      const c = totalCost(r);
      if (c <= 0) continue;
      const k = r.brand || '—';
      const cur = agg.get(k) ?? { cost: 0, count: 0 };
      agg.set(k, { cost: cur.cost + c, count: cur.count + 1 });
    }
    return [...agg.entries()]
      .map(([brand, v]) => ({ brand, ...v }))
      .sort((a, b) => b.cost - a.cost || a.brand.localeCompare(b.brand));
  }, [filtered, activeCurrency]);
  // Bar dài nhất = brand tốn nhiều tiền nhất của loại tiền đang chọn.
  const costMax = costByBrand[0]?.cost ?? 0;
  // Meta của card đếm request đã gom vào, không phải số brand.
  const costRequestCount = costByBrand.reduce((a, b) => a + b.count, 0);

  /**
   * Chi phí gom theo HẠNG MỤC (in/thêu · vải/phụ liệu · may mẫu) của loại tiền đang chọn.
   * May mẫu chỉ tính cho phòng subcon — giống totalCost(), để 3 hạng mục cộng lại đúng
   * bằng tổng của loại tiền đó ở ô số phía trên.
   */
  const costTypeSums = useMemo(() => {
    const sums = { print: 0, fabricTrim: 0, sampling: 0 };
    if (!activeCurrency) return sums;
    for (const r of filtered) {
      if ((r.requestCurrency || '—') !== activeCurrency) continue;
      sums.print += parseCost(r.printCost);
      sums.fabricTrim += parseCost(r.fabricTrimCost);
      if (isSubconRoom(r.sampleRoom)) sums.sampling += parseCost(r.samplingCost);
    }
    return sums;
  }, [filtered, activeCurrency]);
  // Màu gắn với HẠNG MỤC (thứ tự cố định), không gắn với thứ hạng: bỏ bộ lọc làm mất
  // một hạng mục thì các hạng mục còn lại vẫn giữ nguyên màu.
  const costTypeRows = [
    { key: 'print', label: t('home.costTypePrint'), color: CHART_PALETTE[0], value: costTypeSums.print },
    { key: 'fabricTrim', label: t('home.costTypeFabricTrim'), color: CHART_PALETTE[1], value: costTypeSums.fabricTrim },
    { key: 'sampling', label: t('home.costTypeSampling'), color: CHART_PALETTE[2], value: costTypeSums.sampling },
  ].filter((row) => row.value > 0);
  const costTypeTotal = costTypeRows.reduce((a, row) => a + row.value, 0);
  const costTypeShare = (v: number) => (costTypeTotal ? Math.round((v / costTypeTotal) * 100) : 0);

  // Bấm vào một cột → mở bảng chi tiết (chỉ 3 chiều có liên quan style qty).
  const openDrill = (dim: DrillDim, labels: string[]) =>
    ((_e: ChartEvent, els: ActiveElement[]) => {
      if (!els.length) return;
      const label = labels[els[0].index];
      if (label && label !== '—') setDrill({ dim, value: label });
    }) as unknown as ChartOptions<'bar'>['onClick'];

  const oneSeries = (labels: string[], data: number[], color = ONE_HUE) => ({
    labels,
    datasets: [{ data, backgroundColor: color, borderRadius: 4, maxBarThickness: 26 }],
  });

  // Tooltip cho 3 chiều đo bằng pcs: hiện thêm số request để không đọc lẫn measure.
  const withCounts = (
    rows: { label: string; count: number; qty: number }[],
    onClick: ChartOptions<'bar'>['onClick'],
    kind: 'bar' | 'column' | 'line' | 'doughnut',
  ) => {
    const opts =
      kind === 'bar' ? barOptions(onClick)
      : kind === 'column' ? columnOptions(onClick)
      : kind === 'line' ? (areaOptions(onClick as ChartOptions<'line'>['onClick']) as unknown as ChartOptions<'bar'>)
      : (doughnutOptions(onClick as ChartOptions<'doughnut'>['onClick']) as unknown as ChartOptions<'bar'>);
    return {
      ...opts,
      plugins: {
        ...opts.plugins,
        tooltip: {
          ...tooltipStyle,
          callbacks: {
            label: (ctx: { dataIndex: number }) => {
              const row = rows[ctx.dataIndex];
              return row ? `${reqs(row.count)} · ${pcs(row.qty)}` : '';
            },
          },
        },
      },
    } as ChartOptions<'bar'>;
  };

  const clickable = 'cursor-pointer';
  const { session } = useSession();
  // Chi phí là thông tin thương mại → chỉ Manager & Admin (quyền viewCostByRequest) mới xem.
  const canViewCost = !!session && can(session.role, 'viewCostByRequest');
  return (
    <div className="mb-4">
      {/* Hàng 1: trạng thái (dải pipeline part-to-whole) + brand (bar ngang) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        <ChartCard title={t('home.byStatus')} meta={reqs(filtered.length)} hasData={statusSlices.length > 0} noDataText={t('home.noData')}>
          {/* Pie: tỉ lệ request ở từng khâu trong luồng việc. Bỏ stage rỗng để
              legend không bị loãng. */}
          <Pie
            data={{
              labels: statusSlices.map((s) => t('status.' + s.status)),
              datasets: [{
                data: statusSlices.map((s) => s.count),
                // Màu trạng thái là bộ màu riêng (reserved), không lấy từ categorical.
                backgroundColor: statusSlices.map((s) => getStatusColor(s.status).dot),
                borderColor: '#fff',
                borderWidth: 2,
              }],
            }}
            options={pieOptions(filtered.length)}
          />
        </ChartCard>

        <ChartCard title={t('home.byBrand')} meta={pcs(totalQty)} hasData={byBrand.length > 0} noDataText={t('home.noData')}>
          <div className={clickable} style={{ height: '100%' }}>
            <Bar
              data={oneSeries(byBrand.map((b) => b.label), byBrand.map((b) => b.qty))}
              options={withCounts(byBrand, openDrill('brand', byBrand.map((b) => b.label)), 'bar')}
              plugins={[valueLabels]}
            />
          </div>
        </ChartCard>
      </div>

      {/* Hàng 2: mùa (area line) · phòng mẫu (doughnut) */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3 mb-3">
        <ChartCard title={t('home.bySeason')} meta={pcs(totalQty)} hasData={bySeason.length > 0} noDataText={t('home.noData')}>
          {/* Mùa là trục có thứ tự thời gian → area line cho thấy xu hướng giữa các mùa. */}
          <div className={clickable} style={{ height: '100%' }}>
            <Line
              data={{
                labels: bySeason.map((s) => s.label),
                datasets: [{
                  data: bySeason.map((s) => s.qty),
                  borderColor: ONE_HUE,
                  borderWidth: 2,
                  backgroundColor: `${ONE_HUE}22`,
                  fill: true,
                  tension: 0.3,
                  pointRadius: 5,
                  pointHoverRadius: 7,
                  pointBackgroundColor: ONE_HUE,
                  pointBorderColor: '#fff',
                  pointBorderWidth: 2,
                }],
              }}
              options={withCounts(bySeason, openDrill('season', bySeason.map((s) => s.label)), 'line') as ChartOptions<'line'>}
              plugins={[valueLabels as unknown as Plugin<'line'>]}
            />
          </div>
        </ChartCard>

        <ChartCard title={t('home.bySampleRoom')} meta={pcs(totalQty)} hasData={byRoom.length > 0} noDataText={t('home.noData')}>
          {/* Ít hạng mục + part-to-whole (mẫu chia cho các phòng) → doughnut. */}
          <div className={clickable} style={{ height: '100%' }}>
            <Doughnut
              data={{
                labels: byRoom.map((r) => r.label),
                datasets: [{
                  data: byRoom.map((r) => r.qty),
                  backgroundColor: byRoom.map((r) => hueOf.room(r.label)),
                  borderColor: '#fff',
                  borderWidth: 2,
                }],
              }}
              options={withCounts(byRoom, openDrill('sampleRoom', byRoom.map((r) => r.label)), 'doughnut') as ChartOptions<'doughnut'>}
            />
          </div>
        </ChartCard>

      </div>

      {/* Hàng 3: chi phí (tách theo loại tiền) — theo brand · theo hạng mục */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        {canViewCost && (
        <ChartCard
          title={t('home.byCost')}
          meta=""
          height={340}
          hasData={costByBrand.length > 0}
          noDataText={t('home.noData')}
          action={
            currencies.length > 1 ? (
              <Select
                size="small"
                value={activeCurrency}
                onChange={setCurrency}
                style={{ width: 92 }}
                options={currencies.map(([c]) => ({ label: c, value: c }))}
              />
            ) : undefined
          }
        >
          <div className="flex h-full flex-col">
            {/* Mỗi loại tiền một ô số riêng — cộng gộp 2 loại tiền là vô nghĩa. */}
            <div className="flex flex-wrap gap-x-8 gap-y-2 pb-3 mb-1 border-b border-gray-100">
              {currencies.map(([cur, sum]) => (
                <div key={cur}>
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{cur}</p>
                  <p className="text-lg font-bold tabular-nums text-gray-900">{sum.toLocaleString()}</p>
                </div>
              ))}
            </div>
            <div className="flex items-baseline justify-between mb-1">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                {t('home.costByBrand', { currency: activeCurrency ?? '' })}
              </p>
              <p className="text-[11px] text-gray-400 tabular-nums">{reqs(costRequestCount)}</p>
            </div>
            {/* Mỗi dòng một brand: bar nền cho độ lớn, số tiền in đầy đủ để đọc
                chính xác. Bấm dòng → mở bảng tổng hợp theo brand. */}
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-gray-50">
              {costByBrand.map((b) => {
                const open = () => { if (b.brand !== '—') setDrill({ dim: 'brand', value: b.brand }); };
                return (
                  <div
                    key={b.brand}
                    role="button"
                    tabIndex={0}
                    onClick={open}
                    onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') open(); }}
                    className="grid grid-cols-[minmax(140px,1.1fr)_2fr_minmax(120px,auto)] items-center gap-3 py-1.5 px-1 cursor-pointer hover:bg-gray-50"
                  >
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-gray-900">{b.brand}</p>
                      <p className="truncate text-[11px] text-gray-400">{reqs(b.count)}</p>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                      <div
                        className="h-full rounded-full"
                        style={{ width: `${costMax ? (b.cost / costMax) * 100 : 0}%`, background: ONE_HUE }}
                      />
                    </div>
                    <p className="text-right text-sm font-semibold tabular-nums text-gray-900">
                      {b.cost.toLocaleString()}
                      <span className="ml-1.5 text-[11px] font-normal text-gray-400">{activeCurrency}</span>
                    </p>
                  </div>
                );
              })}
            </div>
          </div>
        </ChartCard>
        )}

        {canViewCost && (
        <ChartCard
          title={t('home.byCostType')}
          meta={activeCurrency ?? ''}
          height={340}
          hasData={costTypeTotal > 0}
          noDataText={t('home.noData')}
        >
          <div className="flex h-full flex-col">
            <div className="flex items-baseline justify-between mb-1">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">
                {t('home.costByType', { currency: activeCurrency ?? '' })}
              </p>
              <p className="text-[11px] text-gray-400 tabular-nums">{reqs(costRequestCount)}</p>
            </div>
            {/* Part-to-whole ít hạng mục → một stacked bar ngang. Nhãn trong phân khúc
                là số rút gọn; số chính xác đọc ở danh sách bên dưới. */}
            <div style={{ height: 64 }}>
              <Bar
                data={{
                  labels: [''],
                  datasets: costTypeRows.map((row) => ({
                    label: row.label,
                    data: [row.value],
                    backgroundColor: row.color,
                    // Viền màu nền = khe 2px tách các phân khúc.
                    borderColor: '#fff',
                    borderWidth: 2,
                    borderRadius: 4,
                    maxBarThickness: 24,
                  })),
                }}
                options={stackedShareOptions((i) => {
                  const row = costTypeRows[i];
                  if (!row) return '';
                  return `${row.label}: ${row.value.toLocaleString()} ${activeCurrency ?? ''} (${costTypeShare(row.value)}%)`;
                })}
                plugins={[valueLabels]}
              />
            </div>
            {/* Danh sách vừa là legend (ô màu + tên) vừa là chỗ đọc số tiền chính xác. */}
            <div className="flex-1 min-h-0 overflow-y-auto divide-y divide-gray-50">
              {costTypeRows.map((row) => (
                <div
                  key={row.key}
                  className="grid grid-cols-[1fr_44px_minmax(120px,auto)] items-center gap-3 py-1.5 px-1"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <span className="h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: row.color }} />
                    <p className="truncate text-sm font-semibold text-gray-900">{row.label}</p>
                  </div>
                  <p className="text-right text-[11px] text-gray-400 tabular-nums">{costTypeShare(row.value)}%</p>
                  <p className="text-right text-sm font-semibold tabular-nums text-gray-900">
                    {row.value.toLocaleString()}
                    <span className="ml-1.5 text-[11px] font-normal text-gray-400">{activeCurrency}</span>
                  </p>
                </div>
              ))}
            </div>
            <div className="mt-1 flex items-baseline justify-between border-t border-gray-100 pt-2">
              <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400">{t('home.totalRow')}</p>
              <p className="text-sm font-bold tabular-nums text-gray-900">
                {costTypeTotal.toLocaleString()}
                <span className="ml-1.5 text-[11px] font-normal text-gray-400">{activeCurrency}</span>
              </p>
            </div>
          </div>
        </ChartCard>
        )}
      </div>

      <DrillDownModal state={drill} requests={filtered} onClose={() => setDrill(null)} />
    </div>
  );
};

export default AnalyticsCharts;
