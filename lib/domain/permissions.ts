import { SampleRequest } from './types';
import { Role, Session, Dept } from './session';
import { computeStatus } from './utils';

export type Action =
  | 'create'
  | 'editBasic'
  | 'deleteRequest'
  | 'editPattern'
  | 'uploadPatternFile'
  | 'editSmv'
  | 'uploadSmvFile'
  | 'assignSample'
  // Xác nhận vải/phụ liệu đã về (mở khoá stage 'Waiting Fabric/Trim').
  | 'confirmMaterialReceipt'
  // Remark theo phòng: manager VÀ staff được assign đều soạn được (khác với
  // editPattern/editSmv/assignSample vốn chỉ dành cho manager).
  | 'editPatternRemark'
  | 'editSmvRemark'
  | 'editSampleRemark'
  // Quản lý danh mục (brand, sample room) ở /settings/*.
  | 'manageOptions'
  // Xem chi phí theo TỪNG request (thông tin thương mại) ở dashboard.
  | 'viewCostByRequest';

const ALL_ACTIONS: Action[] = [
  'create', 'editBasic', 'deleteRequest',
  'editPattern', 'uploadPatternFile', 'editPatternRemark',
  'editSmv', 'uploadSmvFile', 'editSmvRemark',
  'assignSample', 'editSampleRemark', 'confirmMaterialReceipt',
  'manageOptions', 'viewCostByRequest',
];

const CAPS: Record<Role, Action[]> = {
  'mer': ['create', 'editBasic', 'deleteRequest'],
  'pattern-manager': ['editPattern', 'uploadPatternFile', 'editPatternRemark', 'viewCostByRequest'],
  'pattern-staff': ['uploadPatternFile', 'editPatternRemark'],
  'smv-manager': ['editSmv', 'uploadSmvFile', 'editSmvRemark', 'viewCostByRequest'],
  'smv-staff': ['uploadSmvFile', 'editSmvRemark'],
  'sample-manager': ['assignSample', 'editSampleRemark', 'confirmMaterialReceipt', 'viewCostByRequest'],
  // Sample Admin = toàn quyền: làm được mọi thứ của mọi phòng, không giới hạn.
  'sample-admin': ALL_ACTIONS,
};

export function can(role: Role, action: Action): boolean {
  return CAPS[role].includes(action);
}

export function deptOf(role: Role): Dept {
  if (role === 'mer') return 'merchandiser';
  if (role === 'sample-admin') return 'admin';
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

// Request có "thuộc về" người đang đăng nhập không (mer: inCharge; manager: thuộc phòng;
// staff: được giao). Dùng để cho phép SỬA — xem thì ai cũng xem được.
export function ownsRequest(session: Session, r: SampleRequest): boolean {
  const dept = deptOf(session.role);
  if (session.role === 'sample-admin') return true;
  if (session.role === 'mer') return r.inCharge === session.identity;
  if (session.role.endsWith('manager')) return inScope(r, dept);
  return inScope(r, dept) && isAssignedTo(r, dept, session.identity);
}

/**
 * Ghi chú NỘI BỘ của phòng `dept` có được hiển thị cho người đang đăng nhập không.
 * Điều kiện là THUỘC PHÒNG, không phải được assign — nhân viên chưa được giao việc vẫn
 * đọc được ghi chú nội bộ của phòng mình (sửa thì vẫn cần ownsRequest như các remark khác).
 * MER không xem được; Sample Admin (toàn quyền) xem được của mọi phòng.
 */
export function canSeeInternalRemark(session: Session, dept: Dept): boolean {
  if (session.role === 'sample-admin') return true;
  return deptOf(session.role) === dept;
}

export type ViewKey = 'public' | 'my' | 'dept';

// Lọc request theo phiên đăng nhập + mục nav.
// - Public Tracking: MỌI role xem toàn bộ request (chỉ xem bảng, không bấm vào chi tiết).
// - My Requests: Merchandiser → chỉ RQ do chính mình tạo/phụ trách (inCharge); Manager → toàn bộ RQ của phòng mình; Staff → chỉ RQ assign cho mình.
//   Riêng Sample Manager → hàng chờ may: mọi RQ có status 'Ready to Sew' (vải/phụ liệu đã về,
//   pattern đã xong) — đó chính là việc phải xếp lịch may.
export function filterForView(session: Session, view: ViewKey, requests: SampleRequest[]): SampleRequest[] {
  if (view === 'public') return requests;

  const dept = deptOf(session.role);
  // Sample Admin thấy toàn bộ request ở mọi view.
  if (session.role === 'sample-admin') return requests;

  // My Department: toàn bộ RQ thuộc phạm vi phòng mình, không quan tâm ai được
  // assign (staff cũng thấy được việc của cả phòng). Mer không có phạm vi phòng
  // trong luồng → xem tất cả.
  if (view === 'dept') return requests.filter((r) => inScope(r, dept));
  if (session.role === 'sample-manager') return requests.filter((r) => computeStatus(r) === 'Ready to Sew');
  if (session.role === 'mer') return requests.filter((r) => r.inCharge === session.identity);
  if (session.role.endsWith('manager')) return requests.filter((r) => inScope(r, dept));
  return requests.filter((r) => inScope(r, dept) && isAssignedTo(r, dept, session.identity));
}
