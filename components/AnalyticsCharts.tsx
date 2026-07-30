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
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import type { ChartOptions, Plugin, ChartEvent, ActiveElement } from 'chart.js';
import { SampleRequest } from '@/lib/domain/types';
import { CHART_PALETTE, computeStatus, getStatusColor, STATUS_ORDER } from '@/lib/domain/utils';
import type { RequestStatus } from '@/lib/domain/types';
import DrillDownModal, { qtyOf, type DrillState, type DrillDim } from '@/components/DrillDownModal';
import { useI18n } from '@/lib/i18n/context';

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

/** Chi phí dạng số (form cho gõ dấu phân cách nên phải bóc ký tự lạ). */
const costOf = (r: SampleRequest) => Number(String(r.requestCost ?? '').replace(/[^\d.]/g, '')) || 0;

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

// Tổng số lượng (colorMatrix qty) theo style, lấy top N.
function topStylesByQty(requests: SampleRequest[], topN = 10) {
  const agg = new Map<string, number>();
  for (const r of requests) {
    const style = r.styleNo || '—';
    agg.set(style, (agg.get(style) ?? 0) + qtyOf(r));
  }
  const sorted = [...agg.entries()].filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]).slice(0, topN);
  return { labels: sorted.map((s) => s[0]), counts: sorted.map((s) => s[1]) };
}

// ---- Màu ----
// Một series = một hue (sequential). Nhãn trục đã mang danh tính nên không cần
// nhiều màu; giữ hue cố định để bộ lọc thay đổi số cột cũng không đổi màu.
const ONE_HUE = CHART_PALETTE[0];
const SPLIT_HUES = [CHART_PALETTE[0], CHART_PALETTE[1]];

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

// Bar ngang cho số tiền: trục rút gọn (185M) để nhãn không xoay chéo, chen nhau.
const moneyBarOptions = (): ChartOptions<'bar'> => {
  const o = barOptions();
  return {
    ...o,
    layout: { padding: { right: 56 } },
    scales: {
      ...o.scales,
      x: { ...o.scales!.x, ticks: { ...axisTicks, callback: (v) => compact(Number(v)) } },
    },
    plugins: {
      ...o.plugins,
      tooltip: {
        ...tooltipStyle,
        callbacks: { label: (ctx: { parsed: { x: number } }) => Number(ctx.parsed.x).toLocaleString() },
      },
    },
  } as ChartOptions<'bar'>;
};

