import Phaser from 'phaser';
import {
  ACHS, CROP, CROPS, FLOORS, GAME_NAME, GOODS, HELPERS, MAT_LIST, POT_TIERS, RECIPES, SOILS, VERSION, W, itemName, itemSell, speedUpCost, storageUpgradeCost, xpToNext,
  BUGS, BUG, CROP_BUG, DECOR, DECORS, NET_PACK, POT_SETS, UNLOCK_MATS, eventGrade, eventFx, matName, potTexKey, itemTex, CROP_CATALOG, hasCropArt, type PotFx,
  FORGE, FORGE_MATS, MAX_LEVEL, ROMAN, FAMILIES, FAMILY, EVENT_TASKS, EVENT_SHOP, famSchedule, evFam, evKey, evLevel, evName, famLive, liveEvents, potArtLevel, type LiveEvent,
} from './config';
import {
  S, achClaimable, achState, canDeliver, canUnlockFloor, cap, claimAch, claimMail, dailyLogin, deliver, invCount, on, progress,
  remaining, resetGame, ripeCount, save, sell, sendMail, setTut, skipOrder, speedUp, tickOrders, unlockFloor, upgradeStorage,
  buildState, canCraft, collectCraft, hireHelper, speedCraft, startCraft, toggleHelper, upgradePot, upgradeSoil,
  buyDecor, buyNets, decorCount, placeDecor, placeEventPot, potFx, claimEventGift, claimEventTask, eventBuy, eventState, eventBadge, giftTaken,
  buyForgeMat, forgeKey, forgePot, forgeRate, type ForgeTarget,
  type Reward,
} from './state';
import { bridge } from './bridge';
import { ICONS } from './art_ui';
import { sfx } from './sound';

let game: Phaser.Game;
const $ = <T extends HTMLElement = HTMLElement>(sel: string) => document.querySelector(sel) as T;

// Hình vẽ tay trong /assets (WebP)
const img = (n: string, cls = '') => `<img src="assets/${n}.webp" alt="" draggable="false" class="${cls}">`;
const itemSVG = (id: string) => img(itemTex(id));
const matSVG = (id: string) => img('mat_' + id);
const ICON_FILE: Record<string, string> = { trophy: 'ic_trophy', mail: 'ic_mail', gift: 'ic_gift', truck: 'ic_cart', grid: 'ic_crate', friends: 'ic_friends', shop: 'ic_shop', seeds: 'ic_seeds', gear: 'ic_gear', crate: 'ic_crate', lock: 'lock' };
const icon = (id: string) => id === 'up' || id === 'hand' ? (id === 'hand' ? img('hand') : wrapSvg('up', ICONS.up)) : img(ICON_FILE[id] ?? id);
const cache: Record<string, string> = {};
function wrapSvg(key: string, make: () => string) {
  const uri = cache[key] ??= 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(make());
  return `<img src="${uri}" alt="">`;
}
const MAY = () => img('npc_may', 'fimg');
const GAU = () => img('npc_gau', 'fimg');
const COIN = () => img('coin');
const GEM = () => img('gem');
const STAR = () => img('star');

