import {
  MERCHANDISERS,
  PATTERN_STAFF,
  PATTERN_MANAGERS,
  SMV_STAFF,
  SMV_MANAGERS,
  SAMPLE_MANAGERS,
} from './data';

export type Role =
  | 'mer'
  | 'pattern-manager'
  | 'pattern-staff'
  | 'smv-manager'
  | 'smv-staff'
  | 'sample-manager';

export type Dept = 'pattern' | 'smv' | 'sample' | 'merchandiser';

export interface Session {
  role: Role;
  identity: string; // tên người đăng nhập
}

export const STORAGE_KEY = 'sr:session';

export interface RoleOption {
  role: Role;
  title: string;
  desc: string;
  dept: Dept;
  color: string;
}

export const ROLE_OPTIONS: RoleOption[] = [
  { role: 'mer', title: 'Merchandiser', desc: '', dept: 'merchandiser', color: '#1f8f63' },
  { role: 'pattern-manager', title: 'Pattern Manager', desc: '', dept: 'pattern', color: '#7d5ba6' },
  { role: 'pattern-staff', title: 'Pattern Staff', desc: '', dept: 'pattern', color: '#7d5ba6' },
  { role: 'smv-manager', title: 'SMV Manager', desc: '', dept: 'smv', color: '#3f6fb0' },
  { role: 'smv-staff', title: 'SMV Staff', desc: '', dept: 'smv', color: '#3f6fb0' },
  { role: 'sample-manager', title: 'Sample Manager', desc: '', dept: 'sample', color: '#c98a2e' },
];

export const ROLE_LABEL: Record<Role, string> = {
  'mer': 'Merchandiser',
  'pattern-manager': 'Pattern · Manager',
  'pattern-staff': 'Pattern · Staff',
  'smv-manager': 'SMV · Manager',
  'smv-staff': 'SMV · Staff',
  'sample-manager': 'Sample · Manager',
};

// Danh sách tên có thể "đăng nhập" theo từng role (pool riêng mỗi phòng).
export function identityOptions(role: Role): string[] {
  switch (role) {
    case 'mer': return MERCHANDISERS;
    case 'pattern-manager': return PATTERN_MANAGERS;
    case 'pattern-staff': return PATTERN_STAFF;
    case 'smv-manager': return SMV_MANAGERS;
    case 'smv-staff': return SMV_STAFF;
    case 'sample-manager': return SAMPLE_MANAGERS;
  }
}

export function parseSession(raw: string | null): Session | null {
  if (!raw) return null;
  try {
    const s = JSON.parse(raw) as Session;
    if (s && s.role && typeof s.identity === 'string') return s;
  } catch {
    // ignore
  }
  return null;
}
