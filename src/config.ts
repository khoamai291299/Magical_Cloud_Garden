// ============================================================
//  CẤU HÌNH GAME — chỉnh số liệu ở đây, không cần sửa logic
// ============================================================

export const GAME_NAME = 'Vườn Mây Lơ Đễnh';
export const VERSION = '0.6.0 · mặt đất, chậu sự kiện, lò nâng cấp export const VERSION = '0.6.0 · mặt đất, chậu sự kiện & côn trùng'; côn trùng';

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
  { id: 'mulberry',  name: 'Dâu tằm',     unlock: 2, seed: 6,  grow: 60,   sell: 12,  xp: 2,  leaf: '#4fae5c' },
  { id: 'tomato',    name: 'Cà chua',     unlock: 2, seed: 8,  grow: 90,   sell: 16,  xp: 3,  leaf: '#4cc25a' },
  { id: 'strawberry',name: 'Dâu tây',     unlock: 3, seed: 12, grow: 180,  sell: 26,  xp: 5,  leaf: '#40b85a' },
  { id: 'corn',      name: 'Ngô',         unlock: 4, seed: 15, grow: 300,  sell: 34,  xp: 6,  leaf: '#72cc48' },
  { id: 'sunflower', name: 'Hướng dương', unlock: 4, seed: 20, grow: 600,  sell: 48,  xp: 8,  leaf: '#58c048' },
  { id: 'pumpkin',   name: 'Bí ngô',      unlock: 6, seed: 30, grow: 1200, sell: 75,  xp: 12, leaf: '#4cb446' },
  { id: 'cloudbloom',name: 'Hoa mây',     unlock: 8, seed: 50, grow: 2700, sell: 140, xp: 20, leaf: '#5fd0b0' },
];
export const CROP: Record<string, CropDef> = Object.fromEntries(CROPS.map(c => [c.id, c]));

export const POTS_PER_FLOOR = 6;

export interface FloorDef { level: number; cost: number; mats: Record<string, number>; }
// Tầng 1 mở sẵn. Mỗi tầng sau cần cấp + xu + bộ vật phẩm riêng (vật liệu xây + vật phẩm nhặt từ côn trùng)
export const FLOORS: FloorDef[] = [
  { level: 1, cost: 0, mats: {} },
  { level: 2, cost: 150, mats: { plank: 2, feather: 2 } },
  { level: 4, cost: 600, mats: { paint: 2, feather: 3, dew: 2 } },
  { level: 7, cost: 2000, mats: { nail: 3, dew: 4, shard: 2 } },
  { level: 10, cost: 6000, mats: { plank: 5, shard: 4, star: 2 } },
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
// vật phẩm mở tầng: rơi khi bắt côn trùng (và hiếm khi thu hoạch)
export const UNLOCK_MATS = [
  { id: 'feather', name: 'Lông mây' },
  { id: 'dew', name: 'Giọt sương' },
  { id: 'shard', name: 'Mảnh cầu vồng' },
  { id: 'star', name: 'Sao ước' },
];
export const ALL_MATS = [...MAT_LIST, ...UNLOCK_MATS];
export const matName = (id: string) => [...ALL_MATS, ...FORGE_MATS].find(m => m.id === id)?.name ?? id;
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
  { id: 'bugs', name: 'Nhà côn trùng học', desc: 'Bắt côn trùng bằng vợt', stat: 'bugs', tiers: [5, 25, 100, 400],
    reward: [{ coins: 40, gems: 1, xp: 6 }, { coins: 180, gems: 2, xp: 20 }, { coins: 700, gems: 5, xp: 50 }, { coins: 2500, gems: 10, xp: 120 }] },
];

// ---------- quà đăng nhập 7 ngày (gửi vào hộp thư) ----------
export const LOGIN_GIFTS = [
  { coins: 100, gems: 2 }, { coins: 150, gems: 0, mats: 2 }, { coins: 200, gems: 3 }, { coins: 250, gems: 0, mats: 3 },
  { coins: 300, gems: 5 }, { coins: 400, gems: 0, mats: 4 }, { coins: 800, gems: 15 },
];

