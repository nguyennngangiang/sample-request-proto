'use client';

import { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import dynamic from 'next/dynamic';
import { Radio, Select, TreeSelect, Button, Modal, Form, DatePicker, Space } from 'antd';
import type { DataItem, DataGroup } from 'vis-timeline/standalone';
import dayjs from 'dayjs';
import Layout from '@/components/Layout';
import { useSession } from '@/lib/hooks/useSession';
import { can } from '@/lib/domain/permissions';
import { useAllRequests } from '@/lib/hooks/useRequests';
import { getPeoplePools, updateRequest, type PeoplePools } from '@/lib/api';
import {
  brandColorOf, brandColorMap, buildScheduleTasks, parseTaskId, withScheduleTimes,
  withoutScheduleTimes, withMakerReplaced, UNASSIGNED, type TimelineMode, type ScheduleTask,
} from '@/lib/domain/schedule';
import { useFormOptions } from '@/lib/hooks/useOptions';
import { useI18n } from '@/lib/i18n/context';

const TimelineView = dynamic(() => import('@/components/TimelineView'), {
  ssr: false,
  loading: () => <div className="p-4 text-sm text-gray-500">…</div>,
});

const DATE_FMT = 'YYYY-MM-DDTHH:mm';

/** Khoá hàng trên trục trái — một người có thể làm ở nhiều phòng nên phải kèm tên phòng. */
const rowKey = (room: string, maker: string) => `${room}::${maker}`;

export default function WorkProgressPage() {
  const router = useRouter();
  const { t } = useI18n();
  const { session, loaded } = useSession();
  const requests = useAllRequests();
  const [pools, setPools] = useState<PeoplePools | null>(null);

  useEffect(() => { getPeoplePools().then(setPools); }, []);

  // Nguồn dữ liệu DUY NHẤT: danh sách request. Mỗi thanh = một request 'Sample' đã lên lịch
  // (mốc may thực tế trong sampleManagerInput, hoặc ngày kế hoạch trong sampleAssignments).
  const tasks = useMemo(() => buildScheduleTasks(requests ?? []), [requests]);

  // Phòng mẫu mà Sample Manager đang đăng nhập phụ trách — chỉ dùng để giới hạn quyền SỬA.
  const managerRoom = pools && session ? pools.sampleManagerRooms[session.identity] : undefined;

  // Ai cũng xem được. Chỉ Sample Manager (assignSample) mới sửa, và chỉ trong phòng của mình.
  const canEdit = session ? can(session.role, 'assignSample') : false;
  const editableRoom = canEdit ? managerRoom : undefined;
  const isEditable = (task: ScheduleTask) => !!editableRoom && task.room === editableRoom;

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

  // Phòng mẫu theo thứ tự danh mục; phòng lạ (chỉ còn trên request cũ) xếp cuối.
  const rooms = useMemo(() => {
    const order = (options?.roomList ?? []).map((r) => r.name);
    const used = Array.from(new Set(tasks.map((t) => t.room)));
    return [...order.filter((r) => used.includes(r)), ...used.filter((r) => !order.includes(r))];
  }, [options, tasks]);

  // Người may của từng phòng — suy từ chính các task (không có pool cứng nào nữa).
  const makersByRoom = useMemo(() => {
    const map = new Map<string, string[]>();
    for (const room of rooms) {
      const makers = Array.from(new Set(tasks.filter((t) => t.room === room).map((t) => t.maker)));
      // Hàng "chưa giao" luôn nằm cuối phòng.
      map.set(room, makers.filter((m) => m !== UNASSIGNED).sort().concat(makers.includes(UNASSIGNED) ? [UNASSIGNED] : []));
    }
    return map;
  }, [rooms, tasks]);

  const makerLabel = (maker: string) => (maker === UNASSIGNED ? t('table.unassigned') : maker);

  // TreeSelect: nhóm người theo phòng mẫu, mở rộng ra từng người.
  const workerTreeData = useMemo(
    () =>
      rooms.map((room) => ({
        title: room,
        value: 'room:' + room,
        selectable: false,
        children: (makersByRoom.get(room) ?? []).map((m) => ({ title: makerLabel(m), value: rowKey(room, m) })),
      })).filter((node) => node.children.length > 0),
    [rooms, makersByRoom], // eslint-disable-line react-hooks/exhaustive-deps
  );

  const visibleTasks = useMemo(() => {
    const brandActive = brandFilter.length > 0;
    const workerActive = workerFilter.length > 0;
    return tasks
      .filter((task) => !brandActive || brandFilter.includes(task.brandKey))
      .filter((task) => !workerActive || workerFilter.includes(rowKey(task.room, task.maker)));
  }, [tasks, brandFilter, workerFilter]);

  const items: DataItem[] = useMemo(
    () =>
      visibleTasks.map((task) => {
        const bc = brandColorOf(task.brandKey, colorMap);
        // Dựng nội dung bằng DOM element (an toàn, không cần tắt XSS protection).
        const el = document.createElement('div');
        el.className = 'wp-item';
        const code = document.createElement('span');
        code.className = 'wp-code';
        code.textContent = task.styleNo;
        const brand = document.createElement('span');
        brand.className = 'wp-brand';
        brand.textContent = bc.label;
        el.appendChild(code);
        el.appendChild(brand);
        return {
          id: task.id,
          group: rowKey(task.room, task.maker),
          content: el as unknown as string, // vis-timeline chấp nhận DOM node lúc runtime
          start: task.start,
          end: task.end,
          type: 'range' as const,
          title: `${bc.label} · ${task.styleNo} · ${task.requestId}`,
          style: `background-color:${bc.color};border:1px solid ${bc.border};color:#fff;`,
          // Chỉ task của phòng manager mới kéo/sửa được; còn lại chỉ xem.
          editable: isEditable(task) ? { updateTime: true, updateGroup: false, remove: false } : false,
        } as DataItem;
      }),
    [visibleTasks, colorMap, editableRoom], // eslint-disable-line react-hooks/exhaustive-deps
  );

  // Nhóm trục trái theo phòng mẫu: mỗi phòng là 1 hàng cha mở/gập được, bên dưới là người may.
  // Chỉ hiện người còn task sau khi lọc.
  const groups: DataGroup[] = useMemo(() => {
    const visible = new Set(items.map((i) => i.group));
    const result: DataGroup[] = [];
    for (const room of rooms) {
      const rows = (makersByRoom.get(room) ?? []).filter((m) => visible.has(rowKey(room, m)));
      if (!rows.length) continue;
      result.push({
        id: 'room:' + room,
        content: room,
        nestedGroups: rows.map((m) => rowKey(room, m)),
        showNested: true,
        treeLevel: 1,
      } as DataGroup);
      for (const m of rows) result.push({ id: rowKey(room, m), content: makerLabel(m), treeLevel: 2 } as DataGroup);
    }
    return result;
  }, [rooms, makersByRoom, items]); // eslint-disable-line react-hooks/exhaustive-deps

  const findTask = (id: string) => tasks.find((task) => task.id === id);
  const requestOf = (id: string) => {
    const { requestId } = parseTaskId(id);
    return (requests ?? []).find((r) => r.id === requestId);
  };

  // Kéo / resize thanh → ghi mốc may THỰC TẾ vào chính request (localStorage qua lib/api).
  const handleMove = (id: string, start: string, end: string) => {
    const task = findTask(id);
    const req = requestOf(id);
    if (!task || !req || !isEditable(task)) return; // ngoài phòng → không cho đổi.
    updateRequest(withScheduleTimes(req, start, end));
  };

  const editTask = editId ? findTask(editId) : undefined;

  const openEdit = (id: string) => {
    const task = findTask(id);
    if (!task || !isEditable(task)) return; // ngoài phòng → không mở modal sửa.
    setEditId(id);
    form.setFieldsValue({
      maker: task.maker || undefined,
      start: dayjs(task.start, DATE_FMT),
      end: dayjs(task.end, DATE_FMT),
    });
  };

  const closeEdit = () => { setEditId(null); form.resetFields(); };

  const saveEdit = async () => {
    if (!editTask) return;
    const req = requestOf(editTask.id);
    if (!req) return;
    const v = await form.validateFields();
    const withTimes = withScheduleTimes(
      req,
      (v.start as dayjs.Dayjs).format(DATE_FMT),
      (v.end as dayjs.Dayjs).format(DATE_FMT),
    );
    await updateRequest(withMakerReplaced(withTimes, editTask.maker, v.maker as string));
    closeEdit();
  };

  // Xoá mốc THỰC TẾ — request quay về hiện theo kế hoạch (hoặc rời timeline nếu chưa có kế hoạch).
  const clearActual = async () => {
    if (!editTask) return;
    const req = requestOf(editTask.id);
    if (!req) return;
    await updateRequest(withoutScheduleTimes(req));
    closeEdit();
  };

  // Danh sách người để giao lại việc: những người đang làm trong phòng đó.
  const roomMakers = editTask
    ? (makersByRoom.get(editTask.room) ?? []).filter((m) => m !== UNASSIGNED)
    : [];

  if (!loaded || !session) return null;

  return (
    <Layout
      title={t('workProgress.title')}
      subtitle={managerRoom ? t('workProgress.roomScope', { room: managerRoom }) : t('common.subtitle')}
      showNewRequestButton={false}
    >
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

          <span className="text-xs text-gray-400">{editableRoom ? t('workProgress.hint') : t('workProgress.viewOnly')}</span>
        </div>

        <div style={{ height: '72vh' }}>
          {requests && (
            <TimelineView items={items} groups={groups} mode={mode} onMove={handleMove} onEdit={openEdit} canEdit={!!editableRoom} />
          )}
        </div>
      </div>

      <Modal
        title={t('workProgress.editTask')}
        open={editId !== null}
        onCancel={closeEdit}
        onOk={saveEdit}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
        forceRender
        footer={(_, { OkBtn, CancelBtn }) => (
          <div className="flex items-center justify-between">
            <Button danger type="text" onClick={clearActual}>
              {t('workProgress.clearActual')}
            </Button>
            <Space>
              <CancelBtn />
              <OkBtn />
            </Space>
          </div>
        )}
      >
        {editTask && (
          <p className="mb-4 text-sm text-gray-500">
            <span className="font-semibold text-gray-800">{editTask.styleNo}</span>
            <span className="mx-2">·</span>
            {editTask.brandKey}
            <span className="mx-2">·</span>
            {editTask.requestId}
          </p>
        )}
        <Form form={form} layout="vertical" preserve={false}>
          <Form.Item name="maker" label={t('workProgress.worker')} rules={[{ required: true }]}>
            <Select showSearch optionFilterProp="label" options={roomMakers.map((m) => ({ label: m, value: m }))} />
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