// Dải stacked ngang 1 dòng — part-to-whole (dùng cho pipeline trạng thái).
const stackedOptions = (): ChartOptions<'bar'> => ({
  indexAxis: 'y',
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { position: 'bottom', labels: { font: { size: 11 }, color: '#6b7280', boxWidth: 12, padding: 10 } },
    tooltip: tooltipStyle,
  },
  scales: {
    x: { stacked: true, beginAtZero: true, ticks: { ...axisTicks, precision: 0 }, grid: { color: '#f0f0f0' } },
    y: { stacked: true, grid: { display: false }, ticks: { display: false } },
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
  title, meta, hasData, noDataText, children, action,
}: {
  title: string;
  meta: string;
  hasData: boolean;
  noDataText: string;
  children: React.ReactNode;
  action?: React.ReactNode;
}) => (
  <Card
    size="small"
    title={<span className="text-xs font-bold uppercase tracking-wide text-gray-600">{title}</span>}
    extra={action ?? <span className="text-xs font-semibold uppercase tracking-wider text-gray-400 tabular-nums">{meta}</span>}
  >
    <div style={{ height: CHART_H }}>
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

  const statusCounts = useMemo(
    () => STATUS_ORDER.map((s) => filtered.filter((r) => computeStatus(r) === s).length),
    [filtered],
  );
  const byBrand = useMemo(() => groupBy(filtered, (r) => r.brand), [filtered]);
  const bySeason = useMemo(
    // Mùa sắp theo thứ tự thời gian (26SS trước 26FW) chứ không theo số lượng.
    () => groupBy(filtered, (r) => r.season).sort((a, b) => a.label.localeCompare(b.label)),
    [filtered],
  );
  const byRoom = useMemo(() => groupBy(filtered, (r) => r.sampleRoom), [filtered]);
  const byForm = useMemo(() => groupBy(filtered, (r) => r.garmentType ?? '—'), [filtered]);

  /**
   * Màu gắn với ĐỐI TƯỢNG, không gắn với thứ hạng: khoá màu theo vị trí trong danh
   * sách tên (lấy từ tập CHƯA lọc) nên đổi bộ lọc, đổi thứ tự cột thì màu vẫn giữ nguyên.
   */
  const hueOf = useMemo(() => {
    const keys = (pick: (r: SampleRequest) => string) => [...new Set(requests.map(pick))].sort();
    const roomKeys = keys((r) => r.sampleRoom);
    const formKeys = keys((r) => r.garmentType ?? '—');
    return {
      room: (name: string) => CHART_PALETTE[Math.max(0, roomKeys.indexOf(name)) % CHART_PALETTE.length],
      form: (name: string) => SPLIT_HUES[Math.max(0, formKeys.indexOf(name)) % SPLIT_HUES.length],
    };
  }, [requests]);
  const style = useMemo(() => topStylesByQty(filtered), [filtered]);

  // ---- Cost: tách theo loại tiền, không bao giờ cộng gộp ----
  const currencies = useMemo(() => {
    const agg = new Map<string, number>();
    for (const r of filtered) {
      const c = costOf(r);
      if (!c) continue;
      const cur = r.requestCurrency || '—';
      agg.set(cur, (agg.get(cur) ?? 0) + c);
    }
    return [...agg.entries()].sort((a, b) => b[1] - a[1]);
  }, [filtered]);
  const [currency, setCurrency] = useState<string | null>(null);
  const activeCurrency = currency && currencies.some(([c]) => c === currency) ? currency : currencies[0]?.[0] ?? null;
  const costByBrand = useMemo(() => {
    if (!activeCurrency) return [];
    const agg = new Map<string, number>();
    for (const r of filtered) {
      if ((r.requestCurrency || '—') !== activeCurrency) continue;
      const c = costOf(r);
      if (!c) continue;
      agg.set(r.brand, (agg.get(r.brand) ?? 0) + c);
    }
    return [...agg.entries()].sort((a, b) => b[1] - a[1]);
  }, [filtered, activeCurrency]);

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

  return (
    <div className="mb-4">
      {/* Hàng 1: trạng thái (dải pipeline part-to-whole) + brand (bar ngang) */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mb-3">
        <ChartCard title={t('home.byStatus')} meta={reqs(filtered.length)} hasData={statusCounts.some((c) => c > 0)} noDataText={t('home.noData')}>
          {/* Một dải duy nhất chia theo 7 stage — đọc được ngay tỉ lệ từng khâu
              trong luồng việc, thay vì 7 cột rời rạc. */}
          <Bar
            data={{
              labels: [t('home.byStatus')],
              datasets: STATUS_ORDER.map((s, i) => ({
                label: t('status.' + s),
                data: [statusCounts[i]],
                // Màu trạng thái là bộ màu riêng (reserved), không lấy từ categorical.
                backgroundColor: getStatusColor(s as RequestStatus).dot,
                // Khe 1px mỗi bên để 2 phân khúc cạnh nhau không dính màu.
                borderColor: '#fff',
                borderWidth: { top: 0, bottom: 0, left: 1, right: 1 },
                borderRadius: 3,
                maxBarThickness: 52,
              })),
            }}
            options={stackedOptions()}
            plugins={[valueLabels]}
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

      {/* Hàng 2: mùa (area line) · phòng mẫu (doughnut) · dạng mẫu (meter) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-3 mb-3">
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

        <ChartCard title={t('home.bySampleForm')} meta={reqs(filtered.length)} hasData={byForm.length > 0} noDataText={t('home.noData')}>
          {/* Chỉ 2 giá trị → meter (thanh tỉ lệ) đọc nhanh hơn mọi loại chart. */}
          <div className="flex h-full flex-col justify-center gap-5">
            {byForm.map((f) => {
              const pct = filtered.length ? Math.round((f.count / filtered.length) * 100) : 0;
              return (
                <div key={f.label}>
                  <div className="flex items-baseline justify-between mb-1.5">
                    <span className="text-sm font-semibold text-gray-800">{f.label}</span>
                    <span className="text-sm tabular-nums text-gray-500">
                      <span className="text-lg font-bold text-gray-900">{pct}%</span>
                      <span className="ml-2">{reqs(f.count)}</span>
                    </span>
                  </div>
                  <div className="h-2.5 w-full overflow-hidden rounded-full bg-gray-100">
                    <div
                      className="h-full rounded-full"
                      style={{ width: `${pct}%`, background: hueOf.form(f.label) }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </ChartCard>
      </div>

      {/* Hàng 3: chi phí (tách theo loại tiền) + top style theo số lượng */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <ChartCard
          title={t('home.byCost')}
          meta=""
          hasData={currencies.length > 0}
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
            <p className="text-[11px] font-semibold uppercase tracking-widest text-gray-400 mb-1">
              {t('home.costByBrand', { currency: activeCurrency ?? '' })}
            </p>
            <div className="flex-1 min-h-0">
              <Bar
                data={oneSeries(costByBrand.map((c) => c[0]), costByBrand.map((c) => c[1]))}
                options={moneyBarOptions()}
                plugins={[valueLabels]}
              />
            </div>
          </div>
        </ChartCard>

        <ChartCard title={t('home.chartStyleTitle')} meta={pcs(totalQty)} hasData={style.labels.length > 0} noDataText={t('home.noData')}>
          <Bar
            data={{
              labels: style.labels,
              datasets: [{ data: style.counts, backgroundColor: ONE_HUE, borderRadius: 4, maxBarThickness: 34 }],
            }}
            options={columnOptions()}
            plugins={[valueLabels]}
          />
        </ChartCard>
      </div>

      <DrillDownModal state={drill} requests={filtered} onClose={() => setDrill(null)} />
    </div>
  );
};

export default AnalyticsCharts;
