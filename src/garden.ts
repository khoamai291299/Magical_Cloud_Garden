import Phaser from 'phaser';
import { CROP, FLOORS, HELPERS, POT_SPLIT, POTS_PER_FLOOR, RECIPES, W } from './config';
import { S, buildState, collectCraft, harvest, on, plant, progress, stage, tickHelpers } from './state';
import { bridge } from './bridge';
import { buildTextures, queueImages, texScale } from './textures';
import { sfx, unlockAudio } from './sound';

// ================= BỐ CỤC NGANG: thân đậu thần | tầng mây (6 chậu + nhà sản xuất) | cột nút phải =================
const FLOOR_H = 450;
const BOTTOM_PAD = 210;
const TOP_PAD = 560;
const TRUNK_X = 205;           // tâm thân đậu thần
const TRUNK_W = 300;           // độ rộng thân
const POT_X0 = 390;            // mép trái vùng chậu
const potX1 = () => W - 520;   // mép phải vùng chậu (chừa chỗ nhà sản xuất)
const buildX = () => W - 375;  // tâm nhà sản xuất
const badgeX = () => W - 215;  // huy hiệu số tầng
const slot = () => (potX1() - POT_X0) / POTS_PER_FLOOR;
const potScale = () => Phaser.Math.Clamp(slot() * 0.9 / 112, 0.82, 1.25);
const POT_H = 104;             // chiều cao chậu trong khung thiết kế
const CLOUD_TOP = -50;         // mép trên ảnh mây so với đáy chậu
const BRANCH_Y = 112;          // nhánh đậu thần đỡ dưới đáy tầng mây
const ROPE_N = 12;
const FONT = '"Baloo 2", sans-serif';

const STAGE_AMP = [0, 5, 9, 12];
const CROP_AMP: Record<string, number> = { wheat: 1.5, corn: 1.25, sunflower: 1.2, cloudbloom: 1.1, pumpkin: 0.45, carrot: 1.1 };
const STAGE_BASE = [0.9, 0.95, 0.86, 0.84];
const plantMul = () => potScale() / 1.2 * 1.18;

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
}
interface BuildView { img: Phaser.GameObjects.Image; bar: Phaser.GameObjects.Graphics; bubble: Phaser.GameObjects.Container; icon: Phaser.GameObjects.Image; state: string; }
interface HelperView { img: Phaser.GameObjects.Image; hired: boolean; busy: boolean; homeX: number; plus: Phaser.GameObjects.Container; }
interface FloorView {
  fi: number; base: number; off: number;
  cloud: Phaser.GameObjects.Image; branch: Phaser.GameObjects.Image;
  pots: PotView[]; decor: { img: Phaser.GameObjects.Image; ph: number }[];
  sign?: Phaser.GameObjects.Container; badge: Phaser.GameObjects.Container;
  build?: BuildView; helper: HelperView;
}
interface Flyer { img: Phaser.GameObjects.Image; kind: 'bird' | 'bfly'; t: number; vx: number; y0: number; tx: number; ty: number; retarget: number; frame: number; }
type Mode = 'none' | 'pending' | 'scroll' | 'plant' | 'harvest';
type Hit = { kind: 'pot'; fi: number; pi: number } | { kind: 'locked'; fi: number } | { kind: 'build'; fi: number } | { kind: 'helper'; fi: number } | null;

