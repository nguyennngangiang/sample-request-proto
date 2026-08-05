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

// Preset khoảng thời gian. '' = người dùng tự chọn ngày trong picker (không preset nào sáng).
type Mode = 'month' | 'quarter' | 'year';

const iso = (d: Dayjs) => d.format('YYYY-MM-DD');

// Đầu/cuối đơn vị thời gian của `mode`. Quý tính bằng tay: `startOf('quarter')`
// cần plugin quarterOfYear mà rc-picker không nạp, nên lấy tháng đầu quý rồi +2 tháng.
const startOfUnit = (d: Dayjs, mode: Mode): Dayjs => {
  if (mode === 'month') return d.startOf('month');
  if (mode === 'year') return d.startOf('year');
  return d.month(Math.floor(d.month() / 3) * 3).startOf('month');
};
const endOfUnit = (d: Dayjs, mode: Mode): Dayjs => {
  if (mode === 'month') return d.endOf('month');
  if (mode === 'year') return d.endOf('year');
  return startOfUnit(d, mode).add(2, 'month').endOf('month');
};

/** Khoảng ngày cho AnalyticsCharts. Picker luôn ở mức NGÀY nên lấy nguyên mốc đã chọn. */
function toRange(range: [Dayjs, Dayjs] | null): DateRange {
  if (!range) return null;
  return [iso(range[0]), iso(range[1])];
}

export default function Dashboard() {
  const { t } = useI18n();
  const { session } = useSession();
  const all = useAllRequests();
  const [view, setView] = useState<'public' | 'my'>('public');
  const [mode, setMode] = useState<Mode | ''>('year');
  // Mặc định: trọn năm của TODAY. Luôn lưu mốc NGÀY.
  const [picked, setPicked] = useState<[Dayjs, Dayjs] | null>([
    startOfUnit(dayjs(TODAY), 'year'),
    endOfUnit(dayjs(TODAY), 'year'),
  ]);

  const requests = session && all ? filterForView(session, view, all) : [];
  // Bỏ trống = xem toàn bộ, không lọc theo thời gian.
  const range = toRange(picked);

  /**
   * Month/Quarter/Year là PRESET nhanh, không đổi độ mịn của picker: bấm vào thì
   * điền sẵn trọn tháng/quý/năm HIỆN TẠI dưới dạng ngày, nên vẫn sửa lẻ từng ngày
   * được sau đó. Neo vào TODAY chứ không phải mốc đang chọn — nếu neo vào mốc cũ
   * thì sau preset Year (01/01) bấm Month sẽ nhảy về tháng 1, thường là rỗng.
   */
  const applyPreset = (m: Mode) => {
    setMode(m);
    const base = dayjs(TODAY);
    setPicked([startOfUnit(base, m), endOfUnit(base, m)]);
  };

  // Nút tạo mới CHỈ có ở màn Public Tracking (app/page.tsx) → không truyền showNewRequestButton.
  return (
    <Layout title={t('nav.dashboard')} subtitle={t('common.subtitle')}>
      <div className="px-6 pt-4 pb-6">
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
              onChange={(v) => applyPreset(v as Mode)}
              options={[
                { label: t('home.byMonth'), value: 'month' },
                { label: t('home.byQuarter'), value: 'quarter' },
                { label: t('home.byYear'), value: 'year' },
              ]}
            />
            {/* Luôn chọn/gõ ở mức NGÀY (DD/MM/YYYY); preset chỉ điền sẵn khoảng.
                Tự chọn ngày thì bỏ sáng preset. */}
            <DatePicker.RangePicker
              value={picked}
              onChange={(v) => {
                setPicked(v && v[0] && v[1] ? [v[0], v[1]] : null);
                setMode('');
              }}
              format="DD/MM/YYYY"
              allowClear
              placeholder={[t('home.from'), t('home.to')]}
            />
          </div>
        </div>

        <AnalyticsCharts requests={requests} range={range} />
      </div>
    </Layout>
  );
}
