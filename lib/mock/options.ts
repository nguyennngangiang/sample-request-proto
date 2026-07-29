// Dữ liệu ảo (seed) cho các danh sách dropdown của form.
// CHỈ lib/db/seed.ts và lib/api/* nên import file này.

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
