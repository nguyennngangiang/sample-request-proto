'use client';

import { useState } from 'react';
import { DatePicker, Segmented } from 'antd';
import dayjs, { Dayjs } from 'dayjs';
import Layout from '@/components/Layout';
import AnalyticsCharts, { type DateRange } from '@/components/AnalyticsCharts';
import { useSession } from '@/lib/hooks/useSession';
import { useAllRequests } from '@/lib/hooks/useRequests';
import { filterForView } from '@/lib/domain/permissions';
import { TODAY } from '@/lib/domain/utils';
import { useI18n } from '@/lib/i18n/context';

type Mode = 'month' | 'quarter' | 'year' | 'custom';

const iso = (d: Dayjs) => d.format('YYYY-MM-DD');

/**
 * Quy mọi kiểu chọn về một khoảng ngày duy nhất cho AnalyticsCharts.
 * Quý tính bằng tay: `dayjs().startOf('quarter')` cần plugin quarterOfYear mà
 * rc-picker không nạp, nên lấy tháng đầu quý rồi cộng 2 tháng.
 */
function toRange(mode: Mode, anchor: Dayjs | null, custom: [Dayjs, Dayjs] | null): DateRange {
  if (mode === 'custom') return custom ? [iso(custom[0]), iso(custom[1])] : null;
  if (!anchor) return null;
  if (mode === 'month') return [iso(anchor.startOf('month')), iso(anchor.endOf('month'))];
  if (mode === 'year') return [iso(anchor.startOf('year')), iso(anchor.endOf('year'))];
  const qStart = anchor.month(Math.floor(anchor.month() / 3) * 3).startOf('month');
  return [iso(qStart), iso(qStart.add(2, 'month').endOf('month'))];
}

export default function Dashboard() {
  const { t } = useI18n();
  const { session } = useSession();
  const all = useAllRequests();
  const [view, setView] = useState<'public' | 'my'>('public');
  const [mode, setMode] = useState<Mode>('year');
  const [anchor, setAnchor] = useState<Dayjs | null>(dayjs(TODAY));
  const [custom, setCustom] = useState<[Dayjs, Dayjs] | null>(null);

  const requests = session && all ? filterForView(session, view, all) : [];
  // Bỏ trống = xem toàn bộ, không lọc theo thời gian.
  const range = toRange(mode, anchor, custom);

  return (
    <Layout title={t('nav.dashboard')} subtitle={t('common.subtitle')} showNewRequestButton={true}>
      <div className="px-2.5 py-6">
        {/* Phạm vi xem và bộ lọc thời gian nằm cùng một hàng. */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <Segmented
            value={view}
            onChange={(v) => setView(v as 'public' | 'my')}
            options={[
              { label: t('home.viewPublic'), value: 'public' },
              { label: t('home.viewMy'), value: 'my' },
            ]}
          />
          <div className="flex flex-wrap items-center gap-2">
            <Segmented
              size="small"
              value={mode}
              onChange={(v) => setMode(v as Mode)}
              options={[
                { label: t('home.byMonth'), value: 'month' },
                { label: t('home.byQuarter'), value: 'quarter' },
                { label: t('home.byYear'), value: 'year' },
                { label: t('home.byCustom'), value: 'custom' },
              ]}
            />
            {mode === 'custom' ? (
              <DatePicker.RangePicker
                value={custom}
                onChange={(v) => setCustom(v && v[0] && v[1] ? [v[0], v[1]] : null)}
                format="DD/MM/YYYY"
                placeholder={[t('home.from'), t('home.to')]}
              />
            ) : (
              <DatePicker
                picker={mode}
                value={anchor}
                onChange={setAnchor}
                style={{ width: 150 }}
                placeholder={t('home.by' + mode.charAt(0).toUpperCase() + mode.slice(1))}
              />
            )}
          </div>
        </div>

        <AnalyticsCharts requests={requests} range={range} />
      </div>
    </Layout>
  );
}
