import {
  ACHS, CROP, CROPS, FLOORS, GOOD, HELPERS, LOGIN_GIFTS, POT_TIERS, RECIPES, SOILS, itemSell, MAT_DROP, MAT_LIST, ORDER_COOLDOWN, ORDER_SLOTS, POTS_PER_FLOOR, START, STAGE_AT,
  levelReward, speedUpCost, storageCap, storageUpgradeCost, xpToNext, MAX_PLAYER_LEVEL,
  BUG, CROP_BUG, DECOR, DECOR_GOLD, DECOR_SLOTS, NET_PACK, START_NETS, eventFx, type PotFx,
  FORGE, FORGE_MATS, LUCK_BONUS, MAX_LEVEL, evFam, evKey, evLevel, evValid, famLive, ingredientBonus, liveEvents, EVENT_TASKS, EVENT_SHOP, type LiveEvent,
} from './config';

// pt: cấp chậu (0–8) · sl: loại đất · ev: chậu sự kiện đang đặt · bug/bt: côn trùng đang bám và lúc xuất hiện
export interface Pot { c: string | null; t: number; pt?: number; sl?: number; ev?: string | null; bug?: string | null; bt?: number; }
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
  potInv: Record<string, number>;      // chậu sự kiện đang cất trong kho
  decorInv: Record<string, number>;    // đồ trang trí đang cất
  decor: (string | null)[][];          // đồ trang trí dưới mỗi tầng mây
  nets: number;                        // số vợt bắt côn trùng
  bugs: Record<string, number>;        // bộ sưu tập côn trùng
  events: Record<string, { gift: boolean; prog: Record<string, number>; done: string[]; token: number }>;  // tiến độ sự kiện giới hạn
}

const KEY = 'maymam.save.v1';
const emptyPots = () => Array.from({ length: POTS_PER_FLOOR }, () => ({ c: null, t: 0 }));

