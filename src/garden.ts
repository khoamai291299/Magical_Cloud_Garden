import Phaser from 'phaser';
import { CROP, FLOORS, POTS_PER_FLOOR, W } from './config';
import { S, harvest, on, plant, progress, stage } from './state';
import { bridge } from './bridge';
import { buildTextures, queueImages, texScale } from './textures';
import { sfx, unlockAudio } from './sound';

// ---- bố cục NGANG (giống bản gốc): cột nút trái | dây leo | 6 chậu/tầng | cột nút phải ----
const FLOOR_H = 440;
const BOTTOM_PAD = 200;
const TOP_PAD = 560;
const VINE_X = 270;
const POT_X0 = 370;
const potX1 = () => W - 330;
const slot = () => (potX1() - POT_X0) / POTS_PER_FLOOR;
const POT_SCALE = 1.2;
const CLOUD_TOP = -48;        // mép trên ảnh mây so với đáy chậu
const PLANT_Y = 95;          // độ cao mặt đất trong chậu so với đáy chậu
const PLANT_MUL = 1.18;       // phóng to cây cho cân với chậu
const ROPE_N = 12;            // số đốt uốn của cây
const FONT = '"Baloo 2", sans-serif';

// biên độ lắc theo giai đoạn & loại cây
const STAGE_AMP = [0, 5, 9, 12];
const CROP_AMP: Record<string, number> = { wheat: 1.5, corn: 1.25, sunflower: 1.2, cloudbloom: 1.1, pumpkin: 0.45, carrot: 1.1 };
const STAGE_SCALE = [0.9, 0.95, 0.86, 0.84].map(v => v * PLANT_MUL);

interface Rig {
  rope: Phaser.GameObjects.Rope | null;
  seed: Phaser.GameObjects.Image | null;
  glow: Phaser.GameObjects.Image | null;
  h: number;          // chiều cao texture (px gốc)
  base: number;       // tỉ lệ hiển thị
  bend: number; vel: number;
  ph: number; amp: number;
  pop: { sx: number; sy: number };
  nextHop: number;
}
interface PotView {
  fi: number; pi: number;
  x: number; base: number;
  pot: Phaser.GameObjects.Image;   // mặt trước chậu (che gốc cây)
  back: Phaser.GameObjects.Image;  // miệng chậu + đất (sau cây)
  rig: Rig;
  shown: string;
}
interface FloorView {
  fi: number; base: number; off: number;
  cloud: Phaser.GameObjects.Image;
  rainbow: Phaser.GameObjects.Image;
  pots: PotView[];
  decor: { img: Phaser.GameObjects.Image; ph: number }[];
  sign?: Phaser.GameObjects.Container;
  badge: Phaser.GameObjects.Container;
}
interface Flyer { img: Phaser.GameObjects.Image; kind: 'bird' | 'bfly'; t: number; vx: number; y0: number; tx: number; ty: number; retarget: number; frame: number; }

type Mode = 'none' | 'pending' | 'scroll' | 'plant' | 'harvest';

let current: GardenScene | null = null;
let hooked = false;

export class GardenScene extends Phaser.Scene {
  worldH = 0;
  floors: FloorView[] = [];
  mode: Mode = 'none';
  startY = 0; lastY = 0; lastX = 0; vel = 0; lastMoveT = 0;
  downHit: ReturnType<GardenScene['hitAt']> = null;
  plantFailShown = false;
  sky!: Phaser.GameObjects.Image;
  sun!: Phaser.GameObjects.Image;
  rays!: Phaser.GameObjects.Image;
  bgClouds: Phaser.GameObjects.Image[] = [];
  vineLeaves: { img: Phaser.GameObjects.Image; ph: number; rot: number }[] = [];
  flyers: Flyer[] = [];
  leafFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  confettiFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  sparkFx!: Phaser.GameObjects.Particles.ParticleEmitter;
  pollen!: Phaser.GameObjects.Particles.ParticleEmitter;
  topSign!: Phaser.GameObjects.Container;
  gust = { x: -9999, t: 0, next: 4 };
  clock = 0;
  ready = false;
  builtW = 0;

