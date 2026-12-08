import Phaser from 'phaser';
import * as A from './art';
import * as B from './art_hi';
import { CROPS } from './config';

// Hình vẽ tay (tạo bằng AI, đã tách nền) nằm trong /assets dạng WebP.
// Mỗi hình có "khung thiết kế" [rộng, cao]: hình được thu cho vừa khung đó để giữ nguyên bố cục game.
const BOX: Record<string, [number, number]> = {
  seed: [78, 46], sprout: [80, 92],
  bird0: [104, 84], bird1: [104, 84], bfly0: [72, 62], bfly1: [72, 62],
  coin: [64, 64], gem: [64, 64], star: [64, 64], lock: [80, 80],
  decor_lantern: [72, 118], decor_star: [80, 118], decor_moon: [86, 118], decor_bell: [72, 118],
  mat_plank: [96, 96], mat_paint: [96, 96], mat_nail: [96, 96],
};
for (let t = 0; t < 5; t++) for (let k = 0; k < 4; k++) BOX[`pot${t}_s${k}`] = [112, 104];
for (const g of ['silk', 'honey', 'cloth', 'cake']) BOX[`item_${g}`] = [96, 96];
for (const c of CROPS) {
  BOX[`ripe_${c.id}`] = [178, 205];
  BOX[`young_${c.id}`] = [150, 150];
  BOX[`item_${c.id}`] = [96, 96];
}
export const IMG_KEYS = [...Object.keys(BOX), 'floor', 'trunk', 'branch', 'sky', 'b_silk', 'b_bee', 'b_loom', 'b_oven', 'helper0', 'helper1', 'helper2', 'helper3', 'helper4'];

export function queueImages(scene: Phaser.Scene) {
  scene.load.setPath('assets/');
  for (const k of IMG_KEYS) if (!scene.textures.exists(k)) scene.load.image(k, `${k}.webp`);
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
