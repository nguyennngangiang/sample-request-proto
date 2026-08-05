'use client';
// Landing sau login (/home) — module launcher, phù hợp mọi role.
//
// KHÔNG query nghiệp vụ nào ở đây: chỉ đọc session và dựng danh sách module.
// Sample Request là module DUY NHẤT có route thật trong prototype này.

import Layout from '@/components/Layout';
import ModuleGrid, { type ModuleCardData } from '@/components/home/ModuleGrid';
import { useSession } from '@/lib/hooks/useSession';
import { useI18n } from '@/lib/i18n/context';

export default function HomePage() {
  const { t } = useI18n();
  const { session } = useSession();

  const modules: ModuleCardData[] = [
    {
      key: 'sample-request',
      title: t('module.sample.title'),
      description: t('module.sample.desc'),
      iconKey: 'sample',
      href: '/dashboard',
    },
    {
      key: 'payment-request',
      title: t('module.payment.title'),
      description: t('module.payment.desc'),
      iconKey: 'payment',
      href: null,
    },
    { key: 'car-booking', title: t('module.car.title'), description: t('module.car.desc'), iconKey: 'car', href: null },
    { key: 'hr-booking', title: t('module.hr.title'), description: t('module.hr.desc'), iconKey: 'hr', href: null },
  ];

  const available = modules.filter((m) => m.href).length;
  const soon = modules.length - available;

  return (
    <Layout title="YIC Operation Platform" subtitle={t('home.platformSubtitle')}>
      <div className="space-y-6 px-6 py-6">
        {/* Tổng quan — tĩnh, không đọc dữ liệu nghiệp vụ. */}
        <div className="rounded-xl border border-gray-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-start justify-between gap-4">
            <div className="min-w-0">
              <div className="text-[15px] font-semibold text-slate-900">
                {t('home.welcome', { name: session?.identity ?? '' })}
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-x-5 gap-y-1 text-sm text-slate-500">
                <span className="flex items-center gap-1.5">
                  {t('home.role')}:
                  <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                    {session ? t('roleLabel.' + session.role) : t('common.dash')}
                  </span>
                </span>
              </div>
            </div>
            {/* Chuỗi dịch nhận cả 2 số qua placeholder — KHÔNG ghép chuỗi bằng cách nối thêm "s",
                số nhiều mỗi ngôn ngữ mỗi khác. */}
            <div className="text-sm whitespace-nowrap text-slate-500">
              {t('home.moduleCount', { available, soon })}
            </div>
          </div>
        </div>

        <section className="space-y-3">
          <h2 className="text-lg font-semibold text-slate-900">{t('home.modules')}</h2>
          <ModuleGrid modules={modules} />
        </section>
      </div>
    </Layout>
  );
}
