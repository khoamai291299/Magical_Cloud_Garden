import {
  ACHS, CROP, CROPS, FLOORS, GOOD, HELPERS, LOGIN_GIFTS, POT_TIERS, RECIPES, SOILS, itemSell, MAT_DROP, MAT_LIST, ORDER_COOLDOWN, ORDER_SLOTS, POTS_PER_FLOOR, START, STAGE_AT,
  levelReward, speedUpCost, storageCap, storageUpgradeCost, xpToNext,
} from './config';

export interface Pot { c: string | null; t: number; pt?: number; sl?: number; }
export interface Floor { open: boolean; pots: Pot[]; }
export interface Reward { coins?: number; gems?: number; xp?: number; mats?: Record<string, number>; items?: Record<string, number>; }
export interface Order { items: { crop: string; n: number }[]; reward: Reward; }
export interface OrderSlot { order: Order | null; readyAt: number; }
export interface Mail { id: number; from: 'may' | 'gau' | 'sys'; title: string; body: string; reward: Reward; at: number; }
export interface GameState {
  v: number;
  coins: number; gems: number; xp: number; level: number;
  inv: Record<string, number>;
  mats: Record<string, number>;
  capLv: number;
  floors: Floor[];
  orders: OrderSlot[];
  mail: Mail[]; mailSeq: number;
  stats: Record<string, number>;
  ach: Record<string, number>;
  login: { last: string; streak: number };
  tut: number;
  builds: Record<number, { job: string | null; t: number }>;
  helpers: Record<number, { crop: string; on: boolean }>;
  sound: boolean;
  created: number; lastSeen: number;
  hints: Record<string, boolean>;
}

const KEY = 'maymam.save.v1';
const emptyPots = () => Array.from({ length: POTS_PER_FLOOR }, () => ({ c: null, t: 0 }));

function fresh(): GameState {
  const now = Date.now();
  return {
    v: 3, coins: START.coins, gems: START.gems, xp: 0, level: 1,
    inv: {}, mats: {}, capLv: 0,
    floors: FLOORS.map((_, i) => ({ open: i === 0, pots: emptyPots() })),
    orders: Array.from({ length: ORDER_SLOTS }, () => ({ order: null, readyAt: 0 })),
    mail: [], mailSeq: 1,
    stats: { harvest: 0, orders: 0, earned: 0, floors: 1 },
    ach: {},
    login: { last: '', streak: 0 },
    tut: 0,
    builds: {}, helpers: {},
    sound: true, created: now, lastSeen: now, hints: {},
  };
}

export let S: GameState = load();

function load(): GameState {
  try {
    const raw = localStorage.getItem(KEY);
    if (raw) {
      const s = JSON.parse(raw) as GameState;
      const f = fresh();
      // nâng cấp bản lưu cũ: thêm trường mới, chỉnh số chậu/tầng
      for (const k of Object.keys(f) as (keyof GameState)[]) if ((s as any)[k] === undefined) (s as any)[k] = (f as any)[k];
      while (s.floors.length < FLOORS.length) s.floors.push({ open: false, pots: emptyPots() });
      s.floors = s.floors.slice(0, FLOORS.length);
      s.floors.forEach(fl => {
        fl.pots = fl.pots.slice(0, POTS_PER_FLOOR);
        while (fl.pots.length < POTS_PER_FLOOR) fl.pots.push({ c: null, t: 0 });
      });
      while (s.orders.length < ORDER_SLOTS) s.orders.push({ order: null, readyAt: 0 });
      s.stats.floors = s.floors.filter(x => x.open).length;
      if ((s.v ?? 1) < 3 && s.hints?.sell) s.tut = 99; // người chơi cũ đã qua hướng dẫn
      s.v = 3;
      return s;
    }
  } catch { /* lưu hỏng → bắt đầu mới */ }
  return fresh();
}

let saveTimer: number | undefined;
export function save(now = false) {
  const doSave = () => {
    S.lastSeen = Date.now();
    try { localStorage.setItem(KEY, JSON.stringify(S)); } catch { /* bộ nhớ đầy / bị chặn */ }
  };
  if (now) { doSave(); return; }
  clearTimeout(saveTimer);
  saveTimer = window.setTimeout(doSave, 300);
}
export function resetGame() {
  try { localStorage.removeItem(KEY); } catch { /* */ }
  S = fresh();
  save(true);
}

// ---------------- sự kiện ----------------
type Ev = 'change' | 'levelup' | 'toast' | 'tut' | 'full' | 'drop';
const listeners: Record<string, ((p?: any) => void)[]> = {};
export function on(ev: Ev, fn: (p?: any) => void) { (listeners[ev] ??= []).push(fn); }
export function emit(ev: Ev, p?: any) { (listeners[ev] ?? []).forEach(f => f(p)); }

