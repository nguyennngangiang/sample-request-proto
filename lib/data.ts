import { SampleRequest, DetailedRequest } from './types';

// ---- People pools — DISTINCT per department (fake demo data) ----
export const MERCHANDISERS = ['Anna Pham', 'Bao Tran', 'Chi Do'];
export const PATTERN_STAFF = ['Hung Vu', 'Mai Le', 'Son Pham'];
export const PATTERN_MANAGERS = ['Dung Pattern'];
export const SMV_STAFF = ['Linh Ngo', 'Tu Bui', 'Ha Vuong'];
export const SMV_MANAGERS = ['Khoa SMV'];
export const SAMPLE_STAFF = ['Minh Tran', 'Lan Pham', 'Huy Nguyen'];
export const SAMPLE_MANAGERS = ['Quang Sample'];

export const SAMPLE_REQUESTS: SampleRequest[] = [
  { id: 'SR-2026-5102', brand: 'VUORI', season: '26SS', styleNo: 'VU-2607-014', sampleRoom: 'YIC ONE', inCharge: 'Anna Pham', buyerDate: '2026-07-18', fabricEta: '2026-07-22', trimEta: '2026-07-10', smvRequested: true, smvUploaded: false, patternAssigned: true, patternUploaded: false, garmentType: 'Whole garment', pattern: ['Grading', 'Padding Modify'], originalSample: true, files: ['techpack_VU-2607-014.pdf', 'reference_sample.jpg'], internalDate: '2026-07-15', requestScope: ['Pattern', 'SMV', 'Sample'], patternPic: 'Hung Vu', smvPic: 'Linh Ngo' },
  { id: 'SR-2026-5088', brand: 'DESCENTE', season: '26FW', styleNo: 'DC-2609-002', sampleRoom: 'YIC HA NAM', inCharge: 'Bao Tran', buyerDate: '2026-07-05', fabricEta: '2026-06-28', trimEta: '2026-06-30', smvRequested: true, smvUploaded: false, patternAssigned: true, patternUploaded: true, garmentType: 'Mock-up', pattern: ['Reference Pattern'], originalSample: false, files: ['specifications_DC-2609-002.doc'], internalDate: '2026-07-01', requestScope: ['Pattern', 'SMV'], patternPic: 'Mai Le', smvPic: 'Tu Bui' },
  { id: 'SR-2026-5075', brand: 'COTOPAXI', season: '26SS', styleNo: 'CT-2606-041', sampleRoom: 'SUB-CON', inCharge: 'Chi Do', buyerDate: '2026-07-22', fabricEta: '2026-06-20', trimEta: '2026-06-22', smvRequested: false, smvUploaded: false, patternAssigned: true, patternUploaded: false, garmentType: 'Whole garment', pattern: ['Buyer Original'], originalSample: true, files: [], internalDate: '2026-07-18', requestScope: ['Pattern'], patternPic: 'Hung Vu' },
  { id: 'SR-2026-5061', brand: 'FIGS', season: '26SS', styleNo: 'FI-2605-077', sampleRoom: 'YIC ONE', inCharge: 'Anna Pham', buyerDate: '2026-07-10', fabricEta: '2026-06-25', trimEta: '2026-06-25', smvRequested: true, smvUploaded: true, patternAssigned: true, patternUploaded: true, garmentType: 'Mock-up', pattern: ['Grading'], originalSample: false, files: ['design_mockup_FI-2605-077.ai'], internalDate: '2026-07-08', requestScope: ['Pattern', 'SMV', 'Sample'], patternPic: 'Son Pham', smvPic: 'Linh Ngo' },
  { id: 'SR-2026-5049', brand: 'KOLON SPORT', season: '26FW', styleNo: 'KS-2608-019', sampleRoom: 'YIC QUY NINH', inCharge: 'Bao Tran', buyerDate: '2026-06-28', fabricEta: '2026-06-10', trimEta: '2026-06-12', smvRequested: false, smvUploaded: false, patternAssigned: false, patternUploaded: false, garmentType: 'Whole garment', pattern: [], originalSample: false, files: ['tech_pack_KS-2608-019.pdf'], internalDate: '2026-06-25', requestScope: ['Sample'] },
  { id: 'SR-2026-5033', brand: 'BLACK DIAMOND', season: '26FW', styleNo: 'BD-2607-055', sampleRoom: 'LINH DAM', inCharge: 'Chi Do', buyerDate: '2026-07-01', fabricEta: '2026-07-08', trimEta: '2026-06-15', smvRequested: true, smvUploaded: true, patternAssigned: false, patternUploaded: false, garmentType: 'Mock-up', pattern: ['Not Available'], originalSample: true, files: ['sketch_BD-2607-055.jpg'], internalDate: '2026-06-28', requestScope: ['SMV', 'Sample'], smvPic: 'Ha Vuong'},
  { id: 'SR-2026-5011', brand: 'HUCKBERRY', season: '26SS', styleNo: 'HB-2603-009', sampleRoom: 'YIC ONE', inCharge: 'Anna Pham', buyerDate: '2026-06-02', fabricEta: '2026-05-25', trimEta: '2026-05-25', smvRequested: true, smvUploaded: true, patternAssigned: true, patternUploaded: true, garmentType: 'Whole garment', pattern: ['Grading'], originalSample: false, files: [], internalDate: '2026-05-28', requestScope: ['Pattern', 'SMV', 'Sample'], patternPic: 'Hung Vu', smvPic: 'Tu Bui' },
  { id: 'SR-2026-4998', brand: 'RIDESTORE', season: '26FW', styleNo: 'RS-2606-033', sampleRoom: 'YIC HA NAM', inCharge: 'Bao Tran', buyerDate: '2026-05-20', fabricEta: '2026-05-15', trimEta: '2026-05-15', smvRequested: false, smvUploaded: false, patternAssigned: true, patternUploaded: false, garmentType: 'Mock-up', pattern: ['Reference Pattern', 'Grading'], originalSample: true, files: ['reference_RS-2606-033.pdf'], internalDate: '2026-05-16', requestScope: ['Pattern'], patternPic: 'Mai Le' },
  { id: 'SR-2026-4972', brand: 'MADROCK', season: '26SS', styleNo: 'MR-2604-021', sampleRoom: 'YIC ONE', inCharge: 'Chi Do', buyerDate: '2026-05-11', fabricEta: '2026-05-01', trimEta: '2026-05-01', smvRequested: false, smvUploaded: false, patternAssigned: false, patternUploaded: false, garmentType: 'Whole garment', pattern: [], originalSample: false, files: [], internalDate: '2026-05-08', requestScope: ['Sample'] },
];

