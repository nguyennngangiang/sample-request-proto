'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

export default function MyRequestsRedirect() {
  const router = useRouter();
  useEffect(() => { router.replace('/'); }, [router]);
  return <div className="min-h-screen bg-gray-50" />;
}
