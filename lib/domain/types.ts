// Thứ tự quan trọng: đây là danh sách trạng thái chuẩn (canonical order) và khớp đúng
// STATUS_ORDER ở lib/domain/utils. SMV đo trên mẫu ĐÃ MAY nên 'Waiting SMV' là khâu
// cuối, nằm sau 'Sewing Done' và trước 'Completed'.
export type RequestStatus =
  | 'Waiting Fabric/Trim'
  | 'Waiting Pattern'
  | 'Ready to Sew'
  | 'In Sewing'
  | 'Sewing Done'
  | 'Waiting SMV'
  | 'Completed';

export type Priority = 'High' | 'Medium' | 'Low';

export type Difficulty = 'Easy' | 'Medium' | 'Hard';

export interface SampleRequest {
  id: string;
  brand: string;
  season: string;
  styleNo: string;
  sampleRoom: string;
  inCharge: string;
  office?: string; // Văn phòng của người tạo (YIC ONE / YIC KOREA) — lấy từ hồ sơ người dùng.
  // Chi phí request do MER nhập, tách 3 hạng mục (chuỗi vì form cho gõ dấu phân cách).
  // Cả 3 dùng CHUNG requestCurrency; tổng = printCost + fabricTrimCost + samplingCost.
  // Không bao giờ cộng gộp 2 loại tiền khác nhau — xem chart Cost ở dashboard.
  printCost?: string;       // In / thêu / đục lỗ rập / chần bông.
  fabricTrimCost?: string;  // Vải / phụ liệu.
  samplingCost?: string;    // May mẫu — CHỈ subcon (phòng mẫu tên bắt đầu bằng 'SUB').
  requestCurrency?: string; // Đơn vị tiền dùng cho cả 3 (KRW / VND / USD).
  buyerDate: string;
  // ETA = ngày DỰ KIẾN hàng về (MER nhập). Không dùng để tính status.
  fabricEta: string;
  trimEta: string;
  // Ngày hàng về THẬT — Sample Manager bấm xác nhận ở tab Sample. Có giá trị = đã về.
  // Stage 'Waiting Fabric/Trim' chỉ mở khoá khi CẢ HAI đã được xác nhận (materialsReceived).
  fabricReceivedDate?: string;
  trimReceivedDate?: string;
  smvRequested: boolean;
  smvUploaded: boolean;
  patternAssigned: boolean;
  patternUploaded: boolean;
  // Remark riêng của phòng Pattern — manager + người được assign của phòng soạn.
  patternRemark?: string;
  iframeSource?: string;
  garmentType?: string;
  pattern?: string[];
  originalSample?: boolean;
  originalSampleEta?: string;
  files?: string[];
  internalDate?: string;
  requestScope?: string[];
  // Thông tin nghiệp vụ (trước đây chỉ có trên DetailedRequest, nay lưu thẳng trên record
  // để seed đầy đủ và cho phép Duplicate/Edit prefill được).
  mainCategory?: string;
  subCategory?: string;
  constructionType?: string;
  code?: string;
  sampleTypes?: string[];
  colorMatrix?: ColorMatrixItem[];
  techpack?: string;
  // Ghi chú của MER, nhập một lần lúc tạo request (HTML từ RichTextEditor).
  // Các phòng chỉ XEM, không sửa — remark riêng của phòng là patternRemark/smvRemark/sampleRemark.
  merRemark?: string;
  // Per-department assignees (drive Staff visibility + detail "assigned maker").
  patternPic?: string;
  smvPic?: string;
  // Editable-by-role fields (persisted via requestStore overlay).
  smvRemark?: string;
  // Remark của phòng Sample (HTML từ RichTextEditor, giống patternRemark/smvRemark).
  sampleRemark?: string;
  // Ghi chú NỘI BỘ của từng phòng — CHỈ người trong phòng đó (và Sample Admin) xem được.
  // Khác với patternRemark/smvRemark/sampleRemark ở trên: các trường đó là ghi chú GỬI CHO
  // MER nên mọi phòng đều đọc được. Xem canSeeInternalRemark() ở lib/domain/permissions.
  patternInternalRemark?: string;
  smvInternalRemark?: string;
  sampleInternalRemark?: string;
  // Mức ưu tiên riêng của từng phòng. Sample dùng sampleManagerInput
  patternPriority?: Priority;
  smvPriority?: Priority;
  patternDifficulty?: Difficulty;
  smvDifficulty?: Difficulty;
  patternFinishDate?: string;
  smvFinishDate?: string;
  patternFiles?: string[];
  smvFiles?: string[];
  // Sample assignment per colorMatrix row (Sample Manager assigns via modal).
  sampleAssignments?: { makers: string[]; assigned?: string; start?: string; due?: string }[];
  // Thông tin sản xuất chung của cả request do Sample Manager nhập (Manager_Input).
  sampleManagerInput?: SampleManagerInput;
}

