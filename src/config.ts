// ============================================================
//  CẤU HÌNH GAME — chỉnh số liệu ở đây, không cần sửa logic
// ============================================================

export const GAME_NAME = 'Mây Mầm';
export const VERSION = '0.3.0 · bố cục ngang';

// Khung hình NGANG: cao cố định 1080, rộng co giãn theo màn hình (1440–2400)
export const GH = 1080;
export let W = 1920;
export function setGameWidth(w: number) { W = w; }

export interface CropDef {
  id: string;
  name: string;
  unlock: number;   // cấp mở khóa
  seed: number;     // giá hạt (xu)
  grow: number;     // thời gian chín (giây)
  sell: number;     // giá bán 1 nông sản (xu)
  xp: number;       // XP khi thu hoạch
  leaf: string;     // màu lá chủ đạo
}

export const CROPS: CropDef[] = [
  { id: 'wheat',     name: 'Lúa mì',      unlock: 1, seed: 2,  grow: 15,   sell: 4,   xp: 1,  leaf: '#86d45a' },
  { id: 'carrot',    name: 'Cà rốt',      unlock: 1, seed: 4,  grow: 40,   sell: 8,   xp: 2,  leaf: '#5ccc4c' },
  { id: 'tomato',    name: 'Cà chua',     unlock: 2, seed: 8,  grow: 90,   sell: 16,  xp: 3,  leaf: '#4cc25a' },
  { id: 'strawberry',name: 'Dâu tây',     unlock: 3, seed: 12, grow: 180,  sell: 26,  xp: 5,  leaf: '#40b85a' },
  { id: 'corn',      name: 'Ngô',         unlock: 4, seed: 15, grow: 300,  sell: 34,  xp: 6,  leaf: '#72cc48' },
  { id: 'sunflower', name: 'Hướng dương', unlock: 5, seed: 20, grow: 600,  sell: 48,  xp: 8,  leaf: '#58c048' },
  { id: 'pumpkin',   name: 'Bí ngô',      unlock: 6, seed: 30, grow: 1200, sell: 75,  xp: 12, leaf: '#4cb446' },
  { id: 'cloudbloom',name: 'Hoa mây',     unlock: 8, seed: 50, grow: 2700, sell: 140, xp: 20, leaf: '#5fd0b0' },
];
export const CROP: Record<string, CropDef> = Object.fromEntries(CROPS.map(c => [c.id, c]));

export const POTS_PER_FLOOR = 6;

export interface FloorDef { level: number; cost: number; }
// Tầng 1 mở sẵn. Các tầng sau cần đủ cấp + xu.
export const FLOORS: FloorDef[] = [
  { level: 1, cost: 0 },
  { level: 2, cost: 150 },
  { level: 4, cost: 600 },
  { level: 7, cost: 2000 },
  { level: 10, cost: 6000 },
];

export const START = { coins: 60, gems: 5 };

// XP cần để lên từ cấp L lên L+1
export function xpToNext(level: number): number {
  return Math.round(8 * Math.pow(level, 1.55) + 6 * (level - 1));
}

// Thưởng khi lên cấp
export function levelReward(level: number) {
  return { coins: 20 + level * 15, gems: level % 3 === 0 ? 2 : 1 };
}

// Giá tăng tốc (kim cương) theo thời gian còn lại
export function speedUpCost(remainSec: number): number {
  return Math.max(1, Math.ceil(remainSec / 600));
}

// Ngưỡng giai đoạn lớn: hạt → mầm → cây non → chín
export const STAGE_AT = [0, 0.2, 0.55, 1];

// ---------- vật liệu & kho ----------
export const MAT_LIST = [
  { id: 'plank', name: 'Ván gỗ' },
  { id: 'paint', name: 'Thùng sơn' },
  { id: 'nail', name: 'Đinh' },
];
export const MAT_DROP = 0.12;             // tỉ lệ rơi vật liệu khi thu hoạch
export function storageCap(lv: number) { return 40 + lv * 25; }
export function storageUpgradeCost(lv: number) { return { mats: 2 + lv * 2, gems: 5 + lv * 5 }; }

// ---------- đơn hàng ----------
export const ORDER_SLOTS = 3;
export const ORDER_COOLDOWN = 90;          // giây chờ đơn mới sau khi giao/hủy

// ---------- thành tích ----------
export interface AchDef { id: string; name: string; desc: string; stat: string; tiers: number[]; reward: { coins: number; gems: number; xp: number }[] }
export const ACHS: AchDef[] = [
  { id: 'harvest', name: 'Nhà nông chăm chỉ', desc: 'Thu hoạch nông sản', stat: 'harvest', tiers: [10, 50, 200, 1000],
    reward: [{ coins: 30, gems: 1, xp: 5 }, { coins: 120, gems: 2, xp: 15 }, { coins: 500, gems: 5, xp: 40 }, { coins: 2000, gems: 10, xp: 100 }] },
  { id: 'orders', name: 'Bạn của Bác Gấu', desc: 'Giao đơn hàng', stat: 'orders', tiers: [3, 15, 50, 150],
    reward: [{ coins: 50, gems: 1, xp: 8 }, { coins: 200, gems: 3, xp: 25 }, { coins: 800, gems: 6, xp: 60 }, { coins: 3000, gems: 12, xp: 150 }] },
  { id: 'coins', name: 'Tay buôn nhỏ', desc: 'Kiếm xu từ bán hàng', stat: 'earned', tiers: [200, 1500, 10000, 60000],
    reward: [{ coins: 40, gems: 1, xp: 6 }, { coins: 200, gems: 2, xp: 20 }, { coins: 900, gems: 5, xp: 50 }, { coins: 4000, gems: 10, xp: 120 }] },
  { id: 'floors', name: 'Chạm tới mây xanh', desc: 'Mở khóa tầng mây', stat: 'floors', tiers: [2, 3, 4, 5],
    reward: [{ coins: 60, gems: 2, xp: 10 }, { coins: 250, gems: 3, xp: 25 }, { coins: 800, gems: 5, xp: 50 }, { coins: 2500, gems: 10, xp: 100 }] },
];

// ---------- quà đăng nhập 7 ngày (gửi vào hộp thư) ----------
export const LOGIN_GIFTS = [
  { coins: 100, gems: 2 }, { coins: 150, gems: 0, mats: 2 }, { coins: 200, gems: 3 }, { coins: 250, gems: 0, mats: 3 },
  { coins: 300, gems: 5 }, { coins: 400, gems: 0, mats: 4 }, { coins: 800, gems: 15 },
];
