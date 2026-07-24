import { SampleRequest } from './types';
import { Role, Session, Dept } from './session';

export type Action =
  | 'create'
  | 'editBasic'
  | 'deleteRequest'
  | 'editPattern'
  | 'uploadPatternFile'
  | 'editSmv'
  | 'uploadSmvFile'
  | 'assignSample';

const CAPS: Record<Role, Action[]> = {
  'mer': ['create', 'editBasic', 'deleteRequest'],
  'pattern-manager': ['editPattern', 'uploadPatternFile'],
  'pattern-staff': ['uploadPatternFile'],
  'smv-manager': ['editSmv', 'uploadSmvFile'],
  'smv-staff': ['uploadSmvFile'],
  'sample-manager': ['assignSample'],
};

export function can(role: Role, action: Action): boolean {
  return CAPS[role].includes(action);
}

export function deptOf(role: Role): Dept {
  if (role === 'mer') return 'merchandiser';
  if (role.startsWith('pattern')) return 'pattern';
  if (role.startsWith('smv')) return 'smv';
  return 'sample';
}

function inScope(r: SampleRequest, dept: Dept): boolean {
  const scope = r.requestScope ?? [];
  if (dept === 'pattern') return scope.includes('Pattern') || r.patternAssigned;
  if (dept === 'smv') return scope.includes('SMV') || r.smvRequested;
  if (dept === 'sample') return scope.includes('Sample');
  return true;
}

// Request có được assign cho `person` trong phòng `dept` không.
export function isAssignedTo(r: SampleRequest, dept: Dept, person: string): boolean {
  if (dept === 'pattern') return r.patternPic === person;
  if (dept === 'smv') return r.smvPic === person;
  if (dept === 'sample') {
    const allMakers = (r.sampleAssignments ?? []).flatMap((a) => a.makers ?? []);
    return allMakers.includes(person);
  }
  return false;
}

export type ViewKey = 'public' | 'my';

// Lọc request theo phiên đăng nhập + mục nav.
// - Public Tracking: MỌI role xem toàn bộ request (chỉ xem bảng, không bấm vào chi tiết).
// - My Requests: Merchandiser → chỉ RQ do chính mình tạo/phụ trách (inCharge); Manager → toàn bộ RQ của phòng mình; Staff → chỉ RQ assign cho mình.
export function filterForView(session: Session, view: ViewKey, requests: SampleRequest[]): SampleRequest[] {
  if (view === 'public') return requests;

  const dept = deptOf(session.role);
  if (session.role === 'mer') return requests.filter((r) => r.inCharge === session.identity);
  if (session.role.endsWith('manager')) return requests.filter((r) => inScope(r, dept));
  return requests.filter((r) => inScope(r, dept) && isAssignedTo(r, dept, session.identity));
}
