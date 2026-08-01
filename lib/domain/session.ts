export type Role =
  | 'mer'
  | 'pattern-manager'
  | 'pattern-staff'
  | 'smv-manager'
  | 'smv-staff'
  | 'sample-manager'
  // Quản trị danh mục (brand, sample room…). Không tham gia luồng request.
  | 'sample-admin';

export type Dept = 'pattern' | 'smv' | 'sample' | 'merchandiser' | 'admin';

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
  { role: 'sample-admin', title: 'Sample Admin', desc: '', dept: 'admin', color: '#4b5560' },
];

export const ROLE_LABEL: Record<Role, string> = {
  'mer': 'Merchandiser',
  'pattern-manager': 'Pattern · Manager',
  'pattern-staff': 'Pattern · Staff',
  'smv-manager': 'SMV · Manager',
  'smv-staff': 'SMV · Staff',
  'sample-manager': 'Sample · Manager',
  'sample-admin': 'Sample · Admin',
};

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
