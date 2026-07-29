'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Segmented } from 'antd';
import Layout from '@/components/Layout';
import RequestsTable from '@/components/RequestsTable';
import { useSession } from '@/lib/hooks/useSession';
import { useAllRequests } from '@/lib/hooks/useRequests';
import { filterForView } from '@/lib/domain/permissions';
import { useI18n } from '@/lib/i18n/context';

export default function Home() {
  const router = useRouter();
  const { t } = useI18n();
  const { session } = useSession();
  const all = useAllRequests();
  const [view, setView] = useState<'public' | 'my'>('public');

  const requests = session && all ? filterForView(session, view, all) : [];

  const clickable = (id: string) => router.push(`/requests/${id}`);

  return (
    <Layout title={view === 'my' ? t('home.myRequests') : t('home.allRequests')} subtitle={t('common.subtitle')} showNewRequestButton={true}>
      <div className="px-2.5 py-6">
        {/* Switch view. Cả hai đều bấm vào chi tiết để xem; quyền SỬA gate ở trang chi tiết. */}
        <div className="mb-4">
          <Segmented
            value={view}
            onChange={(v) => setView(v as 'public' | 'my')}
            options={[
              { label: t('home.viewPublic'), value: 'public' },
              { label: t('home.viewMy'), value: 'my' },
            ]}
          />
        </div>

        <RequestsTable
          requests={requests}
          role={view === 'my' ? session?.role : undefined}
          onRequestClick={clickable}
        />
      </div>
    </Layout>
  );
}
