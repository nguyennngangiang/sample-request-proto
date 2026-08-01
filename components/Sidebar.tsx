'use client';

import { useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import { Layout as AntLayout, Menu, Avatar, Button, Tooltip } from 'antd';
import {
  UnorderedListOutlined, LogoutOutlined, FieldTimeOutlined, DashboardOutlined, TagsOutlined, HomeOutlined,
  MenuFoldOutlined, MenuUnfoldOutlined, DatabaseOutlined,
} from '@ant-design/icons';
import { Session } from '@/lib/domain/session';
import { can } from '@/lib/domain/permissions';
import { logout } from '@/lib/hooks/useSession';
import { useI18n } from '@/lib/i18n/context';

const { Sider } = AntLayout;

const Sidebar = ({ session }: { session: Session }) => {
  const router = useRouter();
  const pathname = usePathname();
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useState(false);

  // Nhóm danh mục — chỉ role có quyền mới thấy; gom vào submenu 'Master Data' xổ xuống.
  const masterDataChildren = can(session.role, 'manageOptions')
    ? [
        { key: '/settings/brands', icon: <TagsOutlined />, label: t('nav.brands') },
        { key: '/settings/sample-rooms', icon: <HomeOutlined />, label: t('nav.sampleRooms') },
      ]
    : [];

  const menuItems = [
    { key: '/dashboard', icon: <DashboardOutlined />, label: t('nav.dashboard') },
    { key: '/', icon: <UnorderedListOutlined />, label: t('nav.publicTracking') },
    { key: '/work-progress', icon: <FieldTimeOutlined />, label: t('nav.workProgress') },
    ...(masterDataChildren.length
      ? [{ key: 'master-data', icon: <DatabaseOutlined />, label: t('nav.masterData'), children: masterDataChildren }]
      : []),
  ];

  // Khớp theo đường dẫn dài nhất; '/' là mặc định cho các route không có trong menu.
  // Submenu chỉ là nhóm (key không phải route) nên chỉ xét các item lá.
  const leafKeys = menuItems.flatMap((m) => m.children?.map((c) => c.key) ?? [m.key]);
  const selectedKey =
    leafKeys
      .filter((k) => k !== '/' && pathname.startsWith(k))
      .sort((a, b) => b.length - a.length)[0] ?? '/';

  const doLogout = () => {
    logout();
    router.push('/login');
  };

  return (
    <Sider
      theme="light"
      width={208}
      collapsedWidth={72}
      collapsed={collapsed}
      trigger={null}
      style={{ position: 'sticky', top: 0, height: '100vh', borderInlineEnd: '1px solid #e5e7eb', background: '#fff' }}
    >
      <div className="h-full flex flex-col">
        {/* Header: logo (→ trang chủ) + nút thu gọn/mở rộng. */}
        {collapsed ? (
          <button
            type="button"
            onClick={() => setCollapsed(false)}
            className="h-14 flex items-center justify-center border-b border-gray-200 hover:bg-gray-50 transition-colors cursor-pointer text-gray-600"
            aria-label={t('nav.expandSidebar')}
          >
            <MenuUnfoldOutlined />
          </button>
        ) : (
          <div className="h-14 flex items-center border-b border-gray-200">
            <button
              type="button"
              onClick={() => router.push('/dashboard')}
              className="flex-1 min-w-0 flex items-center gap-2 px-4 h-full text-left hover:bg-gray-50 transition-colors cursor-pointer"
            >
              <div className="w-7 h-7 rounded-lg bg-gray-900 text-white flex items-center justify-center font-bold text-sm shrink-0">
                S
              </div>
              <h1 className="text-sm font-semibold text-gray-900 truncate">{t('common.appName')}</h1>
            </button>
            <button
              type="button"
              onClick={() => setCollapsed(true)}
              className="px-3 h-full text-gray-500 hover:bg-gray-50 transition-colors cursor-pointer"
              aria-label={t('nav.collapseSidebar')}
            >
              <MenuFoldOutlined />
            </button>
          </div>
        )}

        <div className="flex-1 overflow-auto">
          <Menu
            mode="inline"
            inlineCollapsed={collapsed}
            selectedKeys={[selectedKey]}
            defaultOpenKeys={pathname.startsWith('/settings') ? ['master-data'] : []}
            onClick={(e) => router.push(e.key)}
            style={{ borderInlineEnd: 'none' }}
            items={menuItems}
          />
        </div>

        <div className="border-t border-gray-100 p-3">
          {collapsed ? (
            <div className="flex flex-col items-center gap-2">
              <Tooltip title={`${session.identity} · ${t('roleLabel.' + session.role)}`} placement="right">
                <Avatar size="small" style={{ background: '#1f8f63' }}>
                  {session.identity.charAt(0)}
                </Avatar>
              </Tooltip>
              <Tooltip title={t('common.logout')} placement="right">
                <Button size="small" icon={<LogoutOutlined />} onClick={doLogout} aria-label={t('common.logout')} />
              </Tooltip>
            </div>
          ) : (
            <>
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
            </>
          )}
        </div>
      </div>
    </Sider>
  );
};

export default Sidebar;