export const SAMPLE_ROOMS = ['YIC ONE', 'YIC HA NAM', 'YIC QUY NINH', 'LINH DAM', 'SUB Clotech', 'SUB Dai Hung Thinh', 'SUB HY2', 'SUB Ivory', 'SUB Seyang', 'SUB Tien Vinh', 'SUB Other'];

export const BRANDS = ['AETHER', 'COTOPAXI', 'DESCENTE', 'FIGS', 'FILA CHINA', 'HUCKBERRY', 'KOLON CHINA', 'KOLON SPORT', 'OV', 'RIDESTORE', 'TOPO DESIGN', 'VUORI', 'BLACK DIAMOND', 'MADROCK', 'OTHER'];

export const MAIN_CATEGORIES = ['Top', 'Bottom', 'Outerwear', 'Dresses / One-Pieces', 'Accessory', 'Others'];

export const CONSTRUCTION_TYPES = ['Seamsealing', 'Seamsealing Welding', 'Seamsealing GORE', 'Down', 'Down + Seamseal', 'Down + Welding', 'Down + Welding + Sealing', 'Fake Down', 'Fake Down + Seamseal', 'Fake Down + Welding', 'Fake Down + Welding + Sealing', 'Padding', 'Padding + Seamseal', 'Padding + Welding', 'Padding + Welding + Sealing', 'Woven', 'Woven + Welding', 'Knit', 'Knit + Welding'];

export const SIZES = ['XXS', 'XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL', '4XL', '5XL', '6XL'];

export const SUB_CATEGORY_MAP: Record<string, string[]> = {
  'Top': ['T-shirt', 'Polo', 'Blouse', 'Shirt', 'Tanktop', 'Hoodie', 'Sweatshirt', 'Crop Top', 'Core Top', 'Crew Neck'],
  'Bottom': ['Pants', 'Jeans', 'Shorts', 'Leggings', 'Jogger', 'Bib', 'Skirt', 'Skort'],
  'Outerwear': ['Jacket', 'Vest', 'Coat', 'Anorak', 'Parka'],
  'Dresses / One-Pieces': ['Dress', 'Jumpsuit', 'Body suit', 'Romper', 'Set', 'Overall'],
  'Accessory': ['Blanket', 'Head band', 'Cap', 'Lanyard', 'Apron', 'Scrunchies'],
};

export const SAMPLE_TYPE_GROUPS = [
  { name: 'Proto', items: ['Proto 1', 'Proto 2', 'Proto 3', 'Proto 4', 'Proto 5'] },
  { name: 'Fit', items: ['Fit 1', 'Fit 2', 'Fit 3', 'Fit 4', 'Fit 5'] },
  { name: 'SMS', items: ['Adoption SMS', 'Bulk SMS'] },
  { name: 'QC', items: ['QC 1', 'QC 2', 'QC 3', 'QC 4', 'QC 5'] },
  { name: 'Other', items: ['Wear Test', 'Tested Sample', 'MKI', 'Tailoring Sample', 'PPS', 'ROS', 'TOP', 'Gift', 'Influencer'] },
];

export const REQUEST_SCOPE_OPTIONS = ['Pattern', 'SMV', 'Sample'];

export const PATTERN_OPTIONS = ['Buyer Original', 'Reference Pattern', 'Grading', 'Padding Modify', 'Not Available'];

export const CODE_MAP: Record<string, Record<string, string>> = {
  'Seamsealing': { JKT: 'SAJ', Pant: 'SAP' },
  'Seamsealing Welding': { JKT: 'SBJ', Pant: 'SBP' },
  'Seamsealing GORE': { JKT: 'SCJ', Pant: 'SDP' },
  'Down': { JKT: 'DAJ', Pant: 'DAP' },
  'Down + Seamseal': { JKT: 'DBJ' },
  'Down + Welding': { JKT: 'DCJ', Pant: 'DBP' },
  'Down + Welding + Sealing': { JKT: 'DDJ' },
  'Fake Down': { JKT: 'PCJ' },
  'Fake Down + Welding': { JKT: 'PDJ' },
  'Padding': { JKT: 'PAJ', Pant: 'PAP' },
  'Padding + Welding': { JKT: 'PBJ', Pant: 'PBP' },
  'Woven': { JKT: 'WAJ', Pant: 'WAP', Top: 'WAT' },
  'Woven + Welding': { JKT: 'WCJ', Pant: 'WBP', Top: 'WBT' },
  'Knit': { Pant: 'KAP', Top: 'KAT' },
  'Knit + Welding': { Pant: 'KBP', Top: 'KBT' },
};
