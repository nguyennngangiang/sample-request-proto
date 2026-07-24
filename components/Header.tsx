'use client';

import Link from 'next/link';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { Session } from '@/lib/session';
import { can } from '@/lib/permissions';
import NotificationBell from './NotificationBell';

interface HeaderProps {
  title: string;
  subtitle: string;
  showNewRequestButton?: boolean;
  session: Session;
}

const Header = ({ title, subtitle, showNewRequestButton = false, session }: HeaderProps) => {
  const showNew = showNewRequestButton && can(session.role, 'create');
  const showBell = session.role === 'mer';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
      <div className="px-6 py-3 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-600">{subtitle}</p>
          <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        </div>
        <div className="flex items-center gap-3">
          {showBell && <NotificationBell session={session} />}
          {showNew && (
            <Link href="/new-request">
              <Button type="primary" icon={<PlusOutlined />}>New Request</Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
