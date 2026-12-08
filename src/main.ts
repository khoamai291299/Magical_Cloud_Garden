import '@fontsource/baloo-2/latin-500.css';
import '@fontsource/baloo-2/latin-700.css';
import '@fontsource/baloo-2/latin-800.css';
import '@fontsource/baloo-2/vietnamese-500.css';
import '@fontsource/baloo-2/vietnamese-700.css';
import '@fontsource/baloo-2/vietnamese-800.css';
import './style.css';
import Phaser from 'phaser';
import { GAME_NAME, GH, W, setGameWidth } from './config';
import { GardenScene } from './garden';
import { initUI } from './ui';
import { save } from './state';
import { bridge } from './bridge';
import { potSVG } from './art_hi';

document.title = GAME_NAME;

function measure() {
  const vw = window.innerWidth, vh = window.innerHeight;
  // khung ngang: cao 1080, rộng theo tỉ lệ màn hình (giới hạn 4:3 → 20:9)
  const gw = Math.round(Phaser.Math.Clamp(GH * vw / vh, 1440, 2400));
  setGameWidth(gw);
  const sh = Math.min(vh, vw * GH / gw), sw = sh * gw / GH;
  const stage = document.getElementById('stage')!;
  stage.style.width = `${sw}px`;
  stage.style.height = `${sh}px`;
  const fs = `${Phaser.Math.Clamp(sh / GH * 30, 12.5, 30)}px`;
  document.getElementById('ui')!.style.fontSize = fs;
  document.getElementById('splash')!.style.fontSize = fs;
  return gw;
}

async function boot() {
  const sp = document.getElementById('splash')!;
  sp.innerHTML = `<div class="logo">${potSVG()}<h1>${GAME_NAME}</h1><p>Đang gieo mây…</p><div class="load"><i id="loadbar"></i></div></div>`;
  measure();
  try {
    await Promise.race([
      Promise.all(['500', '700', '800'].map(w => document.fonts.load(`${w} 40px "Baloo 2"`, 'Tầng mây ữ'))),
      new Promise(r => setTimeout(r, 2500)),
    ]);
  } catch { /* dùng font dự phòng */ }

  const game = new Phaser.Game({
    type: Phaser.AUTO,  // WebGL khi có, tự lùi về Canvas nếu máy không hỗ trợ
    parent: 'game',
    width: W,
    height: GH,
    backgroundColor: '#a5dcff',
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    render: { antialias: true, powerPreference: 'high-performance' },
    input: { activePointers: 2 },
    loader: { imageLoadType: 'HTMLImageElement' },
    scene: [GardenScene],
  });
  (window as any).__game = game;

  game.events.on('load-progress', (p: number) => { const b = document.getElementById('loadbar'); if (b) b.style.width = `${Math.round(p * 100)}%`; });
  game.events.once('garden-ready', () => {
    initUI(game);
    sp.classList.add('hide');
    setTimeout(() => sp.remove(), 600);
  });

  let rt: number | undefined;
  window.addEventListener('resize', () => {
    clearTimeout(rt);
    rt = window.setTimeout(() => {
      measure();
      game.scale.setGameSize(W, GH);
      game.scale.refresh();
      bridge.scene?.layout();
    }, 120);
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) save(true); });
  window.addEventListener('pagehide', () => save(true));
}

// Toàn màn hình + khóa xoay ngang (Android/Chrome hỗ trợ; iOS bỏ qua êm)
export async function goFullscreen() {
  try {
    const el: any = document.documentElement;
    if (!document.fullscreenElement) await (el.requestFullscreen?.() ?? el.webkitRequestFullscreen?.());
    await (screen.orientation as any)?.lock?.('landscape');
  } catch { /* trình duyệt không cho phép */ }
}
(window as any).__fs = goFullscreen;
document.getElementById('fs-btn')?.addEventListener('click', goFullscreen);
// điện thoại: chạm lần đầu thì vào toàn màn hình cho giống app
if (matchMedia('(pointer: coarse)').matches) {
  window.addEventListener('pointerdown', () => { if (window.top === window) goFullscreen(); }, { once: true });
}
// PWA: cài như ứng dụng + chơi được khi mạng chập chờn (chỉ trên https, không trong khung nhúng)
if ('serviceWorker' in navigator && location.protocol === 'https:' && window.top === window) {
  navigator.serviceWorker.register('sw.js').catch(() => {});
}

boot();