// ---------- chậu & loại đất ----------
export interface TierDef { name: string; level: number; coins: number; gems: number; }
export interface PotFx { speed: number; xp: number; gold: number; }
// 9 cấp chậu: rút ngắn thời gian lớn, thêm kinh nghiệm và thêm xu khi thu hoạch
export const POT_TIERS: (TierDef & PotFx)[] = [
  { name: 'Chậu đất nung', level: 1, coins: 0, gems: 0, speed: 0, xp: 0, gold: 0 },
  { name: 'Chậu đồng', level: 2, coins: 150, gems: 0, speed: 0.03, xp: 0.05, gold: 0.05 },
  { name: 'Chậu bạc', level: 3, coins: 600, gems: 0, speed: 0.05, xp: 0.1, gold: 0.1 },
  { name: 'Chậu vàng', level: 5, coins: 1500, gems: 0, speed: 0.08, xp: 0.15, gold: 0.15 },
  { name: 'Chậu bạch kim', level: 7, coins: 3500, gems: 2, speed: 0.1, xp: 0.2, gold: 0.2 },
  { name: 'Chậu pha lê', level: 9, coins: 6000, gems: 5, speed: 0.12, xp: 0.25, gold: 0.25 },
  { name: 'Chậu kim cương', level: 11, coins: 10000, gems: 10, speed: 0.15, xp: 0.3, gold: 0.3 },
  { name: 'Chậu hồng ngọc', level: 13, coins: 16000, gems: 20, speed: 0.18, xp: 0.35, gold: 0.35 },
  { name: 'Chậu hoàng kim', level: 15, coins: 25000, gems: 40, speed: 0.22, xp: 0.45, gold: 0.45 },
];
// đất: rút ngắn thời gian lớn + thêm kinh nghiệm
export const SOILS: (TierDef & { speed: number; xp: number })[] = [
  { name: 'Đất thường', level: 1, coins: 0, gems: 0, speed: 0, xp: 0 },
  { name: 'Đất phù sa', level: 2, coins: 80, gems: 0, speed: 0.12, xp: 1 },
  { name: 'Đất mùn', level: 4, coins: 400, gems: 0, speed: 0.25, xp: 2 },
  { name: 'Đất thần', level: 7, coins: 1500, gems: 5, speed: 0.4, xp: 4 },
];

