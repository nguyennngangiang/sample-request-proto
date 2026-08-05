'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Segmented } from 'antd';
import Layout from '@/components/Layout';
import RequestsTable from '@/components/RequestsTable';
import { useSession } from '@/lib/hooks/useSession';
import { useAllRequests } from '@/lib/hooks/useRequests';
import { filterForView, type ViewKey } from '@/lib/domain/permissions';
import { useI18n } from '@/lib/i18n/context';

const TITLE_KEY: Record<ViewKey, string> = {
  public: 'home.allRequests',
  dept: 'home.deptRequests',
  my: 'home.myRequests',
};

export default function Home() {
  const router = useRouter();
  const { t } = useI18n();
  const { session } = useSession();
  const all = useAllRequests();
  const [view, setView] = useState<ViewKey>('public');

  const requests = session && all ? filterForView(session, view, all) : [];

  const clickable = (id: string) => router.push(`/requests/${id}`);

  return (
    <Layout title={t(TITLE_KEY[view])} subtitle={t('common.subtitle')} showNewRequestButton={true}>
      <div className="px-6 pt-4 pb-6">
        {/* Switch view. Cả ba đều bấm vào chi tiết để xem; quyền SỬA gate ở trang chi tiết. */}
        <div className="mb-4">
          <Segmented
            value={view}
            onChange={(v) => setView(v as ViewKey)}
            options={[
              { label: t('home.viewPublic'), value: 'public' },
              { label: t('home.viewDept'), value: 'dept' },
              { label: t('home.viewMy'), value: 'my' },
            ]}
          />
        </div>

        <RequestsTable
          requests={requests}
          role={view === 'public' ? undefined : session?.role}
          onRequestClick={clickable}
        />
      </div>
    </Layout>
  );
}
