'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { Button, Card, ConfigProvider, Select } from 'antd';
import { ROLE_OPTIONS, type Role, type RoleOption } from '@/lib/domain/session';
import { saveSession } from '@/lib/hooks/useSession';
import { getPeoplePools, type PeoplePools } from '@/lib/api';
import { useI18n } from '@/lib/i18n/context';

export default function LoginPage() {
  const router = useRouter();
  const { t } = useI18n();
  const [selected, setSelected] = useState<RoleOption | null>(null);
  const [identity, setIdentity] = useState<string>('');
  const [pools, setPools] = useState<PeoplePools | null>(null);

  useEffect(() => { getPeoplePools().then(setPools); }, []);

  // Danh sách tên có thể "đăng nhập" theo từng role (lấy từ API pools).
  const identityOptions = (role: Role): string[] => {
    if (!pools) return [];
    switch (role) {
      case 'mer': return pools.merchandisers;
      case 'pattern-manager': return pools.patternManagers;
      case 'pattern-staff': return pools.patternStaff;
      case 'smv-manager': return pools.smvManagers;
      case 'smv-staff': return pools.smvStaff;
      case 'sample-manager': return pools.sampleManagers;
      case 'sample-admin': return pools.sampleAdmins ?? [];
    }
  };

  const pick = (opt: RoleOption) => {
    setSelected(opt);
    setIdentity(identityOptions(opt.role)[0] ?? '');
  };

  const enter = () => {
    if (!selected || !identity) return;
    saveSession({ role: selected.role, identity });
    router.push('/home');
  };

  return (
    // Màn login giữ NGUYÊN xanh #1f8f63 như trước: theme app đã chuyển primary sang xanh dương
    // (components/AntdProvider.tsx), nên phải ghi đè cục bộ ở đây, không thì nút "Vào" đổi màu.
    // Đây là màn chrome-less, không có badge trạng thái nên xanh lá không gây nhầm với success.
    <ConfigProvider theme={{ token: { colorPrimary: '#1f8f63' } }}>
    <div className="min-h-screen bg-gray-50 flex flex-col items-center justify-center gap-7 p-10">
      <div className="text-center">
        <p className="text-xs font-semibold uppercase tracking-widest text-gray-600">{t('login.eyebrow')}</p>
        <h1 className="text-2xl font-bold text-gray-900 mt-1">{t('login.heading')}</h1>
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
              <div className="text-base font-bold" style={{ color: opt.color }}>{t('roleTitle.' + opt.role)}</div>
              <div className="text-sm text-gray-600 mt-1.5">{opt.desc}</div>
            </Card>
          );
        })}
      </div>

      <div
        className="flex items-center gap-3 bg-white border border-gray-200 rounded-xl px-5 py-4"
        style={{ opacity: selected ? 1 : 0.5, pointerEvents: selected ? 'auto' : 'none' }}
      >
        <span className="text-sm text-gray-600">{t('login.youAre')}</span>
        <Select
          value={identity || undefined}
          onChange={setIdentity}
          style={{ width: 200 }}
          placeholder={t('login.selectName')}
          options={(selected ? identityOptions(selected.role) : []).map((n) => ({ label: n, value: n }))}
        />
        <Button type="primary" onClick={enter} disabled={!selected || !identity}>
          {t('login.enter')}
        </Button>
      </div>
    </div>
    </ConfigProvider>
  );
}
