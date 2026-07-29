'use client';

import { useState } from 'react';
import { Segmented } from 'antd';
import Layout from '@/components/Layout';
import AnalyticsCharts from '@/components/AnalyticsCharts';
import { useSession } from '@/lib/hooks/useSession';
import { useAllRequests } from '@/lib/hooks/useRequests';
import { filterForView } from '@/lib/domain/permissions';
import { useI18n } from '@/lib/i18n/context';

export default function Dashboard() {
  const { t } = useI18n();
  const { session } = useSession();
  const all = useAllRequests();
  const [view, setView] = useState<'public' | 'my'>('public');

  const requests = session && all ? filterForView(session, view, all) : [];

  return (
    <Layout title={t('nav.dashboard')} subtitle={t('common.subtitle')} showNewRequestButton={true}>
      <div className="px-2.5 py-6">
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

        <AnalyticsCharts requests={requests} />
      </div>
    </Layout>
  );
}