// ---------- chậu sự kiện ----------
export interface EventPotDef { id: string; name: string; set: 'noel' | 'hallo' | 'hoa' | 'cg' | 'zd'; grade: number; coins: number; gems: number; level: number; }
export const POT_SETS: Record<string, { name: string; months?: number[] }> = {
  noel: { name: 'Giáng Sinh', months: [11, 12, 1] },
  hallo: { name: 'Halloween', months: [9, 10, 11] },
  hoa: { name: 'Vườn hoa' },
  cg: { name: '12 con giáp' },
  zd: { name: '12 cung hoàng đạo' },
};
const HOA: [string, string, number][] = [['huongduong', 'Chậu Hướng Dương', 2], ['sen', 'Chậu Hoa Sen', 3], ['anhdao', 'Chậu Anh Đào', 3], ['maudon', 'Chậu Mẫu Đơn', 4], ['haiduong', 'Chậu Hải Đường', 5]];
const priceOf = (g: number) => g <= 1 ? { coins: 400, gems: 0 } : g === 2 ? { coins: 1200, gems: 0 } : { coins: 0, gems: [0, 0, 0, 12, 25, 45][g] };
const NOEL = ['Chậu Tuyết Nhỏ', 'Chậu Người Tuyết', 'Chậu Nhà Gừng', 'Chậu Xe Tuần Lộc', 'Chậu Cây Thông Sao'];
const HALLO = ['Chậu Bí Ngô', 'Chậu Vạc Phù Thủy', 'Chậu Ma Bông', 'Chậu Mèo Đen', 'Chậu Lâu Đài Ma'];
export const CG_IDS = ['ty', 'suu', 'dan', 'mao', 'thin', 'ti', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi'];
const CG_NAMES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const ZD_IDS = ['capricorn', 'aquarius', 'pisces', 'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius'];
const ZD_NAMES = ['Ma Kết', 'Bảo Bình', 'Song Ngư', 'Bạch Dương', 'Kim Ngưu', 'Song Tử', 'Cự Giải', 'Sư Tử', 'Xử Nữ', 'Thiên Bình', 'Bọ Cạp', 'Nhân Mã'];
export const EVENT_POTS: EventPotDef[] = [
  ...NOEL.map((n, i) => ({ id: `noel${i + 1}`, name: n, set: 'noel' as const, grade: i + 1, level: 1 + i * 2, ...priceOf(i + 1) })),
  ...HALLO.map((n, i) => ({ id: `hallo${i + 1}`, name: n, set: 'hallo' as const, grade: i + 1, level: 1 + i * 2, ...priceOf(i + 1) })),
  ...HOA.map(([id, n, g]) => ({ id: `hoa_${id}`, name: n, set: 'hoa' as const, grade: g, level: 2 * g - 1, ...priceOf(g) })),
  ...CG_IDS.map((id, i) => ({ id: `cg_${id}`, name: `Chậu ${CG_NAMES[i]}`, set: 'cg' as const, grade: 3, level: 4, ...priceOf(3) })),
  ...ZD_IDS.map((id, i) => ({ id: `zd_${id}`, name: `Chậu ${ZD_NAMES[i]}`, set: 'zd' as const, grade: 4, level: 6, ...priceOf(4) })),
];
export const EVENT_POT: Record<string, EventPotDef> = Object.fromEntries(EVENT_POTS.map(p => [p.id, p]));
// con giáp của năm & cung hoàng đạo của tháng hiện tại được +1 bậc
export function currentCg(d = new Date()) { return 'cg_' + CG_IDS[((d.getFullYear() - 4) % 12 + 12) % 12]; }
export function currentZd(d = new Date()) {
  const cut = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22]; // ngày bắt đầu cung kế tiếp trong mỗi tháng
  const m = d.getMonth();
  return 'zd_' + ZD_IDS[(d.getDate() >= cut[m] ? m + 1 : m) % 12];
}
export function inSeason(id: string, d = new Date()) {
  const p = EVENT_POT[evBase(id)]; const m = POT_SETS[p.set].months;
  return !m || m.includes(d.getMonth() + 1);
}
// một chiếc chậu sự kiện được lưu bằng "khóa": mã chậu + cấp nâng (vd "noel3+2")
export const evBase = (key: string) => key.split('+')[0];
export const evPlus = (key: string) => +(key.split('+')[1] ?? 0) || 0;
export const evKey = (id: string, plus: number) => plus > 0 ? `${id}+${plus}` : id;
export const MAX_PLUS = 5;
// bậc sức mạnh = bậc gốc + 1 (con giáp của năm / cung của tháng) + số lần nâng cấp
export function eventGrade(key: string) {
  const id = evBase(key); const p = EVENT_POT[id]; if (!p) return 0;
  return p.grade + (id === currentCg() || id === currentZd() ? 1 : 0) + evPlus(key);
}
// hiệu quả chậu sự kiện theo bậc: rút ngắn thời gian, thêm kinh nghiệm, thêm xu
export const gradeFx = (g: number): PotFx => ({ speed: Math.min(0.5, 0.055 * g), xp: +(0.1 * g).toFixed(2), gold: +(0.1 * g).toFixed(2) });

