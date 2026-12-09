import Phaser from 'phaser';
import * as A from './art';
import * as B from './art_hi';
import { BUGS, CROPS, DECORS, FORGE_MATS, POT_MOUTH } from './config';
import { ITEM_ART } from './cropdata';

// Hình vẽ tay (tạo bằng AI, đã tách nền) nằm trong /assets dạng WebP.
// Mỗi hình có "khung thiết kế" [rộng, cao]: hình được thu cho vừa khung đó để giữ nguyên bố cục game.
const BOX: Record<string, [number, number]> = {
  seed: [78, 46], sprout: [80, 92],
  bird0: [104, 84], bird1: [104, 84], bfly0: [72, 62], bfly1: [72, 62],
  coin: [64, 64], gem: [64, 64], star: [64, 64], lock: [80, 80],
  decor_lantern: [72, 118], decor_star: [80, 118], decor_moon: [86, 118], decor_bell: [72, 118],
  mat_plank: [96, 96], mat_paint: [96, 96], mat_nail: [96, 96],
  mat_feather: [96, 96], mat_dew: [96, 96], mat_shard: [96, 96], mat_star: [96, 96],
  ic_net: [110, 110], ic_jar: [96, 96],
};
// chậu dáng bát rộng & thấp
for (const k of Object.keys(POT_MOUTH)) BOX[`pot_${k}`] = [140, 118];
for (const b of BUGS) BOX[`bug_${b.id}`] = [62, 62];
for (const m of FORGE_MATS) BOX[`mat_${m.id}`] = [96, 96];
for (const g of ['silk', 'honey', 'cloth', 'cake']) BOX[`item_${g}`] = [96, 96];
for (const c of CROPS) {
  BOX[`ripe_${c.id}`] = [178, 205];
  if (ITEM_ART.includes(c.id)) { BOX[`young_${c.id}`] = [150, 150]; BOX[`item_${c.id}`] = [96, 96]; }
}
export const IMG_KEYS = [...Object.keys(BOX), 'floor', 'trunk', 'branch', 'sky', 'b_silk', 'b_bee', 'b_loom', 'b_oven', 'helper0', 'helper1', 'helper2', 'helper3', 'helper4',
  'ground', 'g_shop', 'g_barn', 'g_deco', 'g_post', 'npc_may', 'npc_gau', 'ic_cart', 'ic_crate', 'dc_pinwheel_head', 'dc_pinwheel_stick',
  ...DECORS.map(d => d.id).filter(id => id !== 'dc_pinwheel' && !(id in BOX))];

// Ảnh tải lười: 250 chậu sự kiện và 200 hình cây chín chỉ tải khi cần (giảm mạnh dung lượng lúc mở game)
const isLazy = (k: string) => (k.startsWith('pot_') && !/^pot_t\d$/.test(k)) || k.startsWith('ripe_');
export function queueImages(scene: Phaser.Scene, needed: Set<string>) {
  scene.load.setPath('assets/');
  for (const k of IMG_KEYS) {
    if (scene.textures.exists(k) || (isLazy(k) && !needed.has(k))) continue;
    scene.load.image(k, `${k}.webp`);
  }
}
function fitTex(scene: Phaser.Scene, k: string) {
  const b = BOX[k]; if (!b || !scene.textures.exists(k)) return;
  const f = scene.textures.getFrame(k);
  (scene.textures.get(k) as any).customData = { scale: 1 / Math.min(b[0] / f.width, b[1] / f.height) };
}
const loading = new Set<string>();
// tải thêm ảnh lúc đang chơi; trả về true nếu còn ảnh đang chờ tải (gọi done khi xong)
export function ensureTextures(scene: Phaser.Scene, keys: string[], done: () => void): boolean {
  const miss = [...new Set(keys)].filter(k => !scene.textures.exists(k));
  if (!miss.length) return false;
  const fresh = miss.filter(k => !loading.has(k));
  if (!fresh.length) return true;
  scene.load.setPath('assets/');
  for (const k of fresh) { loading.add(k); scene.load.image(k, `${k}.webp`); }
  scene.load.once('complete', () => { for (const k of fresh) { loading.delete(k); fitTex(scene, k); } done(); });
  if (!scene.load.isLoading()) scene.load.start();
  return true;
}

