'use client';
// Map menu ĐÃ LỌC theo quyền (Sidebar lọc trước) sang antd Menu.
// KHÔNG có logic quyền ở đây — component này chỉ nhận danh sách đã lọc xong.

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Menu, type MenuProps } from 'antd';

export interface SidebarChild {
  href: string;
  label: string;
  icon?: React.ReactNode;
  /** Prefix route khác cũng làm item này active (vd '/requests' → active "Public Tracking"). */
  match?: string[];
  /** Nhóm lồng cấp 2 (vd "Master Data" > Brands / Sample Rooms). */
  children?: SidebarChild[];
}

export interface SidebarItem {
  href: string;
  label: string;
  icon?: React.ReactNode;
  children?: SidebarChild[];
}

// antd CHỈ reset màu anchor cho `.ant-menu-item a`, KHÔNG có rule nào cho
// `.ant-menu-submenu-title a`. Nên <Link> ở title của SubMenu rơi về rule anchor toàn cục và ăn
// `colorLink` (xanh dương) → phải ép color: inherit ở mọi Link trong menu.
const LINK_STYLE: React.CSSProperties = { color: 'inherit' };

// Section active = đang ở href hoặc route con của nó.
// Với href === '/' hàm này vẫn ĐÚNG: '/dashboard'.startsWith('//') là false.
function inSection(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(href + '/');
}

function hasChildren<T extends { children?: SidebarChild[] }>(it: T): it is T & { children: SidebarChild[] } {
  return !!it.children && it.children.length > 0;
}

/** Chỉ LÁ tham gia chọn: nhóm lồng ("Master Data") dùng chung href với con nên không tính. */
function leavesOf(children: SidebarChild[]): SidebarChild[] {
  return children.flatMap((c) => (hasChildren(c) ? leavesOf(c.children) : [c]));
}

// Child active = lá khớp cụ thể nhất (href dài nhất) trong các lá khớp pathname.
// Nhờ vậy /settings/brands active "Brands" chứ không active con nào ngắn hơn.
function activeLeaf(pathname: string, children: SidebarChild[]): SidebarChild | null {
  const matches = leavesOf(children).filter(
    (c) => inSection(pathname, c.href) || (c.match ?? []).some((m) => inSection(pathname, m)),
  );
  if (matches.length === 0) return null;
  return matches.reduce((a, b) => (b.href.length > a.href.length ? b : a));
}

/** Key của mọi nhóm lồng chứa lá đang active — để tự mở đúng nhánh. */
function nestedKeysFor(children: SidebarChild[], leaf: SidebarChild): string[] {
  return children.flatMap((c) =>
    hasChildren(c) && leavesOf(c.children).includes(leaf)
      ? [sectionKey(c.href), ...nestedKeysFor(c.children, leaf)]
      : [],
  );
}

// Key của SubMenu KHÔNG được là href: section "Sample Request" và con "Dashboard" dùng cùng
// href /dashboard → antd cảnh báo "Duplicated key" và selection bị lẫn.
// Prefix này chỉ dùng cho openKeys, không bao giờ là selectedKey.
const SECTION_KEY_PREFIX = 'section:';
const sectionKey = (href: string) => SECTION_KEY_PREFIX + href;

const SidebarMenu = ({ items, collapsed }: { items: SidebarItem[]; collapsed: boolean }) => {
  const pathname = usePathname();

  const menuItems: MenuProps['items'] = useMemo(() => {
    // Title của SubMenu cũng là Link → bấm vào chữ vẫn điều hướng
    // (antd default chỉ toggle mở/đóng).
    const toMenuItem = (it: SidebarItem | SidebarChild): NonNullable<MenuProps['items']>[number] => {
      const label = (
        <Link href={it.href} style={LINK_STYLE}>
          {it.label}
        </Link>
      );
      return hasChildren(it)
        ? { key: sectionKey(it.href), icon: it.icon, label, children: it.children.map(toMenuItem) }
        : { key: it.href, icon: it.icon, label };
    };
    return items.map(toMenuItem);
  }, [items]);

  // Ưu tiên khớp trong section (kể cả khi pathname không nằm dưới href của section —
  // vd '/' và '/requests/x' là con của section '/dashboard').
  // activeBranch = [key section ngoài, key các nhóm lồng...] để mở đúng nhánh chứa lá active.
  const { selectedKey, activeBranch } = useMemo(() => {
    for (const it of items) {
      if (hasChildren(it)) {
        const leaf = activeLeaf(pathname, it.children);
        if (leaf) {
          return {
            selectedKey: leaf.href,
            activeBranch: [sectionKey(it.href), ...nestedKeysFor(it.children, leaf)],
          };
        }
      } else if (inSection(pathname, it.href)) {
        return { selectedKey: it.href, activeBranch: [] as string[] };
      }
    }
    return { selectedKey: '', activeBranch: [] as string[] };
  }, [items, pathname]);

  // So sánh bằng chuỗi để dùng làm "giá trị đã thấy" ổn định giữa các lần render.
  const activeSection = activeBranch.length > 0 ? activeBranch.join('|') : null;

  // openKeys controlled: tự mở section chứa route hiện tại, nhưng chỉ THÊM vào set —
  // section người dùng đã tự đóng không bị mở lại khi điều hướng sang nơi khác.
  //
  // Điều chỉnh state ngay trong render khi activeSection đổi (pattern chính thức của React
  // "adjusting state when a prop changes") thay vì useEffect + setState.
  const [openKeys, setOpenKeys] = useState<string[]>(activeBranch);
  const [seenSection, setSeenSection] = useState<string | null>(activeSection);
  if (activeSection !== seenSection) {
    setSeenSection(activeSection);
    const missing = activeBranch.filter((k) => !openKeys.includes(k));
    if (missing.length > 0) setOpenKeys([...openKeys, ...missing]);
  }

  return (
    <Menu
      theme="light"
      mode="inline"
      inlineCollapsed={collapsed}
      items={menuItems}
      selectedKeys={selectedKey ? [selectedKey] : []}
      // Khi thu gọn, antd tự render submenu thành flyout và tự quản trạng thái mở —
      // truyền openKeys controlled lúc đó sẽ GHIM popup mở.
      {...(collapsed ? {} : { openKeys, onOpenChange: (keys) => setOpenKeys(keys as string[]) })}
      style={{ borderInlineEnd: 'none', background: 'transparent' }}
    />
  );
};

export default SidebarMenu;
