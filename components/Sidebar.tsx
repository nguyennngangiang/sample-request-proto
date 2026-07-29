'use client';

import { useRouter, usePathname } from 'next/navigation';
import { Menu, Avatar, Button } from 'antd';
import { UnorderedListOutlined, LogoutOutlined, FieldTimeOutlined, DashboardOutlined, TagsOutlined, HomeOutlined } from '@ant-design/icons';
import { Session } from '@/lib/domain/session';
import { can } from '@/lib/domain/permissions';
import { logout } from '@/lib/hooks/useSession';
import { useI18n } from '@/lib/i18n/context';

const Sidebar = ({ session }: { session: Session }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();

  const menuItems = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: t('nav.dashboard') },
    { key: '/', icon: <UnorderedListOutlined />, label: t('nav.publicTracking') },
    { key: '/work-progress', icon: <FieldTimeOutlined />, label: t('nav.workProgress') },
    // Quản lý danh mục — chỉ role có quyền mới thấy.
    ...(can(session.role, 'manageOptions')
      ? [
          { key: '/settings/brands', icon: <TagsOutlined />, label: t('nav.brands') },
          { key: '/settings/sample-rooms', icon: <HomeOutlined />, label: t('nav.sampleRooms') },
        ]
      : []),
  ];

  // Khớp theo đường dẫn dài nhất; '/' là mặc định cho các route không có trong menu.
  const selectedKey =
    menuItems
      .map((m) => m.key)
      .filter((k) => k !== '/' && pathname.startsWith(k))
      .sort((a, b) => b.length - a.length)[0] ?? '/';

  const doLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <aside className="w-52 bg-white border-r border-gray-200 h-screen sticky top-0 flex flex-col">
      {/* Bấm logo → quay lại trang chủ. */}
      <button
        type="button"
        onClick={() => router.push('/')}
        className="p-4 border-b border-gray-200 flex items-center gap-2 w-full text-left hover:bg-gray-50 transition-colors cursor-pointer"
      >
        <div className="w-7 h-7 rounded-lg bg-gray-900 text-white flex items-center justify-center font-bold text-sm">
          S
        </div>
        <h1 className="text-sm font-semibold text-gray-900">{t('common.appName')}</h1>
      </button>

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
            <div className="text-xs text-gray-500">{t('roleLabel.' + session.role)}</div>
          </div>
        </div>
        <Button block size="small" icon={<LogoutOutlined />} onClick={doLogout}>
          {t('common.logout')}
        </Button>
      </div>
    </aside>
  );
};

export default Sidebar;
