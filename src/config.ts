// ============================================================
//  CẤU HÌNH GAME — chỉnh số liệu ở đây, không cần sửa logic
// ============================================================

import { POT_MOUTH, POT_NORM } from './potmeta';
import { FAMILY_DATA, POT_SET_NAMES, POT_STATS } from './potdata';
import { BASE_CROP_CAT, BASE_CROP_XP, CROP_ART, CROP_CATS, ITEM_ART, NEW_CROPS } from './cropdata';
export { POT_MOUTH, POT_NORM };

export const GAME_NAME = 'Vườn Mây Lơ Đễnh';
export const VERSION = '0.8.0 · 500 chậu, 400 cây, cấp 1–100';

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
  cat: string;      // nhóm cây (quyết định hình cây non & côn trùng)
}

// 200 loại cây (CROP_CATALOG), mở khóa dần tới cấp 60. Chỉ cây đã có hình cây chín mới vào vườn (CROPS);
// cây chưa có hình hiện trong Sổ tay cây trồng là "đang vẽ".
const BASE_CROPS_RAW: Omit<CropDef, 'cat'>[] = [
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
const BASE_CROPS = BASE_CROPS_RAW.map(c => ({ ...c, xp: BASE_CROP_XP[c.id] ?? c.xp }));
export const CROP_CATALOG: CropDef[] = [
  ...BASE_CROPS.map(c => ({ ...c, cat: BASE_CROP_CAT[c.id] })),
  ...NEW_CROPS.map(c => ({ id: c.id, name: c.name, unlock: c.unlock, seed: c.seed, grow: c.grow, sell: c.sell, xp: c.xp, leaf: '#5ccc4c', cat: c.cat })),
].sort((a, b) => a.unlock - b.unlock || a.grow - b.grow);
const ART = new Set(CROP_ART);
export const CROPS: CropDef[] = CROP_CATALOG.filter(c => ART.has(c.id));
export const CROP: Record<string, CropDef> = Object.fromEntries(CROP_CATALOG.map(c => [c.id, c]));
export const hasCropArt = (id: string) => ART.has(id);
// ảnh của cây theo giai đoạn: cây non dùng chung theo nhóm, nông sản dùng ảnh riêng nếu có
export const youngTex = (id: string) => ART.has(id) && ITEM_ART.includes(id) ? `young_${id}` : `young_${CROP_CATS[CROP[id]?.cat]?.young ?? 'wheat'}`;
export const itemTex = (id: string) => ITEM_ART.includes(id) ? `item_${id}` : ART.has(id) ? `ripe_${id}` : 'seed';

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

// ===== HỆ THỐNG KINH NGHIỆM =====
// Cấp tối đa 100. XP cần để lên từ cấp L lên L+1 = (6·L^2.2 + 4·L) × hệ số dễ cho tân thủ (cấp 1–9 được giảm).
// XP mỗi lần thu hoạch của từng cây = 1,1 × (phút lớn)^0,82 × (1 + cấp mở khóa/50), xem tools/data/crops.csv.
// Chậu (cấp & sự kiện) và đất cộng thêm % XP; giao hàng, bắt côn trùng, thành tích, nhà sản xuất cũng cho XP.
export const MAX_PLAYER_LEVEL = 100;
export function xpToNext(level: number): number {
  return Math.round((6 * Math.pow(level, 2.2) + 4 * level) * Math.min(1, 0.4 + 0.06 * level));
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

// ---------- chậu sự kiện: 50 DÒNG × 5 bậc (I → V) = 250 chậu ----------
// Bậc I được tặng khi tham gia sự kiện giới hạn; chỉ nâng bậc được (ở Lò nâng cấp) khi sự kiện của dòng đó đang diễn ra.
// Danh mục & chỉ số nằm ở src/potdata.ts (sinh từ tools/data/potgen.py + bảng chỉ số tools/data/pot_stats.csv).
export interface PotFamily { id: string; name: string; set: string; grade: number; flavor: string; ev: string; desc: string; }
export const POT_SETS: Record<string, string> = POT_SET_NAMES;
export const FAMILIES: PotFamily[] = FAMILY_DATA;
export const FAMILY: Record<string, PotFamily> = Object.fromEntries(FAMILIES.map(f => [f.id, f]));
export const CG_IDS = ['ty', 'suu', 'dan', 'mao', 'thin', 'ti', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi'];
const CG_NAMES = ['Tý', 'Sửu', 'Dần', 'Mão', 'Thìn', 'Tỵ', 'Ngọ', 'Mùi', 'Thân', 'Dậu', 'Tuất', 'Hợi'];
export const ZD_IDS = ['capricorn', 'aquarius', 'pisces', 'aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius'];
const ZD_NAMES = ['Ma Kết', 'Bảo Bình', 'Song Ngư', 'Bạch Dương', 'Kim Ngưu', 'Song Tử', 'Cự Giải', 'Sư Tử', 'Xử Nữ', 'Thiên Bình', 'Bọ Cạp', 'Nhân Mã'];
export const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V'];
export const MAX_LEVEL = 5;
// khóa một chiếc chậu sự kiện: "dòng@bậc", vd "zd_libra@2"
export const evFam = (key: string) => key.split('@')[0];
export const evLevel = (key: string) => Math.max(1, Math.min(MAX_LEVEL, +(key.split('@')[1] ?? 1) || 1));
export const evKey = (fam: string, lv: number) => `${fam}@${lv}`;
export const evValid = (key: string) => !!FAMILY[evFam(key)];
export const evName = (key: string) => `${FAMILY[evFam(key)]?.name ?? key} ${ROMAN[evLevel(key)]}`;
// sự kiện giới hạn (một sự kiện có thể gồm nhiều dòng chậu)
export interface LiveEvent { id: string; name: string; fams: string[]; start: number; end: number; }
const D = (y: number, m: number, d: number) => new Date(y, m - 1, d).getTime();
const ZD_CUT = [20, 19, 21, 20, 21, 21, 23, 23, 23, 23, 22, 22]; // ngày cung kế tiếp bắt đầu trong mỗi tháng
const WEEK = 7 * 86400_000;
const ROT_FAMS = () => FAMILIES.filter(f => f.ev === 'rot').map(f => f.id);
export function liveEvents(now = Date.now()): LiveEvent[] {
  const t = new Date(now); const y = t.getFullYear(), m = t.getMonth() + 1;
  const map = new Map<string, LiveEvent>();
  const add = (name: string, fam: string, start: number, end: number) => {
    if (now < start || now >= end) return;
    const id = `${name}:${new Date(start).toISOString().slice(0, 10)}`;
    const e = map.get(id) ?? { id, name, fams: [], start, end };
    e.fams.push(fam); map.set(id, e);
  };
  for (const f of FAMILIES) {
    if (!f.ev.includes('|')) continue;
    const [name, a, b] = f.ev.split('|');
    const [am, ad] = a.split('-').map(Number), [bm, bd] = b.split('-').map(Number);
    const cross = bm * 100 + bd < am * 100 + ad;   // sự kiện vắt qua năm mới
    for (const yy of cross ? [y - 1, y] : [y]) add(name, f.id, D(yy, am, ad), D(cross ? yy + 1 : yy, bm, bd + 1));
  }
  // cung hoàng đạo: từ ngày chuyển cung đến ngày chuyển cung kế tiếp
  const after = t.getDate() >= ZD_CUT[m - 1];
  const zi = after ? m % 12 : m - 1;
  const zs = after ? D(y, m, ZD_CUT[m - 1]) : D(m === 1 ? y - 1 : y, m === 1 ? 12 : m - 1, ZD_CUT[(m + 10) % 12]);
  const ze = after ? D(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, ZD_CUT[m % 12]) : D(y, m, ZD_CUT[m - 1]);
  add(`Mùa ${ZD_NAMES[zi]}`, `zd_${ZD_IDS[zi]}`, zs, ze);
  // con giáp: mỗi tháng một con (tháng 1 Tý … tháng 12 Hợi)
  add(`Tháng ${CG_NAMES[m - 1]}`, `cg_${CG_IDS[m - 1]}`, D(y, m, 1), D(m === 12 ? y + 1 : y, m === 12 ? 1 : m + 1, 1));
  // tuần lễ huyền thoại: mỗi tuần (bắt đầu thứ Hai) một dòng chậu huyền thoại
  const mon = D(1970, 1, 5); const wk = Math.floor((now - mon) / WEEK); const rot = ROT_FAMS();
  if (rot.length) add(`Tuần lễ ${FAMILY[rot[wk % rot.length]].name.replace('Chậu ', '')}`, rot[wk % rot.length], mon + wk * WEEK, mon + (wk + 1) * WEEK);
  return [...map.values()];
}
export const famLive = (fam: string, now = Date.now()) => liveEvents(now).some(e => e.fams.includes(fam));
// lịch sự kiện của một dòng chậu (để hiển thị)
export function famSchedule(fam: string) {
  const f = FAMILY[fam]; if (!f) return '';
  if (f.ev.includes('|')) { const [n, a, b] = f.ev.split('|'); const fm = (x: string) => x.split('-').map(Number).reverse().join('/'); return `${n}: ${fm(a)} – ${fm(b)} hằng năm`; }
  if (f.ev === 'zd') { const i = ZD_IDS.indexOf(fam.slice(3)); const pm = (i + 11) % 12; return `Mùa ${ZD_NAMES[i]}: ${ZD_CUT[pm]}/${pm + 1} – ${ZD_CUT[i] - 1}/${i + 1} hằng năm`; }
  if (f.ev === 'cg') return `Tháng ${CG_NAMES[CG_IDS.indexOf(fam.slice(3))]}: cả tháng ${CG_IDS.indexOf(fam.slice(3)) + 1} hằng năm`;
  return 'Tuần lễ huyền thoại: xoay vòng mỗi tuần';
}
// con giáp của năm được thưởng thêm 20% chỉ số
export function currentCg(d = new Date()) { return 'cg_' + CG_IDS[((d.getFullYear() - 4) % 12 + 12) % 12]; }
// "bậc sức mạnh" (để hiện sao & tính tỉ lệ lò): bậc gốc của dòng + (bậc I…V − 1)
export function eventGrade(key: string) {
  const f = FAMILY[evFam(key)]; if (!f) return 0;
  return f.grade + evLevel(key) - 1;
}
// chỉ số riêng của từng chậu sự kiện
export function eventFx(key: string): PotFx {
  const s = POT_STATS[evKey(evFam(key), evLevel(key))] ?? [0, 0, 0];
  const k = evFam(key) === currentCg() ? 1.2 : 1;
  return { speed: Math.min(0.6, s[0] * k), gold: +(s[1] * k).toFixed(3), xp: +(s[2] * k).toFixed(3) };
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
// nâng từ bậc L lên L+1 (FORGE[L-1]): cần chậu sự kiện khác làm nguyên liệu, thỏi kim loại, đá quý và xu
export const FORGE: ForgeStep[] = [
  { pots: 1, mats: { ing_cu: 3, gem_pu: 2 }, coins: 3000, rate: 0.85 },
  { pots: 2, mats: { ing_cu: 5, ing_ag: 3, gem_pu: 3, gem_or: 2 }, coins: 10000, rate: 0.65 },
  { pots: 3, mats: { ing_ag: 5, ing_au: 3, gem_or: 4, gem_gr: 2 }, coins: 30000, rate: 0.45 },
  { pots: 4, mats: { ing_au: 6, ing_pt: 4, gem_gr: 5, gem_rb: 3 }, coins: 80000, rate: 0.3 },
];
export const LUCK_BONUS = 0.15;
// mỗi chậu nguyên liệu cộng thêm tỉ lệ theo bậc của nó
export const ingredientBonus = (key: string) => Math.max(0, eventGrade(key) - 1) * 0.02;
// nhiệm vụ của mỗi sự kiện (đếm trong thời gian sự kiện)
export const EVENT_TASKS = [
  { id: 'harvest', name: 'Thu hoạch nông sản', n: 40, reward: { token: 6, mats: { ing_cu: 2 } } },
  { id: 'bugs', name: 'Bắt côn trùng', n: 8, reward: { token: 6, mats: { gem_pu: 2 } } },
  { id: 'orders', name: 'Giao đơn hàng', n: 6, reward: { token: 8, mats: { ing_ag: 2 } } },
  { id: 'craft', name: 'Làm hàng ở nhà sản xuất', n: 4, reward: { token: 8, mats: { gem_or: 2 } } },
  { id: 'harvest2', name: 'Thu hoạch thêm (chặng 2)', n: 150, reward: { token: 15, mats: { ing_au: 2, gem_gr: 1 } } },
  { id: 'bugs2', name: 'Bắt côn trùng (chặng 2)', n: 30, reward: { token: 15, mats: { ing_pt: 1, gem_rb: 1 } } },
];
// đổi xu sự kiện lấy nguyên liệu lò
export const EVENT_SHOP: { id: string; n: number; cost: number }[] = [
  { id: 'ing_cu', n: 2, cost: 3 }, { id: 'gem_pu', n: 2, cost: 3 }, { id: 'ing_ag', n: 2, cost: 5 }, { id: 'gem_or', n: 2, cost: 5 },
  { id: 'ing_au', n: 1, cost: 6 }, { id: 'gem_gr', n: 1, cost: 6 }, { id: 'ing_pt', n: 1, cost: 10 }, { id: 'gem_rb', n: 1, cost: 10 }, { id: 'luck', n: 1, cost: 8 },
];
// ảnh của chậu: dòng nào đã có đủ hình 5 bậc thì dùng hình từng bậc, chưa có thì dùng hình bậc I (+ hào quang theo bậc)
export const potTexKey = (pt: number, ev?: string | null) => {
  if (!ev) return `pot_t${pt}`;
  const f = evFam(ev), l = evLevel(ev);
  if (POT_MOUTH[`${f}_${l}`]) return `pot_${f}_${l}`;
  if (POT_MOUTH[`${f}_1`]) return `pot_${f}_1`;
  if (POT_MOUTH[f]) return `pot_${f}`;
  return `pot_t${Math.min(8, 3 + l)}`;   // dòng chưa có hình: tạm dùng chậu thường cao cấp
};
export const potHasArt = (ev: string) => !!(POT_MOUTH[`${evFam(ev)}_1`] || POT_MOUTH[evFam(ev)]);
export const potArtLevel = (ev: string) => POT_MOUTH[`${evFam(ev)}_${evLevel(ev)}`] ? evLevel(ev) : 1;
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
export const CROP_BUG: Record<string, string> = Object.fromEntries(CROP_CATALOG.map(c => [c.id, CROP_CATS[c.cat]?.bug ?? 'ladybug']));
Object.assign(CROP_BUG, { wheat: 'grasshopper', carrot: 'caterpillar', mulberry: 'moth', tomato: 'ladybug', strawberry: 'snail', corn: 'beetle', sunflower: 'bee', pumpkin: 'firefly', cloudbloom: 'butterfly' });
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
