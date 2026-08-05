'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { App, Button, Input, Table, Modal, Form, Switch, Popconfirm, Space, Tooltip } from 'antd';
import type { ColumnsType } from 'antd/es/table';
import type { FormInstance } from 'antd';
import { PlusOutlined, EditOutlined, DeleteOutlined } from '@ant-design/icons';
import Layout from '@/components/Layout';
import { textSearch, valueFilter, sortText, sortNumber } from '@/components/tableFilters';
import { useSession } from '@/lib/hooks/useSession';
import { can } from '@/lib/domain/permissions';
import { useI18n } from '@/lib/i18n/context';

/** Mọi danh mục đều có tên (khoá) + cờ bật/tắt. */
export interface MasterItem {
  name: string;
  active: boolean;
}

/**
 * Trạng thái hiển thị bằng chấm + chữ (cùng ngôn ngữ với Progress Dots ở trang chi tiết)
 * thay vì Tag có viền — bảng danh mục nhờ đó chỉ còn tên là điểm nhấn.
 */
function StatusDot({ active, label }: { active: boolean; label: string }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span
        style={{
          width: 8, height: 8, borderRadius: '50%', flexShrink: 0,
          background: active ? '#1f8f63' : '#fff',
          border: active ? 'none' : '1.5px solid #cbd5d9',
        }}
      />
      <span className="text-sm" style={{ color: active ? '#1a6b4b' : '#9aa4ac' }}>{label}</span>
    </span>
  );
}

interface Props<T extends MasterItem> {
  title: string;
  subtitle: string;
  addLabel: string;
  editLabel: string;
  /** null = đang tải. */
  items: T[] | null;
  /** Cột riêng của từng danh mục (màu, loại…), chèn giữa Tên và Trạng thái. */
  columns?: ColumnsType<T>;
  /** Số request đang dùng giá trị này — để cảnh báo trước khi xoá. */
  usageOf: (name: string) => number;
  /** Giá trị form tạo request đang phụ thuộc: không cho đổi tên / xoá. */
  protectedNames?: string[];
  /** Bản ghi trắng khi bấm Add. */
  makeNew: () => T;
  /** Các Form.Item riêng của danh mục. */
  renderFields: (form: FormInstance<T>) => React.ReactNode;
  /** Ghi chú riêng của từng danh mục, hiện dưới bảng. */
  footnote?: React.ReactNode;
  onSave: (next: T[]) => Promise<void>;
}

/**
 * Khung màn CRUD danh mục: bảng danh sách + form thêm/sửa trong Modal + xoá.
 * Dùng chung cho Brand và Sample Room (xem app/settings/*).
 */