  constructor() { super('garden'); }

  preload() {
    queueImages(this);
    this.load.on('progress', (p: number) => this.game.events.emit('load-progress', p));
  }

  async create() {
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
      scrollToFloor: (fi) => this.scrollToFloor(fi),
      plantAt: (fi, pi) => { this.plantFailShown = false; this.tryPlant(fi, pi); },
      layout: () => this.layout(),
      floorNav: (d) => this.floorNav(d),
      potScreen: (fi, pi) => { const pv = this.floors[fi].pots[pi]; const cam = this.cameras.main; return { x: pv.x - cam.scrollX, y: pv.base - 60 - cam.scrollY }; },
    };
    current = this;
    if (!hooked) { hooked = true; on('change', () => current?.refreshAll()); }
    this.time.addEvent({ delay: 200, loop: true, callback: () => this.refreshAll() });
    this.time.addEvent({ delay: 200, loop: true, callback: () => this.ambientSparkle() });
    this.time.addEvent({ delay: 9000, startAt: 6000, loop: true, callback: () => this.spawnBird() });
    this.scale.off('resize');
    this.scale.on('resize', () => current?.layout());
    this.game.events.emit('garden-ready');
  }

  // ======================= DỰNG THẾ GIỚI =======================
  floorBase(fi: number) { return this.worldH - BOTTOM_PAD - fi * FLOOR_H; }

  buildWorld() {
    this.builtW = W;
    this.floors = []; this.bgClouds = []; this.vineLeaves = []; this.flyers = [];
    const vh = this.scale.height;
    this.worldH = Math.max(BOTTOM_PAD + FLOORS.length * FLOOR_H + TOP_PAD, vh + 200);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, this.worldH);
    cam.scrollY = this.worldH - vh;

    // bầu trời vẽ tay (cố định theo màn hình) + tia nắng xoay chậm ở vị trí mặt trời
    this.sky = this.add.image(W / 2, vh / 2, 'sky').setScrollFactor(0).setDepth(-100);
    this.rays = this.add.image(W * 0.9, vh * 0.1, 'rays').setScrollFactor(0).setDepth(-98).setScale(3.4).setAlpha(0.16).setBlendMode(Phaser.BlendModes.ADD);
    this.sun = this.add.image(W * 0.9, vh * 0.1, 'sun').setScrollFactor(0).setDepth(-97).setScale(2.2).setBlendMode(Phaser.BlendModes.ADD).setAlpha(0.6);
    this.tweens.add({ targets: this.sun, scale: 2.5, alpha: 0.45, duration: 3800, yoyo: true, repeat: -1, ease: 'Sine.inOut' });
    this.tweens.add({ targets: this.rays, alpha: 0.26, duration: 5200, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // dây đậu thần vẽ tay, lặp dọc
    const vf = this.textures.getFrame('vine');
    const vw = 175, vs = vw / vf.width;
    this.add.tileSprite(VINE_X, 0, vw, this.worldH, 'vine').setOrigin(0.5, 0).setDepth(5).setTileScale(vs, vs);

    for (let fi = 0; fi < FLOORS.length; fi++) this.floors.push(this.buildFloor(fi));

    // biển "tầng mới"
    const tb = this.floorBase(FLOORS.length) + 130;
    this.topSign = this.add.container((POT_X0 + potX1()) / 2, tb).setDepth(20);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 0.8).fillRoundedRect(-300, -58, 600, 116, 58);
    g.lineStyle(4, 0xc9c2ff, 0.9).strokeRoundedRect(-300, -58, 600, 116, 58);
    const t = this.add.text(0, 0, 'Tầng mây mới sắp xuất hiện…', { fontFamily: FONT, fontSize: '40px', color: '#7a6fc4', fontStyle: '700' }).setOrigin(0.5);
    this.topSign.add([g, t]);
    this.tweens.add({ targets: this.topSign, y: tb - 14, duration: 2400, yoyo: true, repeat: -1, ease: 'Sine.inOut' });

    // hạt phấn trôi lơ lửng
    this.pollen = this.add.particles(0, 0, 'softdot', {
      x: { min: 0, max: W }, y: { min: 0, max: this.worldH },
      lifespan: 9000, speedX: { min: -12, max: 22 }, speedY: { min: -28, max: -8 },
      scale: { min: 0.25, max: 0.6 },
      alpha: { onEmit: () => 0, onUpdate: (_p: any, _k: any, t: number) => Math.sin(t * Math.PI) * 0.75 },
      tint: [0xfffbe0, 0xffffff, 0xfff1a8], frequency: 90, blendMode: 'ADD',
    }).setDepth(70);

    // hiệu ứng hạt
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

    // bướm
    for (let i = 0; i < 2; i++) {
      const img = this.add.image(POT_X0 + 200 + i * 500, this.floorBase(0) - 260, 'bfly0').setDepth(85).setScale(texScale(this, 'bfly0') * 1.35);
      this.flyers.push({ img, kind: 'bfly', t: 0, vx: 0, y0: 0, tx: img.x, ty: img.y, retarget: 0, frame: 0 });
    }

    this.layout();
  }

  buildFloor(fi: number): FloorView {
    const base = this.floorBase(fi);
    const x0 = POT_X0 - 90, x1 = potX1() + 140;
    const cx = (x0 + x1) / 2;
    const rainbow = this.add.image(cx, base, 'dot').setVisible(false);
    const cloud = this.add.image(cx, base + CLOUD_TOP, 'floor').setOrigin(0.5, 0).setDepth(10);
    cloud.displayWidth = x1 - x0; cloud.displayHeight = (x1 - x0) * 187 / 1600;
    const pots: PotView[] = [];
    const sl = slot();
    for (let pi = 0; pi < POTS_PER_FLOOR; pi++) {
      const x = POT_X0 + sl * (pi + 0.5);
      const pot = this.add.image(x, base, 'pot_front').setOrigin(0.5, 1).setDepth(30).setScale(POT_SCALE * texScale(this, 'pot_front'));
      const back = this.add.image(x, base, 'pot_back').setOrigin(0.5, 1).setDepth(20).setScale(pot.scaleX);
      const rig: Rig = { rope: null, seed: null, glow: null, h: 0, base: 1, bend: 0, vel: 0, ph: Math.random() * 6.28, amp: 0, pop: { sx: 1, sy: 1 }, nextHop: 0 };
      pots.push({ fi, pi, x, base, pot, back, rig, shown: '' });
    }
    // đồ trang trí treo dưới mây (giữa các chậu)
    const decor: { img: Phaser.GameObjects.Image; ph: number }[] = [];
    const kinds = ['lantern', 'star', 'moon', 'bell'];
    for (let i = 0; i < (fi === 0 ? 0 : POTS_PER_FLOOR - 1); i++) {
      const k = kinds[(i + fi) % kinds.length];
      const img = this.add.image(POT_X0 + sl * (i + 1), base + 86, `decor_${k}`).setOrigin(0.5, 0).setDepth(9)
        .setScale(texScale(this, `decor_${k}`) * 1.35);
      decor.push({ img, ph: i * 1.1 + fi });
    }
    // huy hiệu số tầng ở cuối dải mây (như bản gốc)
    const badge = this.add.container(potX1() + 70, base + 30).setDepth(40);
    const bg = this.add.graphics();
    bg.fillStyle(0x6a5fd0, 0.25).fillRoundedRect(-58, -30, 120, 66, 33);
    bg.fillStyle(0xffffff, 1).fillRoundedRect(-60, -34, 120, 66, 33);
    bg.lineStyle(4, 0xc9c2ff, 1).strokeRoundedRect(-60, -34, 120, 66, 33);
    const leafI = this.add.image(-26, -2, 'sprout').setScale(texScale(this, 'sprout') * 0.5);
    const bt = this.add.text(20, -1, String(fi + 1), { fontFamily: FONT, fontSize: '44px', color: '#5a4fb8', fontStyle: '800' }).setOrigin(0.5);
    badge.add([bg, leafI, bt]);
    const fv: FloorView = { fi, base, off: 0, cloud, rainbow, pots, decor, badge };
    if (!S.floors[fi].open) this.makeSign(fv);
    return fv;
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
    const cover = Math.max(W / sf.width, vh / sf.height);
    this.sky.setPosition(W / 2, vh / 2).setScale(cover);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, W, Math.max(this.worldH, vh));
    cam.scrollY = Phaser.Math.Clamp(cam.scrollY, 0, Math.max(0, this.worldH - vh));
  }

  // ======================= CÂY =======================
  refreshAll(force = false) {
    if (!this.ready) return;
    const now = Date.now();
    for (const fv of this.floors) {
      const open = S.floors[fv.fi].open;
      fv.cloud.setAlpha(open ? 1 : 0.75);
      fv.rainbow.setAlpha(open ? 0.6 : 0.25);
      for (const pv of fv.pots) {
        pv.pot.setAlpha(open ? 1 : 0.35);
        const p = S.floors[fv.fi].pots[pv.pi];
        const key = open && p.c ? `${p.c}:${stage(p, now)}` : '';
        if (key === pv.shown && !force) continue;
        const prev = pv.shown;
        pv.shown = key;
        this.setPlant(pv, p.c, p.c ? stage(p, now) : -1, prev !== '' && key !== '' && !force, prev === '' && key !== '' && !force);
      }
      if (open && fv.sign) { fv.sign.destroy(); fv.sign = undefined; }
      if (!open && !fv.sign) this.makeSign(fv);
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
    const y = pv.base - PLANT_Y + pv.pot.y - pv.base;
    if (st === 0) {
      const sc = STAGE_SCALE[0] * texScale(this, 'seed');
      r.seed = this.add.image(pv.x, y + 8, 'seed').setOrigin(0.5, 0.75).setDepth(25).setScale(sc);
      if (planted) {
        r.seed.setScale(0);
        this.tweens.add({ targets: r.seed, scale: sc, duration: 380, ease: 'Back.out' });
      }
      return;
    }
    const tex = st === 1 ? 'sprout' : st === 2 ? `young_${crop}` : `ripe_${crop}`;
    const frame = this.textures.getFrame(tex);
    const h = frame.height;
    const pts: Phaser.Types.Math.Vector2Like[] = [];
    for (let i = 0; i < ROPE_N; i++) pts.push({ x: 0, y: -h + (h * i) / (ROPE_N - 1) });
    const rope = this.add.rope(pv.x, y, tex, undefined, pts as any, false).setDepth(25);
    r.rope = rope; r.h = h;
    r.base = STAGE_SCALE[st] * texScale(this, tex);
    r.amp = STAGE_AMP[st] * (st === 3 ? CROP_AMP[crop] ?? 1 : 1) / r.base * 0.62;
    r.nextHop = this.clock + 2 + Math.random() * 4;
    rope.setScale(r.base);
    if (grew || planted) {
      // nhún lớn lên: dẹt → vươn cao → ổn định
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

  // vẽ lại các điểm uốn của mọi cây mỗi khung hình
  animatePlants(dt: number) {
    const t = this.clock;
    const g = this.gust;
    const k = 70, c = 7.5;
    for (const fv of this.floors) {
      const by = fv.base + fv.off;
      for (const pv of fv.pots) {
        pv.pot.y = by;
        pv.back.setPosition(pv.pot.x, pv.pot.y).setScale(pv.pot.scaleX, pv.pot.scaleY).setAlpha(pv.pot.alpha);
        const r = pv.rig;
        const y = by - PLANT_Y;
        if (r.seed) r.seed.y = y + 8;
        if (!r.rope) continue;
        // gió nền + cơn gió lướt qua
        const gx = Math.exp(-(((pv.x - g.x) / 200) ** 2));
        const wind = r.amp * (0.6 * Math.sin(t * 1.15 + pv.x * 0.0055 + r.ph) + 0.25 * Math.sin(t * 2.4 + r.ph * 1.7) + 0.2) + gx * r.amp * 2.4;
        // lò xo
        const acc = k * (wind - r.bend) - c * r.vel;
        r.vel += acc * dt;
        r.bend += r.vel * dt;
        // nhảy vui khi chín
        if (r.glow && t > r.nextHop) {
          r.nextHop = t + 3 + Math.random() * 5;
          this.tweens.add({
            targets: r.pop, sy: { from: 0.86, to: 1 }, sx: { from: 1.1, to: 1 }, duration: 520, ease: 'Back.out', easeParams: [3],
          });
          r.vel += (Math.random() < 0.5 ? -1 : 1) * 60;
        }
        const pts = r.rope.points as any[];
        const h = r.h;
        for (let i = 0; i < ROPE_N; i++) {
          const s = 1 - i / (ROPE_N - 1);          // 1 ở ngọn, 0 ở gốc
          const curve = s ** 1.7;
          const flutter = Math.sin(t * 6.2 + i * 0.9 + r.ph) * 0.9 * s;
          const dx = r.bend * curve + flutter;
          pts[i].x = dx;
          pts[i].y = (-h + (h * i) / (ROPE_N - 1)) + Math.abs(dx) * 0.22 * s;
        }
        r.rope.setDirty();
        r.rope.setPosition(pv.x, y);
        r.rope.setScale(r.base * r.pop.sx, r.base * r.pop.sy);
        if (r.glow) r.glow.setPosition(pv.x + r.bend * r.base * 0.5, y - h * r.base * 0.55);
      }
      fv.cloud.y = by + CLOUD_TOP;
      const open = S.floors[fv.fi].open;
      for (const d of fv.decor) {
        d.img.setVisible(open);
        d.img.y = by + 86;
        d.img.setAngle(Math.sin(t * 1.4 + d.ph) * 6 + Math.exp(-(((d.img.x - g.x) / 220) ** 2)) * 14);
      }
      fv.badge.y = by + 30;
      if (fv.sign) fv.sign.y = by - 110;
    }
  }

  pushPlants(wx: number, wy: number, dx: number) {
    for (const fv of this.floors) {
      if (Math.abs(wy - (fv.base - 120)) > 170) continue;
      for (const pv of fv.pots) {
        const r = pv.rig;
        if (!r.rope) continue;
        const d = Math.abs(pv.x - wx);
        if (d < 90) r.vel += Phaser.Math.Clamp(dx, -40, 40) * 9 * (1 - d / 90) / Math.max(0.6, r.base * 1.5);
      }
    }
  }

  ambientSparkle() {
    if (!this.ready) return;
    const ripe: PotView[] = [];
    const cam = this.cameras.main;
    for (const fv of this.floors) for (const pv of fv.pots) {
      if (pv.rig.glow && pv.base > cam.scrollY && pv.base - 200 < cam.scrollY + this.scale.height) ripe.push(pv);
    }
    if (!ripe.length) return;
    const pv = Phaser.Utils.Array.GetRandom(ripe);
    const sp = this.add.image(pv.x + Phaser.Math.Between(-50, 50), pv.base - Phaser.Math.Between(90, 210), 'sparkle')
      .setDepth(55).setScale(0).setTint(0xfff3a8).setBlendMode(Phaser.BlendModes.ADD);
    this.tweens.add({ targets: sp, scale: { from: 0, to: 0.6 }, angle: 90, duration: 380, yoyo: true, ease: 'Sine.inOut', onComplete: () => sp.destroy() });
  }

  // ======================= SINH VẬT =======================
  spawnBird() {
    if (!this.ready) return;
    const cam = this.cameras.main;
    const ltr = Math.random() < 0.5;
    const y = cam.scrollY + Phaser.Math.Between(260, Math.max(300, this.scale.height * 0.45));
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
          const ripe: PotView[] = [];
          for (const fv of this.floors) for (const pv of fv.pots) if (pv.rig.rope && S.floors[fv.fi].open) ripe.push(pv);
          const pv = ripe.length ? Phaser.Utils.Array.GetRandom(ripe) : this.floors[0].pots[Phaser.Math.Between(0, POTS_PER_FLOOR - 1)];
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

  // ======================= NHẬP LIỆU =======================
  hitAt(wx: number, wy: number): { fi: number; pi: number; locked: boolean } | null {
    for (const fv of this.floors) {
      if (wy < fv.base - 290 || wy > fv.base + 40) continue;
      const open = S.floors[fv.fi].open;
      if (!open) return { fi: fv.fi, pi: -1, locked: true };
      const pi = Math.floor((wx - POT_X0) / slot());
      if (pi < 0 || pi >= POTS_PER_FLOOR) return null;
      return { fi: fv.fi, pi, locked: false };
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
      if (h && !h.locked) {
        const pot = S.floors[h.fi].pots[h.pi];
        if (bridge.tool && !pot.c) { this.mode = 'plant'; this.tryPlant(h.fi, h.pi); }
        else if (pot.c && progress(pot) >= 1) { this.mode = 'harvest'; this.doHarvest(h.fi, h.pi); }
      }
    });
    this.input.on('pointermove', (p: Phaser.Input.Pointer) => {
      const wx = p.x + cam.scrollX, wy = p.y + cam.scrollY;
      // cây nghiêng theo ngón tay lướt qua
      this.pushPlants(wx, wy, p.x - this.lastX);
      this.lastX = p.x;
      if (!p.isDown) return;
      if (this.mode === 'plant' || this.mode === 'harvest') {
        const h = this.hitAt(wx, wy);
        if (!h || h.locked) return;
        const pot = S.floors[h.fi].pots[h.pi];
        if (this.mode === 'plant' && !pot.c) this.tryPlant(h.fi, h.pi);
        if (this.mode === 'harvest' && pot.c && progress(pot) >= 1) this.doHarvest(h.fi, h.pi);
        return;
      }
      if (this.mode === 'pending' && Math.abs(p.y - this.startY) > 16) this.mode = 'scroll';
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
      // gieo xong hết chậu trống thì tự cất công cụ gieo
      if (this.mode === 'plant' && !S.floors.some(f => f.open && f.pots.some(pt => !pt.c))) bridge.ui.setTool(null);
      if (this.mode !== 'scroll') this.vel = 0;
      this.mode = 'none';
    });
    this.input.on('wheel', (_p: any, _o: any, _dx: number, dy: number) => {
      bridge.ui.hideTip();
      cam.scrollY += dy * 0.9;
    });
  }

  onTap(_p: Phaser.Input.Pointer) {
    const h = this.downHit;
    if (!h) { if (bridge.tool) bridge.ui.setTool(null); return; }
    if (h.locked) { sfx.click(); bridge.ui.unlockDialog(h.fi); return; }
    const pot = S.floors[h.fi].pots[h.pi];
    const pv = this.floors[h.fi].pots[h.pi];
    this.squashPot(pv);
    pv.rig.vel += (Math.random() < 0.5 ? -1 : 1) * 160;
    if (pv.rig.rope) {
      this.tweens.add({ targets: pv.rig.pop, sy: { from: 0.88, to: 1 }, sx: { from: 1.08, to: 1 }, duration: 420, ease: 'Back.out', easeParams: [3] });
    }
    if (!pot.c) { sfx.click(); bridge.ui.openSeeds({ fi: h.fi, pi: h.pi }); return; }
    if (progress(pot) < 1) {
      sfx.pop();
      const cam = this.cameras.main;
      bridge.ui.potTip(h.fi, h.pi, pv.x - cam.scrollX, pv.base - 240 - cam.scrollY);
    }
  }

  squashPot(pv: PotView) {
    const s = POT_SCALE * texScale(this, 'pot_front');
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
      bridge.ui.hintDone('plant');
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
    const ghost = this.add.image(pv.x, pv.pot.y - PLANT_Y, key).setOrigin(0.5, 1).setDepth(26)
      .setScale(STAGE_SCALE[3] * texScale(this, key));
    this.tweens.add({ targets: ghost, scaleY: ghost.scaleY * 1.25, scaleX: ghost.scaleX * 0.8, alpha: 0, y: ghost.y - 60, duration: 300, ease: 'Quad.out', onComplete: () => ghost.destroy() });
    this.squashPot(pv);
    this.leafFx.explode(12, pv.x, pv.base - 100);
    this.sparkFx.explode(8, pv.x, pv.base - 130);
    this.flyIcon(`item_${r.crop}`, { x: sx, y: sy }, 'kho');
    this.floatText(`+${r.xp}`, pv.x, pv.base - 250);
    if (r.mat) { this.time.delayedCall(250, () => this.flyIcon(`mat_${r.mat}`, { x: sx, y: sy - 40 }, 'kho')); bridge.ui.toast('Nhặt được vật liệu nâng cấp kho!', 'ok'); }
    bridge.ui.hintDone('harvest');
  }

  floatText(txt: string, x: number, y: number) {
    const c = this.add.container(x, y).setDepth(80);
    const st = this.add.image(-26, 0, 'star').setScale(texScale(this, 'star') * 0.7);
    const t = this.add.text(4, 0, txt, { fontFamily: FONT, fontSize: '44px', color: '#ffffff', fontStyle: '800', stroke: '#c77a06', strokeThickness: 8 }).setOrigin(0, 0.5);
    c.add([st, t]);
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
      const curve = new Phaser.Curves.QuadraticBezier(
        new Phaser.Math.Vector2(from.x, from.y), new Phaser.Math.Vector2(mid.x, mid.y), new Phaser.Math.Vector2(target.x, target.y));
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
    if (fv.sign) {
      const s = fv.sign; fv.sign = undefined;
      this.tweens.add({ targets: s, scale: 1.25, alpha: 0, duration: 380, ease: 'Back.in', onComplete: () => s.destroy() });
    }
    fv.cloud.setAlpha(1);
    fv.pots.forEach((pv, i) => {
      const s = POT_SCALE * texScale(this, 'pot_front');
      pv.pot.setAlpha(0).setScale(0);
      this.tweens.add({ targets: pv.pot, alpha: 1, scale: s, delay: 200 + i * 70, duration: 520, ease: 'Back.out', easeParams: [2.5] });
    });
    this.sparkFx.explode(30, (POT_X0 + potX1()) / 2, fv.base - 80);
    this.scrollToFloor(fi);
    this.confetti();
  }

  floorNav(dir: number) {
    const cam = this.cameras.main;
    const target = Phaser.Math.Clamp(cam.scrollY - dir * FLOOR_H, 0, this.worldH - this.scale.height);
    this.tweens.add({ targets: cam, scrollY: target, duration: 500, ease: 'Cubic.inOut' });
  }

  scrollToFloor(fi: number) {
    const cam = this.cameras.main;
    const target = Phaser.Math.Clamp(this.floorBase(fi) + 120 - this.scale.height * 0.72, 0, this.worldH - this.scale.height);
    this.tweens.add({ targets: cam, scrollY: target, duration: 700, ease: 'Cubic.inOut' });
  }

  update(_t: number, dtMs: number) {
    if (!this.ready) return;
    const dt = Math.min(0.05, dtMs / 1000);
    this.clock += dt;
    const cam = this.cameras.main;
    if (this.mode !== 'scroll' && Math.abs(this.vel) > 0.1) {
      cam.scrollY += this.vel * dtMs / 16.67;
      this.vel *= Math.pow(0.93, dtMs / 16.67);
    }
    // cơn gió lướt từ trái sang phải
    const g = this.gust;
    if (this.clock > g.next) { g.x = -300; g.next = this.clock + 7 + Math.random() * 6; }
    if (g.x > -9000) { g.x += 900 * dt; if (g.x > W + 400) g.x = -9999; }

    for (const fv of this.floors) fv.off = Math.sin(this.clock * 0.8 + fv.fi * 1.9) * 5;
    this.animatePlants(dt);
    this.animateFlyers(dt);
    this.rays.angle += dt * 3;
    for (const c of this.bgClouds) {
      c.x += (c as any).speed * dt;
      if (c.x > W + 280) c.x = -280;
      if (c.x < -280) c.x = W + 280;
    }
    for (const l of this.vineLeaves) {
      l.img.setAngle(l.rot + Math.sin(this.clock * 1.6 + l.ph) * 7 + (Math.exp(-(((l.img.x - g.x) / 200) ** 2))) * 18);
    }
  }
}