// ---------------- truy vấn ----------------
export const growSec = (p: Pot) => p.c ? CROP[p.c].grow * (1 - SOILS[p.sl ?? 0].speed) : 0;
export function progress(p: Pot, now = Date.now()): number {
  if (!p.c) return 0;
  return Math.min(1, (now - p.t) / (growSec(p) * 1000));
}
export function stage(p: Pot, now = Date.now()): number {
  const pr = progress(p, now);
  if (pr >= 1) return 3;
  if (pr >= STAGE_AT[2]) return 2;
  if (pr >= STAGE_AT[1]) return 1;
  return 0;
}
export function remaining(p: Pot, now = Date.now()): number {
  if (!p.c) return 0;
  return Math.max(0, growSec(p) - (now - p.t) / 1000);
}
export function ripeCount(now = Date.now()): number {
  let n = 0;
  S.floors.forEach(f => f.open && f.pots.forEach(p => { if (p.c && progress(p, now) >= 1) n++; }));
  return n;
}
export const invCount = () => Object.values(S.inv).reduce((a, b) => a + b, 0);
export const cap = () => storageCap(S.capLv);
export function unlockedCrops() { return CROPS.filter(c => c.unlock <= S.level); }

// ---------------- phần thưởng ----------------
export function grant(r: Reward) {
  if (r.coins) S.coins += r.coins;
  if (r.gems) S.gems += r.gems;
  if (r.mats) for (const [k, v] of Object.entries(r.mats)) S.mats[k] = (S.mats[k] ?? 0) + v;
  if (r.items) for (const [k, v] of Object.entries(r.items)) S.inv[k] = (S.inv[k] ?? 0) + v;
  if (r.xp) addXp(r.xp);
}

export function addXp(n: number) {
  S.xp += n;
  while (S.xp >= xpToNext(S.level)) {
    S.xp -= xpToNext(S.level);
    S.level++;
    const r = levelReward(S.level);
    S.coins += r.coins; S.gems += r.gems;
    const newCrops = CROPS.filter(c => c.unlock === S.level);
    const newFloors = FLOORS.map((f, i) => ({ ...f, i })).filter(f => f.level === S.level && f.i > 0);
    emit('levelup', { level: S.level, reward: r, crops: newCrops, floors: newFloors });
  }
}

// ---------------- hành động vườn ----------------
export type Result = { ok: true } | { ok: false; reason: string };

export function plant(fi: number, pi: number, cropId: string): Result {
  const f = S.floors[fi]; const p = f?.pots[pi]; const c = CROP[cropId];
  if (!f || !f.open || !p) return { ok: false, reason: 'locked' };
  if (p.c) return { ok: false, reason: 'busy' };
  if (c.unlock > S.level) return { ok: false, reason: 'level' };
  if (S.coins < c.seed) return { ok: false, reason: 'coins' };
  S.coins -= c.seed;
  p.c = cropId; p.t = Date.now();
  save(); emit('change'); emit('tut', 'plant');
  return { ok: true };
}

function harvestRaw(p: Pot): { crop: string; n: number; xp: number; mat?: string } {
  const crop = p.c!;
  p.c = null; p.t = 0;
  const n = 1 + (Math.random() < POT_TIERS[p.pt ?? 0].bonus ? 1 : 0);
  S.inv[crop] = (S.inv[crop] ?? 0) + n;
  S.stats.harvest += n;
  let mat: string | undefined;
  if (Math.random() < MAT_DROP) {
    mat = MAT_LIST[Math.floor(Math.random() * MAT_LIST.length)].id;
    S.mats[mat] = (S.mats[mat] ?? 0) + 1;
  }
  const xp = CROP[crop].xp + SOILS[p.sl ?? 0].xp;
  addXp(xp);
  return { crop, n, xp, mat };
}
export function harvest(fi: number, pi: number): { ok: boolean; reason?: string; crop?: string; xp?: number; mat?: string; n?: number } {
  const p = S.floors[fi]?.pots[pi];
  if (!p || !p.c || progress(p) < 1) return { ok: false };
  if (invCount() >= cap()) { emit('full'); return { ok: false, reason: 'full' }; }
  const r = harvestRaw(p);
  save(); emit('change'); emit('tut', 'harvest');
  return { ok: true, ...r };
}
export function sell(cropId: string, n: number): number {
  const have = S.inv[cropId] ?? 0;
  const k = Math.min(have, n);
  if (k <= 0) return 0;
  S.inv[cropId] = have - k;
  if (S.inv[cropId] === 0) delete S.inv[cropId];
  const gain = k * itemSell(cropId);
  S.coins += gain;
  S.stats.earned += gain;
  save(); emit('change'); emit('tut', 'sell');
  return gain;
}