function fresh(): GameState {
  const now = Date.now();
  return {
    v: 4, coins: START.coins, gems: START.gems, xp: 0, level: 1,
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
    potInv: {}, decorInv: {}, decor: FLOORS.map(() => Array(DECOR_SLOTS).fill(null)), nets: START_NETS, bugs: {}, events: {},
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
      while (s.decor.length < FLOORS.length) s.decor.push(Array(DECOR_SLOTS).fill(null));
      s.decor = s.decor.slice(0, FLOORS.length).map(r => { r = r.slice(0, DECOR_SLOTS); while (r.length < DECOR_SLOTS) r.push(null); return r; });
      s.floors.forEach(fl => fl.pots.forEach(p => { p.pt = Math.min(8, p.pt ?? 0); if (p.ev && (!p.ev.includes('@') || !evValid(p.ev))) p.ev = null; }));
      for (const k of Object.keys(s.potInv)) if (!k.includes('@') || !evValid(k)) delete s.potInv[k];
      s.v = 4;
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
// hiệu quả của chậu: chậu sự kiện (nếu có) thay cho cấp chậu thường
export function potFx(p: Pot): PotFx {
  if (p.ev && evValid(p.ev)) return eventFx(p.ev);
  const t = POT_TIERS[p.pt ?? 0];
  return { speed: t.speed, xp: t.xp, gold: t.gold };
}
export const growSec = (p: Pot) => p.c ? CROP[p.c].grow * Math.max(0.3, 1 - SOILS[p.sl ?? 0].speed - potFx(p).speed) : 0;
// côn trùng bám vào làm cây lớn chậm một nửa cho tới khi bị bắt
const bugLag = (p: Pot, now: number) => p.bug && p.bt ? 0.5 * Math.max(0, now - p.bt) : 0;
export function progress(p: Pot, now = Date.now()): number {
  if (!p.c) return 0;
  return Math.min(1, (now - p.t - bugLag(p, now)) / (growSec(p) * 1000));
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
  return Math.max(0, growSec(p) - (now - p.t - bugLag(p, now)) / 1000);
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
  if (S.level >= MAX_PLAYER_LEVEL) { S.xp = Math.min(S.xp + n, xpToNext(S.level)); return; }
  S.xp += n;
  while (S.level < MAX_PLAYER_LEVEL && S.xp >= xpToNext(S.level)) {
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

export const decorCount = (fi: number) => (S.decor[fi] ?? []).filter(Boolean).length;
function harvestRaw(fi: number, p: Pot): { crop: string; n: number; xp: number; mat?: string; coins: number } {
  const crop = p.c!;
  const fx = potFx(p);
  p.c = null; p.t = 0; p.bug = null; p.bt = 0;
  const n = 1;
  S.inv[crop] = (S.inv[crop] ?? 0) + n;
  S.stats.harvest += n;
  track('harvest', n);
  let mat: string | undefined;
  const roll = Math.random();
  if (roll < MAT_DROP) mat = MAT_LIST[Math.floor(Math.random() * MAT_LIST.length)].id;
  else if (roll < MAT_DROP + 0.03) mat = Math.random() < 0.7 ? 'feather' : 'dew';
  else if (roll < MAT_DROP + 0.03 + 0.02 + fx.gold * 0.1) mat = forgeDrop(0);
  if (mat) S.mats[mat] = (S.mats[mat] ?? 0) + 1;
  const xp = Math.round((CROP[crop].xp + SOILS[p.sl ?? 0].xp) * (1 + fx.xp));
  // thêm xu theo cấp chậu + đồ trang trí của tầng
  const coins = Math.round(CROP[crop].sell * (fx.gold + decorCount(fi) * DECOR_GOLD));
  if (coins) { S.coins += coins; S.stats.earned += coins; }
  addXp(xp);
  return { crop, n, xp, mat, coins };
}
export function harvest(fi: number, pi: number): { ok: boolean; reason?: string; crop?: string; xp?: number; mat?: string; n?: number; coins?: number } {
  const p = S.floors[fi]?.pots[pi];
  if (!p || !p.c || progress(p) < 1) return { ok: false };
  if (invCount() >= cap()) { emit('full'); return { ok: false, reason: 'full' }; }
  const r = harvestRaw(fi, p);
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
  if (Object.entries(d.mats).some(([k, v]) => (S.mats[k] ?? 0) < v)) return { ok: false, reason: 'mats' };
  return { ok: true };
}
export function unlockFloor(fi: number): Result {
  const r = canUnlockFloor(fi);
  if (!r.ok) return r;
  S.coins -= FLOORS[fi].cost;
  for (const [k, v] of Object.entries(FLOORS[fi].mats)) S.mats[k] -= v;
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
  p.t = Date.now() - growSec(p) * 1000; p.bug = null; p.bt = 0;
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
  else if (S.level >= 3 && Math.random() < 0.4) reward.mats = { [forgeDrop(0)]: 1 + Math.floor(Math.random() * 2) };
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
  track('orders', 1);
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
  S.coins -= d.coins; S.gems -= d.gems;
  keepProgress(p, () => { p.pt = nt; });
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
  keepProgress(p, () => { p.sl = kind; });
  save(); emit('change');
  return { ok: true };
}

// đổi chậu/đất: giữ nguyên % tiến độ của cây đang trồng
function keepProgress(p: Pot, change: () => void) {
  if (!p.c) { change(); return; }
  const now = Date.now(); const pr = progress(p, now); const lag = bugLag(p, now);
  change();
  p.t = now - lag - pr * growSec(p) * 1000;
}

// ---------------- chậu sự kiện ----------------
// ---------------- sự kiện giới hạn ----------------
export function eventState(ev: LiveEvent) {
  return (S.events[ev.id] ??= { gift: false, prog: {}, done: [], token: 0 });
}
// ghi tiến độ nhiệm vụ cho mọi sự kiện đang diễn ra
function track(kind: string, n: number) {
  for (const ev of liveEvents()) {
    const st = eventState(ev);
    for (const t of EVENT_TASKS) if (t.id.replace(/\d+$/, '') === kind) st.prog[t.id] = (st.prog[t.id] ?? 0) + n;
  }
}
export const giftTaken = (ev: LiveEvent, fam: string) => eventState(ev).done.includes('gift:' + fam);
export function claimEventGift(ev: LiveEvent, fam: string): Result {
  const st = eventState(ev);
  if (!ev.fams.includes(fam) || giftTaken(ev, fam)) return { ok: false, reason: 'done' };
  st.done.push('gift:' + fam);
  const k = evKey(fam, 1);
  S.potInv[k] = (S.potInv[k] ?? 0) + 1;
  save(); emit('change');
  return { ok: true };
}
export function claimEventTask(ev: LiveEvent, tid: string): Result {
  const st = eventState(ev); const t = EVENT_TASKS.find(x => x.id === tid);
  if (!t || st.done.includes(tid)) return { ok: false, reason: 'done' };
  if ((st.prog[tid] ?? 0) < t.n) return { ok: false, reason: 'prog' };
  st.done.push(tid); st.token += t.reward.token;
  for (const [k, v] of Object.entries(t.reward.mats)) S.mats[k] = (S.mats[k] ?? 0) + v;
  save(); emit('change');
  return { ok: true };
}
export function eventBuy(ev: LiveEvent, i: number): Result {
  const st = eventState(ev); const it = EVENT_SHOP[i];
  if (!it) return { ok: false, reason: 'none' };
  if (st.token < it.cost) return { ok: false, reason: 'token' };
  st.token -= it.cost; S.mats[it.id] = (S.mats[it.id] ?? 0) + it.n;
  save(); emit('change');
  return { ok: true };
}
export const eventBadge = () => liveEvents().reduce((a, ev) => { const st = eventState(ev); return a + ev.fams.filter(f => !giftTaken(ev, f)).length + EVENT_TASKS.filter(t => !st.done.includes(t.id) && (st.prog[t.id] ?? 0) >= t.n).length; }, 0);

export function placeEventPot(fi: number, pi: number, id: string | null): Result {
  const p = S.floors[fi]?.pots[pi]; if (!p) return { ok: false, reason: 'none' };
  if (id && !(S.potInv[id] > 0)) return { ok: false, reason: 'none' };
  keepProgress(p, () => {
    if (p.ev) S.potInv[p.ev] = (S.potInv[p.ev] ?? 0) + 1;
    p.ev = id;
    if (id) { S.potInv[id]--; if (!S.potInv[id]) delete S.potInv[id]; }
  });
  save(); emit('change');
  return { ok: true };
}

// ---------------- lò nâng cấp chậu sự kiện ----------------
export type ForgeTarget = { kind: 'slot'; fi: number; pi: number } | { kind: 'inv'; key: string };
export const forgeKey = (t: ForgeTarget) => t.kind === 'slot' ? S.floors[t.fi]?.pots[t.pi]?.ev ?? null : t.key;
export function forgeRate(key: string, ingredients: string[], luck: boolean) {
  const st = FORGE[evLevel(key) - 1]; if (!st) return 0;
  return Math.min(0.98, st.rate + ingredients.reduce((a, k) => a + ingredientBonus(k), 0) + (luck ? LUCK_BONUS : 0));
}
export function buyForgeMat(id: string, n = 1): Result {
  const d = FORGE_MATS.find(m => m.id === id); if (!d) return { ok: false, reason: 'none' };
  if (S.gems < d.gems * n) return { ok: false, reason: 'gems' };
  S.gems -= d.gems * n; S.mats[id] = (S.mats[id] ?? 0) + n;
  save(); emit('change');
  return { ok: true };
}
export function forgePot(t: ForgeTarget, ingredients: string[], luck: boolean): { ok: boolean; reason?: string; success?: boolean; key?: string } {
  const key = forgeKey(t); if (!key) return { ok: false, reason: 'none' };
  const lv = evLevel(key); const st = FORGE[lv - 1];
  if (!st || lv >= MAX_LEVEL) return { ok: false, reason: 'max' };
  if (!famLive(evFam(key))) return { ok: false, reason: 'event' };
  if (ingredients.length !== st.pots) return { ok: false, reason: 'pots' };
  // đếm chậu nguyên liệu trong kho (không tính chính chậu đang nâng nếu nó nằm trong kho)
  const need: Record<string, number> = {};
  for (const k of ingredients) need[k] = (need[k] ?? 0) + 1;
  if (t.kind === 'inv') need[key] = (need[key] ?? 0) + 1;
  if (Object.entries(need).some(([k, n]) => (S.potInv[k] ?? 0) < n)) return { ok: false, reason: 'pots' };
  if (Object.entries(st.mats).some(([k, n]) => (S.mats[k] ?? 0) < n)) return { ok: false, reason: 'mats' };
  if (S.coins < st.coins) return { ok: false, reason: 'coins' };
  if (luck && !(S.mats.luck > 0)) return { ok: false, reason: 'luck' };
  const rate = forgeRate(key, ingredients, luck);
  S.coins -= st.coins;
  for (const [k, n] of Object.entries(st.mats)) S.mats[k] -= n;
  for (const k of ingredients) { S.potInv[k]--; if (!S.potInv[k]) delete S.potInv[k]; }
  if (luck) S.mats.luck--;
  const success = Math.random() < rate;
  const nk = evKey(evFam(key), lv + 1);
  if (success) {
    if (t.kind === 'slot') { const p = S.floors[t.fi].pots[t.pi]; keepProgress(p, () => { p.ev = nk; }); }
    else { S.potInv[key]--; if (!S.potInv[key]) delete S.potInv[key]; S.potInv[nk] = (S.potInv[nk] ?? 0) + 1; }
    S.stats.forge = (S.stats.forge ?? 0) + 1;
  }
  save(); emit('change');
  return { ok: true, success, key: success ? nk : key };
}

// ---------------- đồ trang trí ----------------
export function buyDecor(id: string): Result {
  const d = DECOR[id]; if (!d) return { ok: false, reason: 'none' };
  if (S.level < d.level) return { ok: false, reason: 'level' };
  if (S.coins < d.coins || S.gems < d.gems) return { ok: false, reason: 'cost' };
  S.coins -= d.coins; S.gems -= d.gems;
  S.decorInv[id] = (S.decorInv[id] ?? 0) + 1;
  save(); emit('change');
  return { ok: true };
}
export function placeDecor(fi: number, si: number, id: string | null): Result {
  const row = S.decor[fi]; if (!row || si < 0 || si >= row.length) return { ok: false, reason: 'none' };
  if (id && !(S.decorInv[id] > 0)) return { ok: false, reason: 'none' };
  const old = row[si];
  if (old) S.decorInv[old] = (S.decorInv[old] ?? 0) + 1;
  row[si] = id;
  if (id) { S.decorInv[id]--; if (!S.decorInv[id]) delete S.decorInv[id]; }
  save(); emit('change');
  return { ok: true };
}

// ---------------- côn trùng & vợt ----------------
export function buyNets(): Result {
  if (S.coins < NET_PACK.coins) return { ok: false, reason: 'coins' };
  S.coins -= NET_PACK.coins; S.nets += NET_PACK.n;
  save(); emit('change');
  return { ok: true };
}
export const bugTotal = () => S.floors.reduce((a, f) => a + f.pots.filter(p => p.bug).length, 0);
// gọi định kỳ khi đang chơi: côn trùng tìm đến các cây đang lớn (tối đa 3 con cùng lúc)
export function spawnBugs(now = Date.now()): { fi: number; pi: number }[] {
  const out: { fi: number; pi: number }[] = [];
  if (S.tut < 4) return out;   // tân thủ chưa xong phần đầu hướng dẫn thì chưa có sâu
  let total = bugTotal();
  S.floors.forEach((f, fi) => {
    if (!f.open) return;
    f.pots.forEach((p, pi) => {
      if (total >= 3 || !p.c || p.bug || S.helpers[fi]?.on) return;
      const pr = progress(p, now);
      if (pr < 0.15 || pr > 0.85 || growSec(p) < 25) return;
      if (Math.random() > 0.014) return;
      p.bug = Math.random() < 0.08 ? 'dragonfly' : CROP_BUG[p.c] ?? 'ladybug';
      p.bt = now; total++;
      out.push({ fi, pi });
    });
  });
  if (out.length) { save(); emit('change'); }
  return out;
}
// nguyên liệu lò nâng chậu: thỏi kim loại & đá quý, tầng cao rơi đồ quý hơn
export function forgeDrop(fi: number): string {
  const r = Math.random() - fi * 0.05;
  const pool = r < 0.06 ? ['ing_pt', 'gem_rb'] : r < 0.2 ? ['ing_au', 'gem_gr'] : r < 0.5 ? ['ing_ag', 'gem_or'] : ['ing_cu', 'gem_pu'];
  return pool[Math.floor(Math.random() * 2)];
}
// bảng rơi vật phẩm mở tầng: côn trùng quý và tầng cao rơi đồ hiếm hơn
function bugDrop(bug: string, fi: number): string | undefined {
  const r = Math.random();
  const rare = BUG[bug]?.rare ? 0.15 : 0;
  if (r < 0.04 + fi * 0.03 + rare) return 'star';
  if (r < 0.14 + fi * 0.06 + rare) return 'shard';
  if (r < 0.38 + fi * 0.04) return 'dew';
  if (r < 0.75) return 'feather';
  return undefined;
}
export function catchBug(fi: number, pi: number): { ok: boolean; reason?: string; bug?: string; xp?: number; coins?: number; mat?: string; forge?: string } {
  const p = S.floors[fi]?.pots[pi];
  if (!p?.bug) return { ok: false, reason: 'none' };
  if (S.nets <= 0) return { ok: false, reason: 'nets' };
  const now = Date.now();
  const bug = p.bug;
  S.nets--;
  p.t += bugLag(p, now); p.bug = null; p.bt = 0;
  S.bugs[bug] = (S.bugs[bug] ?? 0) + 1;
  S.stats.bugs = (S.stats.bugs ?? 0) + 1;
  track('bugs', 1);
  const d = BUG[bug];
  const mat = bugDrop(bug, fi);
  if (mat) S.mats[mat] = (S.mats[mat] ?? 0) + 1;
  const forge = Math.random() < 0.35 ? forgeDrop(fi) : undefined;
  if (forge) S.mats[forge] = (S.mats[forge] ?? 0) + 1;
  S.coins += d.coins; S.stats.earned += d.coins;
  addXp(d.xp);
  save(); emit('change'); emit('tut', 'bug');
  return { ok: true, bug, xp: d.xp, coins: d.coins, mat, forge };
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
  track('craft', 1);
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
        if (p.bug) { p.t += bugLag(p, now); p.bug = null; p.bt = 0; }   // trợ thủ đuổi côn trùng giúp
        if (p.c && progress(p, now) >= 1) {
          if (invCount() >= cap()) break;
          const ripeAt = p.t + growSec(p) * 1000;
          harvestRaw(fi, p);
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