export interface SampleManagerInput {
  priority?: Priority;
  difficulty?: Difficulty;
  estimatedSmv?: number;               // giờ/pcs
  actualSampleSewingDate?: string;     // 'YYYY-MM-DD'
  startTime?: string;                  // 'HH:mm'
  estimatedSampleFinishDate?: string;  // 'YYYY-MM-DD'
  actualSampleFinishDate?: string;     // 'YYYY-MM-DD'
  finishTime?: string;                 // 'HH:mm'
  totalHoursConsumptionWithoutSaturday?: number;
}

export interface ColorMatrixItem {
  color: string;
  size: string;
  qty: number;
}

export interface ActivityEvent {
  date: string;
  title: string;
  detail?: string;
  type: 'created' | 'fabric' | 'pattern' | 'smv' | 'sample';
}

export interface DetailedRequest extends SampleRequest {
  mainCategory: string;
  subCategory: string;
  constructionType: string;
  code: string;
  sampleTypes: string[];
  colorMatrix: ColorMatrixItem[];
  techpack: string;
  pattern: string[];
  originalSampleAvailable: boolean;
  files: string[];
  merRemark: string;
  requestScope: string[];
  sampleRoom: string;
  // Pattern specific
  patternType?: string;
  patternMaker?: string;
  patternRemark?: string;
  // SMV specific
  smvMaker?: string;
  smvRemark?: string;
  // Activity
  activityLog?: ActivityEvent[];
}

export interface SummaryData {
  title: string;
  rows: Array<{ label: string; count: number; color: string }>;
  pieGradient: string;
}

export interface FilterState {
  statusFilter: string;
  picFilter: string;
}

// ---- Danh mục do Sample Admin quản lý (CRUD ở /settings/*) ----

/** Brand. `color`/`border` dùng cho bar ở Sewing Schedule — một nguồn duy nhất. */
export interface Brand {
  name: string;
  color: string;
  border: string;
  active: boolean;
}

export interface SampleRoom {
  name: string;
  kind: 'internal' | 'subcon';
  active: boolean;
}

// ---- Kiểu dữ liệu trả về của lớp API (dùng chung bởi api + db/seed) ----
export interface FormOptions {
  // Danh mục đầy đủ (kể cả mục đã tắt) — màn CRUD đọc/ghi trực tiếp 2 trường này.
  brandList: Brand[];
  roomList: SampleRoom[];
  // Dẫn xuất từ brandList/roomList (chỉ mục active), do getFormOptions() tính.
  // Các form chỉ cần 2 danh sách tên này.
  brands: string[];
  mainCategories: string[];
  constructionTypes: string[];
  sizes: string[];
  subCategoryMap: Record<string, string[]>;
  sampleTypeGroups: { name: string; items: string[] }[];
  requestScopeOptions: string[];
  patternOptions: string[];
  sampleRooms: string[];
  codeMap: Record<string, Record<string, string>>;
}

export interface PeoplePools {
  merchandisers: string[];
  patternStaff: string[];
  patternManagers: string[];
  smvStaff: string[];
  smvManagers: string[];
  sampleStaff: string[];
  sampleManagers: string[];
  sampleAdmins: string[];
  // Mỗi Sample Manager (theo identity) phụ trách 1 PHÒNG MẪU — chỉ sửa được lịch may
  // của phòng đó ở Sewing Schedule. Giá trị là tên phòng trong danh mục (FormOptions.roomList).
  sampleManagerRooms: Record<string, string>;
}