// ---------- lò nâng cấp chậu sự kiện ----------
export const FORGE_MATS = [
  { id: 'ing_cu', name: 'Thỏi đồng', gems: 1 }, { id: 'ing_ag', name: 'Thỏi bạc', gems: 2 },
  { id: 'ing_au', name: 'Thỏi vàng', gems: 3 }, { id: 'ing_pt', name: 'Thỏi bạch kim', gems: 5 },
  { id: 'gem_pu', name: 'Thạch anh tím', gems: 1 }, { id: 'gem_or', name: 'Hoàng ngọc', gems: 2 },
  { id: 'gem_gr', name: 'Lục bảo', gems: 3 }, { id: 'gem_rb', name: 'Đá cầu vồng', gems: 5 },
  { id: 'luck', name: 'Cỏ may mắn', gems: 4 },
];
export interface ForgeStep { pots: number; mats: Record<string, number>; coins: number; rate: number; }
// nâng từ +lv lên +(lv+1): cần chậu sự kiện khác làm nguyên liệu, thỏi kim loại, đá quý và xu
export const FORGE: ForgeStep[] = [
  { pots: 1, mats: { ing_cu: 3, gem_pu: 2 }, coins: 2000, rate: 0.9 },
  { pots: 2, mats: { ing_cu: 5, ing_ag: 3, gem_pu: 3, gem_or: 2 }, coins: 6000, rate: 0.75 },
  { pots: 3, mats: { ing_ag: 5, ing_au: 3, gem_or: 4, gem_gr: 2 }, coins: 15000, rate: 0.6 },
  { pots: 4, mats: { ing_au: 6, ing_pt: 3, gem_gr: 4, gem_rb: 2 }, coins: 40000, rate: 0.45 },
  { pots: 5, mats: { ing_pt: 6, ing_au: 8, gem_gr: 6, gem_rb: 5 }, coins: 100000, rate: 0.32 },
];
export const LUCK_BONUS = 0.15;
// mỗi chậu nguyên liệu cộng thêm tỉ lệ theo bậc của nó
export const ingredientBonus = (key: string) => Math.max(0, eventGrade(key) - 1) * 0.02;
// giá ngoài mùa sự kiện: gấp đôi, chỉ bằng kim cương
export function eventPrice(id: string) {
  const p = EVENT_POT[evBase(id)];
  if (inSeason(id)) return { coins: p.coins, gems: p.gems };
  return { coins: 0, gems: Math.max(6, (p.gems || Math.ceil(p.coins / 100)) * 2) };
}
export const potTexKey = (pt: number, ev?: string | null) => ev ? `pot_${evBase(ev)}` : `pot_t${pt}`;
// vị trí miệng chậu trong ảnh: [tâm x, đường cắt (mặt đất trong chậu)] theo tỉ lệ ảnh
export const POT_MOUTH: Record<string, [number, number]> = {
  cg_dan: [0.452, 0.275],
  cg_dau: [0.45, 0.4],
  cg_hoi: [0.45, 0.39],
  cg_mao: [0.459, 0.182],
  cg_mui: [0.5, 0.46],
  cg_ngo: [0.55, 0.38],
  cg_suu: [0.436, 0.401],
  cg_than: [0.55, 0.4],
  cg_thin: [0.35, 0.3],
  cg_ti: [0.498, 0.322],
  cg_tuat: [0.42, 0.3],
  cg_ty: [0.618, 0.195],
  hallo1: [0.505, 0.199],
  hallo2: [0.504, 0.292],
  hallo3: [0.498, 0.206],
  hallo4: [0.5, 0.26],
  hallo5: [0.506, 0.515],
  hoa_anhdao: [0.525, 0.43],
  hoa_haiduong: [0.507, 0.321],
  hoa_huongduong: [0.505, 0.349],
  hoa_maudon: [0.5, 0.34],
  hoa_sen: [0.498, 0.332],
  noel1: [0.504, 0.225],
  noel2: [0.477, 0.211],
  noel3: [0.495, 0.207],
  noel4: [0.42, 0.311],
  noel5: [0.479, 0.307],
  t0: [0.498, 0.27],
  t1: [0.521, 0.325],
  t2: [0.555, 0.441],
  t3: [0.343, 0.296],
  t4: [0.476, 0.481],
  t5: [0.498, 0.158],
  t6: [0.486, 0.314],
  t7: [0.495, 0.258],
  t8: [0.435, 0.461],
  zd_aquarius: [0.448, 0.454],
  zd_aries: [0.512, 0.297],
  zd_cancer: [0.498, 0.441],
  zd_capricorn: [0.475, 0.428],
  zd_gemini: [0.282, 0.181],
  zd_leo: [0.502, 0.323],
  zd_libra: [0.505, 0.567],
  zd_pisces: [0.505, 0.453],
  zd_sagittarius: [0.482, 0.31],
  zd_scorpio: [0.5, 0.492],
  zd_taurus: [0.504, 0.286],
  zd_virgo: [0.507, 0.278],
};

