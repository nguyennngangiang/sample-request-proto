'use client';
// Lưới card module ở /home. Chỉ nhận mảng đã dựng sẵn + icon key — không chứa logic quyền.

import Link from 'next/link';
import { CarOutlined, CreditCardOutlined, ExperimentOutlined, IdcardOutlined } from '@ant-design/icons';
import { useI18n } from '@/lib/i18n/context';
import { BRAND_GREEN_DARK, BRAND_GREEN_TINT } from '@/lib/theme/brand';

export type ModuleIconKey = 'sample' | 'payment' | 'car' | 'hr';

export interface ModuleCardData {
  key: string;
  title: string;
  description: string;
  iconKey: ModuleIconKey;
  /** null = chưa có module → card không phải link, không điều hướng. */
  href: string | null;
}

const ICONS: Record<ModuleIconKey, React.ReactNode> = {
  sample: <ExperimentOutlined />,
  payment: <CreditCardOutlined />,
  car: <CarOutlined />,
  hr: <IdcardOutlined />,
};

function CardInner({ m }: { m: ModuleCardData }) {
  return (
    <>
      <div className="flex items-start gap-3">
        <span
          aria-hidden
          className="inline-flex h-10 w-10 flex-none items-center justify-center rounded-lg text-[18px]"
          style={{ backgroundColor: BRAND_GREEN_TINT, color: BRAND_GREEN_DARK }}
        >
          {ICONS[m.iconKey]}
        </span>
        <div className="min-w-0">
          <div className="text-[15px] font-semibold text-slate-900">{m.title}</div>
        </div>
      </div>
      <p className="mt-3 text-sm leading-relaxed text-slate-500">{m.description}</p>
    </>
  );
}

const ModuleGrid = ({ modules }: { modules: ModuleCardData[] }) => {
  const { t } = useI18n();

  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {modules.map((m) =>
        m.href ? (
          // Link/tương tác giữ màu xanh dương — xanh lá chỉ ở ô icon (xem lib/theme/brand.ts).
          <Link
            key={m.key}
            href={m.href}
            className="flex flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 shadow-sm transition hover:border-blue-300 hover:shadow-md"
          >
            <CardInner m={m} />
            <span className="mt-4 text-sm font-medium text-blue-600">{t('home.open')} →</span>
          </Link>
        ) : (
          <div
            key={m.key}
            className="flex cursor-default flex-col justify-between rounded-xl border border-gray-200 bg-white p-5 opacity-60 shadow-sm"
          >
            <CardInner m={m} />
            <span className="mt-4">
              <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                {t('home.comingSoon')}
              </span>
            </span>
          </div>
        ),
      )}
    </div>
  );
};

export default ModuleGrid;
