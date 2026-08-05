'use client';

// KHÔNG có thanh header riêng: chuông thông báo và chuyển ngữ EN/VI nằm trong Sidebar.
// Tiêu đề trang là một khối TRONG content (không sticky, không viền).

import { useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { Button } from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import Sidebar from './Sidebar';
import { can } from '@/lib/domain/permissions';
import { useSession } from '@/lib/hooks/useSession';
import { useI18n } from '@/lib/i18n/context';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  showNewRequestButton?: boolean;
}

const Layout = ({ children, title, subtitle, showNewRequestButton = false }: LayoutProps) => {
  const router = useRouter();
  const { t } = useI18n();
  const { session, loaded } = useSession();

  useEffect(() => {
    if (loaded && !session) router.replace('/login');
  }, [loaded, session, router]);

  if (!loaded || !session) {
    return <div className="min-h-screen bg-gray-50" />;
  }

  const showNew = showNewRequestButton && can(session.role, 'create');

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar session={session} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <main className="flex-1 overflow-auto">
          <div className="flex items-start justify-between gap-4 px-6 pt-6">
            <div className="min-w-0">
              <p className="text-xs font-semibold uppercase tracking-widest text-gray-600">{subtitle}</p>
              <h1 className="text-lg font-semibold text-gray-900">{title}</h1>
            </div>
            {showNew && (
              <Link href="/new-request" className="flex-none">
                <Button type="primary" icon={<PlusOutlined />}>{t('header.newRequest')}</Button>
              </Link>
            )}
          </div>
          {children}
        </main>
      </div>
    </div>
  );
};

export default Layout;