// hệ số chuẩn hóa để mọi chậu cùng "khổ" (khối lượng hình như nhau, không vượt khung chung 148×124)
export const POT_NORM: Record<string, number> = { cg_dan: 0.917, cg_dau: 1.051, cg_hoi: 1.051, cg_mao: 0.886, cg_mui: 1.04, cg_ngo: 1.051, cg_suu: 0.99, cg_than: 1.051, cg_thin: 1.051, cg_ti: 1.051, cg_tuat: 1.033, cg_ty: 0.884, hallo1: 0.987, hallo2: 0.988, hallo3: 0.939, hallo4: 0.979, hallo5: 1.051, hoa_anhdao: 1.011, hoa_haiduong: 0.991, hoa_huongduong: 0.988, hoa_maudon: 0.961, hoa_sen: 0.932, noel1: 1.037, noel2: 1.013, noel3: 1.057, noel4: 0.986, noel5: 1.043, t0: 0.882, t1: 0.954, t2: 1.051, t3: 0.938, t4: 1.051, t5: 0.909, t6: 0.929, t7: 0.925, t8: 1.051, zd_aquarius: 1.051, zd_aries: 1.012, zd_cancer: 0.932, zd_capricorn: 1.046, zd_gemini: 1.022, zd_leo: 0.931, zd_libra: 1.051, zd_pisces: 1.009, zd_sagittarius: 0.975, zd_scorpio: 1.051, zd_taurus: 0.991, zd_virgo: 0.983 };
export const potNorm = (texKey: string) => POT_NORM[texKey.slice(4)] ?? 1;

// ---------- côn trùng ----------
export interface BugDef { id: string; name: string; xp: number; coins: number; rare?: boolean; }
export const BUGS: BugDef[] = [
  { id: 'grasshopper', name: 'Châu chấu', xp: 2, coins: 4 },
  { id: 'caterpillar', name: 'Sâu xanh', xp: 2, coins: 5 },
  { id: 'moth', name: 'Ngài tằm', xp: 3, coins: 6 },
  { id: 'ladybug', name: 'Bọ rùa', xp: 3, coins: 8 },
  { id: 'snail', name: 'Ốc sên', xp: 4, coins: 10 },
  { id: 'beetle', name: 'Bọ hung', xp: 5, coins: 14 },
  { id: 'bee', name: 'Ong mật', xp: 6, coins: 18 },
  { id: 'firefly', name: 'Đom đóm', xp: 8, coins: 24 },
  { id: 'butterfly', name: 'Bướm chúa', xp: 10, coins: 32 },
  { id: 'dragonfly', name: 'Chuồn chuồn', xp: 12, coins: 40, rare: true },
];
export const BUG: Record<string, BugDef> = Object.fromEntries(BUGS.map(b => [b.id, b]));
// mỗi loại cây có loài côn trùng riêng (chuồn chuồn hiếm, ghé mọi loại cây)
export const CROP_BUG: Record<string, string> = {
  wheat: 'grasshopper', carrot: 'caterpillar', mulberry: 'moth', tomato: 'ladybug', strawberry: 'snail',
  corn: 'beetle', sunflower: 'bee', pumpkin: 'firefly', cloudbloom: 'butterfly',
};
export const NET_PACK = { n: 5, coins: 60 };
export const START_NETS = 5;

