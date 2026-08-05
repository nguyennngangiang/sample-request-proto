'use client';
// Sidebar theo thiết kế YIC Operation Platform.
//
// Sample Development là MỘT module của nền tảng (đúng vai trò Payment Requests ở YIC): nó là
// section duy nhất điều hướng được, các module/khu vực khác chỉ HIỂN THỊ (xem SidebarStaticNav).
//
// KHÔNG có header riêng ở layout: chuông thông báo nằm ở hàng logo, chuyển ngữ EN/VI nằm ở đáy —
// đúng thiết kế. Tiêu đề trang do components/Layout.tsx render trong content.

import Link from 'next/link';
import { Layout as AntLayout } from 'antd';
import {
  AuditOutlined,
  CarOutlined,
  CreditCardOutlined,
  DashboardOutlined,
  DatabaseOutlined,
  ExperimentOutlined,
  FieldTimeOutlined,
  HomeOutlined,
  IdcardOutlined,
  MailOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  PlusCircleOutlined,
  ProfileOutlined,
  SettingOutlined,
  SlidersOutlined,
  TagsOutlined,
  TeamOutlined,
  UnorderedListOutlined,
} from '@ant-design/icons';
import type { Role, Session } from '@/lib/domain/session';
import { can } from '@/lib/domain/permissions';
import { useLocalStorageState } from '@/lib/hooks/useLocalStorageState';
import { useI18n } from '@/lib/i18n/context';
import { YicLogo, YicMark } from '@/components/brand/YicLogo';
import NotificationBell from './NotificationBell';
import SidebarMenu, { type SidebarChild, type SidebarItem } from './SidebarMenu';
import SidebarStaticNav, { type StaticNavItem } from './SidebarStaticNav';
import UserMenu from './UserMenu';
import { SIDEBAR_COLLAPSED_WIDTH, SIDEBAR_WIDTH, SIDER_BORDER } from '@/lib/theme/brand';

const { Sider } = AntLayout;

type NavChild = Omit<SidebarChild, 'label' | 'children'> & {
  labelKey: string;
  show?: (role: Role) => boolean;
  children?: NavChild[];
};
type NavItem = Omit<SidebarItem, 'label' | 'children'> & { labelKey: string; children: NavChild[] };

/** Module Sample Development — section duy nhất điều hướng được. */
const SAMPLE_SECTION: NavItem = {
  href: '/dashboard',
  labelKey: 'nav.sampleDevelopment',
  icon: <ExperimentOutlined />,
  children: [
    { href: '/dashboard', labelKey: 'nav.dashboard', icon: <DashboardOutlined /> },
    {
      href: '/',
      labelKey: 'nav.publicTracking',
      icon: <UnorderedListOutlined />,
      // Detail request và stub /my-requests không có entry riêng → vẫn active "Public Tracking".
      match: ['/requests', '/my-requests'],
    },
    { href: '/work-progress', labelKey: 'nav.workProgress', icon: <FieldTimeOutlined /> },
    {
      // href của nhóm = con đầu tiên; nhóm không tham gia chọn (xem leavesOf ở SidebarMenu).
      href: '/settings/brands',
      labelKey: 'nav.masterData',
      icon: <DatabaseOutlined />,
      children: [
        {
          href: '/settings/brands',
          labelKey: 'nav.brands',
          icon: <TagsOutlined />,
          show: (role) => can(role, 'manageOptions'),
        },
        {
          href: '/settings/sample-rooms',
          labelKey: 'nav.sampleRooms',
          icon: <HomeOutlined />,
          show: (role) => can(role, 'manageOptions'),
        },
      ],
    },
  ],
};

type StaticNavDef = Omit<StaticNavItem, 'label' | 'children'> & {
  labelKey: string;
  children?: (Omit<StaticNavItem, 'label' | 'children'> & { labelKey: string })[];
};

/** Module / khu vực khác của nền tảng: CHỈ hiển thị, chưa có route trong prototype này. */
const STATIC_NAV: StaticNavDef[] = [
  {
    key: 'payment-requests',
    labelKey: 'nav.paymentRequests',
    icon: <CreditCardOutlined />,
    children: [
      { key: 'pr-worklist', labelKey: 'nav.paymentWorklist', icon: <UnorderedListOutlined /> },
      { key: 'pr-mine', labelKey: 'nav.paymentMyRequests', icon: <ProfileOutlined /> },
      { key: 'pr-new', labelKey: 'nav.paymentNewRequest', icon: <PlusCircleOutlined /> },
      { key: 'pr-settings', labelKey: 'nav.paymentSettings', icon: <SlidersOutlined /> },
    ],
  },
  { key: 'car-booking', labelKey: 'nav.carBooking', icon: <CarOutlined /> },
  { key: 'hr-booking', labelKey: 'nav.hrBooking', icon: <IdcardOutlined /> },
  { key: 'users-roles', labelKey: 'nav.usersRoles', icon: <TeamOutlined /> },
  { key: 'audit-logs', labelKey: 'nav.auditLogs', icon: <AuditOutlined /> },
  {
    key: 'system-settings',
    labelKey: 'nav.systemSettings',
    icon: <SettingOutlined />,
    children: [{ key: 'ss-email', labelKey: 'nav.emailConfiguration', icon: <MailOutlined /> }],
  },
];

