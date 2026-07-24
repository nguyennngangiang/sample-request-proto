'use client';

import Layout from '@/components/Layout';
import SummaryCard from '@/components/SummaryCard';
import RequestsTable from '@/components/RequestsTable';
import { computeStatus, buildSummaryGroup } from '@/lib/utils';
import { useSession } from '@/lib/useSession';
import { useAllRequests } from '@/lib/requestStore';
import { filterForView } from '@/lib/permissions';

export default function Home() {
  const { session } = useSession();
  const all = useAllRequests();

  const requests = session && all ? filterForView(session, 'public', all) : [];

  const statuses = ['Waiting Fabric/Trim', 'Waiting SMV', 'Waiting Pattern', 'Ready to Sew'];
  const brands = [...new Set(requests.map((r) => r.brand))].sort();
  const rooms = [...new Set(requests.map((r) => r.sampleRoom))].sort();

  const statusCounts = statuses.map((s) => requests.filter((r) => computeStatus(r) === s).length);
  const brandCounts = brands.map((b) => requests.filter((r) => r.brand === b).length);
  const roomCounts = rooms.map((rm) => requests.filter((r) => r.sampleRoom === rm).length);

  const summaryGroups = [
    buildSummaryGroup('By Status', statuses, statusCounts),
    buildSummaryGroup('By Brand', brands, brandCounts),
    buildSummaryGroup('By Sample Room', rooms, roomCounts),
  ];

  return (
    <Layout title="All Requests" subtitle="Sample Development" showNewRequestButton={true}>
      <div className="px-2.5 py-6">
        <div className="grid grid-cols-3 gap-3 mb-4">
          {summaryGroups.map((group, idx) => (
            <SummaryCard key={idx} title={group.title} rows={group.rows} pieGradient={group.pieGradient} />
          ))}
        </div>

        {/* Public Tracking: chỉ xem bảng, không bấm vào chi tiết. */}
        <RequestsTable requests={requests} />
      </div>
    </Layout>
  );
}