export function canUnlockFloor(fi: number): Result {
  const d = FLOORS[fi];
  if (!d) return { ok: false, reason: 'none' };
  if (S.floors[fi].open) return { ok: false, reason: 'open' };
  if (fi > 0 && !S.floors[fi - 1].open) return { ok: false, reason: 'prev' };
  if (S.level < d.level) return { ok: false, reason: 'level' };
  if (S.coins < d.cost) return { ok: false, reason: 'coins' };
  return { ok: true };
}
export function unlockFloor(fi: number): Result {
  const r = canUnlockFloor(fi);
  if (!r.ok) return r;
  S.coins -= FLOORS[fi].cost;
  S.floors[fi].open = true;
  S.stats.floors = S.floors.filter(x => x.open).length;
  save(); emit('change'); emit('tut', 'floor');
  return { ok: true };
}

export function speedUp(fi: number, pi: number): Result {
  const p = S.floors[fi]?.pots[pi];
  if (!p || !p.c) return { ok: false, reason: 'empty' };
  const cost = speedUpCost(remaining(p));
  if (S.gems < cost) return { ok: false, reason: 'gems' };
  S.gems -= cost;
  p.t = Date.now() - growSec(p) * 1000;
  save(); emit('change');
  return { ok: true };
}

// ---------------- kho ----------------
export function upgradeStorage(useGems: boolean): Result {
  const c = storageUpgradeCost(S.capLv);
  if (useGems) {
    if (S.gems < c.gems) return { ok: false, reason: 'gems' };
    S.gems -= c.gems;
  } else {
    if (MAT_LIST.some(m => (S.mats[m.id] ?? 0) < c.mats)) return { ok: false, reason: 'mats' };
    MAT_LIST.forEach(m => { S.mats[m.id] -= c.mats; });
  }
  S.capLv++;
  save(); emit('change');
  return { ok: true };
}

// ---------------- đơn hàng ----------------
function makeOrder(): Order {
  const pool = unlockedCrops();
  // đơn đầu tiên của tân thủ luôn là lúa mì cho dễ
  if (S.stats.orders === 0 && !S.orders.some(o => o.order)) {
    return { items: [{ crop: 'wheat', n: 3 }], reward: { coins: 40, xp: 6, mats: { plank: 1 } } };
  }
  const kinds = Math.min(pool.length, 1 + Math.floor(Math.random() * Math.min(3, 1 + S.level / 3)));
  const picks = [...pool].sort(() => Math.random() - 0.5).slice(0, kinds);
  const items = picks.map(c => ({ crop: c.id, n: Math.max(1, Math.round((2 + Math.random() * 3 + S.level * 0.4) * (30 / Math.max(30, c.grow)) ** 0.25)) }));
  // hàng chế biến của các tầng đã mở cũng có thể được đặt
  const goods = RECIPES.filter(r => S.floors[r.floor]?.open).map(r => r.out);
  if (goods.length && Math.random() < 0.35) {
    const g = goods[Math.floor(Math.random() * goods.length)];
    items.length = Math.min(items.length, 1);
    items.push({ crop: g, n: 1 + (Math.random() < 0.3 ? 1 : 0) });
  }
  const value = items.reduce((a, it) => a + it.n * itemSell(it.crop), 0);
  const xp = items.reduce((a, it) => a + it.n * (CROP[it.crop]?.xp ?? 15), 0);
  const reward: Reward = { coins: Math.round(value * 1.6 + 10), xp: Math.round(xp * 1.5 + 2) };
  if (Math.random() < 0.35) reward.mats = { [MAT_LIST[Math.floor(Math.random() * 3)].id]: 1 };
  return { items, reward };
}
export function tickOrders(now = Date.now()): boolean {
  let changed = false;
  for (const s of S.orders) if (!s.order && now >= s.readyAt) { s.order = makeOrder(); changed = true; }
  if (changed) { save(); emit('change'); }
  return changed;
}
export function canDeliver(o: Order) { return o.items.every(it => (S.inv[it.crop] ?? 0) >= it.n); }
export function deliver(i: number): Result {
  const slot = S.orders[i];
  if (!slot?.order) return { ok: false, reason: 'none' };
  if (!canDeliver(slot.order)) return { ok: false, reason: 'missing' };
  slot.order.items.forEach(it => { S.inv[it.crop] -= it.n; if (!S.inv[it.crop]) delete S.inv[it.crop]; });
  const r = slot.order.reward;
  slot.order = null; slot.readyAt = Date.now() + ORDER_COOLDOWN * 1000;
  S.stats.orders++;
  if (r.coins) S.stats.earned += r.coins;
  grant(r);
  save(); emit('change'); emit('tut', 'order');
  return { ok: true };
}
export function skipOrder(i: number) {
  const slot = S.orders[i];
  if (!slot?.order) return;
  slot.order = null; slot.readyAt = Date.now() + 30_000;
  save(); emit('change');
}

