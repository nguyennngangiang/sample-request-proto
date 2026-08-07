SAMPLE_ROOM = ['YIC ONE', 'YIC HA NAM', 'YIC QUY NINH', 'LINH DAM', 'SUB Clotech', 'SUB Dai Hung Thinh', 'SUB HY2', 'SUB Ivory', 'SUB Seyang', 'SUB Tien Vinh', 'SUB Other']
// if user chooses SUB Other, let user input the name of the subcon

BRAND = ['AETHER', 'COTOPAXI', 'DESCENTE', 'FIGS', 'FILA CHINA', 'HUCKBERRY', 'KOLON CHINA', 'KOLON SPORT', 'OV', 'RIDESTORE', 'TOPO DESIGN', 'VUORI', 'BLACK DIAMOND', 'MADROCK', 'YIC', 'ODM', 'OTHER']
// if user chooses OTHER OR ODM, let user input the name of the brand. ODM Brand will be saved as 'brand-name ODM'

// Has to match ERP categories
MAIN_CATEGORIES = ['Top', 'Bottom', 'Outerwear', 'Dresses / One-Pieces', 'Accessory', 'Others'];

CONSTRUCTION_TYPES = ['Seamsealing', 'Seamsealing Welding', 'Seamsealing GORE', 'Down', 'Down + Seamseal', 'Down + Welding', 'Down + Welding + Sealing', 'Fake Down', 'Fake Down + Seamseal', 'Fake Down + Welding', 'Fake Down + Welding + Sealing', 'Padding', 'Padding + Seamseal', 'Padding + Welding', 'Padding + Welding + Sealing', 'Woven', 'Woven + Welding', 'Knit', 'Knit + Welding'];

SUB_CATEGORY_MAP = {
  'Top': ['T-shirt', 'Polo', 'Blouse', 'Shirt', 'Tanktop', 'Hoodie', 'Sweatshirt', 'Crop Top', 'Core Top', 'Crew Neck'],
  'Bottom': ['Pants', 'Jeans', 'Shorts', 'Leggings', 'Jogger', 'Bib', 'Skirt', 'Skort'],
  'Outerwear': ['Jacket', 'Vest', 'Coat', 'Anorak', 'Parka'],
  'Dresses / One-Pieces': ['Dress', 'Jumpsuit', 'Body suit', 'Romper', 'Set', 'Overall'],
  'Accessory': ['Blanket', 'Head band', 'Cap', 'Lanyard', 'Apron', 'Scrunchies'],
};

SAMPLE_TYPE_GROUPS = [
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