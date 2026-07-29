'use client';

import Link from 'next/link';
import { Button, Segmented } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import { Session } from '@/lib/domain/session';
import { can } from '@/lib/domain/permissions';
import { useI18n } from '@/lib/i18n/context';
import NotificationBell from './NotificationBell';

interface HeaderProps {
  title: string;
  subtitle: string;
  showNewRequestButton?: boolean;
  session: Session;
}

const Header = ({ title, subtitle, showNewRequestButton = false, session }: HeaderProps) => {
  const { t, lang, setLang } = useI18n();
  const showNew = showNewRequestButton && can(session.role, 'create');
  // Ai cũng xem được thông báo; chỉ Merchandiser mới có nút xác nhận / không xác nhận.
  const canConfirm = session.role === 'mer';

  return (
    <header className="sticky top-0 z-40 bg-white border-b border-gray-200">
      <div className="px-6 py-3 flex items-center justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-widest text-gray-600">{subtitle}</p>
          <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
        </div>
        <div className="flex items-center gap-3">
          <Segmented
            size="small"
            value={lang}
            onChange={(v) => setLang(v as 'en' | 'vi')}
            options={[{ label: 'EN', value: 'en' }, { label: 'VI', value: 'vi' }]}
          />
          <NotificationBell session={session} canConfirm={canConfirm} />
          {showNew && (
            <Link href="/new-request">
              <Button type="primary" icon={<PlusOutlined />}>{t('header.newRequest')}</Button>
            </Link>
          )}
        </div>
      </div>
    </header>
  );
};

export default Header;
