// Dữ liệu ảo (seed) cho các danh sách dropdown của form.
// CHỈ lib/db/seed.ts và lib/api/* nên import file này.
import { Brand, SampleRoom } from '../domain/types';
import { BRAND_COLORS, DEFAULT_BRAND_COLOR } from '../domain/schedule';

export const SAMPLE_ROOMS = ['YIC ONE', 'YIC HA NAM', 'YIC QUY NINH', 'LINH DAM', 'SUB Clotech', 'SUB Dai Hung Thinh', 'SUB HY2', 'SUB Ivory', 'SUB Seyang', 'SUB Tien Vinh', 'SUB Other'];

export const BRANDS = ['AETHER', 'COTOPAXI', 'DESCENTE', 'FIGS', 'FILA CHINA', 'HUCKBERRY', 'KOLON CHINA', 'KOLON SPORT', 'OV', 'RIDESTORE', 'TOPO DESIGN', 'VUORI', 'BLACK DIAMOND', 'MADROCK', 'YIC','YDF KOREA', 'ODM', 'OTHER'];

// Palette dự phòng cho brand chưa có màu trong BRAND_COLORS. Gán theo index (không random)
// để mỗi lần seed đều ra cùng một kết quả.
const FALLBACK_PALETTE = ['#5b7fa8', '#a8735b', '#6f8a5b', '#8a5b7f', '#5b8a8a', '#8a7f5b'];

const darken = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const mix = (c: number) => Math.max(0, Math.round(c * 0.82));
  return `#${[mix((n >> 16) & 255), mix((n >> 8) & 255), mix(n & 255)].map((c) => c.toString(16).padStart(2, '0')).join('')}`;
};

export const BRAND_LIST: Brand[] = BRANDS.map((name, i) => {
  const known = BRAND_COLORS[name];
  if (known) return { name, color: known.color, border: known.border, active: true };
  const color = name === 'OTHER' ? DEFAULT_BRAND_COLOR.color : FALLBACK_PALETTE[i % FALLBACK_PALETTE.length];
  return { name, color, border: darken(color), active: true };
});

export const ROOM_LIST: SampleRoom[] = SAMPLE_ROOMS.map((name) => ({
  name,
  kind: name.startsWith('SUB ') ? 'subcon' : 'internal',
  active: true,
}));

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
  { name: 'Tailoring Sample', items: ['Tailoring Sample 1', 'Tailoring Sample 2', 'Tailoring Sample 3', 'Tailoring Sample 4', 'Tailoring Sample 5'] },
  { name: 'PPS/ROS', items: ['PPS/ROS 1', 'PPS/ROS 2', 'PPS/ROS 3'] },
  { name: 'TOP', items: ['TOP 1', 'TOP 2', 'TOP 3'] },
  { name: 'Block', items: ['Block 1', 'Block 2', 'Block 3', 'Block 4', 'Block 5'] },
  { name: 'Other', items: ['Wear Test', 'Tested Sample', 'Marketing/Photoshoot', 'Gift', 'Influencer', 'Size Set'] },
];

export const REQUEST_SCOPE_OPTIONS = ['Pattern', 'SMV', 'Sample'];

export const PATTERN_OPTIONS = ['Pattern Modify', '3D', 'Grading', 'Mini marker/HPGL', 'Padding/Down Weight Modify'];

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
