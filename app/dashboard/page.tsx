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

// Mặc định: cả năm của mốc TODAY (đúng phạm vi mà lựa chọn "Year" trước đây hiển thị).
const yearRange = (): [Dayjs, Dayjs] => [dayjs(TODAY).startOf('year'), dayjs(TODAY).endOf('year')];

export default function Dashboard() {
  const { t } = useI18n();
  const { session } = useSession();
  const all = useAllRequests();
  const [view, setView] = useState<'public' | 'my'>('public');
  const [range, setRange] = useState<[Dayjs, Dayjs] | null>(yearRange);

  const requests = session && all ? filterForView(session, view, all) : [];
  // Bỏ trống khoảng ngày = xem toàn bộ, không lọc theo thời gian.
  const isoRange: DateRange = range ? [range[0].format('YYYY-MM-DD'), range[1].format('YYYY-MM-DD')] : null;

  return (
    <Layout title={t('nav.dashboard')} subtitle={t('common.subtitle')} showNewRequestButton={true}>
      <div className="px-2.5 py-6">
        {/* Phạm vi xem và khoảng ngày nằm cùng một hàng. */}
        <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
          <Segmented
            value={view}
            onChange={(v) => setView(v as 'public' | 'my')}
            options={[
              { label: t('home.viewPublic'), value: 'public' },
              { label: t('home.viewMy'), value: 'my' },
            ]}
          />
          <DatePicker.RangePicker
            value={range}
            onChange={(v) => setRange(v && v[0] && v[1] ? [v[0], v[1]] : null)}
            format="DD/MM/YYYY"
            placeholder={[t('home.from'), t('home.to')]}
            presets={[
              { label: t('home.thisMonth'), value: [dayjs(TODAY).startOf('month'), dayjs(TODAY).endOf('month')] },
              { label: t('home.last30'), value: [dayjs(TODAY).subtract(29, 'day'), dayjs(TODAY)] },
              { label: t('home.thisYear'), value: yearRange() },
            ]}
          />
        </div>

        <AnalyticsCharts requests={requests} range={isoRange} />
      </div>
    </Layout>
  );
}
