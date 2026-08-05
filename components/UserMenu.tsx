'use client';
// Account/logout ở ĐÁY sidebar. Trigger hiện tên + vai trò, panel CHỈ chứa hành động:
// chọn ngôn ngữ (hover mở submenu 4 ngôn ngữ) và Log out — không lặp lại tên/vai trò.

import { useRouter } from 'next/navigation';
import { Dropdown, Tooltip, type MenuProps } from 'antd';
import { CheckOutlined, GlobalOutlined, LogoutOutlined, UpOutlined } from '@ant-design/icons';
import type { Session } from '@/lib/domain/session';
import { logout } from '@/lib/hooks/useSession';
import { LANGS, useI18n, type Lang } from '@/lib/i18n/context';
import { BRAND_GREEN_DARK, BRAND_GREEN_TINT, SIDER_TEXT, SIDER_TEXT_DIM } from '@/lib/theme/brand';

const UserMenu = ({ session, collapsed }: { session: Session; collapsed: boolean }) => {
  const router = useRouter();
  const { t, lang, setLang } = useI18n();

  const roleLabel = t('roleLabel.' + session.role);
  const initial = session.identity.trim().charAt(0).toUpperCase() || '?';

  const doLogout = () => {
    logout();
    router.push('/login');
  };

  const avatar = (
    <span
      aria-hidden
      className="inline-flex h-7 w-7 flex-none items-center justify-center rounded-full text-[12px] font-semibold"
      style={{ backgroundColor: BRAND_GREEN_TINT, color: BRAND_GREEN_DARK }}
    >
      {initial}
    </span>
  );

  // Dùng antd Menu (không tự vẽ panel) để submenu ngôn ngữ mở khi HOVER, đúng hành vi mặc định.
  const LANG_PREFIX = 'lang:';
  const menu: MenuProps = {
    items: [
      {
        key: 'language',
        icon: <GlobalOutlined />,
        label: t('nav.language'),
        children: LANGS.map((l) => ({
          key: LANG_PREFIX + l.value,
          label: l.label,
          // Dấu check ở ngôn ngữ đang dùng; các dòng khác chừa chỗ trống để nhãn thẳng hàng.
          icon: l.value === lang ? <CheckOutlined /> : <span className="inline-block w-[14px]" />,
        })),
      },
      { type: 'divider' },
      { key: 'logout', icon: <LogoutOutlined />, label: t('common.logout') },
    ],
    onClick: ({ key }) => {
      if (key === 'logout') doLogout();
      else if (key.startsWith(LANG_PREFIX)) setLang(key.slice(LANG_PREFIX.length) as Lang);
    },
    style: { minWidth: 190 },
  };

  const trigger = (
    <button
      type="button"
      aria-label={t('nav.accountMenu')}
      className={
        collapsed
          ? 'flex w-full items-center justify-center rounded-lg p-1.5 transition hover:bg-slate-100'
          : 'flex w-full items-center gap-2 rounded-lg px-2 py-1.5 text-left transition hover:bg-slate-100'
      }
    >
      {avatar}
      {!collapsed && (
        <>
          {/* Tên + vai trò hiện Ở ĐÂY (panel chỉ có hành động) → không cần mở popup mới biết mình là ai. */}
          <span className="min-w-0 flex-1">
            <span className="block truncate text-sm font-medium" style={{ color: SIDER_TEXT }}>
              {session.identity}
            </span>
            <span className="block truncate text-xs" style={{ color: SIDER_TEXT_DIM }}>
              {roleLabel}
            </span>
          </span>
          <UpOutlined style={{ fontSize: 10, color: SIDER_TEXT_DIM }} />
        </>
      )}
    </button>
  );

  return (
    <div className="border-t border-gray-200 p-2">
      <Dropdown
        trigger={['click']}
        placement="topLeft"
        // offset để panel không dính sát trigger. Popup container mặc định là <body>
        // nên rail 64px không cắt được panel.
        align={{ offset: [0, -8] }}
        menu={menu}
      >
        {collapsed ? (
          <Tooltip title={`${session.identity} · ${roleLabel}`} placement="right">
            {trigger}
          </Tooltip>
        ) : (
          trigger
        )}
      </Dropdown>
    </div>
  );
};

export default UserMenu;