// ---------------- hộp thư ----------------
export function sendMail(m: Omit<Mail, 'id' | 'at'>) {
  S.mail.unshift({ ...m, id: S.mailSeq++, at: Date.now() });
  save(); emit('change');
}
export function claimMail(id: number): Reward | null {
  const i = S.mail.findIndex(m => m.id === id);
  if (i < 0) return null;
  const m = S.mail[i];
  S.mail.splice(i, 1);
  grant(m.reward);
  save(); emit('change'); emit('tut', 'mail');
  return m.reward;
}
const dayKey = (t = Date.now()) => { const d = new Date(t); return `${d.getFullYear()}-${d.getMonth() + 1}-${d.getDate()}`; };
export function dailyLogin() {
  if (S.mailSeq === 1 && S.mail.length === 0) {
    sendMail({ from: 'may', title: 'Chào mừng đến Vườn Mây Lơ Đễnh!', body: 'Bé Mây gửi bạn ít quà khởi đầu. Chăm vườn thật vui nhé!', reward: { coins: 50, gems: 3 } });
  }
  const today = dayKey();
  if (S.login.last === today) return;
  const y = dayKey(Date.now() - 86400_000);
  S.login.streak = S.login.last === y ? S.login.streak + 1 : 1;
  S.login.last = today;
  const k = ((S.login.streak - 1) % 7);
  const g = LOGIN_GIFTS[k];
  const reward: Reward = { coins: g.coins, gems: g.gems };
  if ((g as any).mats) reward.mats = Object.fromEntries(MAT_LIST.map(m => [m.id, (g as any).mats]));
  sendMail({ from: 'sys', title: `Quà đăng nhập ngày ${k + 1}/7`, body: k === 6 ? 'Tuyệt vời! Bạn đã chơi đủ 7 ngày liên tiếp.' : 'Cảm ơn bạn đã ghé vườn hôm nay!', reward });
}

// ---------------- thành tích ----------------
export function achState(id: string) {
  const a = ACHS.find(x => x.id === id)!;
  const tier = S.ach[id] ?? 0;
  const val = S.stats[a.stat] ?? 0;
  const target = a.tiers[Math.min(tier, a.tiers.length - 1)];
  return { a, tier, val, target, done: tier >= a.tiers.length, claimable: tier < a.tiers.length && val >= target };
}
export function claimAch(id: string): Reward | null {
  const st = achState(id);
  if (!st.claimable) return null;
  const r = st.a.reward[st.tier];
  S.ach[id] = st.tier + 1;
  grant(r);
  save(); emit('change'); emit('tut', 'ach');
  return r;
}
export const achClaimable = () => ACHS.filter(a => achState(a.id).claimable).length;

export function setTut(n: number) { S.tut = n; save(); }

// ---------------- nâng cấp chậu & đất ----------------
export function upgradePot(fi: number, pi: number): Result {
  const p = S.floors[fi]?.pots[pi]; if (!p) return { ok: false, reason: 'none' };
  const nt = (p.pt ?? 0) + 1; const d = POT_TIERS[nt];
  if (!d) return { ok: false, reason: 'max' };
  if (S.level < d.level) return { ok: false, reason: 'level' };
  if (S.coins < d.coins || S.gems < d.gems) return { ok: false, reason: 'cost' };
  S.coins -= d.coins; S.gems -= d.gems; p.pt = nt;
  save(); emit('change');
  return { ok: true };
}
export function upgradeSoil(fi: number, pi: number, kind: number): Result {
  const p = S.floors[fi]?.pots[pi]; if (!p) return { ok: false, reason: 'none' };
  const d = SOILS[kind];
  if (!d || kind <= (p.sl ?? 0)) return { ok: false, reason: 'max' };
  if (S.level < d.level) return { ok: false, reason: 'level' };
  if (S.coins < d.coins || S.gems < d.gems) return { ok: false, reason: 'cost' };
  S.coins -= d.coins; S.gems -= d.gems;
  // đổi đất giữ nguyên tiến độ cây đang trồng
  if (p.c) { const pr = progress(p); p.sl = kind; p.t = Date.now() - pr * growSec(p) * 1000; } else p.sl = kind;
  save(); emit('change');
  return { ok: true };
}

