import Phaser from 'phaser';
import { BUG, CROP, DECOR, DECOR_SLOTS, FLOORS, HELPERS, POT_MOUTH, POTS_PER_FLOOR, RECIPES, W, ROMAN, evLevel, itemTex, youngTex, CROPS, potArtLevel, potNorm, potTexKey } from './config';
import { S, buildState, canDeliver, catchBug, collectCraft, harvest, invCount, cap, on, plant, progress, spawnBugs, stage, tickHelpers } from './state';
import { bridge } from './bridge';
import { buildTextures, ensureTextures, queueImages, texScale } from './textures';
import { sfx, unlockAudio } from './sound';

// ================= BỐ CỤC NGANG =================
// dưới cùng là TẦNG MẶT ĐẤT (cửa hàng, kho, nhà trang trí, nhân vật); phía trên là các tầng mây trên cây đậu thần.
// Mỗi tầng mây: 6 chậu + nhà sản xuất, bên dưới là khoảng trời để treo đồ trang trí.
const FLOOR_H = 580;           // khoảng cách giữa hai tầng mây
const GROUND_H = 760;          // từ đáy thế giới tới đáy chậu tầng mây 1
const TOP_PAD = 260;
const DECOR_Y = 215;           // tâm hàng đồ trang trí treo dưới mây (tính từ đáy chậu)
const GROUND_FEET = 150;       // chân nhà trên mặt đất (tính từ đáy thế giới)
const TRUNK_X = 205;           // tâm thân đậu thần
const TRUNK_W = 300;           // độ rộng thân
const POT_X0 = 390;            // mép trái vùng chậu
const potX1 = () => W - 520;   // mép phải vùng chậu (chừa chỗ nhà sản xuất)
const buildX = () => W - 375;  // tâm nhà sản xuất
const badgeX = () => W - 215;  // huy hiệu số tầng
const slot = () => (potX1() - POT_X0) / POTS_PER_FLOOR;
const potScale = () => Phaser.Math.Clamp(slot() * 0.82 / 140, 0.75, 1.0);
const decorX = (si: number) => POT_X0 + (potX1() - POT_X0) * (si + 0.5) / DECOR_SLOTS;
const FLYING_BUGS = new Set(['bee', 'butterfly', 'moth', 'dragonfly', 'firefly']);
const CLOUD_TOP = -50;         // mép trên ảnh mây so với đáy chậu
const BRANCH_Y = 112;          // nhánh đậu thần đỡ dưới đáy tầng mây
const ROPE_N = 12;
const FONT = '"Baloo 2", sans-serif';

const STAGE_AMP = [0, 5, 9, 12];
const CROP_AMP: Record<string, number> = { wheat: 1.5, corn: 1.25, sunflower: 1.2, cloudbloom: 1.1, pumpkin: 0.45, carrot: 1.1 };
const STAGE_BASE = [0.9, 0.95, 0.86, 0.84];
const plantMul = () => potScale() * 1.12;

type Flex = Phaser.GameObjects.Rope | Phaser.GameObjects.Image;
interface Rig {
  rope: Flex | null; seed: Phaser.GameObjects.Image | null; glow: Phaser.GameObjects.Image | null;
  h: number; base: number; bend: number; vel: number; ph: number; amp: number;
  pop: { sx: number; sy: number }; nextHop: number;
}
interface PotView {
  fi: number; pi: number; x: number; base: number;
  pot: Phaser.GameObjects.Image;   // mặt trước chậu (che gốc cây)
  back: Phaser.GameObjects.Image;  // miệng chậu + đất (sau cây)
  key: string; rig: Rig; shown: string;
  soil: Phaser.GameObjects.Image;  // lớp đất đặc biệt trong miệng chậu
  plus: Phaser.GameObjects.Text;   // nhãn bậc của chậu sự kiện (I…V)
  aura: Phaser.GameObjects.Image;  // hào quang cho chậu bậc cao (khi dòng chậu chưa có đủ hình từng bậc)
  bug: Phaser.GameObjects.Image | null; bugId: string; bugPh: number;
}
interface DecorView { si: number; x: number; plus: Phaser.GameObjects.Image; item: Phaser.GameObjects.Image | null; head: Phaser.GameObjects.Image | null; id: string | null; ph: number; }
interface GroundView { kind: 'shop' | 'deco' | 'barn' | 'post' | 'may' | 'gau'; img: Phaser.GameObjects.Image; x: number; y: number; w: number; h: number; s: number; bubble?: Phaser.GameObjects.Container; }
interface BuildView { img: Phaser.GameObjects.Image; bar: Phaser.GameObjects.Graphics; bubble: Phaser.GameObjects.Container; icon: Phaser.GameObjects.Image; state: string; }
interface HelperView { img: Phaser.GameObjects.Image; hired: boolean; busy: boolean; homeX: number; plus: Phaser.GameObjects.Container; }
interface FloorView {
  fi: number; base: number; off: number;
  cloud: Phaser.GameObjects.Image; branch: Phaser.GameObjects.Image;
  pots: PotView[]; decor: DecorView[]; tether: Phaser.GameObjects.Graphics;
  sign?: Phaser.GameObjects.Container; badge: Phaser.GameObjects.Container;
  build?: BuildView; helper: HelperView;
}
interface Flyer { img: Phaser.GameObjects.Image; kind: 'bird' | 'bfly'; t: number; vx: number; y0: number; tx: number; ty: number; retarget: number; frame: number; }
type Mode = 'none' | 'pending' | 'scroll' | 'plant' | 'harvest';
type Hit = { kind: 'pot'; fi: number; pi: number } | { kind: 'locked'; fi: number } | { kind: 'build'; fi: number } | { kind: 'helper'; fi: number }
  | { kind: 'decor'; fi: number; si: number } | { kind: 'ground'; g: GroundView } | null;

let current: GardenScene | null = null;
let hooked = false;
let resizeHooked = false;

export class GardenScene extends Phaser.Scene {
  worldH = 0;
  floors: FloorView[] = [];
  mode: Mode = 'none';
  startY = 0; lastY = 0; lastX = 0; vel = 0; lastMoveT = 0;
  downHit: Hit = null;
  plantFailShown = false;
  sky!: Phaser.GameObjects.Image; sun!: Phaser.GameObjects.Image; rays!: Phaser.GameObjects.Image;
  flyers: Flyer[] = [];
  leafFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  confettiFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  sparkFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  pollen!: Phaser.GameObjects.Particles.ParticleEmitter;
  topSign!: Phaser.GameObjects.Container;
  gust = { x: -9999, next: 4 };
  clock = 0; ready = false; builtW = 0;
  webgl = true;
  // cuộn tầng
  camTween: Phaser.Tweens.Tween | null = null;
  targetStop = 0;
  wheel = { last: 0, armed: true, lockUntil: 0, lastAbs: 0 };
  ground: GroundView[] = [];

  constructor() { super('garden'); }

  // ảnh cần ngay khi mở: chậu thường, chậu đang đặt, cây đang trồng và cây đã/sắp mở khóa
  neededTex() {
    const need = new Set<string>();
    for (let t = 0; t < 9; t++) need.add(`pot_t${t}`);
    S.floors.forEach(f => f.pots.forEach(p => { need.add(potTexKey(p.pt ?? 0, p.ev)); if (p.c) need.add(`ripe_${p.c}`); }));
    for (const c of CROPS) if (c.unlock <= S.level + 1) need.add(`ripe_${c.id}`);
    return need;
  }
  preload() {
    queueImages(this, this.neededTex());
    this.load.on('progress', (p: number) => this.game.events.emit('load-progress', p));
  }