function svgToCanvas(svg: string, w: number, h: number, scale = 1): Promise<HTMLCanvasElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = Math.ceil(w * scale); c.height = Math.ceil(h * scale);
      c.getContext('2d')!.drawImage(img, 0, 0, c.width, c.height);
      resolve(c);
    };
    img.onerror = reject;
    img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  });
}

// hiệu ứng nhỏ vẫn vẽ bằng code (hạt sáng, quầng sáng, tia nắng)
export async function buildTextures(scene: Phaser.Scene) {
  for (const [k, [bw, bh]] of Object.entries(BOX)) {
    if (!scene.textures.exists(k)) continue;
    const f = scene.textures.getFrame(k);
    const s = Math.min(bw / f.width, bh / f.height);
    (scene.textures.get(k) as any).customData = { scale: 1 / s };
  }
  const jobs: [string, string, number, number][] = [
    ['rays', B.raysSVG(), 600, 600],
    ['glow', B.glowSVG(), 200, 200],
    ['softdot', B.softDotSVG(), 32, 32],
    ['sparkle', A.sparkleSVG(), 40, 40],
    ['dot', A.dotSVG(), 16, 16],
  ];
  await Promise.all(jobs.map(async ([key, svg, w, h]) => {
    if (scene.textures.exists(key)) return;
    scene.textures.addCanvas(key, await svgToCanvas(svg, w, h));
  }));
  // lớp đất đặc biệt trong miệng chậu (phù sa / mùn / đất thần) và dấu "+" cho chỗ trống
  const SOILC = [['#a0562e', '#6a3418'], ['#4a3424', '#22160e'], ['#7a4ad0', '#2a1460']];
  SOILC.forEach(([c0, c1], i) => {
    const k = `soilcap${i + 1}`; if (scene.textures.exists(k)) return;
    const cv = document.createElement('canvas'); cv.width = 120; cv.height = 44;
    const g = cv.getContext('2d')!;
    const rg = g.createRadialGradient(60, 18, 4, 60, 22, 62);
    rg.addColorStop(0, c0); rg.addColorStop(1, c1);
    g.fillStyle = rg; g.beginPath(); g.ellipse(60, 22, 58, 20, 0, 0, Math.PI * 2); g.fill();
    for (let j = 0; j < 40; j++) {
      const a = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random());
      g.fillStyle = i === 2 ? `rgba(255,230,140,${0.5 + Math.random() * 0.5})` : `rgba(255,255,255,${0.08 + Math.random() * 0.12})`;
      g.beginPath(); g.arc(60 + Math.cos(a) * r * 50, 22 + Math.sin(a) * r * 16, i === 2 ? 1.6 : 2, 0, Math.PI * 2); g.fill();
    }
    scene.textures.addCanvas(k, cv);
  });
  if (!scene.textures.exists('plus')) {
    const cv = document.createElement('canvas'); cv.width = cv.height = 72;
    const g = cv.getContext('2d')!;
    g.fillStyle = 'rgba(255,255,255,.55)'; g.strokeStyle = 'rgba(255,255,255,.95)'; g.lineWidth = 4; g.setLineDash([8, 6]);
    g.beginPath(); g.arc(36, 36, 31, 0, Math.PI * 2); g.fill(); g.stroke();
    g.setLineDash([]); g.fillStyle = '#5aa04a';
    g.fillRect(33, 20, 6, 32); g.fillRect(20, 33, 32, 6);
    scene.textures.addCanvas('plus', cv);
  }
  if (!scene.textures.exists('sun')) {
    const sun = document.createElement('canvas');
    sun.width = sun.height = 256;
    const sg = sun.getContext('2d')!;
    const rg = sg.createRadialGradient(128, 128, 0, 128, 128, 128);
    rg.addColorStop(0, 'rgba(255,252,230,.9)');
    rg.addColorStop(0.3, 'rgba(255,245,200,0.35)');
    rg.addColorStop(1, 'rgba(255,240,190,0)');
    sg.fillStyle = rg; sg.fillRect(0, 0, 256, 256);
    scene.textures.addCanvas('sun', sun);
  }
}

export function texScale(scene: Phaser.Scene, key: string): number {
  const s = (scene.textures.get(key) as any).customData?.scale ?? 1;
  return 1 / s;
}
