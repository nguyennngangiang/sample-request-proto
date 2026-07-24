'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Radio, Select, Button, Modal, Form, DatePicker, Input, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import type { DataItem, DataGroup } from 'vis-timeline/standalone';
import dayjs from 'dayjs';
import Layout from '@/components/Layout';
import { useSession } from '@/lib/useSession';
import { useWorkProgress, resetWorkProgress } from '@/lib/workProgress/storage';
import { SAMPLE_WORKERS } from '@/lib/workProgress/sampleData';
import { BRAND_COLORS, brandColorOf, TimelineMode, WorkTask } from '@/lib/workProgress/types';

const TimelineView = dynamic(() => import('@/components/TimelineView'), {
  ssr: false,
  loading: () => <div className="p-4 text-sm text-gray-500">Đang tải timeline…</div>,
});

const DATE_FMT = 'YYYY-MM-DDTHH:mm';

export default function WorkProgressPage() {
  const router = useRouter();
  const { session, loaded } = useSession();
  const [data, commit] = useWorkProgress();

  const [mode, setMode] = useState<TimelineMode>('day');
  const [brandFilter, setBrandFilter] = useState<string[]>([]);
  const [workerFilter, setWorkerFilter] = useState<string[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [form] = Form.useForm();

  // Guard: chỉ Sample Manager.
  useEffect(() => {
    if (loaded && (!session || session.role !== 'sample-manager')) {
      router.replace('/');
    }
  }, [loaded, session, router]);

  const brandKeys = useMemo(() => Object.keys(BRAND_COLORS), []);

  const items: DataItem[] = useMemo(() => {
    if (!data) return [];
    const brandActive = brandFilter.length > 0;
    const workerActive = workerFilter.length > 0;
    return data.tasks
      .filter((t) => !brandActive || brandFilter.includes(t.brandKey))
      .filter((t) => !workerActive || workerFilter.includes(t.workerId))
      .map((t) => {
        const bc = brandColorOf(t.brandKey);
        // Dựng nội dung bằng DOM element (an toàn, không cần tắt XSS protection).
        const el = document.createElement('div');
        el.className = 'wp-item';
        const code = document.createElement('span');
        code.className = 'wp-code';
        code.textContent = t.requestId;
        const brand = document.createElement('span');
        brand.className = 'wp-brand';
        brand.textContent = bc.label;
        el.appendChild(code);
        el.appendChild(brand);
        return {
          id: t.id,
          group: t.workerId,
          content: el as unknown as string, // vis-timeline chấp nhận DOM node lúc runtime
          start: t.start,
          end: t.end,
          type: 'range' as const,
          title: `${bc.label} · ${t.requestId}`,
          style: `background-color:${bc.color};border:1px solid ${bc.border};color:#fff;`,
        } as DataItem;
      });
  }, [data, brandFilter, workerFilter]);

  // Chỉ hiện dòng (công nhân) còn task sau khi lọc.
  const groups: DataGroup[] = useMemo(() => {
    if (!data) return [];
    const visible = new Set(items.map((i) => i.group));
    return data.workers.filter((w) => visible.has(w.id)).map((w) => ({ id: w.id, content: w.name }));
  }, [data, items]);

  const handleMove = (id: string, start: string, end: string) => {
    if (!data) return;
    commit({ ...data, tasks: data.tasks.map((t) => (t.id === id ? { ...t, start, end } : t)) });
  };

  const openEdit = (id: string) => {
    const task = data?.tasks.find((t) => t.id === id);
    if (!task) return;
    setEditId(id);
    form.setFieldsValue({
      workerId: task.workerId,
      brandKey: task.brandKey,
      requestId: task.requestId,
      start: dayjs(task.start, DATE_FMT),
      end: dayjs(task.end, DATE_FMT),
    });
  };

  const saveEdit = async () => {
    if (!data || !editId) return;
    const v = await form.validateFields();
    const patch: Partial<WorkTask> = {
      workerId: v.workerId,
      brandKey: v.brandKey,
      requestId: v.requestId,
      start: (v.start as dayjs.Dayjs).format(DATE_FMT),
      end: (v.end as dayjs.Dayjs).format(DATE_FMT),
    };
    commit({ ...data, tasks: data.tasks.map((t) => (t.id === editId ? { ...t, ...patch } : t)) });
    setEditId(null);
  };

  if (!loaded || !session || session.role !== 'sample-manager') return null;

  return (
    <Layout title="Work Progress Timeline" subtitle="Sample Development" showNewRequestButton={false}>
      <div className="px-2.5 py-6">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Radio.Group value={mode} onChange={(e) => setMode(e.target.value)} optionType="button" buttonStyle="solid">
            <Radio.Button value="hour">Giờ</Radio.Button>
            <Radio.Button value="day">Ngày</Radio.Button>
            <Radio.Button value="month">Tháng</Radio.Button>
          </Radio.Group>

          <Select
            mode="multiple"
            allowClear
            placeholder="Lọc theo brand"
            value={brandFilter}
            onChange={setBrandFilter}
            style={{ minWidth: 240 }}
            options={brandKeys.map((b) => ({ label: b, value: b }))}
            maxTagCount="responsive"
          />

          <Select
            mode="multiple"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="Lọc / tìm theo người"
            value={workerFilter}
            onChange={setWorkerFilter}
            style={{ minWidth: 240 }}
            options={(data?.workers ?? []).map((w) => ({ label: w.name, value: w.id }))}
            maxTagCount="responsive"
          />

          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              const seed = resetWorkProgress();
              commit(seed);
            }}
          >
            Reset dữ liệu mẫu
          </Button>

          <span className="text-xs text-gray-400">Kéo/kéo cạnh để đổi thời gian · double-click để sửa · Ctrl + cuộn để zoom</span>
        </div>

        <div style={{ height: '72vh' }}>
          {data && <TimelineView items={items} groups={groups} mode={mode} onMove={handleMove} onEdit={openEdit} />}
        </div>
      </div>

      <Modal
        title="Sửa task"
        open={editId !== null}
        onCancel={() => setEditId(null)}
        onOk={saveEdit}
        okText="Lưu"
        cancelText="Huỷ"
        destroyOnHidden
      >
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item name="workerId" label="Công nhân" rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={(data?.workers ?? SAMPLE_WORKERS.map((n, i) => ({ id: `w${i + 1}`, name: n }))).map((w) => ({ label: w.name, value: w.id }))}
            />
          </Form.Item>
          <Form.Item name="brandKey" label="Brand" rules={[{ required: true }]}>
            <Select options={Object.keys(BRAND_COLORS).map((b) => ({ label: b, value: b }))} />
          </Form.Item>
          <Form.Item name="requestId" label="Style / Request">
            <Input placeholder="VD: VU-2607-014" />
          </Form.Item>
          <Space size="large">
            <Form.Item name="start" label="Bắt đầu" rules={[{ required: true }]}>
              <DatePicker showTime format="DD/MM/YYYY HH:mm" />
            </Form.Item>
            <Form.Item name="end" label="Kết thúc" rules={[{ required: true }]}>
              <DatePicker showTime format="DD/MM/YYYY HH:mm" />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </Layout>
  );
}
