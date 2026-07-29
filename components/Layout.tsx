'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Sidebar from './Sidebar';
import Header from './Header';
import { useSession } from '@/lib/hooks/useSession';

interface LayoutProps {
  children: React.ReactNode;
  title: string;
  subtitle: string;
  showNewRequestButton?: boolean;
}

const Layout = ({ children, title, subtitle, showNewRequestButton }: LayoutProps) => {
  const router = useRouter();
  const { session, loaded } = useSession();

  useEffect(() => {
    if (loaded && !session) router.replace('/login');
  }, [loaded, session, router]);

  if (!loaded || !session) {
    return <div className="min-h-screen bg-gray-50" />;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <Sidebar session={session} />
      <div className="flex-1 flex flex-col overflow-hidden">
        <Header title={title} subtitle={subtitle} showNewRequestButton={showNewRequestButton} session={session} />
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  );
};

export default Layout;