let current: GardenScene | null = null;
let hooked = false;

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
  targetFloor = 0;
  wheel = { last: 0, sum: 0, pending: false, extra: 0 };

  constructor() { super('garden'); }

  preload() {
    queueImages(this);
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
      scrollToFloor: (fi) => this.goFloor(fi),
      plantAt: (fi, pi) => { this.plantFailShown = false; this.tryPlant(fi, pi); },
      layout: () => this.layout(),
      floorNav: (d) => this.goFloor(d > 0 ? this.topFloor() : 0),
      potScreen: (fi, pi) => { const pv = this.floors[fi].pots[pi]; const cam = this.cameras.main; return { x: pv.x - cam.scrollX, y: pv.base - 60 - cam.scrollY }; },
    };
    current = this;
    if (!hooked) { hooked = true; on('change', () => current?.refreshAll()); }
    this.time.addEvent({ delay: 200, loop: true, callback: () => this.refreshAll() });
    this.time.addEvent({ delay: 200, loop: true, callback: () => this.ambientSparkle() });
    this.time.addEvent({ delay: 1500, loop: true, callback: () => this.runHelpers() });
    this.time.addEvent({ delay: 9000, startAt: 6000, loop: true, callback: () => this.spawnBird() });
    this.scale.off('resize');
    this.scale.on('resize', () => current?.layout());
    this.game.events.emit('garden-ready');
  }

  // ======================= DỰNG THẾ GIỚI =======================
  floorBase(fi: number) { return this.worldH - BOTTOM_PAD - fi * FLOOR_H; }
  topFloor() { let t = 0; S.floors.forEach((f, i) => { if (f.open) t = i; }); return Math.min(FLOORS.length - 1, t + 1); }
  anchor(fi: number) {
    const vh = this.scale.height;
    return Phaser.Math.Clamp(this.floorBase(fi) + 120 - vh * 0.72, 0, Math.max(0, this.worldH - vh));
  }

  buildWorld() {
    this.builtW = W;
    this.floors = []; this.flyers = [];
    const vh = this.scale.height;
    this.worldH = Math.max(BOTTOM_PAD + FLOORS.length * FLOOR_H + TOP_PAD, vh + 200);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, this.worldH);
    this.targetFloor = 0;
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
    this.add.tileSprite(TRUNK_X, 0, fullW, this.worldH + 400, 'trunk').setOrigin(0.5, 0).setDepth(6).setTileScale(ts, ts);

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
      const img = this.add.image(POT_X0 + 200 + i * 500, this.floorBase(0) - 260, 'bfly0').setDepth(85).setScale(texScale(this, 'bfly0') * 1.35);
      this.flyers.push({ img, kind: 'bfly', t: 0, vx: 0, y0: 0, tx: img.x, ty: img.y, retarget: 0, frame: 0 });
    }
    this.layout();
  }

  potKey(fi: number, pi: number) { const p = S.floors[fi].pots[pi]; return `pot${p.pt ?? 0}_s${p.sl ?? 0}`; }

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
    const sl = slot(); const ps = potScale();
    for (let pi = 0; pi < POTS_PER_FLOOR; pi++) {
      const x = POT_X0 + sl * (pi + 0.5);
      const key = this.potKey(fi, pi);
      const sc = ps * texScale(this, key);
      const back = this.add.image(x, base, key).setOrigin(0.5, 1).setDepth(20).setScale(sc);
      const pot = this.add.image(x, base, key).setOrigin(0.5, 1).setDepth(30).setScale(sc);
      const rig: Rig = { rope: null, seed: null, glow: null, h: 0, base: 1, bend: 0, vel: 0, ph: Math.random() * 6.28, amp: 0, pop: { sx: 1, sy: 1 }, nextHop: 0 };
      const pv: PotView = { fi, pi, x, base, pot, back, key, rig, shown: '' };
      this.applyPotCrop(pv);
      pots.push(pv);
    }
    // đồ trang trí treo dưới tầng mây
    const decor: { img: Phaser.GameObjects.Image; ph: number }[] = [];
    const kinds = ['lantern', 'star', 'moon', 'bell'];
    for (let i = 0; i < (fi === 0 ? 0 : POTS_PER_FLOOR - 1); i++) {
      const k = kinds[(i + fi) % kinds.length];
      const img = this.add.image(POT_X0 + sl * (i + 1), base + 150, `decor_${k}`).setOrigin(0.5, 0).setDepth(9)
        .setScale(texScale(this, `decor_${k}`) * 1.15);
      decor.push({ img, ph: i * 1.1 + fi });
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

    const fv: FloorView = { fi, base, off: 0, cloud, branch, pots, decor, badge, build, helper };
    if (!S.floors[fi].open) this.makeSign(fv);
    return fv;
  }

  applyPotCrop(pv: PotView) {
    const f = this.textures.getFrame(pv.key);
    const t = +pv.key[3];
    const cut = Math.round(f.height * POT_SPLIT[t]);
    pv.back.setCrop(0, 0, f.width, cut);
    pv.pot.setCrop(0, cut, f.width, f.height - cut);
  }
  plantY(pv: PotView) {
    const t = +pv.key[3];
    return POT_H * potScale() * (1 - POT_SPLIT[t]) - 6;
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
    const now = Date.now();
    for (const fv of this.floors) {
      const open = S.floors[fv.fi].open;
      fv.cloud.setAlpha(open ? 1 : 0.75);
      for (const pv of fv.pots) {
        // đổi hình chậu khi nâng cấp chậu/đất
        const key = this.potKey(fv.fi, pv.pi);
        if (key !== pv.key) {
          pv.key = key;
          const sc = potScale() * texScale(this, key);
          pv.pot.setTexture(key).setScale(sc); pv.back.setTexture(key).setScale(sc);
          this.applyPotCrop(pv);
          this.sparkFx.explode(16, pv.x, pv.base - 60);
          pv.shown = '__';
        }
        pv.pot.setAlpha(open ? 1 : 0.35);
        const p = S.floors[fv.fi].pots[pv.pi];
        const k = open && p.c ? `${p.c}:${stage(p, now)}` : '';
        if (k === pv.shown && !force) continue;
        const prev = pv.shown;
        pv.shown = k;
        this.setPlant(pv, p.c, p.c ? stage(p, now) : -1, prev !== '' && prev !== '__' && k !== '' && !force, prev === '' && k !== '' && !force);
      }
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
      hv.img.setVisible(open);
      hv.plus.setVisible(open && !hired && S.level >= HELPERS[fv.fi].level);
      if (hired !== hv.hired || force) {
        hv.hired = hired;
        if (hired) hv.img.clearTint().setAlpha(1);
        else hv.img.setTint(0x2a2a4a).setAlpha(0.45);
      }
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
    const mul = plantMul();
    if (st === 0) {
      const sc = STAGE_BASE[0] * mul * texScale(this, 'seed');
      r.seed = this.add.image(pv.x, y + 8, 'seed').setOrigin(0.5, 0.75).setDepth(25).setScale(sc);
      if (planted) { r.seed.setScale(0); this.tweens.add({ targets: r.seed, scale: sc, duration: 380, ease: 'Back.out' }); }
      return;
    }
    const tex = st === 1 ? 'sprout' : st === 2 ? `young_${crop}` : `ripe_${crop}`;
    const h = this.textures.getFrame(tex).height;
    if (this.webgl) {
      const pts: Phaser.Types.Math.Vector2Like[] = [];
      for (let i = 0; i < ROPE_N; i++) pts.push({ x: 0, y: -h + (h * i) / (ROPE_N - 1) });
      r.rope = this.add.rope(pv.x, y, tex, undefined, pts as any, false).setDepth(25);
    } else {
      // máy không có WebGL: dùng ảnh thường, lắc bằng góc nghiêng
      r.rope = this.add.image(pv.x, y, tex).setOrigin(0.5, 1).setDepth(25);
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
      const gl = this.add.image(pv.x, y - h * r.base * 0.55, 'glow').setDepth(24).setBlendMode(Phaser.BlendModes.ADD).setScale(0.62).setAlpha(0.18).setTint(0xffe9a0);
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
        pv.back.setPosition(pv.pot.x, by).setScale(pv.pot.scaleX, pv.pot.scaleY).setAlpha(pv.pot.alpha);
        const r = pv.rig;
        const y = by - this.plantY(pv);
        if (r.seed) r.seed.y = y + 8;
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
        r.rope.setPosition(pv.x, y);
        r.rope.setScale(r.base * r.pop.sx, r.base * r.pop.sy);
        if (r.glow) r.glow.setPosition(pv.x + r.bend * r.base * 0.5, y - r.h * r.base * 0.55);
      }
      fv.cloud.y = by + CLOUD_TOP;
      fv.branch.y = by + BRANCH_Y;
      const open = S.floors[fv.fi].open;
      for (const d of fv.decor) {
        d.img.setVisible(open);
        d.img.y = by + 150;
        d.img.setAngle(Math.sin(t * 1.4 + d.ph) * 6 + Math.exp(-(((d.img.x - g.x) / 220) ** 2)) * 14);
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
            if (crop) this.flyIcon(`item_${crop}`, { x: pv.x - cam.scrollX, y: pv.base - 150 - cam.scrollY }, 'kho');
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
  nearestFloor(scrollY = this.cameras.main.scrollY) {
    let best = 0, bd = Infinity;
    for (let i = 0; i < FLOORS.length; i++) { const d = Math.abs(this.anchor(i) - scrollY); if (d < bd) { bd = d; best = i; } }
    return best;
  }
  goFloor(fi: number, dur?: number) {
    fi = Phaser.Math.Clamp(fi, 0, FLOORS.length - 1);
    const cam = this.cameras.main;
    const target = this.anchor(fi);
    this.targetFloor = fi;
    this.camTween?.stop();
    const dist = Math.abs(target - cam.scrollY);
    this.camTween = this.tweens.add({ targets: cam, scrollY: target, duration: dur ?? Phaser.Math.Clamp(320 + dist * 0.45, 320, 900), ease: 'Cubic.out', onComplete: () => { this.camTween = null; } });
    this.game.events.emit('floor', fi);
  }
  stepFloors(n: number) {
    const from = this.camTween ? this.targetFloor : this.nearestFloor();
    this.goFloor(from + n);
  }
  onWheel(dy: number) {
    bridge.ui.hideTip();
    const w = this.wheel, now = performance.now();
    if (now - w.last > 220) {
      // bắt đầu một lần lăn: gom trong 90ms để đo độ mạnh
      w.sum = 0; w.extra = 0; w.pending = true;
      setTimeout(() => {
        w.pending = false;
        const a = Math.abs(w.sum);
        const n = a < 260 ? 1 : a < 700 ? 2 : 3;   // lăn nhẹ 1 tầng, lăn mạnh 2–3 tầng
        this.stepFloors(-Math.sign(w.sum) * n);
      }, 90);
    }
    w.last = now;
    if (w.pending) w.sum += dy;
    else {
      // lăn liên tục: cứ thêm một khoảng thì sang thêm một tầng
      w.extra += dy;
      if (Math.abs(w.extra) > 420) { this.stepFloors(-Math.sign(w.extra)); w.extra = 0; }
    }
  }

  // ======================= NHẬP LIỆU =======================
  hitAt(wx: number, wy: number): Hit {
    for (const fv of this.floors) {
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
        const projected = cam.scrollY + this.vel * 14;
        this.goFloor(this.nearestFloor(projected));
      }
      this.vel = 0;
      this.mode = 'none';
    });
    this.input.on('wheel', (_p: any, _o: any, _dx: number, dy: number) => this.onWheel(dy));
    this.input.keyboard?.on('keydown', (e: KeyboardEvent) => {
      if (e.key === 'ArrowUp' || e.key === 'PageUp') this.stepFloors(1);
      if (e.key === 'ArrowDown' || e.key === 'PageDown') this.stepFloors(-1);
      if (e.key === 'Home') this.goFloor(this.topFloor());
      if (e.key === 'End') this.goFloor(0);
    });
  }

  onTap(_p: Phaser.Input.Pointer) {
    const h = this.downHit;
    if (!h) { if (bridge.tool) bridge.ui.setTool(null); return; }
    if (h.kind === 'locked') { sfx.click(); bridge.ui.unlockDialog(h.fi); return; }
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
    if (progress(pot) < 1) {
      sfx.pop();
      const cam = this.cameras.main;
      bridge.ui.potTip(h.fi, h.pi, pv.x - cam.scrollX, pv.base - 250 - cam.scrollY);
    }
  }

  squashPot(pv: PotView) {
    const s = potScale() * texScale(this, pv.key);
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
    const ghost = this.add.image(pv.x, pv.pot.y - this.plantY(pv), key).setOrigin(0.5, 1).setDepth(26)
      .setScale(STAGE_BASE[3] * plantMul() * texScale(this, key));
    this.tweens.add({ targets: ghost, scaleY: ghost.scaleY * 1.25, scaleX: ghost.scaleX * 0.8, alpha: 0, y: ghost.y - 60, duration: 300, ease: 'Quad.out', onComplete: () => ghost.destroy() });
    this.squashPot(pv);
    this.leafFx.explode(12, pv.x, pv.base - 100);
    this.sparkFx.explode(8, pv.x, pv.base - 130);
    this.flyIcon(`item_${r.crop}`, { x: sx, y: sy }, 'kho', r.n ?? 1);
    this.floatText(`+${r.xp}`, pv.x, pv.base - 260);
    if (r.mat) { this.time.delayedCall(250, () => this.flyIcon(`mat_${r.mat}`, { x: sx, y: sy - 40 }, 'kho')); bridge.ui.toast('Nhặt được vật liệu nâng cấp kho!', 'ok'); }
    if ((r.n ?? 1) > 1) bridge.ui.toast(`Chậu tốt cho thêm 1 ${CROP[r.crop].name}!`, 'ok');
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
      const s = potScale() * texScale(this, pv.key);
      pv.pot.setAlpha(0).setScale(0);
      this.tweens.add({ targets: pv.pot, alpha: 1, scale: s, delay: 200 + i * 70, duration: 520, ease: 'Back.out', easeParams: [2.5] });
    });
    this.sparkFx.explode(30, (POT_X0 + potX1()) / 2, fv.base - 80);
    this.goFloor(fi);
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
    this.animateFlyers(dt);
    this.rays.angle += dt * 3;
  }
}

export { HELPERS };