  async create() {
    this.webgl = this.game.renderer.type === Phaser.WEBGL;
    await buildTextures(this);
    this.buildWorld();
    this.setupInput();
    this.ready = true;
    this.refreshAll(true);

    bridge.scene = {
      refreshAll: () => this.refreshAll(true),
      playUnlock: (fi) => this.playUnlock(fi),
      confetti: () => this.confetti(),
      flyIconToAnchor: (tex, from, to, count) => this.flyIcon(tex, from, to, count),
      scrollToFloor: (fi) => this.goStop(fi + 1),
      plantAt: (fi, pi) => { this.plantFailShown = false; this.tryPlant(fi, pi); },
      layout: () => this.layout(),
      floorNav: (d) => this.goStop(d > 0 ? this.topStop() : 0),
      potScreen: (fi, pi) => { const pv = this.floors[fi].pots[pi]; const cam = this.cameras.main; return { x: pv.x - cam.scrollX, y: pv.base - 60 - cam.scrollY }; },
      stop: () => this.targetStop,
    };
    current = this;
    if (!hooked) { hooked = true; on('change', () => current?.refreshAll()); }
    this.time.addEvent({ delay: 200, loop: true, callback: () => this.refreshAll() });
    this.time.addEvent({ delay: 200, loop: true, callback: () => this.ambientSparkle() });
    this.time.addEvent({ delay: 1500, loop: true, callback: () => this.runHelpers() });
    this.time.addEvent({ delay: 9000, startAt: 6000, loop: true, callback: () => this.spawnBird() });
    this.time.addEvent({ delay: 4000, loop: true, callback: () => { if (this.ready && spawnBugs().length && !S.hints.bug) { S.hints.bug = true; bridge.ui.toast('Có côn trùng bám vào cây! Chạm vào nó để bắt bằng vợt', 'info'); } } });
    // CHÚ Ý: chỉ gỡ đúng hàm của cảnh này — gỡ hết sẽ làm bộ vẽ WebGL không đổi cỡ theo (lỗi vạch đen/xanh khi đổi cỡ cửa sổ)
    if (!resizeHooked) { resizeHooked = true; this.scale.on('resize', () => current?.layout()); }
    this.game.events.emit('garden-ready');
  }

  // ======================= DỰNG THẾ GIỚI =======================
  floorBase(fi: number) { return this.worldH - GROUND_H - fi * FLOOR_H; }
  // "điểm dừng" khi cuộn: 0 = mặt đất, k = tầng mây k (chỉ số tầng k-1)
  topStop() { let t = 0; S.floors.forEach((f, i) => { if (f.open) t = i; }); return Math.min(FLOORS.length, t + 2); }
  anchor(stop: number) {
    const vh = this.scale.height;
    const max = Math.max(0, this.worldH - vh);
    if (stop <= 0) return max;
    return Phaser.Math.Clamp(this.floorBase(stop - 1) - vh * 0.6, 0, max);
  }

  buildWorld() {
    this.builtW = W;
    this.floors = []; this.flyers = [];
    const vh = this.scale.height;
    this.worldH = Math.max(GROUND_H + FLOORS.length * FLOOR_H + TOP_PAD, vh + 200);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, this.worldH);
    this.targetStop = 0;
    cam.scrollY = this.anchor(0);

