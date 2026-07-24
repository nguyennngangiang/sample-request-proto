'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Badge, Button, Popover, List, Empty, Space } from 'antd';
import { BellOutlined } from '@ant-design/icons';
import { Session } from '@/lib/session';
import { useAllRequests } from '@/lib/requestStore';
import { buildNotifications, useConfirmedIds, confirmNotif } from '@/lib/notifications';
import { formatShort } from '@/lib/utils';

const NotificationBell = ({ session }: { session: Session }) => {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const all = useAllRequests();
  const confirmed = useConfirmedIds();

  const active = (all ? buildNotifications(all) : []).filter((n) => !confirmed.has(n.requestId));

  const content = (
    <div style={{ width: 340, maxHeight: 420, overflowY: 'auto' }}>
      {active.length === 0 ? (
        <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="Không có thông báo" style={{ margin: '16px 0' }} />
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
                Còn <span className="font-semibold text-amber-600">{n.days} ngày</span> nữa hàng về ({formatShort(n.fabricEta)}). Bạn có chắc hàng về đúng hạn không?
              </div>
              <Space size="small">
                <Button size="small" type="primary" ghost onClick={() => confirmNotif(n.requestId)}>
                  Confirm
                </Button>
                <Button
                  size="small"
                  danger
                  onClick={() => {
                    setOpen(false);
                    router.push('/new-request?id=' + n.requestId);
                  }}
                >
                  Not confirm
                </Button>
              </Space>
            </List.Item>
          )}
        />
      )}
    </div>
  );

  return (
    <Popover
      content={content}
      title="Thông báo"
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