// ---------- trang trí dưới tầng mây ----------
export interface DecorDef { id: string; name: string; coins: number; gems: number; level: number; fx: 'spin' | 'sway' | 'float' | 'glow'; }
export const DECORS: DecorDef[] = [
  { id: 'dc_clover3', name: 'Cỏ ba lá', coins: 80, gems: 0, level: 1, fx: 'sway' },
  { id: 'dc_pinwheel', name: 'Chong chóng tre', coins: 150, gems: 0, level: 2, fx: 'spin' },
  { id: 'decor_lantern', name: 'Đèn lồng', coins: 200, gems: 0, level: 2, fx: 'sway' },
  { id: 'dc_bunting', name: 'Dây cờ hội', coins: 260, gems: 0, level: 3, fx: 'sway' },
  { id: 'dc_kite', name: 'Diều giấy', coins: 350, gems: 0, level: 3, fx: 'float' },
  { id: 'decor_bell', name: 'Chuông gió', coins: 420, gems: 0, level: 4, fx: 'sway' },
  { id: 'dc_chime', name: 'Phong linh thủy tinh', coins: 600, gems: 0, level: 5, fx: 'sway' },
  { id: 'dc_lanterns', name: 'Chuỗi đèn hoa', coins: 800, gems: 0, level: 5, fx: 'sway' },
  { id: 'decor_moon', name: 'Trăng khuyết', coins: 1000, gems: 0, level: 6, fx: 'glow' },
  { id: 'decor_star', name: 'Sao lấp lánh', coins: 1200, gems: 0, level: 6, fx: 'glow' },
  { id: 'dc_clover4', name: 'Cỏ bốn lá may mắn', coins: 0, gems: 8, level: 4, fx: 'sway' },
  { id: 'dc_rainbow', name: 'Cầu vồng 7 màu', coins: 0, gems: 15, level: 6, fx: 'glow' },
];
export const DECOR: Record<string, DecorDef> = Object.fromEntries(DECORS.map(d => [d.id, d]));
export const DECOR_SLOTS = 6;   // mỗi chậu một món treo ngay bên dưới, thẳng hàng với chậu
export const DECOR_GOLD = 0.03;   // mỗi món trang trí: +3% xu khi thu hoạch ở tầng đó

// ---------- nhà sản xuất theo tầng ----------
export interface RecipeDef { id: string; floor: number; name: string; building: string; input: Record<string, number>; out: string; time: number; xp: number; }
export const RECIPES: RecipeDef[] = [
  { id: 'silk', floor: 1, name: 'Nhà tằm', building: 'b_silk', input: { mulberry: 3 }, out: 'silk', time: 120, xp: 8 },
  { id: 'honey', floor: 2, name: 'Tổ ong', building: 'b_bee', input: { sunflower: 3 }, out: 'honey', time: 180, xp: 12 },
  { id: 'cloth', floor: 3, name: 'Khung dệt', building: 'b_loom', input: { silk: 3 }, out: 'cloth', time: 300, xp: 25 },
  { id: 'cake', floor: 4, name: 'Lò bánh', building: 'b_oven', input: { wheat: 4, honey: 1 }, out: 'cake', time: 240, xp: 22 },
];
export interface GoodDef { id: string; name: string; sell: number; }
export const GOODS: GoodDef[] = [
  { id: 'silk', name: 'Tơ tằm', sell: 90 },
  { id: 'honey', name: 'Mật ong', sell: 150 },
  { id: 'cloth', name: 'Lụa mây', sell: 380 },
  { id: 'cake', name: 'Bánh mật ong', sell: 260 },
];
export const GOOD: Record<string, GoodDef> = Object.fromEntries(GOODS.map(g => [g.id, g]));
// tên & giá bán cho mọi vật phẩm trong kho (nông sản + hàng chế biến)
export const itemName = (id: string) => CROP[id]?.name ?? GOOD[id]?.name ?? id;
export const itemSell = (id: string) => CROP[id]?.sell ?? GOOD[id]?.sell ?? 0;

// ---------- trợ thủ mỗi tầng ----------
export interface HelperDef { name: string; desc: string; level: number; coins: number; gems: number; }
export const HELPERS: HelperDef[] = [
  { name: 'Sẻ Mây', desc: 'Chú sẻ bông chăm chỉ tưới cây', level: 3, coins: 300, gems: 0 },
  { name: 'Thỏ Ngọc', desc: 'Cô thỏ nhanh nhẹn hái quả', level: 4, coins: 900, gems: 0 },
  { name: 'Ong Vàng', desc: 'Bạn ong cần mẫn không biết mệt', level: 6, coins: 2500, gems: 5 },
  { name: 'Mèo Mây', desc: 'Mèo mây cào đất tơi xốp', level: 8, coins: 6000, gems: 10 },
  { name: 'Rồng Nhí', desc: 'Rồng con thổi gió giúp cây lớn', level: 10, coins: 15000, gems: 20 },
];
