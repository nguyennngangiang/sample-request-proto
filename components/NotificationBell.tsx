'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Popover, List, Empty, Space } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { Session } from '@/lib/domain/session';
import { useAllRequests } from '@/lib/hooks/useRequests';
import { buildNotifications, useConfirmedIds, confirmNotif } from '@/lib/domain/notifications';
import { formatShort } from '@/lib/domain/utils';
import { useI18n } from '@/lib/i18n/context';

const NotificationBell = ({ session, canConfirm = false }: { session: Session; canConfirm?: boolean }) => {
  const router = useRouter();
  const { t } = useI18n();
  const [open, setOpen] = useState(false);
  const all = useAllRequests();
  const confirmed = useConfirmedIds();

  const active = (all ? buildNotifications(all) : []).filter((n) => !confirmed.has(n.requestId));

  const content = (
    <div style={{ width: 340, maxHeight: 420, overflowY: 'auto' }}>
      {active.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description={t('notif.none')} style={{ margin: '16px 0' }} />
      ) : (
        <List
          size="small"
          dataSource={active}
          renderItem={(n) => (
            <List.Item key={n.id} style={{ display: 'block', padding: '10px 4px' }}>
              <div className="text-sm text-gray-800">
                <span className="font-semibold">{n.styleNo}</span>
                <span className="text-gray-400"> · {n.brand}</span>
              </div>
              <div className="text-xs text-gray-600 mt-0.5 mb-2">
                {t('notif.message', { days: n.days, date: formatShort(n.fabricEta) })}
              </div>
              {/* Chỉ người có quyền (Merchandiser) mới thấy nút xác nhận / không xác nhận. */}
              {canConfirm && (
                <Space size="small">
                  <Button size="small" type="primary" ghost onClick={() => confirmNotif(n.requestId)}>
                    {t('notif.confirm')}
                  </Button>
                  <Button
                    size="small"
                    danger
                    onClick={() => {
                      setOpen(false);
                      router.push('/new-request?id=' + n.requestId);
                    }}
                  >
                    {t('notif.notConfirm')}
                  </Button>
                </Space>
              )}
            </List.Item>
          )}
        />
      )}
    </div>
  );

  return (
    <Popover
      content={content}
      title={t('notif.title')}
      trigger="click"
      open={open}
      onOpenChange={setOpen}
      placement="bottomRight"
    >
      <Badge count={active.length} size="small" overflowCount={99}>
        <Button type="text" shape="circle" icon={<BellOutlined style={{ fontSize: 18 }} />} />
      </Badge>
    </Popover>
  );
};

export default NotificationBell;
