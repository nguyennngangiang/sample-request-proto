'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Radio, Select, TreeSelect, Button, Modal, Form, DatePicker, Input, Space } from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import type { DataItem, DataGroup } from 'vis-timeline/standalone';
import dayjs from 'dayjs';
import Layout from '@/components/Layout';
import { useSession } from '@/lib/hooks/useSession';
import { can } from '@/lib/domain/permissions';
import { useWorkProgress, resetWorkProgress } from '@/lib/hooks/useWorkProgress';
import { getPeoplePools, type PeoplePools } from '@/lib/api';
import { brandColorOf, brandColorMap, zoneLabel, WORKER_ZONES, TimelineMode, WorkTask } from '@/lib/domain/workProgress';
import { useFormOptions } from '@/lib/hooks/useOptions';
import { useI18n } from '@/lib/i18n/context';

const TimelineView = dynamic(() => import('@/components/TimelineView'), {
  ssr: false,
  loading: () => <div className="p-4 text-sm text-gray-500">…</div>,
});

const DATE_FMT = 'YYYY-MM-DDTHH:mm';

export default function WorkProgressPage() {
  const router = useRouter();
  const { t } = useI18n();
  const { session, loaded } = useSession();
  const [data, commit] = useWorkProgress();
  const [pools, setPools] = useState<PeoplePools | null>(null);

  useEffect(() => { getPeoplePools().then(setPools); }, []);

  // Ai cũng xem được TOÀN BỘ công nhân (mọi khu).
  const allWorkers = useMemo(() => (data ? data.workers : []), [data]);

  // Khu (zone) mà Sample Manager đang đăng nhập phụ trách — chỉ dùng để giới hạn quyền SỬA.
  const managerZone = pools && session ? pools.sampleManagerZones[session.identity] : undefined;

  // Ai cũng xem được. Chỉ Sample Manager (assignSample) mới sửa, và chỉ trong khu của mình.
  const canEdit = session ? can(session.role, 'assignSample') : false;

  // Tập id công nhân mà người đang đăng nhập được phép SỬA (chỉ khu của mình).
  const editableWorkerIds = useMemo(() => {
    if (!canEdit || !managerZone) return new Set<string>();
    return new Set(allWorkers.filter((w) => w.zone === managerZone).map((w) => w.id));
  }, [canEdit, managerZone, allWorkers]);

  // Công nhân trong khu manager (dùng cho dropdown trong modal sửa).
  const myZoneWorkers = useMemo(
    () => (managerZone ? allWorkers.filter((w) => w.zone === managerZone) : []),
    [managerZone, allWorkers],
  );

  const [mode, setMode] = useState<TimelineMode>('day');
  const [brandFilter, setBrandFilter] = useState<string[]>([]);
  const [workerFilter, setWorkerFilter] = useState<string[]>([]);
  const [editId, setEditId] = useState<string | null>(null);
  const [form] = Form.useForm();

  // Guard: cần đăng nhập.
  useEffect(() => {
    if (loaded && !session) router.replace('/login');
  }, [loaded, session, router]);

  // Brand lấy từ danh mục (/settings/brands) — brand mới có màu và xuất hiện ngay ở đây.
  const { options } = useFormOptions();
  const activeBrands = useMemo(() => (options?.brandList ?? []).filter((b) => b.active), [options]);
  const brandKeys = useMemo(() => activeBrands.map((b) => b.name), [activeBrands]);
  const colorMap = useMemo(() => brandColorMap(activeBrands), [activeBrands]);

  // TreeSelect: nhóm công nhân theo phòng ban (zone), mở rộng ra từng người.
  const workerTreeData = useMemo(
    () =>
      WORKER_ZONES.map((z) => ({
        title: zoneLabel(z.key),
        value: 'zone:' + z.key,
        selectable: false,
        children: allWorkers
          .filter((w) => w.zone === z.key)
          .map((w) => ({ title: w.name, value: w.id })),
      })).filter((node) => node.children.length > 0),
    [allWorkers],
  );

  const items: DataItem[] = useMemo(() => {
    if (!data) return [];
    const brandActive = brandFilter.length > 0;
    const workerActive = workerFilter.length > 0;
    return data.tasks
      .filter((t) => !brandActive || brandFilter.includes(t.brandKey))
      .filter((t) => !workerActive || workerFilter.includes(t.workerId))
      .map((t) => {
        const bc = brandColorOf(t.brandKey, colorMap);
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
          // Chỉ task của công nhân trong khu manager mới kéo/sửa được; còn lại chỉ xem.
          editable: editableWorkerIds.has(t.workerId)
            ? { updateTime: true, updateGroup: false, remove: false }
            : false,
        } as DataItem;
      });
  }, [data, brandFilter, workerFilter, editableWorkerIds]);

  // Nhóm trục trái theo phòng ban (zone): mỗi zone là 1 hàng cha mở/gập được,
  // bên dưới là các công nhân của zone đó. Chỉ hiện công nhân còn task sau khi lọc.
  const groups: DataGroup[] = useMemo(() => {
    const visible = new Set(items.map((i) => i.group));
    const visibleWorkers = allWorkers.filter((w) => visible.has(w.id));
    const result: DataGroup[] = [];
    for (const z of WORKER_ZONES) {
      const zw = visibleWorkers.filter((w) => w.zone === z.key);
      if (!zw.length) continue;
      // Hàng cha = phòng ban, có thể mở rộng ra danh sách công nhân.
      result.push({
        id: 'zone:' + z.key,
        content: zoneLabel(z.key),
        nestedGroups: zw.map((w) => w.id),
        showNested: true,
        treeLevel: 1,
      } as DataGroup);
      for (const w of zw) result.push({ id: w.id, content: w.name, treeLevel: 2 } as DataGroup);
    }
    return result;
  }, [allWorkers, items]);

  const handleMove = (id: string, start: string, end: string) => {
    if (!data) return;
    const task = data.tasks.find((t) => t.id === id);
    if (!task || !editableWorkerIds.has(task.workerId)) return; // ngoài khu → không cho đổi.
    commit({ ...data, tasks: data.tasks.map((t) => (t.id === id ? { ...t, start, end } : t)) });
  };

  const openEdit = (id: string) => {
    const task = data?.tasks.find((t) => t.id === id);
    if (!task) return;
    if (!editableWorkerIds.has(task.workerId)) return; // ngoài khu → không mở modal sửa.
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

  if (!loaded || !session) return null;

  return (
    <Layout title={t('workProgress.title')} subtitle={managerZone ? t('workProgress.zone', { zone: zoneLabel(managerZone) }) : t('common.subtitle')} showNewRequestButton={false}>
      <div className="px-2.5 py-6">
        <div className="mb-3 flex flex-wrap items-center gap-3">
          <Radio.Group value={mode} onChange={(e) => setMode(e.target.value)} optionType="button" buttonStyle="solid">
            <Radio.Button value="hour">{t('workProgress.hour')}</Radio.Button>
            <Radio.Button value="day">{t('workProgress.day')}</Radio.Button>
            <Radio.Button value="month">{t('workProgress.month')}</Radio.Button>
          </Radio.Group>

          <Select
            mode="multiple"
            allowClear
            placeholder={t('workProgress.filterBrand')}
            value={brandFilter}
            onChange={setBrandFilter}
            style={{ minWidth: 240 }}
            options={brandKeys.map((b) => ({ label: b, value: b }))}
            maxTagCount="responsive"
          />

          <TreeSelect
            treeCheckable
            showCheckedStrategy={TreeSelect.SHOW_CHILD}
            treeDefaultExpandAll
            allowClear
            showSearch
            treeNodeFilterProp="title"
            placeholder={t('workProgress.filterWorker')}
            value={workerFilter}
            onChange={setWorkerFilter}
            style={{ minWidth: 260 }}
            treeData={workerTreeData}
            maxTagCount="responsive"
          />

          {canEdit && (
            <Button
              icon={<ReloadOutlined />}
              onClick={() => {
                const seed = resetWorkProgress();
                commit(seed);
              }}
            >
              {t('workProgress.resetData')}
            </Button>
          )}

          <span className="text-xs text-gray-400">{canEdit ? t('workProgress.hint') : t('workProgress.viewOnly')}</span>
        </div>

        <div style={{ height: '72vh' }}>
          {data && <TimelineView items={items} groups={groups} mode={mode} onMove={handleMove} onEdit={openEdit} canEdit={editableWorkerIds.size > 0} />}
        </div>
      </div>

      <Modal
        title={t('workProgress.editTask')}
        open={editId !== null}
        onCancel={() => { setEditId(null); form.resetFields(); }}
        onOk={saveEdit}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
        forceRender
      >
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item name="workerId" label={t('workProgress.worker')} rules={[{ required: true }]}>
            <Select
              showSearch
              optionFilterProp="label"
              options={myZoneWorkers.map((w) => ({ label: w.name, value: w.id }))}
            />
          </Form.Item>
          <Form.Item name="brandKey" label={t('workProgress.brand')} rules={[{ required: true }]}>
            <Select options={brandKeys.map((b) => ({ label: b, value: b }))} />
          </Form.Item>
          <Form.Item name="requestId" label={t('workProgress.styleRequest')}>
            <Input placeholder={t('workProgress.phStyle')} />
          </Form.Item>
          <Space size="large">
            <Form.Item name="start" label={t('workProgress.startAt')} rules={[{ required: true }]}>
              <DatePicker showTime format="DD/MM/YYYY HH:mm" />
            </Form.Item>
            <Form.Item name="end" label={t('workProgress.endAt')} rules={[{ required: true }]}>
              <DatePicker showTime format="DD/MM/YYYY HH:mm" />
            </Form.Item>
          </Space>
        </Form>
      </Modal>
    </Layout>
  );
}
