'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, Select } from 'antd';
import { ROLE_OPTIONS, identityOptions, type RoleOption } from '@/lib/session';
import { saveSession } from '@/lib/useSession';

export default function LoginPage() {
  const router = useRouter();
  const [selected, setSelected] = useState<RoleOption | null>(null);
  const [identity, setIdentity] = useState<string>('');

  const pick = (opt: RoleOption) => {
    setSelected(opt);
    setIdentity(identityOptions(opt.role)[0] ?? '');
  };

  const enter = () => {
    if (!selected || !identity) return;
    saveSession({ role: selected.role, identity });
    router.push('/');
  };

  return (
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-7 p-10">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-600">Sample Development</p>
        <h1 className="text-2xl font-bold text-gray-900 mt-1">Chọn màn theo vai trò</h1>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 max-w-4xl w-full">
        {ROLE_OPTIONS.map((opt) => {
          const active = selected?.role === opt.role;
          return (
            <Card
              key={opt.role}
              hoverable
              onClick={() => pick(opt)}
              styles={{ body: { padding: 20 } }}
              style={{ borderColor: active ? opt.color : undefined, boxShadow: active ? `0 0 0 2px ${opt.color}33` : undefined }}
            >
              <div className="text-base font-bold" style={{ color: opt.color }}>{opt.title}</div>
              <div className="text-sm text-gray-600 mt-1.5">{opt.desc}</div>
            </Card>
          );
        })}
      </div>

      <div
        className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-5 py-4"
        style={{ opacity: selected ? 1 : 0.5, pointerEvents: selected ? 'auto' : 'none' }}
      >
        <span className="text-sm text-gray-600">Bạn là:</span>
        <Select
          value={identity || undefined}
          onChange={setIdentity}
          style={{ width: 200 }}
          placeholder="Chọn tên"
          options={(selected ? identityOptions(selected.role) : []).map((n) => ({ label: n, value: n }))}
        />
        <Button type="primary" onClick={enter} disabled={!selected || !identity}>
          Vào
        </Button>
      </div>
    </div>
  );
}
