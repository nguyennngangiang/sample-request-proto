export type RequestStatus = 'Waiting Fabric/Trim' | 'Waiting SMV' | 'Waiting Pattern' | 'Ready to Sew';

export interface SampleRequest {
  id: string;
  brand: string;
  season: string;
  styleNo: string;
  sampleRoom: string;
  inCharge: string;
  office?: string; // Văn phòng của người tạo (YIC ONE / YIC KOREA) — lấy từ hồ sơ người dùng.
  buyerDate: string;
  fabricEta: string;
  trimEta: string;
  smvRequested: boolean;
  smvUploaded: boolean;
  patternAssigned: boolean;
  patternUploaded: boolean;
  patternRemark?: string;
  iframeSource?: string;
  garmentType?: string;
  pattern?: string[];
  originalSample?: boolean;
  originalSampleEta?: string;
  files?: string[];
  internalDate?: string;
  requestScope?: string[];
  // Per-department assignees (drive Staff visibility + detail "assigned maker").
  patternPic?: string;
  smvPic?: string;
  // Editable-by-role fields (persisted via requestStore overlay).
  smvRemark?: string;
  patternFinishDate?: string;
  smvFinishDate?: string;
  patternFiles?: string[];
  smvFiles?: string[];
  // Sample assignment per colorMatrix row (Sample Manager assigns via modal).
  sampleAssignments?: { makers: string[]; assigned?: string; start?: string; due?: string }[];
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
  remark: string;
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