const TOGGLE_BTN_CLASS =
  'inline-flex h-8 w-8 flex-none items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900';

const Sidebar = ({ session }: { session: Session }) => {
  const { t } = useI18n();
  const [collapsed, setCollapsed] = useLocalStorageState('sr:sidebar-collapsed', false);
  // Ai cũng xem được thông báo; chỉ Merchandiser mới có nút xác nhận / không xác nhận.
  const canConfirm = session.role === 'mer';

  // Lọc quyền + dịch nhãn TẠI ĐÂY; SidebarMenu chỉ nhận danh sách đã xong.
  // Nhóm mà TOÀN BỘ con bị lọc mất (vd Master Data với staff) bị bỏ luôn, không để nhóm rỗng.
  const buildChildren = (children: NavChild[]): SidebarChild[] =>
    children
      .filter((c) => (c.show ? c.show(session.role) : true))
      .map((c) => ({
        href: c.href,
        icon: c.icon,
        match: c.match,
        label: t(c.labelKey),
        children: c.children ? buildChildren(c.children) : undefined,
      }))
      .filter((c) => !c.children || c.children.length > 0);

  const items: SidebarItem[] = [
    {
      href: SAMPLE_SECTION.href,
      icon: SAMPLE_SECTION.icon,
      label: t(SAMPLE_SECTION.labelKey),
      children: buildChildren(SAMPLE_SECTION.children),
    },
  ];

  const staticItems: StaticNavItem[] = STATIC_NAV.map((s) => ({
    key: s.key,
    icon: s.icon,
    label: t(s.labelKey),
    children: s.children?.map((c) => ({ key: c.key, icon: c.icon, label: t(c.labelKey) })),
  }));

  return (
    <Sider
      theme="light"
      collapsible
      collapsed={collapsed}
      // trigger mặc định của antd là position:fixed;bottom:0 + thêm padding-bottom → đè lên
      // footer account. Tự vẽ nút ở hàng brand.
      trigger={null}
      width={SIDEBAR_WIDTH}
      collapsedWidth={SIDEBAR_COLLAPSED_WIDTH}
      // sticky (không fixed) để layout flex tự chừa chỗ → content không cần padding-left.
      // borderInlineEnd BẮT BUỘC: sider trắng cạnh content slate-50 gần như không thấy ranh giới.
      style={{
        position: 'sticky',
        top: 0,
        height: '100vh',
        zIndex: 40,
        borderInlineEnd: `1px solid ${SIDER_BORDER}`,
        background: '#fff',
      }}
    >
      <div className="flex h-full flex-col">
        {/* Brand + nút thu gọn. Logo bấm được → về /home (module launcher). */}
        <div
          className={
            collapsed
              ? 'flex flex-none flex-col items-center gap-1 py-3'
              : 'flex flex-none items-center justify-between gap-2 px-3 py-4'
          }
        >
          {collapsed ? (
            <>
              <Link href="/home" aria-label={t('nav.home')}>
                <YicMark size={28} />
              </Link>
              <NotificationBell session={session} canConfirm={canConfirm} />
              <button
                type="button"
                onClick={() => setCollapsed(false)}
                aria-label={t('nav.expandSidebar')}
                className={TOGGLE_BTN_CLASS}
              >
                <MenuUnfoldOutlined />
              </button>
            </>
          ) : (
            <>
              <Link href="/home" className="min-w-0" aria-label={t('nav.home')}>
                <YicLogo />
              </Link>
              <div className="flex flex-none items-center gap-1">
                <NotificationBell session={session} canConfirm={canConfirm} />
                <button
                  type="button"
                  onClick={() => setCollapsed(true)}
                  aria-label={t('nav.collapseSidebar')}
                  className={TOGGLE_BTN_CLASS}
                >
                  <MenuFoldOutlined />
                </button>
              </div>
            </>
          )}
        </div>

        {/* Nav (scroll khi menu dài) */}
        <div className="min-h-0 flex-1 overflow-x-hidden overflow-y-auto">
          <SidebarMenu items={items} collapsed={collapsed} />
          <SidebarStaticNav items={staticItems} collapsed={collapsed} />
        </div>

        {/* Account / chọn ngôn ngữ / logout (cố định ở đáy — xem UserMenu) */}
        <div className="flex-none">
          <UserMenu session={session} collapsed={collapsed} />
        </div>
      </div>
    </Sider>
  );
};

export default Sidebar;