export default function MasterDataScreen<T extends MasterItem>({
  title, subtitle, addLabel, editLabel, items, columns = [], usageOf, protectedNames = [], makeNew, renderFields, footnote, onSave,
}: Props<T>) {
  const router = useRouter();
  const { t } = useI18n();
  const { session, loaded: sessionLoaded } = useSession();
  // App.useApp() thay vì `message` static: bản static không đọc được context nên
  // antd cảnh báo "Static function can not consume context like dynamic theme".
  const { message } = App.useApp();
  const [form] = Form.useForm<T>();
  // name của bản ghi đang sửa; '' = đang thêm mới; null = modal đóng.
  const [editing, setEditing] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const allowed = !!session && can(session.role, 'manageOptions');

  useEffect(() => {
    if (sessionLoaded && session && !allowed) router.replace('/');
  }, [sessionLoaded, session, allowed, router]);

  if (!sessionLoaded || !allowed) {
    return <Layout title={title} subtitle={subtitle}><div className="p-6" /></Layout>;
  }

  const isProtected = (name: string) => protectedNames.includes(name);

  // antd khai báo setFieldsValue nhận RecursivePartial<T>, generic T không suy ra được → cast.
  const fill = (v: T) => form.setFieldsValue(v as Parameters<typeof form.setFieldsValue>[0]);

  const openAdd = () => {
    fill(makeNew());
    setEditing('');
  };
  const openEdit = (row: T) => {
    fill(row);
    setEditing(row.name);
  };

  const submit = async () => {
    const values = await form.validateFields();
    const list = items ?? [];
    const name = values.name.trim();
    const next = editing
      ? list.map((i) => (i.name === editing ? { ...i, ...values, name } : i))
      : [...list, { ...values, name }];
    setSaving(true);
    try {
      await onSave(next);
      message.success(t('admin.saved'));
      setEditing(null);
    } finally {
      setSaving(false);
    }
  };

  const remove = async (row: T) => {
    await onSave((items ?? []).filter((i) => i.name !== row.name));
    message.success(t('admin.deleted'));
  };

  const tableColumns: ColumnsType<T> = [
    {
      title: t('admin.name'),
      dataIndex: 'name',
      sorter: sortText<T>((r) => r.name),
      defaultSortOrder: 'ascend',
      ...textSearch<T>(t('table.searchName'), (r) => r.name),
      render: (name: string) => <span className="text-sm font-semibold text-gray-900">{name}</span>,
    },
    ...columns,
    {
      title: t('admin.status'),
      dataIndex: 'active',
      width: 140,
      sorter: sortNumber<T>((r) => (r.active ? 1 : 0)),
      ...valueFilter<T>([t('admin.active'), t('admin.inactive')], (r) => t(r.active ? 'admin.active' : 'admin.inactive'), { multiple: false }),
      render: (active: boolean) => <StatusDot active={active} label={t(active ? 'admin.active' : 'admin.inactive')} />,
    },
    {
      title: t('admin.actions'),
      width: 110,
      align: 'right',
      render: (_, row) => {
        const locked = isProtected(row.name);
        const used = usageOf(row.name);
        return (
          <Space size={0} className="sr-actions">
            <Button type="text" size="small" icon={<EditOutlined />} onClick={() => openEdit(row)} />
            {locked ? (
              <Tooltip title={t('admin.protectedItem', { name: row.name })}>
                <Button type="text" size="small" icon={<DeleteOutlined />} disabled />
              </Tooltip>
            ) : (
              <Popconfirm
                title={t('admin.deleteConfirm', { name: row.name })}
                description={used ? <div style={{ maxWidth: 320 }}>{t('admin.deleteInUse', { name: row.name, count: String(used) })}</div> : undefined}
                okText={t('common.delete')}
                cancelText={t('common.cancel')}
                okButtonProps={{ danger: true }}
                onConfirm={() => remove(row)}
              >
                <Button type="text" size="small" danger icon={<DeleteOutlined />} />
              </Popconfirm>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <Layout title={title} subtitle={subtitle}>
      {/* Bảng để trần trên nền trang và trải hết bề ngang, giống Public Tracking. */}
      <div className="px-6 pt-4 pb-6">
        <div className="flex items-end justify-between gap-3 mb-4">
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-500">
            {t('admin.summary', {
              total: String((items ?? []).length),
              inactive: String((items ?? []).filter((i) => !i.active).length),
            })}
          </p>
          <Button type="primary" icon={<PlusOutlined />} onClick={openAdd}>{addLabel}</Button>
        </div>
        <Table<T>
          rowKey="name"
          loading={items === null}
          dataSource={items ?? []}
          columns={tableColumns}
          pagination={false}
          rowClassName={(r) => (r.active ? '' : 'sr-row-muted')}
          locale={{ emptyText: t('admin.empty') }}
        />
        <div className="mt-3 space-y-1">
          <p className="text-xs text-gray-400">{t('admin.inactiveHint')}</p>
          {footnote && <p className="text-xs text-gray-400">{footnote}</p>}
        </div>
      </div>

      <Modal
        title={editing ? editLabel : addLabel}
        open={editing !== null}
        onCancel={() => setEditing(null)}
        onOk={submit}
        confirmLoading={saving}
        okText={t('common.save')}
        cancelText={t('common.cancel')}
        // forceRender: giữ Form được mount để `form` luôn nối với Form element
        // (không thì antd cảnh báo "useForm is not connected to any Form element").
        forceRender
      >
        <Form form={form} layout="vertical" className="pt-2">
          <Form.Item
            name="name"
            label={t('admin.name')}
            rules={[
              { required: true, whitespace: true, message: t('admin.nameRequired') },
              {
                validator: (_, v: string) => {
                  const name = (v ?? '').trim().toLowerCase();
                  if (!name) return Promise.resolve();
                  // Đổi tên mục được bảo vệ sẽ làm form tạo request mất cờ đặc biệt.
                  if (editing && isProtected(editing) && name !== editing.toLowerCase()) {
                    return Promise.reject(new Error(t('admin.protectedItem', { name: editing })));
                  }
                  const clash = (items ?? []).some((i) => i.name.toLowerCase() === name && i.name !== editing);
                  return clash ? Promise.reject(new Error(t('admin.duplicateName'))) : Promise.resolve();
                },
              },
            ]}
          >
            <Input autoFocus />
          </Form.Item>
          {renderFields(form)}
          <Form.Item name="active" label={t('admin.status')} valuePropName="checked" extra={t('admin.inactiveHint')}>
            <Switch checkedChildren={t('admin.active')} unCheckedChildren={t('admin.inactive')} />
          </Form.Item>
        </Form>
      </Modal>
    </Layout>
  );
}