// ---------------- nhà sản xuất ----------------
export const recipeOf = (fi: number) => RECIPES.find(r => r.floor === fi);
export function buildState(fi: number, now = Date.now()) {
  const r = recipeOf(fi); const b = S.builds[fi];
  if (!r) return null;
  if (!b?.job) return { r, state: 'idle' as const, pr: 0, rem: 0 };
  const pr = Math.min(1, (now - b.t) / (r.time * 1000));
  return { r, state: pr >= 1 ? 'done' as const : 'work' as const, pr, rem: Math.max(0, r.time - (now - b.t) / 1000) };
}
export const canCraft = (fi: number) => { const r = recipeOf(fi); return !!r && Object.entries(r.input).every(([k, v]) => (S.inv[k] ?? 0) >= v); };
export function startCraft(fi: number): Result {
  const r = recipeOf(fi); if (!r) return { ok: false, reason: 'none' };
  if (S.builds[fi]?.job) return { ok: false, reason: 'busy' };
  if (!canCraft(fi)) return { ok: false, reason: 'missing' };
  for (const [k, v] of Object.entries(r.input)) { S.inv[k] -= v; if (!S.inv[k]) delete S.inv[k]; }
  S.builds[fi] = { job: r.id, t: Date.now() };
  save(); emit('change');
  return { ok: true };
}
export function collectCraft(fi: number): { ok: boolean; out?: string; reason?: string } {
  const st = buildState(fi);
  if (!st || st.state !== 'done') return { ok: false };
  if (invCount() >= cap()) { emit('full'); return { ok: false, reason: 'full' }; }
  S.inv[st.r.out] = (S.inv[st.r.out] ?? 0) + 1;
  S.builds[fi] = { job: null, t: 0 };
  addXp(st.r.xp);
  save(); emit('change');
  return { ok: true, out: st.r.out };
}
export function speedCraft(fi: number): Result {
  const st = buildState(fi); if (!st || st.state !== 'work') return { ok: false, reason: 'none' };
  const cost = Math.max(1, Math.ceil(st.rem / 300));
  if (S.gems < cost) return { ok: false, reason: 'gems' };
  S.gems -= cost; S.builds[fi].t = Date.now() - st.r.time * 1000;
  save(); emit('change');
  return { ok: true };
}

// ---------------- trợ thủ ----------------
export function hireHelper(fi: number, crop: string): Result {
  if (S.helpers[fi]) { S.helpers[fi].crop = crop; S.helpers[fi].on = true; save(); emit('change'); return { ok: true }; }
  const d = HELPERS[fi]; if (!d) return { ok: false, reason: 'none' };
  if (S.level < d.level) return { ok: false, reason: 'level' };
  if (S.coins < d.coins || S.gems < d.gems) return { ok: false, reason: 'cost' };
  S.coins -= d.coins; S.gems -= d.gems;
  S.helpers[fi] = { crop, on: true };
  save(); emit('change');
  return { ok: true };
}
export function toggleHelper(fi: number, on: boolean) { if (S.helpers[fi]) { S.helpers[fi].on = on; save(); emit('change'); } }
// Trợ thủ tự thu hoạch & gieo lại (chạy cả khi người chơi vắng mặt: nối tiếp các vụ theo thời gian)
export function tickHelpers(now = Date.now()): { fi: number; pi: number; crop: string }[] {
  const acts: { fi: number; pi: number; crop: string }[] = [];
  for (const [k, h] of Object.entries(S.helpers)) {
    const fi = +k; const fl = S.floors[fi];
    if (!h.on || !fl?.open) continue;
    const crop = CROP[h.crop]; if (!crop || crop.unlock > S.level) continue;
    for (let pi = 0; pi < fl.pots.length; pi++) {
      const p = fl.pots[pi];
      for (let guard = 0; guard < 60; guard++) {
        if (p.c && progress(p, now) >= 1) {
          if (invCount() >= cap()) break;
          const ripeAt = p.t + growSec(p) * 1000;
          harvestRaw(p);
          acts.push({ fi, pi, crop: h.crop });
          if (S.coins < crop.seed) break;
          S.coins -= crop.seed; p.c = h.crop; p.t = Math.min(now, ripeAt);
          continue;
        }
        if (!p.c) {
          if (S.coins < crop.seed) break;
          S.coins -= crop.seed; p.c = h.crop; p.t = now;
        }
        break;
      }
    }
  }
  if (acts.length) { save(); emit('change'); }
  return acts;
}
export { GOOD, HELPERS };