function fmtTime(sec: number): string {
  sec = Math.ceil(sec);
  if (sec < 60) return `${sec} giây`;
  const m = Math.floor(sec / 60), s = sec % 60;
  if (m < 60) return s ? `${m} phút ${s} giây` : `${m} phút`;
  const h = Math.floor(m / 60), mm = m % 60;
  return mm ? `${h} giờ ${mm} phút` : `${h} giờ`;
}
const clock = (sec: number) => { sec = Math.max(0, Math.ceil(sec)); return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`; };
const fmtShort = (sec: number) => sec < 60 ? `${sec}s` : sec < 3600 ? `${Math.round(sec / 60)} phút` : `${+(sec / 3600).toFixed(1)} giờ`;
const fmt = (n: number) => n.toLocaleString('vi-VN');
const esc = (s: string) => s.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]!));

function rewardHTML(r: Reward) {
  const parts: string[] = [];
  if (r.coins) parts.push(`<span>${COIN()}${fmt(r.coins)}</span>`);
  if (r.gems) parts.push(`<span>${GEM()}${r.gems}</span>`);
  if (r.xp) parts.push(`<span>${STAR()}${r.xp}</span>`);
  if (r.mats) for (const [k, v] of Object.entries(r.mats)) parts.push(`<span>${matSVG(k)}${v}</span>`);
  return `<div class="rws">${parts.join('')}</div>`;
}

// ================================================================
export function initUI(g: Phaser.Game) {
  game = g;
  const ui = $('#ui');
  ui.innerHTML = `
    <div class="hud-tl">
      <div class="lvl" id="lvl"><div class="lv-badge">${STAR()}<span id="lv">1</span></div>
        <div class="xp"><div class="xp-fill" id="xpfill"></div><span id="xptext"></span></div></div>
      <div class="pill" id="coins">${COIN()}<b>0</b></div>
      <div class="pill" id="gems">${GEM()}<b>0</b></div>
      <button class="pill sm" id="nets" aria-label="Vợt bắt côn trùng">${img('ic_net')}<b>0</b></button>
    </div>
    <div class="col col-l">
      <button class="hb" id="b-ach"><div class="ic">${icon('trophy')}</div><span class="lb out">Thành tích</span><i class="badge" id="bd-ach"></i></button>
      <button class="hb" id="b-mail"><div class="ic">${icon('mail')}</div><span class="lb out">Hộp thư</span><i class="badge" id="bd-mail"></i></button>
      <button class="hb" id="b-seeds"><div class="ic">${icon('seeds')}</div><span class="lb out">Hạt giống</span></button>
    </div>
    <div class="col col-lb">
      <button class="hb" id="b-set"><div class="ic">${icon('gear')}</div><span class="lb out">Cài đặt</span></button>
      <button class="hb" id="b-friends"><div class="ic">${icon('friends')}</div><span class="lb out">Bạn bè</span></button>
    </div>
    <div class="col col-r">
      <button class="hb" id="b-kho"><div class="ic">${icon('grid')}</div><span class="lb out">Kho</span><i class="badge" id="bd-kho"></i></button>
    </div>
    <div class="col col-rm">
      <button class="hb npc-btn" id="b-orders"><div class="ic">${GAU()}</div><span class="lb out">Giao hàng</span><span class="timer" id="t-orders"></span><i class="badge" id="bd-orders"></i></button>
      <button class="hb npc-btn" id="b-guide"><div class="ic">${MAY()}</div><span class="lb out">Bé Mây</span></button>
    </div>
    <div class="col col-ev" id="evcol"></div>
    <div class="col col-rb">
      <button class="hb big" id="b-shop"><div class="ic">${icon('shop')}</div><span class="lb out">Cửa hàng</span></button>
    </div>
    <div class="nav">
      <button class="navc up" id="nav-top" aria-label="Lên tầng cao nhất">${img('nav_top')}</button>
      <button class="navc dn" id="nav-bottom" aria-label="Xuống tầng thấp nhất">${img('nav_bottom')}</button>
    </div>
    <div class="toolbar" id="toolbar"><div class="tb-icon" id="tb-icon"></div>
      <div class="tb-text"><b id="tb-name"></b><small id="tb-sub"></small></div><button class="xbtn" id="tb-x" style="position:relative;top:0;right:0;width:1.6em;height:1.6em"></button></div>
    <div class="guide" id="guide"><div class="face">${img('npc_may')}</div><div class="bub"><span class="who">Bé Mây</span><span id="g-txt"></span>
      <div class="acts"><button class="skip" id="g-skip">Bỏ qua hướng dẫn</button><button class="btn sm green next" id="g-next">Tiếp</button></div></div></div>
    <div class="ring" id="ring"></div>
    <div class="hand" id="hand">${icon('hand')}</div>
    <div class="modal" id="modal"><div id="card"></div></div>
    <div class="toasts" id="toasts"></div>
    <div class="tip" id="tip"></div>
    <div class="fly-layer" id="fly"></div>`;

  const click = (id: string, fn: () => void) => { $(id).onclick = () => { sfx.click(); fn(); }; };
  click('#b-seeds', () => openSeeds());
  click('#b-shop', () => openShop('seeds'));
  click('#nets', () => openShop('tools'));
  click('#b-kho', () => openKho('crops'));
  click('#b-set', openSettings);
  click('#b-friends', () => toast('Bạn bè sẽ có ở bản tới: thăm vườn, giúp bắt sâu, tặng quà!', 'info'));
  click('#b-orders', openOrders);
  click('#b-mail', openMail);
  click('#b-ach', openAch);
  click('#b-guide', () => { if (S.tut >= TUT.length) { setTut(0); } showGuide(true); });
  click('#nav-top', () => bridge.scene.floorNav(1));
  click('#nav-bottom', () => bridge.scene.floorNav(-1));
  game.events.on('floor', (st: number, top: number) => {
    $('#nav-top').classList.toggle('dim', st >= top);
    $('#nav-bottom').classList.toggle('dim', st <= 0);
  });
  $('#nav-bottom').classList.add('dim');
  click('#tb-x', () => setTool(null));
  $('#g-next').onclick = () => { sfx.click(); nextTut(true); };
  $('#g-skip').onclick = () => { sfx.click(); setTut(99); showGuide(false); toast('Đã tắt hướng dẫn. Bấm Bé Mây để xem lại.', 'info'); };
  $('#modal').addEventListener('pointerdown', (e) => { if (e.target === $('#modal') && !modalLocked) closeModal(); });

  bridge.ui = {
    openSeeds, potTip, hideTip, unlockDialog, toast, anchor, setTool, bump, hintDone: () => {},
    openShop, openKho: (t) => openKho(t ?? 'crops'), openOrders, openDecorSlot,
    openGuide: () => { if (S.tut >= TUT.length) setTut(0); showGuide(true); },
  };
  Object.assign(bridge.ui, { openBuilding, openHelper, openPotUpgrade });

  on('change', renderHud);
  on('levelup', levelUp);
  on('full', storageFull);
  on('tut', (ev: string) => onTutEvent(ev));

  dailyLogin();
  tickOrders();
  renderHud();
  setInterval(() => { tickOrders(); renderHud(); refreshOpen(); }, 1000);
  setInterval(placeGuide, 250);

  const away = Date.now() - S.lastSeen;
  const r = ripeCount();
  if (away > 60_000 && r > 0) setTimeout(() => toast(`Chào mừng trở lại! ${r} cây đã chín`, 'ok'), 700);
  setTimeout(() => showGuide(S.tut < TUT.length), 900);
}

// ================= HUD =================
let lastCoins = -1, lastGems = -1;
function renderHud() {
  $('#lv').textContent = String(S.level);
  const need = xpToNext(S.level);
  $('#xpfill').style.width = `${Math.min(100, (S.xp / need) * 100)}%`;
  $('#xptext').textContent = `${S.xp}/${need}`;
  $('#coins b').textContent = fmt(S.coins);
  $('#gems b').textContent = fmt(S.gems);
  $('#nets b').textContent = fmt(S.nets);
  renderEventCol();
  $('#nets').classList.toggle('warn', S.nets <= 0);
  if (lastCoins >= 0 && S.coins < lastCoins) flash('#coins', 'down');
  if (lastGems >= 0 && S.gems < lastGems) flash('#gems', 'down');
  lastCoins = S.coins; lastGems = S.gems;
  const full = invCount() >= cap();
  $('#bd-kho').textContent = full ? '!' : '';
  $('#bd-mail').textContent = S.mail.length ? String(S.mail.length) : '';
  const ac = achClaimable();
  $('#bd-ach').textContent = ac ? String(ac) : '';
  const ready = S.orders.filter(o => o.order && canDeliver(o.order)).length;
  $('#bd-orders').textContent = ready ? String(ready) : '';
  $('#b-orders .ic').classList.toggle('wiggle', ready > 0);
  const waiting = S.orders.filter(o => !o.order).map(o => (o.readyAt - Date.now()) / 1000).filter(x => x > 0);
  $('#t-orders').textContent = S.orders.every(o => !o.order) && waiting.length ? clock(Math.min(...waiting)) : '';
}
function flash(sel: string, cls: string) { const el = $(sel); el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls); }
function bump(name: 'kho' | 'coins' | 'xp' | 'gems') { flash(name === 'kho' ? '#b-kho' : name === 'xp' ? '#lvl' : `#${name}`, 'bump'); }

function anchor(name: 'kho' | 'coins' | 'xp' | 'gems') {
  const sel = name === 'kho' ? '#b-kho .ic' : name === 'xp' ? '.lv-badge' : `#${name} img`;
  const r = $(sel).getBoundingClientRect();
  return domToGame(r.left + r.width / 2, r.top + r.height / 2);
}
function domToGame(x: number, y: number) {
  const c = game.canvas.getBoundingClientRect();
  return { x: (x - c.left) / c.width * W, y: (y - c.top) / c.height * game.scale.height };
}
function gameToDom(x: number, y: number) {
  const c = game.canvas.getBoundingClientRect();
  const s = $('#stage').getBoundingClientRect();
  return { x: c.left - s.left + x / W * c.width, y: c.top - s.top + y / game.scale.height * c.height };
}

// ================= công cụ gieo =================
function setTool(crop: string | null) {
  bridge.tool = crop;
  const tb = $('#toolbar');
  if (!crop) { tb.classList.remove('show'); return; }
  const c = CROP[crop];
  $('#tb-icon').innerHTML = itemSVG(crop);
  $('#tb-name').textContent = `Đang gieo: ${c.name}`;
  $('#tb-sub').textContent = `${c.seed} xu/chậu · vuốt qua chậu trống`;
  tb.classList.add('show');
}

// ================= khung bảng =================
let modalLocked = false;
let openKind = '';
function panel(title: string, body: string, opts: { sm?: boolean; ribbon?: string; extra?: string } = {}) {
  return `<div class="panel ${opts.sm ? 'sm' : ''}"><div class="ribbon ${opts.ribbon ?? ''} out">${title}</div><button class="xbtn" data-close></button>${body}${opts.extra ?? ''}</div>`;
}
function openModal(html: string, kind: string) {
  hideTip();
  openKind = kind;
  $('#card').innerHTML = html;
  $('#card').querySelectorAll<HTMLElement>('[data-close]').forEach(b => b.onclick = () => { sfx.click(); closeModal(); });
  $('#modal').classList.add('open');
  emitOpen(kind);
}
function closeModal() { $('#modal').classList.remove('open'); openKind = ''; modalLocked = false; placeGuide(); }
function refreshOpen() {
  if (openKind === 'orders') renderOrdersTimers();
}

// ================= cửa hàng hạt giống =================
let seedTarget: { fi: number; pi: number } | undefined;
function openSeeds(target?: { fi: number; pi: number }) {
  seedTarget = target;
  // cây đã mở (mới nhất lên đầu) + vài cây sắp mở; toàn bộ 200 cây xem ở Sổ tay cây trồng
  const open = CROPS.filter(c => c.unlock <= S.level).sort((a, b) => b.unlock - a.unlock || b.grow - a.grow);
  const next = CROPS.filter(c => c.unlock > S.level).slice(0, 4);
  const body = `<div class="inner dark"><div class="grid seed-grid">${[...open, ...next].map(c => {
    const locked = c.unlock > S.level;
    const poor = !locked && S.coins < c.seed;
    return `<button class="slot ${locked ? 'lock' : ''} ${bridge.tool === c.id ? 'sel' : ''}" data-id="${c.id}">
      <span class="seed-meta out">⏱ ${fmtShort(c.grow)} · ★${c.xp}</span>${itemSVG(c.id)}
      <span class="price" style="${poor ? 'color:#c42a2a' : ''}">${COIN()}${c.seed}</span>
      ${locked ? `<div class="lk">${icon('lock')}<span class="out">Cấp ${c.unlock}</span></div>` : ''}</button>`;
  }).join('')}</div></div>
  <p class="txt" style="color:#fff3c8">${target ? 'Chọn hạt để gieo vào chậu này' : 'Chọn hạt rồi chạm hoặc vuốt qua các chậu trống'}</p>`;
  const potHead = target ? potHeader(target.fi, target.pi) : '';
  openModal(panel('Cửa hàng hạt giống', potHead + body, { extra: target ? '' : shopTabs('seeds') }), 'seeds');
  bindShopTabs();
  const up = document.getElementById('pot-up');
  if (up && target) up.onclick = () => { sfx.click(); openPotUpgrade(target.fi, target.pi, 'tier'); };
  $('#card').querySelectorAll<HTMLButtonElement>('.slot[data-id]').forEach(b => {
    b.onclick = () => {
      const c = CROP[b.dataset.id!];
      if (c.unlock > S.level) { sfx.deny(); toast(`Đạt cấp ${c.unlock} để mở ${c.name}`, 'info'); return; }
      if (S.coins < c.seed) { sfx.deny(); toast('Không đủ xu, hãy bán nông sản hoặc giao đơn hàng', 'warn'); return; }
      sfx.click(); setTool(c.id); closeModal();
      if (seedTarget) { bridge.scene.plantAt(seedTarget.fi, seedTarget.pi); seedTarget = undefined; }
    };
  });
}

// ================= kho =================
let khoTab: 'crops' | 'mats' | 'bugs' = 'crops';
let selId = ''; let selN = 1;
function openKho(tab: 'crops' | 'mats' | 'bugs' = khoTab) {
  khoTab = tab;
  const n = invCount(), c = cap();
  const capBar = `<div class="cap"><div class="capbar ${n >= c ? 'full' : ''}"><i style="width:${Math.min(100, n / c * 100)}%"></i><span>Sức chứa ${n}/${c}</span></div>
    <button class="btn sm green" id="k-up">Nâng cấp</button></div>`;
  let body = '';
  if (khoTab === 'crops') {
    const ids = [...CROPS.map(x => x.id), ...GOODS.map(g => g.id)].filter(id => (S.inv[id] ?? 0) > 0);
    if (!ids.includes(selId)) { selId = ids[0] ?? ''; selN = 1; }
    selN = Math.max(1, Math.min(selN, S.inv[selId] ?? 1));
    const grid = ids.length
      ? `<div class="grid">${ids.map(id => `<button class="slot ${id === selId ? 'sel' : ''}" data-id="${id}">${itemSVG(id)}<span class="n out">x${S.inv[id]}</span></button>`).join('')}</div>`
      : `<div class="empty" style="color:#f2d2a0">${icon('crate')}Kho trống. Thu hoạch cây chín để có nông sản nhé!</div>`;
    const det = selId ? `<div class="detail">
        <div class="big">${itemSVG(selId)}</div><h3>${itemName(selId)}</h3>
        <span class="lab">Số lượng</span>
        <div class="stepper"><button id="s-m">−</button><b id="s-n">${selN}</b><button id="s-p">+</button><button id="s-max" style="width:auto;padding:0 .4em;font-size:.7em">Tối đa</button></div>
        <span class="lab">Giá bán</span>
        <div class="pricebox">${COIN()}<span id="s-price">${fmt(selN * itemSell(selId))}</span></div>
        <button class="btn green" id="s-sell" style="margin-top:.3em">Bán cho Bác Gấu</button></div>`
      : `<div class="detail"><p class="txt">Chọn một món trong kho để bán.</p></div>`;
    body = `${capBar}<div class="cols"><div class="inner dark" style="flex:1">${grid}</div><div class="inner" style="flex:none">${det}</div></div>`;
  } else if (khoTab === 'bugs') {
    const total = BUGS.reduce((a, b) => a + (S.bugs[b.id] ?? 0), 0);
    body = `<div class="inner"><p class="txt">Bộ sưu tập côn trùng · đã bắt <b>${total}</b> con · còn <b>${S.nets}</b> vợt</p>
      <div class="grid bugs">${BUGS.map(b => { const n = S.bugs[b.id] ?? 0; const crop = Object.entries(CROP_BUG).find(([, v]) => v === b.id)?.[0];
        return `<div class="slot ${n ? '' : 'unknown'}">${img('bug_' + b.id)}<span class="n out">${n ? 'x' + n : '?'}</span>
          <small class="bname">${n ? b.name : '???'}</small>${crop ? `<span class="bcrop">${itemSVG(crop)}</span>` : ''}</div>`; }).join('')}</div>
      <p class="txt">Mỗi loại cây có một loài côn trùng riêng. Côn trùng làm cây lớn chậm lại, hãy bắt chúng bằng vợt để nhận xu, kinh nghiệm và vật phẩm mở tầng.</p></div>`;
  } else {
    const cost = storageUpgradeCost(S.capLv);
    body = `${capBar}<div class="inner"><p class="txt">Gom đủ vật liệu để nâng sức chứa kho lên <b>${cap() + 25}</b>. Vật liệu rơi ngẫu nhiên khi thu hoạch và giao đơn hàng.</p>
      <div class="matreq">${MAT_LIST.map(m => { const have = S.mats[m.id] ?? 0; return `<div><div class="slot">${matSVG(m.id)}</div>
        <small class="${have >= cost.mats ? 'ok' : 'no'}">${have}/${cost.mats}</small><small>${m.name}</small></div>`; }).join('')}</div>
      <div class="cols" style="gap:.4em"><button class="btn green wide" id="u-mat" ${MAT_LIST.every(m => (S.mats[m.id] ?? 0) >= cost.mats) ? '' : 'disabled'}>Nâng cấp bằng vật liệu</button>
      <button class="btn purple wide" id="u-gem">Nâng cấp ngay · ${cost.gems} ${GEM()}</button></div>
      <h4 class="sec">Vật phẩm mở tầng mây</h4>
      <div class="matreq">${UNLOCK_MATS.map(m => `<div><div class="slot">${matSVG(m.id)}<span class="n out">x${S.mats[m.id] ?? 0}</span></div><small>${m.name}</small></div>`).join('')}
        <div><div class="slot">${img('ic_net')}<span class="n out">x${S.nets}</span></div><small>Vợt</small></div></div>
      <p class="txt">Bắt côn trùng để nhặt Lông mây, Giọt sương, Mảnh cầu vồng, Sao ước.</p></div>`;
  }
  const tabs = `<div class="tabs"><button class="tab ${khoTab === 'crops' ? 'on' : ''}" id="t-crops">${icon('crate')}</button>
    <button class="tab ${khoTab === 'mats' ? 'on' : ''}" id="t-mats">${matSVG('plank')}</button>
    <button class="tab ${khoTab === 'bugs' ? 'on' : ''}" id="t-bugs">${img('ic_jar')}</button></div>`;
  openModal(panel('Kho nông sản', body, { extra: tabs + `<div class="npc-peek">${img('npc_gau')}</div>` }), 'kho');
  $('#t-crops').onclick = () => { sfx.click(); openKho('crops'); };
  $('#t-mats').onclick = () => { sfx.click(); openKho('mats'); };
  $('#t-bugs').onclick = () => { sfx.click(); openKho('bugs'); };
  const ku = document.getElementById('k-up'); if (ku) ku.onclick = () => { sfx.click(); openKho('mats'); };
  $('#card').querySelectorAll<HTMLButtonElement>('.slot[data-id]').forEach(b => b.onclick = () => { sfx.click(); selId = b.dataset.id!; selN = 1; openKho('crops'); });
  if (khoTab === 'crops' && selId) {
    const upd = () => { $('#s-n').textContent = String(selN); $('#s-price').textContent = fmt(selN * itemSell(selId)); };
    $('#s-m').onclick = () => { sfx.click(); selN = Math.max(1, selN - 1); upd(); };
    $('#s-p').onclick = () => { sfx.click(); selN = Math.min(S.inv[selId], selN + 1); upd(); };
    $('#s-max').onclick = () => { sfx.click(); selN = S.inv[selId]; upd(); };
    $('#s-sell').onclick = () => { sfx.click(); confirmSell(selId, selN); };
  }
  const um = document.getElementById('u-mat'), ug = document.getElementById('u-gem');
  if (um) um.onclick = () => { const r = upgradeStorage(false); if (r.ok) { sfx.unlock(); toast(`Kho đã nâng cấp! Sức chứa ${cap()}`, 'ok'); openKho('mats'); } };
  if (ug) ug.onclick = () => { const r = upgradeStorage(true); if (r.ok) { sfx.unlock(); toast(`Kho đã nâng cấp! Sức chứa ${cap()}`, 'ok'); openKho('mats'); } else { sfx.deny(); toast('Không đủ kim cương', 'warn'); } };
}

function npcDialog(face: string, title: string, inner: string) {
  return `<div class="npcdlg"><div class="face">${face}</div><button class="xbtn" data-close></button><h3 class="out">${title}</h3><div class="box">${inner}</div></div>`;
}
function confirmSell(id: string, n: number) {
  const gain = n * itemSell(id);
  openModal(npcDialog(GAU(), 'Bác Gấu thu mua', `<p>Bán rồi đừng tiếc nha cháu!</p>
    <div class="slot" style="width:3.6em">${itemSVG(id)}<span class="n out">x${n}</span></div>
    <div class="pricebox">${COIN()}${fmt(gain)}</div><button class="btn" id="c-ok">Đồng ý</button>`), 'confirm');
  $('#c-ok').onclick = () => {
    const btn = $('#c-ok');
    const g = sell(id, n);
    if (g) { coinBurst(btn, Math.min(10, 3 + Math.floor(n / 2))); sfx.coin(); toast(`+${fmt(g)} xu`, 'ok'); }
    setTimeout(() => openKho('crops'), 350);
  };
}
function storageFull() {
  sfx.deny();
  openModal(npcDialog(GAU(), 'Kho đầy rồi!', `<p>Kho chứa không nổi nữa. Cháu bán bớt nông sản, giao đơn hàng hoặc nâng cấp kho nhé. Vật liệu nâng cấp rơi khi thu hoạch và giao đơn.</p>
    <div style="display:flex;gap:.4em"><button class="btn" id="f-sell">Mở kho</button><button class="btn green" id="f-up">Nâng cấp</button></div>`), 'full');
  $('#f-sell').onclick = () => { sfx.click(); openKho('crops'); };
  $('#f-up').onclick = () => { sfx.click(); openKho('mats'); };
}

function coinBurst(fromEl: HTMLElement, n: number, svgHTML = COIN(), to = '#coins img') {
  const layer = $('#fly');
  const st = $('#stage').getBoundingClientRect();
  const a = fromEl.getBoundingClientRect();
  const b = $(to).getBoundingClientRect();
  const sx = a.left + a.width / 2 - st.left, sy = a.top + a.height / 2 - st.top;
  const tx = b.left + b.width / 2 - st.left, ty = b.top + b.height / 2 - st.top;
  for (let i = 0; i < n; i++) {
    const el = document.createElement('div');
    el.className = 'fly-coin'; el.innerHTML = svgHTML;
    layer.appendChild(el);
    const mx = (sx + tx) / 2 + (Math.random() - 0.5) * 200, my = Math.min(sy, ty) - 40 - Math.random() * 120;
    const anim = el.animate([
      { transform: `translate(${sx}px, ${sy}px) scale(.3)`, opacity: 0 },
      { transform: `translate(${sx + (Math.random() - .5) * 80}px, ${sy - 40}px) scale(1.1)`, opacity: 1, offset: 0.2 },
      { transform: `translate(${mx}px, ${my}px) scale(1)`, opacity: 1, offset: 0.55 },
      { transform: `translate(${tx}px, ${ty}px) scale(.6)`, opacity: 1 },
    ], { duration: 800 + i * 45, delay: i * 40, easing: 'cubic-bezier(.5,0,.75,.4)', fill: 'forwards' });
    anim.onfinish = () => { el.remove(); flash(to.split(' ')[0], 'bump'); };
  }
}

// ================= giao hàng =================
function openOrders() {
  tickOrders();
  const cards = S.orders.map((o, i) => {
    if (!o.order) return `<div class="ocard wait">${icon('truck')}<span style="font-size:.7em;font-weight:700">Đơn mới sau</span><b data-wait="${i}">${clock((o.readyAt - Date.now()) / 1000)}</b></div>`;
    const ok = canDeliver(o.order);
    return `<div class="ocard">
      <div class="need">${o.order.items.map(it => { const have = S.inv[it.crop] ?? 0; return `<div class="slot">${itemSVG(it.crop)}<span class="n out ${have >= it.n ? 'ok' : 'no'}">${Math.min(have, it.n)}/${it.n}</span></div>`; }).join('')}</div>
      ${rewardHTML(o.order.reward).replace('class="rws"', 'class="rw"')}
      <button class="btn ${ok ? 'green' : 'grey'}" data-deliver="${i}">Giao hàng</button>
      <button class="sk" data-skip="${i}">Đổi đơn khác</button></div>`;
  }).join('');
  const body = `<div class="inner"><div class="speech"><div class="face">${GAU()}</div><div class="bub">Bác cần mấy món này gấp! Giao đủ thì bác trả <b>xu, kinh nghiệm</b> và đôi khi cả <b>vật liệu</b> nữa.</div></div>
    <div class="orders">${cards}</div>
    </div>`;
  openModal(panel('Giao hàng', body), 'orders');
  $('#card').querySelectorAll<HTMLButtonElement>('[data-deliver]').forEach(b => b.onclick = () => {
    const i = +b.dataset.deliver!;
    const rw = S.orders[i].order?.reward;
    const r = deliver(i);
    if (r.ok) {
      sfx.coin(); sfx.level();
      coinBurst(b, 8);
      if (rw?.xp) setTimeout(() => toast(`+${rw.coins} xu · +${rw.xp} kinh nghiệm`, 'ok'), 200);
      setTimeout(openOrders, 500);
    } else { sfx.deny(); toast('Chưa đủ nông sản, hãy trồng thêm nhé!', 'warn'); }
  });
  $('#card').querySelectorAll<HTMLButtonElement>('[data-skip]').forEach(b => b.onclick = () => { sfx.click(); skipOrder(+b.dataset.skip!); openOrders(); });
}
function renderOrdersTimers() {
  let needRefresh = false;
  $('#card').querySelectorAll<HTMLElement>('[data-wait]').forEach(el => {
    const s = S.orders[+el.dataset.wait!];
    if (s.order) needRefresh = true;
    else el.textContent = clock((s.readyAt - Date.now()) / 1000);
  });
  if (needRefresh) openOrders();
}

// ================= hộp thư =================
function openMail() {
  const rows = S.mail.length ? S.mail.map(m => `<div class="row">
      <div class="face ${m.from === 'sys' ? 'ic' : ''}">${m.from === 'may' ? MAY() : m.from === 'gau' ? GAU() : icon('gift')}</div>
      <div class="tx"><b>${esc(m.title)}</b><small>${esc(m.body)}</small>${rewardHTML(m.reward)}</div>
      <button class="btn green sm" data-mail="${m.id}">Nhận</button></div>`).join('')
    : `<div class="empty">${icon('mail')}Hộp thư trống. Quà đăng nhập mỗi ngày sẽ gửi về đây!</div>`;
  const body = `<div class="inner"><div class="list">${rows}</div></div>${S.mail.length > 1 ? `<button class="btn green wide" id="m-all">Nhận tất cả</button>` : ''}`;
  openModal(panel('Hộp thư', body, { sm: false }), 'mail');
  $('#card').querySelectorAll<HTMLButtonElement>('[data-mail]').forEach(b => b.onclick = () => {
    const r = claimMail(+b.dataset.mail!);
    if (r) { sfx.coin(); if (r.coins) coinBurst(b, 6); if (r.gems) coinBurst(b, 3, GEM(), '#gems img'); }
    setTimeout(openMail, 300);
  });
  const all = document.getElementById('m-all');
  if (all) all.onclick = () => {
    let c = 0; [...S.mail].forEach(m => { claimMail(m.id); c++; });
    sfx.coin(); coinBurst(all, 10); toast(`Đã nhận ${c} thư`, 'ok'); setTimeout(openMail, 300);
  };
}

// ================= thành tích =================
function openAch() {
  const rows = ACHS.map(a => {
    const st = achState(a.id);
    const pct = st.done ? 100 : Math.min(100, st.val / st.target * 100);
    const stars = a.tiers.map((_, i) => `<span class="${i < st.tier ? '' : 'off'}">${STAR()}</span>`).join('');
    return `<div class="row"><div class="face ic">${icon('trophy')}</div>
      <div class="tx"><div style="display:flex;align-items:center;gap:.3em"><b>${a.name}</b><span class="stars">${stars}</span></div>
        <small>${a.desc}${st.done ? ' · đã hoàn thành' : ''}</small>
        <div class="pbar"><i style="width:${pct}%"></i><span>${st.done ? 'Xong' : `${fmt(Math.min(st.val, st.target))}/${fmt(st.target)}`}</span></div></div>
      ${st.done ? '' : `<div style="display:flex;flex-direction:column;align-items:center;gap:.15em">${rewardHTML(a.reward[st.tier])}
        <button class="btn sm ${st.claimable ? 'green' : 'grey'}" data-ach="${a.id}">Nhận</button></div>`}</div>`;
  }).join('');
  const total = ACHS.reduce((x, a) => x + a.tiers.length, 0);
  const got = ACHS.reduce((x, a) => x + (S.ach[a.id] ?? 0), 0);
  const body = `<div class="inner"><div class="pbar" style="height:1.2em;margin-bottom:.5em"><i style="width:${got / total * 100}%"></i><span>Tổng tiến độ ${got}/${total}</span></div><div class="list">${rows}</div></div>`;
  openModal(panel('Thành tích', body), 'ach');
  $('#card').querySelectorAll<HTMLButtonElement>('[data-ach]').forEach(b => b.onclick = () => {
    const r = claimAch(b.dataset.ach!);
    if (r) { sfx.level(); coinBurst(b, 6); toast('Nhận thưởng thành tích!', 'ok'); setTimeout(openAch, 350); }
    else { sfx.deny(); toast('Chưa đạt mốc này', 'info'); }
  });
}

// ================= cài đặt =================
function openSettings() {
  const body = `<div class="inner">
    <label class="row-toggle"><span>Âm thanh</span><input type="checkbox" id="snd" ${S.sound ? 'checked' : ''}/><i></i></label>
    <div class="about"><b>${GAME_NAME}</b><small>Phiên bản ${VERSION}</small><small>Tiến độ được lưu tự động trên thiết bị này.</small></div>
    <button class="btn red wide" id="reset">Chơi lại từ đầu</button></div>`;
  openModal(panel('Cài đặt', body, { sm: true }), 'settings');
  ($('#snd') as HTMLInputElement).onchange = (e) => { S.sound = (e.target as HTMLInputElement).checked; save(); if (S.sound) sfx.click(); };
  $('#reset').onclick = () => {
    openModal(panel('Chơi lại từ đầu?', `<div class="inner"><p class="txt">Toàn bộ cây, nông sản, xu và cấp độ sẽ bị xóa. Không thể hoàn tác.</p>
      <div class="cols" style="gap:.4em"><button class="btn wide" id="no">Thôi</button><button class="btn red wide" id="yes">Xóa và chơi lại</button></div></div>`, { sm: true }), 'confirm');
    $('#no').onclick = openSettings;
    $('#yes').onclick = () => { resetGame(); location.reload(); };
  };
}

// ================= mở tầng =================
function unlockDialog(fi: number) {
  const d = FLOORS[fi];
  const r = canUnlockFloor(fi);
  const prevOk = fi === 0 || S.floors[fi - 1].open;
  const body = `<div class="inner"><p class="txt">Thêm 6 chậu mới trên một tầng mây cao hơn.</p>
    <ul class="req">${!prevOk ? `<li class="no">Mở Tầng ${fi} trước</li>` : ''}
      <li class="${S.level >= d.level ? 'ok' : 'no'}">${STAR()} Đạt cấp ${d.level} <small>(hiện tại: ${S.level})</small></li>
      <li class="${S.coins >= d.cost ? 'ok' : 'no'}">${COIN()} ${fmt(d.cost)} xu <small>(đang có: ${fmt(S.coins)})</small></li>
      ${Object.entries(d.mats).map(([k, v]) => { const have = S.mats[k] ?? 0; return `<li class="${have >= v ? 'ok' : 'no'}">${matSVG(k)} ${v} ${matName(k)} <small>(đang có: ${have})</small></li>`; }).join('')}</ul>
    <p class="txt" style="font-size:.62em">Ván gỗ, sơn, đinh rơi khi thu hoạch & giao hàng. Lông mây, giọt sương, mảnh cầu vồng, sao ước có được khi bắt côn trùng.</p>
    <button class="btn green wide" id="do-unlock" ${r.ok ? '' : 'disabled'}>${r.ok ? `Mở khóa · ${fmt(d.cost)} xu` : 'Chưa đủ điều kiện'}</button></div>`;
  openModal(panel(`Mở Tầng ${fi + 1}`, body, { sm: true }), 'unlock');
  $('#do-unlock').onclick = () => {
    const res = unlockFloor(fi);
    if (res.ok) { closeModal(); sfx.unlock(); bridge.scene.playUnlock(fi); toast(`Đã mở Tầng ${fi + 1}!`, 'ok'); }
  };
}

// ================= lên cấp =================
const levelQueue: any[] = [];
function levelUp(p: any) { levelQueue.push(p); if (levelQueue.length === 1) setTimeout(showLevel, 500); }
function showLevel() {
  const p = levelQueue[0];
  if (!p) return;
  if (game.input.activePointer.isDown || openKind) { setTimeout(showLevel, 300); return; }
  sfx.level(); bridge.scene.confetti();
  const body = `<div class="inner lvup"><div class="lvup-star">${STAR()}<span>${p.level}</span></div>
    <div class="rewards"><div>${COIN()}<b>+${p.reward.coins}</b></div><div>${GEM()}<b>+${p.reward.gems}</b></div></div>
    ${p.crops.length ? `<p class="txt">Hạt giống mới:</p><div class="newcrops">${p.crops.map((c: any) => `<div class="slot">${itemSVG(c.id)}</div>`).join('')}</div>` : ''}
    ${p.floors.length ? `<p class="txt">Bạn đã có thể mở <b>Tầng ${p.floors[0].i + 1}</b>!</p>` : ''}
    <button class="btn green wide" id="lv-ok">Tuyệt vời!</button></div>`;
  openModal(panel(`Lên cấp ${p.level}!`, body, { sm: true, ribbon: 'green' }), 'level');
  $('#lv-ok').onclick = () => {
    closeModal(); levelQueue.shift();
    if (levelQueue.length) setTimeout(showLevel, 300);
    else if (p.floors.length) bridge.scene.scrollToFloor(p.floors[0].i);
  };
}

// ================= toast / chú thích chậu =================
function toast(msg: string, kind: 'ok' | 'warn' | 'info' = 'info') {
  const box = $('#toasts');
  const el = document.createElement('div');
  el.className = `toast ${kind}`; el.textContent = msg;
  box.appendChild(el);
  while (box.children.length > 3) box.firstElementChild?.remove();
  setTimeout(() => { el.classList.add('out'); setTimeout(() => el.remove(), 300); }, 2400);
}
let tipTimer: number | undefined;
let tipPot: { fi: number; pi: number } | null = null;
function potTip(fi: number, pi: number, sx: number, sy: number) {
  tipPot = { fi, pi };
  const pos = gameToDom(sx, sy);
  const tip = $('#tip');
  tip.style.left = `${pos.x}px`; tip.style.top = `${pos.y}px`;
  renderTip(); tip.classList.add('show');
  clearInterval(tipTimer); tipTimer = window.setInterval(renderTip, 250);
}
function renderTip() {
  if (!tipPot) return;
  const p = S.floors[tipPot.fi].pots[tipPot.pi];
  if (!p.c || progress(p) >= 1) { hideTip(); return; }
  const rem = remaining(p), cost = speedUpCost(rem);
  const tip = $('#tip');
  const key = `${tipPot.fi}:${tipPot.pi}:${p.c}`;
  // dựng khung một lần; các lần sau chỉ cập nhật số (để nút không bị thay giữa lúc bấm)
  if (tip.dataset.key !== key) {
    tip.dataset.key = key;
    tip.innerHTML = `<div class="tip-head">${itemSVG(p.c)}<div><b>${CROP[p.c].name}</b><small id="tip-rem"></small></div></div>
      <div class="bar"><i id="tip-bar"></i></div>
      <div class="cols" style="gap:.3em"><button class="btn sm purple" id="speed">Chín ngay · <span id="tip-cost"></span> ${GEM()}</button><button class="btn sm" id="tip-up">Đổi chậu</button></div>`;
    const { fi, pi } = tipPot;
    $('#tip-up').onclick = (e) => { e.stopPropagation(); hideTip(); sfx.click(); openPotUpgrade(fi, pi); };
    $('#speed').onclick = (e) => {
      e.stopPropagation();
      const r = speedUp(fi, pi);
      if (r.ok) { sfx.unlock(); hideTip(); } else { sfx.deny(); toast('Không đủ kim cương, lên cấp để nhận thêm', 'warn'); }
    };
  }
  $('#tip-rem').textContent = `Chín sau ${fmtTime(rem)}`;
  $('#tip-bar').style.width = `${(progress(p) * 100).toFixed(1)}%`;
  $('#tip-cost').textContent = String(cost);
}
function hideTip() { tipPot = null; clearInterval(tipTimer); const t = $('#tip'); if (t) { t.classList.remove('show'); t.dataset.key = ''; } }

// ================= HƯỚNG DẪN TÂN THỦ (Bé Mây) =================
interface Step { text: string; target?: string | 'pot' | 'pots'; until?: string; next?: boolean; onEnter?: () => void }
const TUT: Step[] = [
  { text: 'Chào bạn! Mình là <b>Bé Mây</b>. Cùng mình biến những tầng mây này thành khu vườn đẹp nhất nhé!', next: true },
  { text: 'Chạm vào một <b>chậu trống</b> rồi chọn <b>Lúa mì</b> để gieo hạt.', target: 'pot', until: 'plant' },
  { text: 'Giỏi lắm! Giờ <b>vuốt qua các chậu trống</b> còn lại để gieo hết một lượt.', target: 'pots', until: 'plant3', next: true },
  { text: 'Lúa mì chín sau 15 giây. Khi cây phát sáng, <b>chạm hoặc vuốt</b> qua để thu hoạch!', target: 'pots', until: 'harvest' },
  { text: 'Bác Gấu đang cần lúa mì! Mở <b>Giao hàng</b> rồi bấm <b>Giao hàng</b> khi đủ hàng.', target: '#b-orders', until: 'order' },
  { text: 'Xuất sắc! Mở <b>Kho</b> để xem nông sản và bán bớt cho Bác Gấu.', target: '#b-kho', until: 'sell' },
  { text: 'Hộp thư có <b>quà chào mừng</b> đấy, mở ra nhận đi!', target: '#b-mail', until: 'mail' },
  { text: 'Mỗi tầng mây cần <b>vật phẩm riêng</b> để mở: Tầng 2 cần ván gỗ và <b>lông mây</b>. Côn trùng bám vào cây, hãy <b>chạm để bắt bằng vợt</b> và nhặt vật phẩm!', target: '#nets', next: true },
  { text: '<b>Lăn chuột</b> hoặc <b>vuốt</b> để đi từng tầng một: mặt đất có <b>Cửa hàng, Kho, Nhà trang trí</b>; phía trên là các tầng mây trên cây đậu thần!', target: '#nav-top', next: true },
  { text: 'Bạn đã sẵn sàng rồi! Nhớ ghé <b>Thành tích</b> để nhận thưởng. Mình gửi quà hoàn thành vào Hộp thư rồi đó!', target: '#b-ach', next: true,
    onEnter: () => { sendMail(({ from: 'may', title: 'Quà hoàn thành hướng dẫn', body: 'Bạn học nhanh lắm! Đây là quà của Bé Mây.', reward: { coins: 150, gems: 5, mats: { plank: 1, paint: 1, nail: 1 } } })); } },
];
let plantedSinceStep = 0;
function showGuide(on: boolean) {
  const g = $('#guide');
  if (!on || S.tut >= TUT.length) { g.classList.remove('show'); $('#hand').classList.remove('show'); $('#ring').classList.remove('show'); return; }
  const st = TUT[S.tut];
  if ((st.target === 'pot' || st.target === 'pots') && bridge.scene?.stop() === 0) bridge.scene.scrollToFloor(0);
  $('#g-txt').innerHTML = st.text;
  $('#g-next').style.display = st.next ? '' : 'none';
  $('#g-skip').style.display = S.tut === 0 ? '' : 'none';
  g.classList.add('show');
  placeGuide();
}
function nextTut(fromButton = false) {
  if (S.tut >= TUT.length) return;
  const st = TUT[S.tut];
  if (fromButton && st.until === 'plant3' && plantedSinceStep < 1) return;
  setTut(S.tut + 1);
  plantedSinceStep = 0;
  if (S.tut >= TUT.length) { showGuide(false); return; }
  TUT[S.tut].onEnter?.();
  // bỏ qua bước giao hàng nếu không còn đơn lúa mì (người chơi đã làm trước)
  showGuide(true);
}
function onTutEvent(ev: string) {
  if (S.tut >= TUT.length) return;
  const st = TUT[S.tut];
  if (ev === 'plant') plantedSinceStep++;
  if (st.until === ev) { sfx.pop(); setTimeout(() => nextTut(), 350); return; }
  if (st.until === 'plant3' && ev === 'plant' && S.floors[0].pots.every(p => p.c)) setTimeout(() => nextTut(), 350);
}
function emitOpen(kind: string) {
  // mở đúng bảng thì ẩn tay chỉ để không che nội dung
  if (S.tut < TUT.length) placeGuide();
  void kind;
}
function placeGuide() {
  const hand = $('#hand'), ring = $('#ring');
  if (S.tut >= TUT.length || !$('#guide').classList.contains('show') || openKind) { hand.classList.remove('show'); ring.classList.remove('show'); return; }
  const st = TUT[S.tut];
  if (!st.target) { hand.classList.remove('show'); ring.classList.remove('show'); return; }
  const stage = $('#stage').getBoundingClientRect();
  let x = 0, y = 0;
  if (st.target === 'pot' || st.target === 'pots') {
    const pots = S.floors[0].pots;
    let pi = 0;
    if (st.until === 'harvest') pi = Math.max(0, pots.findIndex(p => p.c && progress(p) >= 1));
    else if (st.target === 'pot') pi = Math.max(0, pots.findIndex(p => !p.c));
    else pi = Math.max(0, pots.findIndex(p => !p.c));
    const g = bridge.scene.potScreen(0, pi);
    const d = gameToDom(g.x, g.y);
    x = d.x; y = d.y;
    hand.classList.toggle('swipe', st.target === 'pots' && st.until !== 'harvest');
  } else {
    const el = $(st.target);
    if (!el) return;
    const r = el.getBoundingClientRect();
    x = r.left + r.width / 2 - stage.left; y = r.top + r.height / 2 - stage.top;
    hand.classList.remove('swipe');
  }
  hand.style.left = `${x}px`; hand.style.top = `${y}px`;
  ring.style.left = `${x}px`; ring.style.top = `${y}px`;
  hand.classList.add('show'); ring.classList.toggle('show', !hand.classList.contains('swipe'));
}

// ================= CHẬU & ĐẤT =================
const pct = (x: number) => `${Math.round(x * 100)}%`;
function fxHTML(f: PotFx) {
  if (!f.speed && !f.xp && !f.gold) return '<span class="fx none">Chậu cơ bản</span>';
  return `<span class="fx">⏱ -${pct(f.speed)}</span><span class="fx">${STAR()}+${pct(f.xp)}</span><span class="fx">${COIN()}+${pct(f.gold)}</span>`;
}
const stars = (g: number) => `<span class="gstars">${'★'.repeat(Math.min(6, g))}${g > 6 ? `<i>+${g - 6}</i>` : ''}</span>`;
// ảnh chậu sự kiện; dòng chưa có hình bậc cao thì thêm hào quang theo bậc
const evImg = (key: string) => img(potTexKey(0, key), `lvl${Math.max(0, evLevel(key) - potArtLevel(key))}`);
const lvTag = (key: string) => `<span class="pl out">${ROMAN[evLevel(key)]}</span>`;
function potHeader(fi: number, pi: number) {
  const p = S.floors[fi].pots[pi];
  const name = p.ev ? evName(p.ev) : POT_TIERS[p.pt ?? 0].name;
  return `<div class="pothead"><div class="slot">${img(potTexKey(p.pt ?? 0, p.ev))}</div>
    <div class="tx"><b>${name} · ${SOILS[p.sl ?? 0].name}</b><div class="fxs">${fxHTML(potFx(p))}</div></div>
    <button class="btn sm green" id="pot-up">Đổi chậu</button></div>`;
}
function costHTML(c: { coins: number; gems: number }) {
  return `${c.coins ? `${COIN()}${fmt(c.coins)}` : ''}${c.gems ? ` ${GEM()}${c.gems}` : ''}`;
}
let potTab: 'tier' | 'event' | 'soil' = 'tier';
function openPotUpgrade(fi: number, pi: number, tab = potTab) {
  potTab = tab;
  const p = S.floors[fi].pots[pi];
  const pt = p.pt ?? 0, sl = p.sl ?? 0;
  let inner = '';
  if (tab === 'tier') {
    const nt = POT_TIERS[pt + 1];
    const row = POT_TIERS.map((t, i) => `<div class="tier ${i === pt ? 'on' : ''} ${i < pt ? 'past' : ''}"><div class="slot wide">${img(`pot_t${i}`)}</div>
      <small>${t.name.replace('Chậu ', '')}</small><small class="eff">${i ? `-${pct(t.speed)} · +${pct(t.gold)}` : 'cơ bản'}</small></div>`).join('');
    inner = `<p class="txt">9 cấp chậu: lớn nhanh hơn, thêm <b>kinh nghiệm</b> và <b>xu</b> mỗi lần thu hoạch.${p.ev ? ' <b>Đang đặt chậu sự kiện</b>, cất đi để dùng lại chậu này.' : ''}</p>
      <div class="tiers t9">${row}</div>
      ${nt ? `<button class="btn green wide" id="pu-pot" ${S.level < nt.level ? 'disabled' : ''}>${S.level < nt.level ? `Cần cấp ${nt.level} để lên ${nt.name}` : `Nâng lên ${nt.name} · ${costHTML(nt)}`}</button>` : '<p class="txt">Chậu đã đạt cấp cao nhất!</p>'}`;
  } else if (tab === 'event') {
    const owned = Object.entries(S.potInv).filter(([, n]) => n > 0);
    const cur = p.ev ? `<div class="evcur">${evImg(p.ev)}<div><b>${evName(p.ev)}</b> ${stars(eventGrade(p.ev))}<div class="fxs">${fxHTML(eventFx(p.ev))}</div></div>
      <div class="cols" style="gap:.3em;flex:none">${evLevel(p.ev) < MAX_LEVEL && famLive(evFam(p.ev)) ? '<button class="btn sm purple" id="ev-forge">Nâng bậc</button>' : ''}<button class="btn sm" id="ev-off">Cất vào kho</button></div></div>` : '';
    inner = `${cur}<p class="txt">Chậu sự kiện (bậc I–V) giúp cây <b>chín nhanh hơn</b>, thêm <b>kinh nghiệm & xu</b>. Nhận chậu bậc I khi tham gia sự kiện giới hạn; chỉ nâng bậc được khi sự kiện của dòng chậu đó đang diễn ra.</p>
      ${owned.length ? `<div class="grid evgrid">${owned.map(([id, n]) => `<button class="slot ev" data-ev="${id}">${evImg(id)}<span class="n out">x${n}</span>${lvTag(id)}${stars(eventGrade(id))}</button>`).join('')}</div>`
        : `<div class="empty">${img('pot_noel_1')}Chưa có chậu sự kiện nào.</div>`}
      <div class="cols" style="gap:.4em"><button class="btn blue wide" id="ev-shop">Sự kiện đang diễn ra</button><button class="btn purple wide" id="ev-lo">Lò nâng cấp chậu</button></div>`;
  } else {
    const soilRow = SOILS.map((so, i) => {
      const locked = S.level < so.level;
      return `<button class="tier soil ${i === sl ? 'on' : ''} ${i < sl ? 'past' : ''}" data-soil="${i}" ${i <= sl ? 'disabled' : ''}>
        <div class="slot">${img(`soil${i}`)}</div><small>${so.name}</small><small class="eff">${so.speed ? `-${pct(so.speed)} thời gian` : 'thường'}${so.xp ? ` · +${so.xp} XP` : ''}</small>
        ${i > sl ? `<span class="cost">${locked ? `Cấp ${so.level}` : costHTML(so)}</span>` : i === sl ? '<span class="cost">Đang dùng</span>' : ''}</button>`;
    }).join('');
    inner = `<p class="txt">Đất tốt giúp cây lớn nhanh và thêm kinh nghiệm. Đổi đất không làm mất cây đang trồng.</p><div class="tiers">${soilRow}</div>`;
  }
  const seg = `<div class="seg"><button class="${tab === 'tier' ? 'on' : ''}" data-pt="tier">Cấp chậu</button><button class="${tab === 'event' ? 'on' : ''}" data-pt="event">Chậu sự kiện</button><button class="${tab === 'soil' ? 'on' : ''}" data-pt="soil">Đất</button></div>`;
  openModal(panel(`Chậu · Tầng ${fi + 1} ô ${pi + 1}`, `<div class="inner">${potHeader(fi, pi).replace(/<button[^>]*id="pot-up"[^>]*>.*?<\/button>/, '')}${seg}${inner}</div>`), 'pot');
  $('#card').querySelectorAll<HTMLButtonElement>('[data-pt]').forEach(b => b.onclick = () => { sfx.click(); openPotUpgrade(fi, pi, b.dataset.pt as any); });
  const pb = document.getElementById('pu-pot');
  if (pb) pb.onclick = () => {
    const r = upgradePot(fi, pi);
    if (r.ok) { sfx.unlock(); toast(`Đã nâng lên ${POT_TIERS[(S.floors[fi].pots[pi].pt ?? 0)].name}!`, 'ok'); openPotUpgrade(fi, pi); }
    else { sfx.deny(); toast(r.reason === 'level' ? 'Chưa đủ cấp' : 'Không đủ xu hoặc kim cương', 'warn'); }
  };
  $('#card').querySelectorAll<HTMLButtonElement>('[data-soil]').forEach(b => b.onclick = () => {
    const k = +b.dataset.soil!;
    const r = upgradeSoil(fi, pi, k);
    if (r.ok) { sfx.unlock(); toast(`Đã thay ${SOILS[k].name}!`, 'ok'); openPotUpgrade(fi, pi); }
    else { sfx.deny(); toast(r.reason === 'level' ? `Cần cấp ${SOILS[k].level}` : 'Không đủ xu hoặc kim cương', 'warn'); }
  });
  $('#card').querySelectorAll<HTMLButtonElement>('[data-ev]').forEach(b => b.onclick = () => {
    const id = b.dataset.ev!;
    if (placeEventPot(fi, pi, id).ok) { sfx.unlock(); toast(`Đã đặt ${evName(id)}!`, 'ok'); openPotUpgrade(fi, pi); }
  });
  const fg = document.getElementById('ev-forge');
  if (fg) fg.onclick = () => { sfx.click(); openForge({ kind: 'slot', fi, pi }); };
  const lo = document.getElementById('ev-lo');
  if (lo) lo.onclick = () => { sfx.click(); openForge(p.ev ? { kind: 'slot', fi, pi } : null); };
  const off = document.getElementById('ev-off');
  if (off) off.onclick = () => { placeEventPot(fi, pi, null); sfx.click(); openPotUpgrade(fi, pi); };
  const es = document.getElementById('ev-shop');
  if (es) es.onclick = () => { sfx.click(); openEvent(); };
}

// ================= CỬA HÀNG (hạt · chậu sự kiện · trang trí · dụng cụ) =================
type ShopTab = 'seeds' | 'pots' | 'decor' | 'tools' | 'book';
function shopTabs(on: ShopTab) {
  const t = (id: ShopTab, ic: string) => `<button class="tab ${on === id ? 'on' : ''}" data-shop="${id}">${img(ic)}</button>`;
  return `<div class="tabs">${t('seeds', 'ic_seeds')}${t('book', 'ripe_sunflower')}${t('pots', 'pot_t5')}${t('decor', 'dc_pinwheel_head')}${t('tools', 'ic_net')}</div>`;
}
function bindShopTabs() {
  $('#card').querySelectorAll<HTMLButtonElement>('[data-shop]').forEach(b => b.onclick = () => { sfx.click(); openShop(b.dataset.shop as ShopTab); });
}
let potSet = '';
function openShop(tab: ShopTab = 'seeds') {
  if (tab === 'seeds') { openSeeds(); return; }
  let body = '', title = '';
  if (tab === 'pots') {
    title = 'Bộ sưu tập chậu sự kiện';
    const sets = Object.keys(POT_SETS);
    if (!sets.includes(potSet)) potSet = FAMILY[liveEvents()[0]?.fams[0]]?.set ?? 'zd';
    const live = new Set(liveEvents().flatMap(e => e.fams));
    const seg = `<div class="seg">${sets.map(k => `<button class="${k === potSet ? 'on' : ''}" data-set="${k}">${POT_SETS[k]}${FAMILIES.some(f => f.set === k && live.has(f.id)) ? ' <i class="live">●</i>' : ''}</button>`).join('')}</div>`;
    const owned = (fam: string) => { let best = 0, n = 0; for (const [k, c] of Object.entries(S.potInv)) if (evFam(k) === fam && c > 0) { n += c; best = Math.max(best, evLevel(k)); }
      S.floors.forEach(f => f.pots.forEach(p => { if (p.ev && evFam(p.ev) === fam) { n++; best = Math.max(best, evLevel(p.ev)); } })); return { n, best }; };
    body = `<div class="inner">${seg}<p class="txt">Chậu sự kiện <b>không bán</b>: nhận bậc I khi tham gia sự kiện giới hạn, nâng bậc II–V ở Lò nâng cấp trong thời gian sự kiện.</p>
      <div class="grid evshop">${FAMILIES.filter(f => f.set === potSet).map(f => { const o = owned(f.id); const on = live.has(f.id);
        const lv = Math.max(1, o.best);
        return `<div class="evcard ${o.n ? '' : 'lock'} ${on ? 'hot' : ''}"><div class="slot wide">${evImg(evKey(f.id, lv))}${o.n ? `<span class="n out">x${o.n}</span>` : ''}${o.n ? lvTag(evKey(f.id, lv)) : ''}</div>
          <b>${f.name}</b><div class="lvdots">${[1, 2, 3, 4, 5].map(i => `<i class="${i <= o.best ? 'on' : ''}">${ROMAN[i]}</i>`).join('')}</div>
          ${on ? '<button class="btn sm green" data-goev="1">Đang diễn ra</button>' : `<small class="sched">${schedText(f.id)}</small>`}</div>`; }).join('')}</div></div>`;
  } else if (tab === 'book') {
    title = 'Sổ tay cây trồng';
    const have = CROP_CATALOG.filter(c => hasCropArt(c.id)).length;
    const fmtG = (g: number) => g < 60 ? `${g}s` : g < 3600 ? `${Math.round(g / 60)}p` : `${+(g / 3600).toFixed(1)}g`;
    body = `<div class="inner"><p class="txt">${CROP_CATALOG.length} loại cây, mở khóa dần tới cấp ${CROP_CATALOG[CROP_CATALOG.length - 1].unlock}.${have < CROP_CATALOG.length ? ` Đã có hình: ${have}; cây "đang vẽ" sẽ vào vườn khi có hình.` : ' Lên cấp để mở khóa thêm cây mới!'}</p>
      <div class="grid book">${CROP_CATALOG.map(c => { const art = hasCropArt(c.id); const lock = c.unlock > S.level;
        return `<div class="bk ${lock ? 'lock' : ''} ${art ? '' : 'wip'}"><div class="slot">${art ? img('ripe_' + c.id) : '<span class="q">?</span>'}<span class="lvq out">Cấp ${c.unlock}</span></div>
          <b>${c.name}</b><small>⏱ ${fmtG(c.grow)} · ${COIN()}${c.sell} · ★${c.xp}</small>${art ? '' : '<small class="wiptag">đang vẽ</small>'}</div>`; }).join('')}</div></div>`;
  } else if (tab === 'decor') {
    title = 'Nhà trang trí';
    body = `<div class="inner"><p class="txt">Treo đồ trang trí ngay dưới mỗi tầng mây (6 chỗ, thẳng hàng với chậu). Mỗi món giúp tầng đó <b>+3% xu</b> khi thu hoạch.</p>
      <div class="grid evshop">${DECORS.map(d => { const lock = S.level < d.level; const have = S.decorInv[d.id] ?? 0;
        return `<div class="evcard ${lock ? 'lock' : ''}"><div class="slot wide">${img(d.id === 'dc_pinwheel' ? 'dc_pinwheel_head' : d.id)}${have ? `<span class="n out">x${have}</span>` : ''}</div>
          <b>${d.name}</b><button class="btn sm ${lock ? 'grey' : 'green'}" data-dbuy="${d.id}">${lock ? `Cấp ${d.level}` : costHTML(d)}</button></div>`; }).join('')}</div>
      <p class="txt" style="font-size:.6em">Chạm vào chỗ trống <b>+</b> dưới tầng mây để treo đồ đã mua.</p></div>`;
  } else {
    title = 'Dụng cụ';
    body = `<div class="inner"><div class="cols" style="align-items:center;gap:.8em"><div class="bimg sm">${img('ic_net')}</div>
      <div style="flex:1"><h3 style="margin:0">Vợt bắt côn trùng</h3>
      <p class="txt" style="text-align:left">Mỗi lần bắt một con côn trùng dùng 1 vợt. Côn trùng làm cây <b>lớn chậm một nửa</b>; bắt được sẽ nhận xu, kinh nghiệm và <b>vật phẩm mở tầng</b>.</p>
      <p class="txt" style="text-align:left">Đang có: <b>${S.nets}</b> vợt</p>
      <button class="btn green wide" id="buy-net">Mua ${NET_PACK.n} vợt · ${COIN()}${NET_PACK.coins}</button></div></div>
      <h4 class="sec">Nguyên liệu lò nâng cấp chậu</h4>
      <div class="grid fmats">${FORGE_MATS.map(m => `<div class="fm"><div class="slot">${matSVG(m.id)}<span class="n out">x${S.mats[m.id] ?? 0}</span></div><small>${m.name}</small>
        <button class="btn sm purple" data-fm="${m.id}">${m.gems} ${GEM()}</button></div>`).join('')}</div>
      <p class="txt" style="font-size:.6em">Thỏi kim loại và đá quý còn rơi khi bắt côn trùng, giao hàng và thu hoạch bằng chậu tốt.</p></div>`;
  }
  openModal(panel(title, body, { extra: shopTabs(tab) }), 'shop');
  bindShopTabs();
  $('#card').querySelectorAll<HTMLButtonElement>('[data-set]').forEach(b => b.onclick = () => { sfx.click(); potSet = b.dataset.set!; openShop('pots'); });
  $('#card').querySelectorAll<HTMLButtonElement>('[data-goev]').forEach(b => b.onclick = () => { sfx.click(); openEvent(); });
  $('#card').querySelectorAll<HTMLButtonElement>('[data-dbuy]').forEach(b => b.onclick = () => {
    const id = b.dataset.dbuy!; const r = buyDecor(id);
    if (r.ok) { sfx.unlock(); toast(`Đã mua ${DECOR[id].name}!`, 'ok'); setTimeout(() => openShop('decor'), 250); }
    else { sfx.deny(); toast(r.reason === 'level' ? `Cần cấp ${DECOR[id].level}` : 'Không đủ xu hoặc kim cương', 'warn'); }
  });
  $('#card').querySelectorAll<HTMLButtonElement>('[data-fm]').forEach(b => b.onclick = () => {
    if (buyForgeMat(b.dataset.fm!).ok) { sfx.coin(); toast(`+1 ${matName(b.dataset.fm!)}`, 'ok'); openShop('tools'); } else { sfx.deny(); toast('Không đủ kim cương', 'warn'); }
  });
  const bn = document.getElementById('buy-net');
  if (bn) bn.onclick = () => { if (buyNets().ok) { sfx.coin(); toast(`+${NET_PACK.n} vợt`, 'ok'); openShop('tools'); } else { sfx.deny(); toast('Không đủ xu', 'warn'); } };
}

// ================= SỰ KIỆN GIỚI HẠN =================
const schedText = (fam: string) => famSchedule(fam);
function leftText(ms: number) {
  const m = Math.max(0, Math.floor(ms / 60000)); const d = Math.floor(m / 1440), h = Math.floor(m % 1440 / 60), mi = m % 60;
  return d ? `${d}n ${h}g` : h ? `${h}g ${mi}p` : `${mi}p`;
}
let evColKey = '';
function renderEventCol() {
  const col = document.getElementById('evcol'); if (!col) return;
  // tối đa 4 nút (sự kiện sắp hết hạn trước), còn lại gom vào nút "+N"
  const all = liveEvents().sort((a, b) => a.end - b.end);
  const evs = all.slice(0, 4);
  const key = all.map(e => e.id).join('|');
  if (key !== evColKey) {
    evColKey = key;
    col.innerHTML = evs.map(e => `<button class="hb evb" data-evo="${e.id}"><div class="ic">${img(potTexKey(0, evKey(e.fams[0], 1)))}</div><span class="timer"></span><i class="badge"></i></button>`).join('')
      + (all.length > 4 ? `<button class="hb evb more" data-evo="${all[4].id}"><div class="ic"><b>+${all.length - 4}</b></div><span class="timer">sự kiện</span></button>` : '');
    col.querySelectorAll<HTMLButtonElement>('[data-evo]').forEach(b => b.onclick = () => { sfx.click(); openEvent(b.dataset.evo); });
  }
  evs.forEach((e, i) => {
    const b = col.children[i] as HTMLElement; if (!b || b.classList.contains('more')) return;
    (b.querySelector('.timer') as HTMLElement).textContent = leftText(e.end - Date.now());
    const st = eventState(e);
    const n = e.fams.filter(f => !giftTaken(e, f)).length + EVENT_TASKS.filter(t => !st.done.includes(t.id) && (st.prog[t.id] ?? 0) >= t.n).length;
    (b.querySelector('.badge') as HTMLElement).textContent = n ? String(n) : '';
  });
  void eventBadge;
}
let evSel = '';
function openEvent(id?: string) {
  const evs = liveEvents();
  if (!evs.length) { toast('Hiện chưa có sự kiện nào, quay lại sau nhé!', 'info'); return; }
  if (id) evSel = id;
  const ev: LiveEvent = evs.find(e => e.id === evSel) ?? evs[0];
  evSel = ev.id;
  const st = eventState(ev);
  const seg = evs.length > 1 ? `<div class="seg">${evs.map(e => `<button class="${e.id === ev.id ? 'on' : ''}" data-evs="${e.id}">${e.name}</button>`).join('')}</div>` : '';
  const tasks = EVENT_TASKS.map(t => { const v = Math.min(t.n, st.prog[t.id] ?? 0); const done = st.done.includes(t.id);
    return `<div class="row etask"><div class="tx"><b>${t.name}</b><div class="pbar"><i style="width:${v / t.n * 100}%"></i><span>${v}/${t.n}</span></div></div>
      <div class="erw"><span>${img('ev_token', 'tk')}${t.reward.token}</span>${Object.entries(t.reward.mats).map(([k, n]) => `<span>${matSVG(k)}${n}</span>`).join('')}</div>
      <button class="btn sm ${done ? 'grey' : v >= t.n ? 'green' : 'grey'}" data-et="${t.id}" ${done ? 'disabled' : ''}>${done ? 'Đã nhận' : 'Nhận'}</button></div>`; }).join('');
  const shop = EVENT_SHOP.map((it, i) => `<button class="slot eshop" data-eb="${i}">${matSVG(it.id)}<span class="n out">x${it.n}</span><span class="price">${img('ev_token', 'tk')}${it.cost}</span></button>`).join('');
  const body = `<div class="inner">${seg}
    <div class="evhead"><b>${ev.name}</b><small>Còn lại ${leftText(ev.end - Date.now())}</small><button class="btn purple sm" id="ev-forge2">Lò nâng bậc</button></div>
    ${ev.fams.map(fid => { const fam = FAMILY[fid]; return `<div class="evbanner"><div class="evpots">${[1, 2, 3, 4, 5].map(l => `<div class="ep ${l === 1 ? 'first' : ''}">${evImg(evKey(fid, l))}<small>${ROMAN[l]}</small></div>`).join('')}</div>
      <div class="evinfo"><b>${fam.name}</b>${giftTaken(ev, fid) ? `<span class="got">Đã nhận bậc I</span>` : `<button class="btn green sm" data-gift="${fid}">Nhận ${fam.name} I</button>`}</div></div>`; }).join('')}
    <h4 class="sec">Nhiệm vụ sự kiện · ${img('ev_token', 'tk')} <b>${st.token}</b> xu sự kiện</h4><div class="list">${tasks}</div>
    <h4 class="sec">Đổi xu sự kiện lấy nguyên liệu lò</h4><div class="grid eshops">${shop}</div></div>`;
  openModal(panel('Sự kiện giới hạn', body), 'event');
  $('#card').querySelectorAll<HTMLButtonElement>('[data-evs]').forEach(b => b.onclick = () => { sfx.click(); openEvent(b.dataset.evs); });
  $('#card').querySelectorAll<HTMLButtonElement>('[data-gift]').forEach(b => b.onclick = () => {
    const fid = b.dataset.gift!;
    if (claimEventGift(ev, fid).ok) { sfx.level(); bridge.scene.confetti(); toast(`Nhận ${FAMILY[fid].name} I! Chạm vào chậu trên tầng mây → Đổi chậu → Chậu sự kiện để đặt`, 'ok'); openEvent(ev.id); }
  });
  $('#ev-forge2').onclick = () => { sfx.click(); openForge(null); };
  $('#card').querySelectorAll<HTMLButtonElement>('[data-et]').forEach(b => b.onclick = () => {
    const r = claimEventTask(ev, b.dataset.et!);
    if (r.ok) { sfx.coin(); toast('Nhận thưởng nhiệm vụ!', 'ok'); openEvent(ev.id); } else { sfx.deny(); toast('Chưa hoàn thành nhiệm vụ', 'info'); }
  });
  $('#card').querySelectorAll<HTMLButtonElement>('[data-eb]').forEach(b => b.onclick = () => {
    const i = +b.dataset.eb!; const r = eventBuy(ev, i);
    if (r.ok) { sfx.coin(); toast(`+${EVENT_SHOP[i].n} ${matName(EVENT_SHOP[i].id)}`, 'ok'); openEvent(ev.id); } else { sfx.deny(); toast('Chưa đủ xu sự kiện', 'warn'); }
  });
}

// ================= LÒ NÂNG CẤP CHẬU SỰ KIỆN =================
let forgeT: ForgeTarget | null = null; let forgeIng: string[] = []; let forgeLuck = false;
function openForge(t: ForgeTarget | null | undefined = forgeT) {
  if (t !== forgeT) { forgeIng = []; forgeLuck = false; }
  forgeT = t ?? null;
  const key = forgeT ? forgeKey(forgeT) : null;
  if (forgeT && !key) forgeT = null;
  // kho chậu (trừ chính chậu đang nâng & các chậu đã chọn làm nguyên liệu)
  const avail: Record<string, number> = { ...S.potInv };
  if (forgeT?.kind === 'inv') avail[forgeT.key] = (avail[forgeT.key] ?? 0) - 1;
  forgeIng = forgeIng.filter(k => { if ((avail[k] ?? 0) > 0) { avail[k]--; return true; } return false; });
  const list = Object.entries(avail).filter(([, n]) => n > 0);
  let inner = '';
  if (!key) {
    const placed: { fi: number; pi: number; key: string }[] = [];
    S.floors.forEach((f, fi) => f.open && f.pots.forEach((p, pi) => { if (p.ev && evLevel(p.ev) < MAX_LEVEL && famLive(evFam(p.ev))) placed.push({ fi, pi, key: p.ev }); }));
    const lives = liveEvents().flatMap(e => e.fams).map(f => FAMILY[f].name).join(', ');
    inner = `<p class="txt">Lò chỉ nâng bậc cho dòng chậu <b>đang có sự kiện</b>: ${lives || 'hiện chưa có'}. Chọn chậu muốn nâng:</p>
      <div class="grid evgrid">${placed.map(x => `<button class="slot ev" data-ft="s:${x.fi}:${x.pi}">${evImg(x.key)}<span class="n out">T${x.fi + 1}</span>${lvTag(x.key)}${stars(eventGrade(x.key))}</button>`).join('')}
      ${list.filter(([k]) => evLevel(k) < MAX_LEVEL && famLive(evFam(k))).map(([k, n]) => `<button class="slot ev" data-ft="i:${k}">${evImg(k)}<span class="n out">x${n}</span>${lvTag(k)}${stars(eventGrade(k))}</button>`).join('')}</div>
      ${!placed.length && !list.some(([k]) => evLevel(k) < MAX_LEVEL && famLive(evFam(k))) ? `<div class="empty">${img('pot_haiduong')}Chưa có chậu của sự kiện đang diễn ra. Mở <b>Sự kiện</b> để nhận chậu bậc I!</div>` : ''}`;
  } else {
    const lv = evLevel(key); const st = FORGE[lv - 1];
    if (!st) inner = `<p class="txt">Chậu đã đạt bậc tối đa ${ROMAN[MAX_LEVEL]}!</p>`;
    else if (!famLive(evFam(key))) inner = `<p class="txt">Sự kiện của dòng ${FAMILY[evFam(key)].name} đã kết thúc. ${schedText(evFam(key))}</p>`;
    else {
      const rate = forgeRate(key, forgeIng, forgeLuck);
      const ingSlots = Array.from({ length: st.pots }, (_, i) => forgeIng[i]
        ? `<button class="slot ev ing" data-rm="${i}">${evImg(forgeIng[i])}${stars(eventGrade(forgeIng[i]))}<i class="x"></i></button>`
        : `<div class="slot ing empty-slot">+</div>`).join('');
      const matBox = (ids: string[]) => ids.map(id => { const need = st.mats[id]; const have = S.mats[id] ?? 0;
        return `<div class="fmat"><div class="slot">${matSVG(id)}</div><small class="${have >= need ? 'ok' : 'no'}">${have}/${need}</small></div>`; }).join('');
      const ings = Object.keys(st.mats).filter(k => k.startsWith('ing')), gems = Object.keys(st.mats).filter(k => k.startsWith('gem'));
      const f0 = eventFx(key), f1 = eventFx(evKey(evFam(key), lv + 1));
      inner = `<div class="forge">
        <div class="ings">${ingSlots}</div>
        <div class="frow">
          <div class="fside">${matBox(ings)}</div>
          <div class="fcenter"><div class="fpair"><div class="ftarget sm">${evImg(key)}</div><span class="arrow">➜</span><div class="ftarget">${evImg(evKey(evFam(key), lv + 1))}</div></div>
            <b>${evName(key)} ➜ <span class="plus">${ROMAN[lv + 1]}</span></b>
            <div class="fxs">⏱ -${pct(f0.speed)}→<b>${pct(f1.speed)}</b> · ${STAR()}+${pct(f0.xp)}→<b>${pct(f1.xp)}</b> · ${COIN()}+${pct(f0.gold)}→<b>${pct(f1.gold)}</b></div></div>
          <div class="fside">${matBox(gems)}</div>
        </div>
        <div class="frate">Tỉ lệ thành công <b>${(rate * 100).toFixed(1)}%</b>
          <button class="luck ${forgeLuck ? 'on' : ''}" id="f-luck">${matSVG('luck')}<span>+15% · còn ${S.mats.luck ?? 0}</span></button></div>
        <p class="txt" style="font-size:.58em">Thất bại sẽ mất nguyên liệu, chậu chính vẫn giữ nguyên. Chậu nguyên liệu bậc cao cộng thêm tỉ lệ.</p>
        <h4 class="sec">Chọn ${st.pots} chậu làm nguyên liệu</h4>
        <div class="grid evgrid sm">${list.length ? list.map(([k, n]) => `<button class="slot ev" data-add="${k}">${evImg(k)}<span class="n out">x${n}</span>${lvTag(k)}${stars(eventGrade(k))}</button>`).join('') : '<p class="txt">Kho chưa có chậu sự kiện để làm nguyên liệu.</p>'}</div>
        <div class="cols" style="gap:.4em"><button class="btn wide" id="f-back">Chọn chậu khác</button>
        <button class="btn green wide" id="f-go" ${forgeIng.length === st.pots ? '' : 'disabled'}>${COIN()} ${fmt(st.coins)} · Nâng cấp</button></div></div>`;
    }
  }
  openModal(panel('Lò nâng cấp chậu', `<div class="inner">${inner}</div>`), 'forge');
  $('#card').querySelectorAll<HTMLButtonElement>('[data-ft]').forEach(b => b.onclick = () => {
    sfx.click(); const v = b.dataset.ft!.split(':');
    openForge(v[0] === 's' ? { kind: 'slot', fi: +v[1], pi: +v[2] } : { kind: 'inv', key: v.slice(1).join(':') });
  });
  $('#card').querySelectorAll<HTMLButtonElement>('[data-add]').forEach(b => b.onclick = () => {
    const st = key ? FORGE[evLevel(key) - 1] : null; if (!st) return;
    if (forgeIng.length >= st.pots) { sfx.deny(); toast('Đã đủ chậu nguyên liệu', 'info'); return; }
    sfx.click(); forgeIng.push(b.dataset.add!); openForge(forgeT);
  });
  $('#card').querySelectorAll<HTMLButtonElement>('[data-rm]').forEach(b => b.onclick = () => { sfx.click(); forgeIng.splice(+b.dataset.rm!, 1); openForge(forgeT); });
  const lk = document.getElementById('f-luck');
  if (lk) lk.onclick = () => { if (!forgeLuck && !(S.mats.luck > 0)) { sfx.deny(); toast('Hết Cỏ may mắn, mua ở Cửa hàng → Dụng cụ', 'warn'); return; } sfx.click(); forgeLuck = !forgeLuck; openForge(forgeT); };
  const bk = document.getElementById('f-back'); if (bk) bk.onclick = () => { sfx.click(); openForge(null); };
  const go = document.getElementById('f-go');
  if (go && forgeT) go.onclick = () => {
    const r = forgePot(forgeT!, forgeIng, forgeLuck);
    if (!r.ok) { sfx.deny(); toast(r.reason === 'mats' ? 'Thiếu thỏi kim loại hoặc đá quý' : r.reason === 'coins' ? 'Không đủ xu' : r.reason === 'event' ? 'Sự kiện đã kết thúc' : 'Chưa đủ chậu nguyên liệu', 'warn'); return; }
    forgeIng = []; forgeLuck = false;
    if (r.success) {
      sfx.level(); bridge.scene.confetti(); toast(`Nâng bậc thành công! ${evName(r.key!)}`, 'ok');
      if (forgeT!.kind === 'inv') forgeT = { kind: 'inv', key: r.key! };
    } else { sfx.deny(); toast('Nâng cấp thất bại… thử lại với Cỏ may mắn nhé!', 'warn'); $('#card').classList.add('shake'); }
    setTimeout(() => { $('#card').classList.remove('shake'); openForge(forgeT); }, 450);
  };
}

// ================= TREO ĐỒ TRANG TRÍ =================
function openDecorSlot(fi: number, si: number) {
  const cur = S.decor[fi]?.[si] ?? null;
  const owned = Object.entries(S.decorInv).filter(([, n]) => n > 0);
  const pic = (id: string) => img(id === 'dc_pinwheel' ? 'dc_pinwheel_head' : id);
  const body = `<div class="inner">
    ${cur ? `<div class="evcur">${pic(cur)}<div><b>${DECOR[cur].name}</b><small> · đang treo</small></div><button class="btn sm" id="dc-off">Cất đi</button></div>` : ''}
    <p class="txt">Tầng ${fi + 1} đang có <b>${decorCount(fi)}/6</b> món trang trí · thêm <b>+${decorCount(fi) * 3}% xu</b> khi thu hoạch.</p>
    ${owned.length ? `<div class="grid evgrid">${owned.map(([id, n]) => `<button class="slot ev" data-dc="${id}">${pic(id)}<span class="n out">x${n}</span></button>`).join('')}</div>`
      : `<div class="empty">${img('dc_clover4')}Chưa có đồ trang trí nào trong kho.</div>`}
    <button class="btn blue wide" id="dc-shop">Đến Nhà trang trí</button></div>`;
  openModal(panel('Trang trí tầng mây', body, { sm: true }), 'decor');
  $('#card').querySelectorAll<HTMLButtonElement>('[data-dc]').forEach(b => b.onclick = () => {
    if (placeDecor(fi, si, b.dataset.dc!).ok) { sfx.unlock(); closeModal(); toast(`Đã treo ${DECOR[b.dataset.dc!].name}!`, 'ok'); }
  });
  const off = document.getElementById('dc-off');
  if (off) off.onclick = () => { placeDecor(fi, si, null); sfx.click(); openDecorSlot(fi, si); };
  $('#dc-shop').onclick = () => { sfx.click(); openShop('decor'); };
}

// ================= NHÀ SẢN XUẤT =================
function openBuilding(fi: number) {
  const st = buildState(fi); if (!st) return;
  const r = st.r;
  const need = Object.entries(r.input).map(([k, v]) => { const have = S.inv[k] ?? 0; return `<div class="slot">${itemSVG(k)}<span class="n out ${have >= v ? 'ok' : 'no'}">${Math.min(have, v)}/${v}</span></div>`; }).join('');
  let action = '';
  if (st.state === 'idle') action = `<button class="btn ${canCraft(fi) ? 'green' : 'grey'} wide" id="bd-go">Bắt đầu · ${fmtTime(r.time)}</button>`;
  else if (st.state === 'work') action = `<div class="pbar" style="height:1.2em"><i style="width:${(st.pr * 100).toFixed(1)}%"></i><span>Còn ${fmtTime(st.rem)}</span></div>
    <button class="btn purple wide" id="bd-speed">Xong ngay · ${Math.max(1, Math.ceil(st.rem / 300))} ${GEM()}</button>`;
  else action = `<button class="btn green wide" id="bd-get">Nhận ${itemName(r.out)}</button>`;
  const body = `<div class="inner"><div class="cols" style="align-items:center;gap:.8em">
      <div class="bimg">${img(r.building)}</div>
      <div style="flex:1">
        <div class="recipe"><div class="need">${need}</div><span class="arrow">➜</span><div class="slot big2">${itemSVG(r.out)}</div></div>
        <p class="txt">${itemName(r.out)} bán được <b>${fmt(itemSell(r.out))} xu</b>, nhận <b>${r.xp} kinh nghiệm</b>. Bác Gấu cũng hay đặt món này!</p>
        ${action}</div></div></div>`;
  openModal(panel(r.name, body), 'build');
  const go = document.getElementById('bd-go'), sp = document.getElementById('bd-speed'), gt = document.getElementById('bd-get');
  if (go) go.onclick = () => { const x = startCraft(fi); if (x.ok) { sfx.plant(); closeModal(); toast(`${r.name} bắt đầu làm ${itemName(r.out)}`, 'ok'); } else { sfx.deny(); toast('Chưa đủ nguyên liệu', 'warn'); } };
  if (sp) sp.onclick = () => { const x = speedCraft(fi); if (x.ok) { sfx.unlock(); openBuilding(fi); } else { sfx.deny(); toast('Không đủ kim cương', 'warn'); } };
  if (gt) gt.onclick = () => { const x = collectCraft(fi); if (x.ok) { sfx.coin(); toast(`+1 ${itemName(r.out)}`, 'ok'); closeModal(); } };
}

// ================= TRỢ THỦ =================
let helperPick: Record<number, string> = {};
function openHelper(fi: number) {
  const d = HELPERS[fi]; const h = S.helpers[fi];
  const pick = helperPick[fi] ?? h?.crop ?? 'wheat';
  const crops = CROPS.filter(c => c.unlock <= S.level);
  const grid = `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(3.4em,1fr))">${crops.map(c => `<button class="slot ${c.id === pick ? 'sel' : ''}" data-crop="${c.id}">${itemSVG(c.id)}</button>`).join('')}</div>`;
  const locked = S.level < d.level;
  const act = h
    ? `<div class="cols" style="gap:.4em"><button class="btn green wide" id="hp-save">Trồng ${CROP[pick].name}</button><button class="btn ${h.on ? '' : 'blue'} wide" id="hp-tog">${h.on ? 'Cho nghỉ' : 'Làm việc lại'}</button></div>`
    : `<button class="btn green wide" id="hp-hire" ${locked ? 'disabled' : ''}>${locked ? `Cần cấp ${d.level}` : `Thuê ${d.name} · ${costHTML(d)}`}</button>`;
  const body = `<div class="inner"><div class="cols" style="gap:.8em;align-items:center">
      <div class="bimg">${img(`helper${fi}`)}</div>
      <div style="flex:1"><h3 style="margin:0">${d.name} <small style="font-size:.6em;color:#8a5a2c">· trợ thủ Tầng ${fi + 1}</small></h3>
        <p class="txt" style="text-align:left">${d.desc}. Tự <b>thu hoạch</b> cây chín và <b>gieo lại</b> loại hạt bạn chọn cho cả tầng, kể cả khi bạn vắng mặt (trả tiền hạt từ xu của bạn, dừng khi kho đầy).</p>
        ${h ? `<p class="txt" style="text-align:left">Trạng thái: <b>${h.on ? 'đang làm việc' : 'đang nghỉ'}</b> · trồng ${CROP[h.crop].name}</p>` : ''}</div></div>
    <h4 class="sec">Chọn hạt cho trợ thủ</h4>${grid}${act}</div>`;
  openModal(panel('Trợ thủ', body), 'helper');
  $('#card').querySelectorAll<HTMLButtonElement>('[data-crop]').forEach(b => b.onclick = () => { sfx.click(); helperPick[fi] = b.dataset.crop!; openHelper(fi); });
  const hire = document.getElementById('hp-hire'), sv = document.getElementById('hp-save'), tg = document.getElementById('hp-tog');
  if (hire) hire.onclick = () => { const r = hireHelper(fi, pick); if (r.ok) { sfx.unlock(); bridge.scene.confetti(); toast(`${d.name} đã đến Tầng ${fi + 1}!`, 'ok'); openHelper(fi); } else { sfx.deny(); toast('Không đủ xu hoặc kim cương', 'warn'); } };
  if (sv) sv.onclick = () => { hireHelper(fi, pick); sfx.click(); toast(`${d.name} sẽ trồng ${CROP[pick].name}`, 'ok'); openHelper(fi); };
  if (tg) tg.onclick = () => { toggleHelper(fi, !h!.on); sfx.click(); openHelper(fi); };
}
