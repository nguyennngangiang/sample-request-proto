'use client';

import { useRouter } from 'next/navigation';
import { Table, Tag, Button } from 'antd';
import Layout from '@/components/Layout';
import RequestsTable from '@/components/RequestsTable';
import { useSession } from '@/lib/useSession';
import { useAllRequests } from '@/lib/requestStore';
import { filterForView, deptOf } from '@/lib/permissions';
import type { SampleRequest } from '@/lib/types';

export default function MyRequests() {
  const router = useRouter();
  const { session } = useSession();
  const all = useAllRequests();

  const requests = session && all ? filterForView(session, 'my', all) : [];
  const isSample = session ? deptOf(session.role) === 'sample' : false;

  // Sample Manager: expandable rows showing each color/size + assigned maker.
  const expandable = isSample
    ? {
        expandRowByClick: true,
        expandedRowRender: (r: SampleRequest) => {
          const cm = (r as any).colorMatrix as { color: string; size: string }[] | undefined;
          const rows = (cm && cm.length ? cm : [{ color: '—', size: '—' }]).map((c, i) => ({
            ...c, _k: i, makers: r.sampleAssignments?.[i]?.makers ?? [],
          }));
          return (
            <div className="p-2">
              <p className="text-xs font-bold uppercase tracking-wide text-gray-600 mb-2">Sample Assignments</p>
              <Table
                size="small"
                pagination={false}
                rowKey="_k"
                dataSource={rows}
                columns={[
                  { title: 'Color', dataIndex: 'color' },
                  { title: 'Size', dataIndex: 'size' },
                  {
                    title: 'Assigned maker',
                    render: (_, row: any) => row.makers.length
                      ? row.makers.map((m: string) => <Tag key={m} color="green">{m}</Tag>)
                      : <span className="text-gray-400">Chưa giao</span>,
                  },
                ]}
              />
              <Button type="link" style={{ paddingLeft: 0 }} onClick={() => router.push(`/requests/${r.id}`)}>
                Mở chi tiết để giao task →
              </Button>
            </div>
          );
        },
      }
    : undefined;

  return (
    <Layout title="My Requests" subtitle="Sample Development" showNewRequestButton={true}>
      <div className="px-2.5 py-6">
        <RequestsTable
          requests={requests}
          onRequestClick={isSample ? undefined : (id) => router.push(`/requests/${id}`)}
          expandable={expandable}
          role={session?.role}
        />
      </div>
    </Layout>
  );
}
