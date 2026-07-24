'use client';

import { useRouter, usePathname } from 'next/navigation';
import { Menu, Avatar, Button } from 'antd';
import { UnorderedListOutlined, ProfileOutlined, LogoutOutlined, FieldTimeOutlined } from '@ant-design/icons';
import { Session, ROLE_LABEL } from '@/lib/session';
import { logout } from '@/lib/useSession';

const Sidebar = ({ session }: { session: Session }) => {
  const router = useRouter();
  const pathname = usePathname();

  const selectedKey = pathname === '/my-requests' || pathname === '/work-progress' ? pathname : '/';

  const menuItems = [
    { key: '/', icon: <UnorderedListOutlined />, label: 'Public Tracking' },
    { key: '/my-requests', icon: <ProfileOutlined />, label: 'My Requests' },
    ...(session.role === 'sample-manager'
      ? [{ key: '/work-progress', icon: <FieldTimeOutlined />, label: 'Work Progress' }]
      : []),
  ];

  const doLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <aside className="w-52 bg-white border-r border-gray-200 h-screen sticky top-0 flex flex-col">
      <div className="p-4 border-b border-gray-200 flex items-center gap-2">
        <div className="w-7 h-7 rounded-lg bg-gray-900 text-white flex items-center justify-center font-bold text-sm">
          S
        </div>
        <h1 className="text-sm font-semibold text-gray-900">Sample Request</h1>
      </div>

      <div className="flex-1">
        <Menu
          mode="inline"
          selectedKeys={[selectedKey]}
          onClick={(e) => router.push(e.key)}
          style={{ borderInlineEnd: 'none' }}
          items={menuItems}
        />
      </div>

      <div className="border-t border-gray-100 p-3">
        <div className="flex items-center gap-2 mb-2.5">
          <Avatar size="small" style={{ background: '#1f8f63', flexShrink: 0 }}>
            {session.identity.charAt(0)}
          </Avatar>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-gray-900 truncate">{session.identity}</div>
            <div className="text-xs text-gray-500">{ROLE_LABEL[session.role]}</div>
          </div>
        </div>
        <Button block size="small" icon={<LogoutOutlined />} onClick={doLogout}>
          Đăng xuất
        </Button>
      </div>
    </aside>
  );
};

export default Sidebar;
