'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

// Màn "My Requests" đã được gộp vào trang chủ (Public Tracking) qua switch view.
// Giữ route này để link/bookmark cũ không 404 — tự chuyển về '/'.
export default function MyRequestsRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/'); }, [router]);
  return <div className="min-h-screen bg-gray-50" />;
}