    this.sky = this.add.image(W / 2, vh / 2, 'sky').setScrollFactor(0).setDepth(-100);
    this.rays = this.add.image(W * 0.9, vh * 0.1, 'rays').setScrollFactor(0).setDepth(-98).setScale(3.4).setAlpha(0.16).setBlendMode(Phaser.BlendModes.ADD);
    this.sun = this.add.image(W * 0.9, vh * 0.1, 'sun').setScrollFactor(0).setDepth(-97).setScale(2.2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
    this.tweens.add({ targets: this.sun, scale: 2.5, alpha: 0.45, duration: 3800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.rays, alpha: 0.26, duration: 5200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // thân đậu thần chọc trời
    // ảnh gồm cả lá hai bên → lấy trọn bề ngang ảnh để không cắt cụt lá
    const tf = this.textures.getFrame('trunk');
    const fullW = TRUNK_W / 0.62;
    const ts = fullW / tf.width;
    this.add.tileSprite(TRUNK_X, 0, fullW, this.worldH - 120, 'trunk').setOrigin(0.5, 0).setDepth(6).setTileScale(ts, ts);

    this.buildGround();
    for (let fi = 0; fi < FLOORS.length; fi++) this.floors.push(this.buildFloor(fi));

    const tb = this.floorBase(FLOORS.length) + 130;
    this.topSign = this.add.container((POT_X0 + potX1()) / 2, tb).setDepth(20);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.85).fillRoundedRect(-300, -58, 600, 116, 58);
    g.lineStyle(4, 0xc9c2ff, 0.9).strokeRoundedRect(-300, -58, 600, 116, 58);
    this.topSign.add([g, this.add.text(0, 0, 'Đậu thần vẫn đang vươn cao…', { fontFamily: FONT, fontSize: '40px', color: '#7a6fc4', fontStyle: '700' }).setOrigin(0.5)]);
    this.tweens.add({ targets: this.topSign, y: tb - 14, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    this.pollen = this.add.particles(0, 0, 'softdot', {
      x: { min: 0, max: W }, y: { min: 0, max: this.worldH },
      lifespan: 9000, speedX: { min: -12, max: 22 }, speedY: { min: -28, max: -8 },
      scale: { min: 0.25, max: 0.6 },
      alpha: { onEmit: () => 0, onUpdate: (_p: any, _k: any, t: number) => Math.sin(t * Math.PI) * 0.75 },
      tint: [0xfffbe0, 0xffffff, 0xfff1a8], frequency: 90, blendMode: 'ADD',
    }).setDepth(70);
    this.leafFx = this.add.particles(0, 0, 'dot', {
      speed: { min: 160, max: 420 }, angle: { min: 200, max: 340 }, gravityY: 900,
      lifespan: 750, scale: { start: 1.1, end: 0.2 }, rotate: { min: 0, max: 360 },
      tint: [0x7fdc5a, 0xb4f08e, 0x5ccc4c, 0xffe08a], emitting: false,
    }).setDepth(60);
    this.sparkFx = this.add.particles(0, 0, 'sparkle', {
      speed: { min: 60, max: 240 }, lifespan: 650, scale: { start: 0.9, end: 0 },
      tint: [0xfff6b0, 0xffffff, 0xffe08a], rotate: { min: 0, max: 180 }, emitting: false, blendMode: 'ADD',
    }).setDepth(61);
    this.confettiFx = this.add.particles(0, 0, 'dot', {
      speed: { min: 400, max: 1100 }, angle: { min: 230, max: 310 }, gravityY: 1300,
      lifespan: 2200, scale: { start: 1.6, end: 0.8 }, rotate: { min: 0, max: 360 },
      tint: [0xff6b8a, 0xffd36a, 0x6ec1ff, 0x8ed873, 0xb79cff], emitting: false,
    }).setDepth(200).setScrollFactor(0);

    for (let i = 0; i < 2; i++) {
      const img = this.add.image(POT_X0 + 200 + i * 500, this.worldH - 500, 'bfly0').setDepth(85).setScale(texScale(this, 'bfly0') * 1.35);
      this.flyers.push({ img, kind: 'bfly', t: 0, vx: 0, y0: 0, tx: img.x, ty: img.y, retarget: 0, frame: 0 });
    }
    this.layout();
  }

  potKey(fi: number, pi: number) { const p = S.floors[fi].pots[pi]; return potTexKey(p.pt ?? 0, p.ev); }

  // ======================= TẦNG MẶT ĐẤT =======================
  buildGround() {
    this.ground = [];
    const gy = this.worldH;
    const gf = this.textures.getFrame('ground');
    const gs = 460 / gf.height;
    this.add.image(W / 2, gy + 30, 'ground').setOrigin(0.5, 1).setScale(Math.max(gs, (W + 40) / gf.width)).setDepth(7);
    const x0 = POT_X0 - 20, x1 = W - 250, span = x1 - x0;
    const bh = Phaser.Math.Clamp(span * 0.24, 200, 300);
    const feet = gy - GROUND_FEET;
    const spec: [GroundView['kind'], string, number, number][] = [
      ['shop', 'g_shop', 0.09, 1], ['deco', 'g_deco', 0.33, 1.02], ['may', 'npc_may', 0.5, 0.62],
      ['barn', 'g_barn', 0.68, 1.05], ['gau', 'npc_gau', 0.84, 0.66], ['post', 'g_post', 0.97, 0.9],
    ];
    const LABEL: Record<string, string> = { shop: 'Cửa hàng', deco: 'Nhà trang trí', barn: 'Kho', post: 'Giao hàng' };
    for (const [kind, tex, fx, hs] of spec) {
      const x = x0 + span * fx;
      const y = feet + (kind === 'may' || kind === 'gau' ? 8 : 0);
      const img = this.add.image(x, y, tex).setOrigin(0.5, 1).setDepth(kind === 'may' || kind === 'gau' ? 13 : 12);
      const s = bh * hs / img.height;
      img.setScale(s);
      const g: GroundView = { kind, img, x, y, w: img.width * s, h: img.height * s, s };
      if (LABEL[kind]) {
        const t = this.add.text(x, y + 22, LABEL[kind], { fontFamily: FONT, fontSize: '28px', color: '#fff8e6', fontStyle: '800', stroke: '#6a3a14', strokeThickness: 7 }).setOrigin(0.5).setDepth(14);
        void t;
      }
      if (kind === 'post' || kind === 'barn') {
        const b = this.add.container(x, y - g.h - 40).setDepth(43).setVisible(false);
        const bg = this.add.graphics();
        bg.fillStyle(0xffffff, 1).fillCircle(0, 0, 40); bg.lineStyle(5, kind === 'post' ? 0x4aaa3a : 0xd8452e, 1).strokeCircle(0, 0, 40);
        bg.fillStyle(0xffffff, 1).fillTriangle(-11, 34, 11, 34, 0, 54);
        const ic = this.add.image(0, -2, kind === 'post' ? 'ic_cart' : 'ic_crate');
        ic.setScale(60 / Math.max(ic.width, ic.height));
        b.add([bg, ic]);
        this.tweens.add({ targets: b, y: b.y - 14, duration: 850, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
        g.bubble = b;
      }
      this.ground.push(g);
    }
  }

  buildFloor(fi: number): FloorView {
    const base = this.floorBase(fi);
    const x0 = POT_X0 - 140, x1 = W - 180;
    const cx = (x0 + x1) / 2;
    // nhánh đậu thần đỡ tầng mây (mọc ra từ thân)
    const bw = x1 - TRUNK_X + 60;
    const branch = this.add.image(TRUNK_X - 40, base + BRANCH_Y, 'branch').setOrigin(0, 0.5).setDepth(9);
    branch.setDisplaySize(bw, 190);
    const cloud = this.add.image(cx, base + CLOUD_TOP, 'floor').setOrigin(0.5, 0).setDepth(10);
    cloud.displayWidth = x1 - x0; cloud.displayHeight = (x1 - x0) * 187 / 1600;

    const pots: PotView[] = [];
    const sl = slot();
    for (let pi = 0; pi < POTS_PER_FLOOR; pi++) {
      const x = POT_X0 + sl * (pi + 0.5);
      const key = this.potKey(fi, pi);
      const sc = this.potSc(key);
      const back = this.add.image(x, base, key).setOrigin(0.5, 1).setDepth(20).setScale(sc);
      const pot = this.add.image(x, base, key).setOrigin(0.5, 1).setDepth(30).setScale(sc);
      const soil = this.add.image(x, base, 'soilcap1').setDepth(21).setVisible(false);
      const rig: Rig = { rope: null, seed: null, glow: null, h: 0, base: 1, bend: 0, vel: 0, ph: Math.random() * 6.28, amp: 0, pop: { sx: 1, sy: 1 }, nextHop: 0 };
      const plus = this.add.text(x + 56, base - 8, '', { fontFamily: FONT, fontSize: '28px', color: '#ffe46a', fontStyle: '800', stroke: '#8a2ab8', strokeThickness: 7 }).setOrigin(0.5).setDepth(31);
      const aura = this.add.image(x, base - 50, 'glow').setDepth(19).setBlendMode(Phaser.BlendModes.ADD).setVisible(false);
      const pv: PotView = { fi, pi, x, base, pot, back, key, rig, shown: '', soil, plus, aura, bug: null, bugId: '', bugPh: Math.random() * 6.28 };
      this.applyPotCrop(pv);
      pots.push(pv);
    }
    // khoảng trời ngay dưới tầng mây: một hàng đồ trang trí treo thẳng hàng với các chậu
    const tether = this.add.graphics().setDepth(8);
    const decor: DecorView[] = [];
    for (let si = 0; si < DECOR_SLOTS; si++) {
      const x = decorX(si);
      const plus = this.add.image(x, base + DECOR_Y, 'plus').setDepth(10).setAlpha(0.55).setScale(0.8);
      decor.push({ si, x, plus, item: null, head: null, id: null, ph: si * 1.3 + fi * 0.7 });
    }
    const badge = this.add.container(badgeX(), base + 30).setDepth(40);
    const bg = this.add.graphics();
    bg.fillStyle(0x6a5fd0, 0.25).fillRoundedRect(-58, -30, 120, 66, 33);
    bg.fillStyle(0xffffff, 1).fillRoundedRect(-60, -34, 120, 66, 33);
    bg.lineStyle(4, 0xc9c2ff, 1).strokeRoundedRect(-60, -34, 120, 66, 33);
    badge.add([bg, this.add.image(-26, -2, 'sprout').setScale(texScale(this, 'sprout') * 0.5),
      this.add.text(20, -1, String(fi + 1), { fontFamily: FONT, fontSize: '44px', color: '#5a4fb8', fontStyle: '800' }).setOrigin(0.5)]);

    // nhà sản xuất của tầng
    let build: BuildView | undefined;
    const rec = RECIPES.find(r => r.floor === fi);
    if (rec) {
      const img = this.add.image(buildX(), base + 6, rec.building).setOrigin(0.5, 1).setDepth(28);
      img.setScale(Math.min(220 / img.width, 210 / img.height));
      const bar = this.add.graphics().setDepth(41);
      const bubble = this.add.container(buildX(), base - 230).setDepth(42);
      const bb = this.add.graphics();
      bb.fillStyle(0xffffff, 1).fillCircle(0, 0, 44); bb.lineStyle(5, 0xe09a1a, 1).strokeCircle(0, 0, 44);
      bb.fillStyle(0xffffff, 1).fillTriangle(-12, 38, 12, 38, 0, 58);
      const icon = this.add.image(0, -2, `item_${rec.out}`).setScale(texScale(this, `item_${rec.out}`) * 0.7);
      bubble.add([bb, icon]);
      this.tweens.add({ targets: bubble, y: base - 244, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      build = { img, bar, bubble, icon, state: '' };
    }
    // trợ thủ
    const hx = POT_X0 - 75;
    const himg = this.add.image(hx, base + 4, `helper${fi}`).setOrigin(0.5, 1).setDepth(32);
    himg.setScale(Math.min(110 / himg.width, 120 / himg.height));
    const plus = this.add.container(hx, base - 140).setDepth(33);
    const pg = this.add.graphics();
    pg.fillStyle(0xffffff, 0.95).fillCircle(0, 0, 26); pg.lineStyle(4, 0x4aaa3a, 1).strokeCircle(0, 0, 26);
    pg.fillStyle(0x4aaa3a, 1).fillRoundedRect(-14, -4, 28, 8, 3).fillRoundedRect(-4, -14, 8, 28, 3);
    plus.add(pg);
    this.tweens.add({ targets: plus, scale: { from: 0.9, to: 1.08 }, duration: 800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    const helper: HelperView = { img: himg, hired: false, busy: false, homeX: hx, plus };

    const fv: FloorView = { fi, base, off: 0, cloud, branch, pots, decor, tether, badge, build, helper };
    if (!S.floors[fi].open) this.makeSign(fv);
    return fv;
  }

  potSc(key: string) { return potScale() * texScale(this, key) * potNorm(key); }
  mouth(key: string) { return POT_MOUTH[key.slice(4)] ?? [0.5, 0.2]; }
  applyPotCrop(pv: PotView) {
    const f = this.textures.getFrame(pv.key);
    const cut = Math.round(f.height * this.mouth(pv.key)[1]);
    pv.back.setCrop(0, 0, f.width, cut);
    pv.pot.setCrop(0, cut, f.width, f.height - cut);
    const sl = S.floors[pv.fi].pots[pv.pi].sl ?? 0;
    pv.soil.setVisible(sl > 0);
    if (sl > 0) {
      pv.soil.setTexture(`soilcap${sl}`);
      const w = Math.min(f.width * pv.pot.scaleX * 0.5, 74);
      pv.soil.setScale(w / 120);
    }
  }
  // khoảng cách từ đáy chậu tới mặt đất trong chậu, và độ lệch ngang của miệng chậu
  plantY(pv: PotView) {
    const f = this.textures.getFrame(pv.key);
    return f.height * this.potSc(pv.key) * (1 - this.mouth(pv.key)[1]) - 4;
  }
  plantX(pv: PotView) {
    const f = this.textures.getFrame(pv.key);
    return pv.x + (this.mouth(pv.key)[0] - 0.5) * f.width * this.potSc(pv.key);
  }

  makeSign(fv: FloorView) {
    const d = FLOORS[fv.fi];
    const c = this.add.container((POT_X0 + potX1()) / 2, fv.base - 110).setDepth(50);
    const g = this.add.graphics();
    g.fillStyle(0x6b5fc4, 0.18).fillRoundedRect(-262, -84, 524, 184, 42);
    g.fillStyle(0xffffff, 0.97).fillRoundedRect(-260, -92, 520, 180, 40);
    g.lineStyle(5, 0xc9c2ff, 1).strokeRoundedRect(-260, -92, 520, 180, 40);
    const lock = this.add.image(-180, -2, 'lock').setScale(texScale(this, 'lock') * 1.1);
    const t1 = this.add.text(-110, -50, `Tầng ${fv.fi + 1}`, { fontFamily: FONT, fontSize: '50px', color: '#4b3f9e', fontStyle: '800' });
    const t2 = this.add.text(-110, 12, `Cấp ${d.level}  ·  ${d.cost} xu`, { fontFamily: FONT, fontSize: '36px', color: '#7a6fc4', fontStyle: '700' });
    c.add([g, lock, t1, t2]);
    // vật phẩm cần để mở tầng
    const mats = Object.keys(d.mats);
    mats.forEach((m, i) => {
      const ic = this.add.image(-60 + i * 74 - (mats.length - 1) * 37 + 60, 118, `mat_${m}`);
      ic.setScale(56 / Math.max(ic.width, ic.height));
      c.add(ic);
    });
    this.tweens.add({ targets: lock, angle: { from: -8, to: 8 }, duration: 900, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    fv.sign = c;
  }

  layout() {
    if (this.builtW && this.builtW !== W) { this.ready = false; this.scene.restart(); return; }
    const vh = this.scale.height;
    const sf = this.textures.getFrame('sky');
    this.sky.setPosition(W / 2, vh / 2).setScale(Math.max(W / sf.width, vh / sf.height));
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, Math.max(this.worldH, vh));
    cam.scrollY = Phaser.Math.Clamp(cam.scrollY, 0, Math.max(0, this.worldH - vh));
  }

  // ======================= CẬP NHẬT HIỂN THỊ =======================
  refreshAll(force = false) {
    if (!this.ready) return;
    // ảnh chậu/cây chưa tải → tải xong mới vẽ lại
    if (ensureTextures(this, [...this.neededTex()], () => this.refreshAll(true))) return;
    const now = Date.now();
    for (const fv of this.floors) {
      const open = S.floors[fv.fi].open;
      fv.cloud.setAlpha(open ? 1 : 0.75);
      for (const pv of fv.pots) {
        // đổi hình chậu khi nâng cấp chậu/đất
        const key = this.potKey(fv.fi, pv.pi);
        const p = S.floors[fv.fi].pots[pv.pi];
        const sk = `${key}|${p.sl ?? 0}`;
        if (sk !== pv.pot.getData('sk')) {
          const first = pv.pot.getData('sk') === undefined;
          pv.pot.setData('sk', sk);
          pv.key = key;
          const sc = this.potSc(key);
          pv.pot.setTexture(key).setScale(sc); pv.back.setTexture(key).setScale(sc);
          this.applyPotCrop(pv);
          if (!first) { this.sparkFx.explode(16, pv.x, pv.base - 60); pv.shown = '__'; }
        }
        pv.pot.setAlpha(open ? 1 : 0.35);
        const lv = p.ev ? evLevel(p.ev) : 0;
        pv.plus.setText(lv ? ROMAN[lv] : '').setVisible(open);
        const missing = p.ev && open ? lv - potArtLevel(p.ev) : 0;
        pv.aura.setVisible(missing > 0);
        if (missing > 0) pv.aura.setTint([0xfff0a0, 0xffd060, 0xffb0ff, 0xa0f0ff][Math.min(3, lv - 2)]).setData('lv', lv);
        this.syncBug(pv, open ? p.bug ?? '' : '');
        const k = open && p.c ? `${p.c}:${stage(p, now)}` : '';
        if (k === pv.shown && !force) continue;
        const prev = pv.shown;
        pv.shown = k;
        this.setPlant(pv, p.c, p.c ? stage(p, now) : -1, prev !== '' && prev !== '__' && k !== '' && !force, prev === '' && k !== '' && !force);
      }
      this.syncDecor(fv, open);
      if (open && fv.sign) { fv.sign.destroy(); fv.sign = undefined; }
      if (!open && !fv.sign) this.makeSign(fv);
      // nhà sản xuất
      if (fv.build) {
        const b = fv.build;
        b.img.setAlpha(open ? 1 : 0.35);
        const st = buildState(fv.fi, now);
        const state = !open ? 'locked' : st!.state;
        b.bar.clear();
        if (state === 'work') {
          const bx = buildX() - 70, by = fv.base + fv.off - 228;
          b.bar.fillStyle(0x000000, 0.35).fillRoundedRect(bx - 3, by - 3, 146, 22, 11);
          b.bar.fillStyle(0xffffff, 1).fillRoundedRect(bx, by, 140, 16, 8);
          b.bar.fillStyle(0x4aaa3a, 1).fillRoundedRect(bx, by, Math.max(16, 140 * st!.pr), 16, 8);
        }
        if (state !== b.state) {
          b.bubble.setVisible(state === 'done' || state === 'idle');
          b.bubble.setAlpha(state === 'idle' ? 0.55 : 1);
          b.icon.setTint(state === 'idle' ? 0xbbbbbb : 0xffffff);
          if (state === 'done') this.sparkFx.explode(12, buildX(), fv.base - 150);
          b.state = state;
        }
      }
      // trợ thủ
      const hired = !!S.helpers[fv.fi];
      const hv = fv.helper;
      hv.img.setVisible(open && hired);
      hv.plus.setVisible(open && !hired && S.level >= HELPERS[fv.fi].level);
      if (hired !== hv.hired || force) {
        hv.hired = hired;
        if (hired) hv.img.clearTint().setAlpha(1);
      }
    }
    for (const g of this.ground) {
      if (g.kind === 'post') g.bubble?.setVisible(S.orders.some(o => o.order && canDeliver(o.order)));
      if (g.kind === 'barn') g.bubble?.setVisible(invCount() >= cap());
    }
  }

  // ---- côn trùng trên cây ----
  syncBug(pv: PotView, id: string) {
    if (id === pv.bugId) return;
    const old = pv.bug;
    if (old) {
      // côn trùng bay đi (bị trợ thủ đuổi / thu hoạch)
      pv.bug = null;
      if (!old.getData('caught')) this.tweens.add({ targets: old, x: old.x + 260, y: old.y - 320, alpha: 0, angle: 30, duration: 900, ease: 'Quad.in', onComplete: () => old.destroy() });
    }
    pv.bugId = id;
    if (!id) return;
    const key = `bug_${id}`;
    const b = this.add.image(pv.x, pv.base - 120, key).setDepth(34);
    b.setScale(texScale(this, key) * 0.95);
    b.setAlpha(0);
    this.tweens.add({ targets: b, alpha: 1, duration: 400 });
    pv.bug = b;
  }
  animateBugs() {
    const t = this.clock;
    for (const fv of this.floors) for (const pv of fv.pots) {
      const b = pv.bug; if (!b || b.getData('caught')) continue;
      const by = fv.base + fv.off;
      const px = this.plantX(pv);
      const top = by - this.plantY(pv);
      const ph = pv.bugPh;
      if (FLYING_BUGS.has(pv.bugId)) {
        b.x = px + Math.sin(t * 1.3 + ph) * 46;
        b.y = top - 110 + Math.sin(t * 2.6 + ph) * 22;
        b.setFlipX(Math.cos(t * 1.3 + ph) < 0);
        b.setAngle(Math.sin(t * 9 + ph) * 6);
        if (pv.bugId === 'firefly') b.setTint(Math.sin(t * 4 + ph) > 0 ? 0xffffaa : 0xffffff);
      } else {
        // bò qua lại trên thân cây
        const k = Math.sin(t * 0.7 + ph);
        b.x = px + k * 26;
        b.y = top - 50 - Math.abs(Math.sin(t * 0.35 + ph)) * 50;
        b.setFlipX(Math.cos(t * 0.7 + ph) < 0);
        b.setAngle(Math.sin(t * 6 + ph) * 4);
      }
      b.setScale(texScale(this, `bug_${pv.bugId}`) * (0.95 + Math.sin(t * 5 + ph) * 0.04));
    }
  }

  // ---- đồ trang trí dưới tầng mây ----
  syncDecor(fv: FloorView, open: boolean) {
    for (const d of fv.decor) {
      const id = open ? S.decor[fv.fi]?.[d.si] ?? null : null;
      d.plus.setVisible(open && !id);
      if (id === d.id) continue;
      d.item?.destroy(); d.head?.destroy(); d.item = d.head = null;
      d.id = id;
      if (!id) continue;
      if (id === 'dc_pinwheel') {
        const s = 150 / 260;
        d.item = this.add.image(d.x, 0, 'dc_pinwheel_stick').setOrigin(0.5, 1).setDepth(10).setScale(s);
        d.head = this.add.image(d.x, 0, 'dc_pinwheel_head').setOrigin(0.498, 0.554).setDepth(11).setScale(s);
      } else {
        d.item = this.add.image(d.x, 0, id).setOrigin(0.5, 0.5).setDepth(10);
        d.item.setScale(Math.min(132 / d.item.width, 132 / d.item.height));
      }
      this.sparkFx.explode(10, d.x, fv.base + DECOR_Y);
    }
  }

  clearRig(r: Rig) {
    r.rope?.destroy(); r.rope = null;
    r.seed?.destroy(); r.seed = null;
    if (r.glow) { this.tweens.killTweensOf(r.glow); r.glow.destroy(); r.glow = null; }
    this.tweens.killTweensOf(r.pop);
    r.pop.sx = r.pop.sy = 1;
  }

  setPlant(pv: PotView, crop: string | null, st: number, grew: boolean, planted: boolean) {
    const r = pv.rig;
    this.clearRig(r);
    if (!crop || st < 0) return;
    const y = pv.pot.y - this.plantY(pv);
    const px = this.plantX(pv);
    const mul = plantMul();
    if (st === 0) {
      const sc = STAGE_BASE[0] * mul * texScale(this, 'seed');
      r.seed = this.add.image(px, y + 8, 'seed').setOrigin(0.5, 0.75).setDepth(25).setScale(sc);
      if (planted) { r.seed.setScale(0); this.tweens.add({ targets: r.seed, scale: sc, duration: 380, ease: 'Back.out' }); }
      return;
    }
    const tex = st === 1 ? 'sprout' : st === 2 ? youngTex(crop) : `ripe_${crop}`;
    const h = this.textures.getFrame(tex).height;
    if (this.webgl) {
      const pts: Phaser.Types.Math.Vector2Like[] = [];
      for (let i = 0; i < ROPE_N; i++) pts.push({ x: 0, y: -h + (h * i) / (ROPE_N - 1) });
      r.rope = this.add.rope(px, y, tex, undefined, pts as any, false).setDepth(25);
    } else {
      // máy không có WebGL: dùng ảnh thường, lắc bằng góc nghiêng
      r.rope = this.add.image(px, y, tex).setOrigin(0.5, 1).setDepth(25);
    }
    r.h = h;
    r.base = STAGE_BASE[st] * mul * texScale(this, tex);
    r.amp = STAGE_AMP[st] * (st === 3 ? CROP_AMP[crop] ?? 1 : 1) / r.base * 0.62;
    r.nextHop = this.clock + 2 + Math.random() * 4;
    r.rope.setScale(r.base);
    if (grew || planted) {
      r.pop.sx = 1.28; r.pop.sy = 0.5;
      this.tweens.add({ targets: r.pop, sy: 1, duration: 620, ease: 'Back.out', easeParams: [2.6] });
      this.tweens.add({ targets: r.pop, sx: 1, duration: 520, ease: 'Back.out', easeParams: [2] });
      r.vel += (Math.random() < 0.5 ? -1 : 1) * 90;
      this.leafFx.explode(6, pv.x, y - 40);
    }
    if (st === 3) {
      const gl = this.add.image(px, y - h * r.base * 0.55, 'glow').setDepth(24).setBlendMode(Phaser.BlendModes.ADD).setScale(0.62).setAlpha(0.18).setTint(0xffe9a0);
      r.glow = gl;
      this.tweens.add({ targets: gl, alpha: 0.38, scale: 0.72, duration: 1100 + Math.random() * 400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
      if (grew) this.sparkFx.explode(10, pv.x, y - 90);
    }
  }

  animatePlants(dt: number) {
    const t = this.clock, g = this.gust, k = 70, c = 7.5;
    for (const fv of this.floors) {
      const by = fv.base + fv.off;
      for (const pv of fv.pots) {
        pv.pot.y = by;
        pv.plus.y = by - 14;
        if (pv.aura.visible) { const lv = pv.aura.getData('lv') ?? 2; pv.aura.setPosition(pv.x, by - 45).setScale(0.75 + lv * 0.08 + Math.sin(t * 2 + pv.pi) * 0.04).setAlpha(0.25 + lv * 0.07); }
        pv.back.setPosition(pv.pot.x, by).setScale(pv.pot.scaleX, pv.pot.scaleY).setAlpha(pv.pot.alpha);
        const r = pv.rig;
        const y = by - this.plantY(pv);
        const px = this.plantX(pv);
        if (pv.soil.visible) pv.soil.setPosition(px, y - 2);
        if (r.seed) r.seed.setPosition(px, y + 8);
        if (!r.rope) continue;
        const gx = Math.exp(-(((pv.x - g.x) / 200) ** 2));
        const wind = r.amp * (0.6 * Math.sin(t * 1.15 + pv.x * 0.0055 + r.ph) + 0.25 * Math.sin(t * 2.4 + r.ph * 1.7) + 0.2) + gx * r.amp * 2.4;
        r.vel += (k * (wind - r.bend) - c * r.vel) * dt;
        r.bend += r.vel * dt;
        if (r.glow && t > r.nextHop) {
          r.nextHop = t + 3 + Math.random() * 5;
          this.tweens.add({ targets: r.pop, sy: { from: 0.86, to: 1 }, sx: { from: 1.1, to: 1 }, duration: 520, ease: 'Back.out', easeParams: [3] });
          r.vel += (Math.random() < 0.5 ? -1 : 1) * 60;
        }
        if (r.rope instanceof Phaser.GameObjects.Rope) {
          const pts = r.rope.points as any[];
          for (let i = 0; i < ROPE_N; i++) {
            const s = 1 - i / (ROPE_N - 1);
            const dx = r.bend * s ** 1.7 + Math.sin(t * 6.2 + i * 0.9 + r.ph) * 0.9 * s;
            pts[i].x = dx;
            pts[i].y = (-r.h + (r.h * i) / (ROPE_N - 1)) + Math.abs(dx) * 0.22 * s;
          }
          r.rope.setDirty();
        } else {
          r.rope.setAngle(r.bend * 0.18);
        }
        r.rope.setPosition(px, y);
        r.rope.setScale(r.base * r.pop.sx, r.base * r.pop.sy);
        if (r.glow) r.glow.setPosition(px + r.bend * r.base * 0.5, y - r.h * r.base * 0.55);
      }
      fv.cloud.y = by + CLOUD_TOP;
      fv.branch.y = by + BRANCH_Y;
      const open = S.floors[fv.fi].open;
      fv.tether.clear();
      for (const d of fv.decor) {
        if (!open) continue;
        const gust = Math.exp(-(((d.x - g.x) / 220) ** 2));
        const def = d.id ? DECOR[d.id] : null;
        let dx = Math.sin(t * 0.9 + d.ph) * 3, dy = Math.sin(t * 1.3 + d.ph) * 6, ang = 0;
        if (def?.fx === 'float') { dy *= 1.8; ang = Math.sin(t * 1.2 + d.ph) * 8 + gust * 18; }
        else if (def?.fx === 'sway' || def?.fx === 'spin') ang = Math.sin(t * 1.4 + d.ph) * 4 + gust * 12;
        const cy = by + DECOR_Y + dy;
        d.plus.setPosition(d.x, cy);
        if (!d.id) continue;
        // sợi dây mảnh treo món trang trí vào đáy mây
        const tx = d.x + dx, ty = cy - 66;
        fv.tether.lineStyle(3, 0xfff1c4, 0.85);
        fv.tether.lineBetween(d.x, by + 118, tx, ty);
        fv.tether.fillStyle(0xffd76a, 1).fillCircle(tx, ty, 5);
        if (d.item && !d.head) {
          if (def?.fx === 'glow') d.item.setAlpha(0.85 + Math.sin(t * 2 + d.ph) * 0.15);
          d.item.setPosition(tx, cy).setAngle(ang);
        }
        if (d.head && d.item) {
          // chong chóng: cán tre treo dưới dây, cánh quay theo gió
          const s = d.head.scaleY;
          d.head.setPosition(tx, ty + 10 + 84 * s);
          d.item.setPosition(tx, ty + 10 + 258 * s).setAngle(ang * 0.5);
          d.head.angle += 2.2 + gust * 14 + Math.max(0, Math.sin(t * 0.4 + d.ph)) * 3;
        }
      }
      fv.badge.y = by + 30;
      if (fv.sign) fv.sign.y = by - 110;
      if (fv.build) fv.build.img.y = by + 6;
      const hv = fv.helper;
      hv.plus.y = by - 150;
      if (!hv.busy) { hv.img.y = by + 4 - Math.abs(Math.sin(t * (hv.hired ? 3 : 1.2) + fv.fi)) * (hv.hired ? 10 : 3); }
    }
  }

  pushPlants(wx: number, wy: number, dx: number) {
    for (const fv of this.floors) {
      if (Math.abs(wy - (fv.base - 120)) > 170) continue;
      for (const pv of fv.pots) {
        const r = pv.rig; if (!r.rope) continue;
        const d = Math.abs(pv.x - wx);
        if (d < 90) r.vel += Phaser.Math.Clamp(dx, -40, 40) * 9 * (1 - d / 90) / Math.max(0.6, r.base * 1.5);
      }
    }
  }

  ambientSparkle() {
    if (!this.ready) return;
    const ripe: PotView[] = [];
    const cam = this.cameras.main;
    for (const fv of this.floors) for (const pv of fv.pots)
      if (pv.rig.glow && pv.base > cam.scrollY && pv.base - 200 < cam.scrollY + this.scale.height) ripe.push(pv);
    if (!ripe.length) return;
    const pv = Phaser.Utils.Array.GetRandom(ripe);
    const sp = this.add.image(pv.x + Phaser.Math.Between(-50, 50), pv.base - Phaser.Math.Between(90, 210), 'sparkle')
      .setDepth(55).setScale(0).setTint(0xfff3a8).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: sp, scale: { from: 0, to: 0.6 }, angle: 90, duration: 380, yoyo: true, ease: 'Sine.inOut', onComplete: () => sp.destroy() });
  }

  // ======================= TRỢ THỦ =======================
  runHelpers() {
    if (!this.ready) return;
    const acts = tickHelpers();
    const byFloor = new Map<number, number[]>();
    for (const a of acts) { if (!byFloor.has(a.fi)) byFloor.set(a.fi, []); byFloor.get(a.fi)!.push(a.pi); }
    for (const [fi, pis] of byFloor) {
      const fv = this.floors[fi]; const hv = fv.helper;
      if (hv.busy) continue;
      hv.busy = true;
      const targets = [...new Set(pis)].slice(0, 6).sort((a, b) => a - b);
      const steps: Phaser.Types.Tweens.TweenBuilderConfig[] = [];
      for (const pi of targets) {
        const pv = fv.pots[pi];
        steps.push({
          targets: hv.img, x: pv.x - 40, y: fv.base + fv.off - 30, duration: 260, ease: 'Quad.inOut',
          onStart: () => hv.img.setFlipX(pv.x - 40 < hv.img.x),
          onComplete: () => {
            this.leafFx.explode(6, pv.x, pv.base - 100); this.sparkFx.explode(4, pv.x, pv.base - 120);
            const cam = this.cameras.main;
            const crop = S.floors[fi].pots[pi].c;
            if (crop) this.flyIcon(itemTex(crop), { x: pv.x - cam.scrollX, y: pv.base - 150 - cam.scrollY }, 'kho');
          },
        });
      }
      steps.push({ targets: hv.img, x: hv.homeX, y: fv.base + fv.off + 4, duration: 420, ease: 'Quad.inOut', onStart: () => hv.img.setFlipX(true), onComplete: () => { hv.img.setFlipX(false); hv.busy = false; } });
      this.tweens.chain({ tweens: steps });
      if (fi === this.nearestFloor()) sfx.harvest();
    }
  }

  // ======================= SINH VẬT =======================
  spawnBird() {
    if (!this.ready) return;
    const cam = this.cameras.main;
    const ltr = Math.random() < 0.5;
    const y = cam.scrollY + Phaser.Math.Between(200, Math.max(260, this.scale.height * 0.45));
    const img = this.add.image(ltr ? -80 : W + 80, y, 'bird0').setDepth(90).setScale(texScale(this, 'bird0') * Phaser.Math.FloatBetween(0.7, 0.95)).setFlipX(!ltr);
    this.flyers.push({ img, kind: 'bird', t: 0, vx: (ltr ? 1 : -1) * Phaser.Math.Between(170, 240), y0: y, tx: 0, ty: 0, retarget: 0, frame: 0 });
  }
  animateFlyers(dt: number) {
    const t = this.clock;
    for (let i = this.flyers.length - 1; i >= 0; i--) {
      const f = this.flyers[i];
      f.t += dt;
      if (f.kind === 'bird') {
        f.img.x += f.vx * dt;
        f.img.y = f.y0 + Math.sin(f.t * 3) * 22;
        const fr = Math.floor(f.t * 7) % 2;
        if (fr !== f.frame) { f.frame = fr; f.img.setTexture(fr ? 'bird1' : 'bird0'); }
        f.img.setAngle(Math.cos(f.t * 3) * 6 * Math.sign(f.vx));
        if (f.img.x < -150 || f.img.x > W + 150) { f.img.destroy(); this.flyers.splice(i, 1); }
      } else {
        if (t > f.retarget) {
          f.retarget = t + 1.6 + Math.random() * 2;
          const opts: PotView[] = [];
          for (const fv of this.floors) for (const pv of fv.pots) if (pv.rig.rope && S.floors[fv.fi].open) opts.push(pv);
          const pv = opts.length ? Phaser.Utils.Array.GetRandom(opts) : this.floors[0].pots[Phaser.Math.Between(0, POTS_PER_FLOOR - 1)];
          f.tx = pv.x + Phaser.Math.Between(-60, 60);
          f.ty = pv.base - Phaser.Math.Between(150, 300);
        }
        const dx = f.tx - f.img.x, dy = f.ty - f.img.y;
        f.img.x += dx * Math.min(1, dt * 0.9) + Math.sin(f.t * 5) * 0.8;
        f.img.y += dy * Math.min(1, dt * 0.9) + Math.cos(f.t * 7.3) * 1.4;
        f.img.setFlipX(dx < 0);
        const fr = Math.floor(f.t * 11) % 2;
        if (fr !== f.frame) { f.frame = fr; f.img.setTexture(fr ? 'bfly1' : 'bfly0'); }
      }
    }
  }

  // ======================= CUỘN TẦNG (lăn chuột / vuốt) =======================
  nearestStop(scrollY = this.cameras.main.scrollY) {
    let best = 0, bd = Infinity;
    for (let i = 0; i <= FLOORS.length; i++) { const d = Math.abs(this.anchor(i) - scrollY); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  nearestFloor() { return Math.max(0, this.nearestStop() - 1); }
  goStop(st: number, dur?: number) {
    st = Phaser.Math.Clamp(st, 0, FLOORS.length);
    const cam = this.cameras.main;
    const target = this.anchor(st);
    this.targetStop = st;
    this.camTween?.stop();
    const dist = Math.abs(target - cam.scrollY);
    this.camTween = this.tweens.add({ targets: cam, scrollY: target, duration: dur ?? Phaser.Math.Clamp(360 + dist * 0.4, 360, 900), ease: 'Cubic.out', onComplete: () => { this.camTween = null; } });
    this.game.events.emit('floor', st, this.topStop());
  }
  stepStops(n: number) {
    const from = this.camTween ? this.targetStop : this.nearestStop();
    this.goStop(from + n);
  }
  // Lăn chuột: MỖI lần lăn chỉ đi đúng MỘT tầng (mặt đất → 1 → 2 → 3 …), không nhảy cóc.
  // Lăn liên tục thì cứ hết khoảng khóa mới sang thêm một tầng; quán tính bàn di chuột (giảm dần) bị bỏ qua.
  onWheel(dy: number) {
    bridge.ui.hideTip();
    if (Math.abs(dy) < 2) return;
    const w = this.wheel, now = performance.now();
    const a = Math.abs(dy);
    if (now - w.last > 180) w.armed = true;                          // bắt đầu một cú lăn mới
    else if (now > w.lockUntil && a >= w.lastAbs * 0.9 && a >= 40) w.armed = true;   // vẫn đang lăn đều tay
    w.last = now; w.lastAbs = a;
    if (!w.armed || now < w.lockUntil) return;
    w.armed = false;
    w.lockUntil = now + 560;
    this.stepStops(-Math.sign(dy));
  }

  // ======================= NHẬP LIỆU =======================
  hitAt(wx: number, wy: number): Hit {
    // tầng mặt đất
    if (wy > this.worldH - GROUND_FEET - 330) {
      let best: GroundView | null = null, bd = Infinity;
      for (const g of this.ground) {
        const inside = Math.abs(wx - g.x) < g.w * 0.48 && wy > g.y - g.h && wy < g.y + 40;
        const d = Math.abs(wx - g.x);
        if (inside && d < bd) { bd = d; best = g; }
      }
      if (best) return { kind: 'ground', g: best };
    }
    for (const fv of this.floors) {
      // khoảng trang trí dưới tầng
      if (wy > fv.base + DECOR_Y - 85 && wy < fv.base + DECOR_Y + 85 && S.floors[fv.fi].open) {
        const si = fv.decor.findIndex(d => Math.abs(wx - d.x) < 80);
        if (si >= 0) return { kind: 'decor', fi: fv.fi, si };
      }
      if (wy < fv.base - 300 || wy > fv.base + 40) continue;
      const open = S.floors[fv.fi].open;
      if (!open) return { kind: 'locked', fi: fv.fi };
      if (fv.build && Math.abs(wx - buildX()) < 120 && wy > fv.base - 280) return { kind: 'build', fi: fv.fi };
      if (Math.abs(wx - fv.helper.homeX) < 60 && wy > fv.base - 150) return { kind: 'helper', fi: fv.fi };
      const pi = Math.floor((wx - POT_X0) / slot());
      if (pi < 0 || pi >= POTS_PER_FLOOR) return null;
      return { kind: 'pot', fi: fv.fi, pi };
    }
    return null;
  }

  setupInput() {
    const cam = this.cameras.main;
    this.input.on('pointerdown', (p: Phaser.Input.Pointer) => {
      unlockAudio();
      bridge.ui.hideTip();
      this.vel = 0;
      this.startY = this.lastY = p.y; this.lastX = p.x; this.lastMoveT = p.time;
      this.plantFailShown = false;
      const h = this.hitAt(p.worldX, p.worldY);
      this.downHit = h;
      this.mode = 'pending';
      if (h?.kind === 'pot') {
        const pot = S.floors[h.fi].pots[h.pi];
        if (bridge.tool && !pot.c) { this.mode = 'plant'; this.tryPlant(h.fi, h.pi); }
        else if (pot.c && progress(pot) >= 1) { this.mode = 'harvest'; this.doHarvest(h.fi, h.pi); }
      }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const wx = p.x + cam.scrollX, wy = p.y + cam.scrollY;
      this.pushPlants(wx, wy, p.x - this.lastX);
      this.lastX = p.x;
      if (!p.isDown) return;
      if (this.mode === 'plant' || this.mode === 'harvest') {
        const h = this.hitAt(wx, wy);
        if (h?.kind !== 'pot') return;
        const pot = S.floors[h.fi].pots[h.pi];
        if (this.mode === 'plant' && !pot.c) this.tryPlant(h.fi, h.pi);
        if (this.mode === 'harvest' && pot.c && progress(pot) >= 1) this.doHarvest(h.fi, h.pi);
        return;
      }
      if (this.mode === 'pending' && Math.abs(p.y - this.startY) > 16) { this.mode = 'scroll'; this.camTween?.stop(); this.camTween = null; }
      if (this.mode === 'scroll') {
        const dy = p.y - this.lastY;
        cam.scrollY -= dy;
        const dt = Math.max(1, p.time - this.lastMoveT);
        this.vel = Phaser.Math.Linear(this.vel, -dy / dt * 16.67, 0.5);
        this.lastY = p.y; this.lastMoveT = p.time;
      }
    });
    this.input.on('pointerup', (p: Phaser.Input.Pointer) => {
      if (this.mode === 'pending') this.onTap(p);
      if (this.mode === 'plant' && !S.floors.some(f => f.open && f.pots.some(pt => !pt.c))) bridge.ui.setTool(null);
      if (this.mode === 'scroll') {
        // vuốt: bám vào tầng gần điểm dừng dự kiến (vuốt mạnh đi xa hơn)
        // vuốt: sang đúng một tầng theo hướng vuốt (vuốt rất mạnh mới đi xa hơn)
        const from = this.targetStop;
        const projected = cam.scrollY + this.vel * 14;
        let st = this.nearestStop(projected);
        if (st === from && Math.abs(cam.scrollY - this.anchor(from)) > 90) st = from + (cam.scrollY < this.anchor(from) ? 1 : -1);
        this.goStop(Phaser.Math.Clamp(st, from - 2, from + 2));
      }
      this.vel = 0;
      this.mode = 'none';
    });
    this.input.on('wheel', (_p: any, _o: any, _dx: number, dy: number) => this.onWheel(dy));
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'PageUp') this.stepStops(1);
      if (e.key === 'ArrowDown' || e.key === 'PageDown') this.stepStops(-1);
      if (e.key === 'Home') this.goStop(this.topStop());
      if (e.key === 'End') this.goStop(0);
    });
  }

  onTap(_p: Phaser.Input.Pointer) {
    const h = this.downHit;
    if (!h) { if (bridge.tool) bridge.ui.setTool(null); return; }
    if (h.kind === 'locked') { sfx.click(); bridge.ui.unlockDialog(h.fi); return; }
    if (h.kind === 'ground') {
      const g = h.g;
      this.tweens.killTweensOf(g.img);
      g.img.setScale(g.s * 1.06, g.s * 0.92);
      this.tweens.add({ targets: g.img, scaleX: g.s, scaleY: g.s, duration: 380, ease: 'Back.out', easeParams: [3] });
      sfx.click();
      const u = bridge.ui;
      if (g.kind === 'shop') u.openShop('seeds');
      else if (g.kind === 'deco') u.openShop('decor');
      else if (g.kind === 'barn') u.openKho();
      else if (g.kind === 'post' || g.kind === 'gau') u.openOrders();
      else u.openGuide();
      return;
    }
    if (h.kind === 'decor') { sfx.click(); bridge.ui.openDecorSlot(h.fi, h.si); return; }
    if (h.kind === 'build') {
      const fv = this.floors[h.fi];
      const st = buildState(h.fi);
      this.tweens.add({ targets: fv.build!.img, scaleY: fv.build!.img.scaleY * 0.92, duration: 90, yoyo: true });
      if (st?.state === 'done') {
        const r = collectCraft(h.fi);
        if (r.ok && r.out) {
          sfx.coin();
          const cam = this.cameras.main;
          this.flyIcon(`item_${r.out}`, { x: buildX() - cam.scrollX, y: fv.base - 230 - cam.scrollY }, 'kho');
          this.sparkFx.explode(14, buildX(), fv.base - 200);
        }
        return;
      }
      sfx.click(); (bridge.ui as any).openBuilding?.(h.fi); return;
    }
    if (h.kind === 'helper') { sfx.click(); (bridge.ui as any).openHelper?.(h.fi); return; }
    const pot = S.floors[h.fi].pots[h.pi];
    const pv = this.floors[h.fi].pots[h.pi];
    this.squashPot(pv);
    pv.rig.vel += (Math.random() < 0.5 ? -1 : 1) * 160;
    if (pv.rig.rope) this.tweens.add({ targets: pv.rig.pop, sy: { from: 0.88, to: 1 }, sx: { from: 1.08, to: 1 }, duration: 420, ease: 'Back.out', easeParams: [3] });
    if (!pot.c) { sfx.click(); bridge.ui.openSeeds({ fi: h.fi, pi: h.pi }); return; }
    if (pot.bug && progress(pot) < 1) { this.tryCatch(h.fi, h.pi); return; }
    if (progress(pot) < 1) {
      sfx.pop();
      const cam = this.cameras.main;
      bridge.ui.potTip(h.fi, h.pi, pv.x - cam.scrollX, pv.base - 250 - cam.scrollY);
    }
  }

  // bắt côn trùng bằng vợt
  tryCatch(fi: number, pi: number) {
    const pv = this.floors[fi].pots[pi];
    const b = pv.bug; if (!b) return;
    const r = catchBug(fi, pi);
    if (!r.ok) {
      sfx.deny();
      if (r.reason === 'nets') { bridge.ui.toast('Hết vợt rồi! Mua thêm vợt ở Cửa hàng', 'warn'); bridge.ui.openShop('tools'); }
      return;
    }
    b.setData('caught', true);
    pv.bug = null; pv.bugId = '';
    const net = this.add.image(b.x + 120, b.y - 170, 'ic_net').setDepth(36).setAngle(-70);
    net.setScale(150 / Math.max(net.width, net.height));
    sfx.pop();
    this.tweens.add({
      targets: net, x: b.x + 30, y: b.y - 40, angle: 15, duration: 260, ease: 'Quad.in',
      onComplete: () => {
        sfx.harvest();
        this.sparkFx.explode(12, b.x, b.y);
        this.tweens.add({ targets: b, scale: 0, duration: 200, onComplete: () => b.destroy() });
        this.tweens.add({ targets: net, alpha: 0, y: net.y - 60, angle: -20, delay: 200, duration: 360, onComplete: () => net.destroy() });
        const cam = this.cameras.main;
        const sx = b.x - cam.scrollX, sy = b.y - cam.scrollY;
        this.flyIcon(`bug_${r.bug}`, { x: sx, y: sy }, 'kho');
        if (r.coins) this.time.delayedCall(120, () => this.flyIcon('coin', { x: sx, y: sy }, 'coins', 2));
        if (r.mat) this.time.delayedCall(260, () => { this.flyIcon(`mat_${r.mat}`, { x: sx, y: sy - 30 }, 'kho'); bridge.ui.toast(`Nhặt được vật phẩm mở tầng!`, 'ok'); });
        if (r.forge) this.time.delayedCall(380, () => this.flyIcon(`mat_${r.forge}`, { x: sx, y: sy - 50 }, 'kho'));
        this.floatText(`+${r.xp}`, b.x, b.y - 80);
        bridge.ui.toast(`Bắt được ${BUG[r.bug!].name}!`, 'ok');
      },
    });
  }

  squashPot(pv: PotView) {
    const s = this.potSc(pv.key);
    this.tweens.killTweensOf(pv.pot);
    pv.pot.setScale(s * 1.08, s * 0.88);
    this.tweens.add({ targets: pv.pot, scaleX: s, scaleY: s, duration: 380, ease: 'Back.out', easeParams: [3] });
  }

  tryPlant(fi: number, pi: number) {
    const crop = bridge.tool; if (!crop) return;
    const r = plant(fi, pi, crop);
    const pv = this.floors[fi].pots[pi];
    if (r.ok) {
      sfx.plant();
      this.leafFx.explode(5, pv.x, pv.base - 70);
      this.squashPot(pv);
    } else if (!this.plantFailShown) {
      this.plantFailShown = true;
      sfx.deny();
      if (r.reason === 'coins') bridge.ui.toast(`Không đủ xu để gieo ${CROP[crop].name}`, 'warn');
    }
  }

  doHarvest(fi: number, pi: number) {
    const pv = this.floors[fi].pots[pi];
    const r = harvest(fi, pi);
    if (!r.ok || !r.crop) { if (r.reason === 'full') this.mode = 'none'; return; }
    sfx.harvest();
    const cam = this.cameras.main;
    const sx = pv.x - cam.scrollX, sy = pv.base - 150 - cam.scrollY;
    const key = `ripe_${r.crop}`;
    const ghost = this.add.image(this.plantX(pv), pv.pot.y - this.plantY(pv), key).setOrigin(0.5, 1).setDepth(26)
      .setScale(STAGE_BASE[3] * plantMul() * texScale(this, key));
    this.tweens.add({ targets: ghost, scaleY: ghost.scaleY * 1.25, scaleX: ghost.scaleX * 0.8, alpha: 0, y: ghost.y - 60, duration: 300, ease: 'Quad.out', onComplete: () => ghost.destroy() });
    this.squashPot(pv);
    this.leafFx.explode(12, pv.x, pv.base - 100);
    this.sparkFx.explode(8, pv.x, pv.base - 130);
    this.flyIcon(itemTex(r.crop), { x: sx, y: sy }, 'kho', r.n ?? 1);
    this.floatText(`+${r.xp}`, pv.x, pv.base - 260);
    if (r.mat) { this.time.delayedCall(250, () => this.flyIcon(`mat_${r.mat}`, { x: sx, y: sy - 40 }, 'kho')); bridge.ui.toast('Nhặt được vật liệu nâng cấp kho!', 'ok'); }
    if (r.coins) this.time.delayedCall(180, () => this.flyIcon('coin', { x: sx, y: sy }, 'coins', Math.min(4, 1 + Math.floor(r.coins! / 10))));
  }

  floatText(txt: string, x: number, y: number) {
    const c = this.add.container(x, y).setDepth(80);
    c.add([this.add.image(-26, 0, 'star').setScale(texScale(this, 'star') * 0.7),
      this.add.text(4, 0, txt, { fontFamily: FONT, fontSize: '44px', color: '#ffffff', fontStyle: '800', stroke: '#c77a06', strokeThickness: 8 }).setOrigin(0, 0.5)]);
    c.setScale(0.5);
    this.tweens.add({ targets: c, scale: 1, duration: 200, ease: 'Back.out' });
    this.tweens.add({ targets: c, y: y - 90, alpha: 0, delay: 350, duration: 700, ease: 'Quad.in', onComplete: () => c.destroy() });
  }

  flyIcon(tex: string, from: { x: number; y: number }, to: 'kho' | 'coins' | 'xp' | 'gems', count = 1) {
    const target = bridge.ui.anchor(to);
    for (let i = 0; i < count; i++) {
      const img = this.add.image(from.x, from.y, tex).setScrollFactor(0).setDepth(150);
      const s0 = 0.85 * texScale(this, tex);
      img.setScale(0.2 * s0);
      const mid = { x: (from.x + target.x) / 2 + Phaser.Math.Between(-160, 160), y: Math.min(from.y, target.y) - Phaser.Math.Between(80, 260) };
      const curve = new Phaser.Curves.QuadraticBezier(new Phaser.Math.Vector2(from.x, from.y), new Phaser.Math.Vector2(mid.x, mid.y), new Phaser.Math.Vector2(target.x, target.y));
      const o = { t: 0 };
      this.tweens.add({ targets: img, scale: s0 * 1.15, duration: 200, ease: 'Back.out' });
      this.tweens.add({
        targets: o, t: 1, duration: 650 + i * 60, delay: 160 + i * 50, ease: 'Sine.in',
        onUpdate: () => { const pt = curve.getPoint(o.t); img.setPosition(pt.x, pt.y); img.setScale(s0 * (1.15 - o.t * 0.55)); img.setAngle(o.t * 25); },
        onComplete: () => { img.destroy(); bridge.ui.bump(to); },
      });
    }
  }

  confetti() {
    const vh = this.scale.height;
    this.confettiFx.explode(70, W * 0.3, vh * 0.6);
    this.confettiFx.explode(70, W * 0.7, vh * 0.6);
  }

  playUnlock(fi: number) {
    const fv = this.floors[fi];
    if (fv.sign) { const s = fv.sign; fv.sign = undefined; this.tweens.add({ targets: s, scale: 1.25, alpha: 0, duration: 380, ease: 'Back.in', onComplete: () => s.destroy() }); }
    fv.cloud.setAlpha(1);
    fv.pots.forEach((pv, i) => {
      const s = this.potSc(pv.key);
      pv.pot.setAlpha(0).setScale(0);
      this.tweens.add({ targets: pv.pot, alpha: 1, scale: s, delay: 200 + i * 70, duration: 520, ease: 'Back.out', easeParams: [2.5] });
    });
    this.sparkFx.explode(30, (POT_X0 + potX1()) / 2, fv.base - 80);
    this.goStop(fi + 1);
    this.confetti();
  }

  update(_t: number, dtMs: number) {
    if (!this.ready) return;
    const dt = Math.min(0.05, dtMs / 1000);
    this.clock += dt;
    const g = this.gust;
    if (this.clock > g.next) { g.x = -300; g.next = this.clock + 7 + Math.random() * 6; }
    if (g.x > -9000) { g.x += 900 * dt; if (g.x > W + 400) g.x = -9999; }
    for (const fv of this.floors) fv.off = Math.sin(this.clock * 0.8 + fv.fi * 1.9) * 5;
    this.animatePlants(dt);
    this.animateBugs();
    this.animateFlyers(dt);
    this.rays.angle += dt * 3;
  }
}

export { HELPERS };
