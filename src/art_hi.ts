// ============================================================
//  BỘ HÌNH CHẤT LƯỢNG CAO — nhiều lớp: nền, bóng viền, điểm sáng mờ, viền
// ============================================================

const svg = (w: number, h: number, vb: string, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${inner}</svg>`;

// bộ lọc & gradient dùng chung (mỗi SVG chèn một lần)
const COMMON = `
  <filter id="blur2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>
  <filter id="blur4" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="4"/></filter>
  <radialGradient id="hl"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
  <radialGradient id="rim" cx=".42" cy=".38" r=".62"><stop offset=".62" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#3a0a20" stop-opacity=".38"/></radialGradient>`;

export function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  const f = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 1 ? v + (255 - v) * (k - 1) : v * k)));
  const r = f((n >> 16) & 255), g = f((n >> 8) & 255), b = f(n & 255);
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

// ---------- lá ----------
function leafGrad(id: string, col: string) {
  return `<linearGradient id="${id}" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="${shade(col, 0.8)}"/><stop offset=".5" stop-color="${col}"/><stop offset="1" stop-color="${shade(col, 1.5)}"/></linearGradient>`;
}
function leaf(x: number, y: number, rot: number, l: number, grad: string, dark: string, w = 0.42): string {
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <path d="M0 0 Q${l * 0.4} ${-l * w} ${l} 0 Q${l * 0.45} ${l * w * 0.78} 0 0Z" fill="url(#${grad})" stroke="${dark}" stroke-width="2.2" stroke-linejoin="round"/>
    <path d="M0 0 Q${l * 0.5} ${-l * 0.03} ${l} 0 Q${l * 0.45} ${l * w * 0.78} 0 0Z" fill="${dark}" opacity=".14"/>
    <path d="M3 0 Q${l * 0.5} ${-l * 0.05} ${l * 0.9} 0" stroke="${shade(dark, 1.5)}" stroke-width="1.6" fill="none" opacity=".8"/>
    <path d="M${l * 0.12} ${-l * w * 0.3} Q${l * 0.42} ${-l * w * 0.85} ${l * 0.84} ${-l * 0.06}" stroke="#fff" stroke-width="2.2" fill="none" opacity=".5" stroke-linecap="round"/></g>`;
}
function stem(d: string, col: string, w: number) {
  return `<path d="${d}" stroke="${shade(col, 0.55)}" stroke-width="${w + 3}" fill="none" stroke-linecap="round"/>
    <path d="${d}" stroke="${col}" stroke-width="${w}" fill="none" stroke-linecap="round"/>
    <path d="${d}" stroke="${shade(col, 1.4)}" stroke-width="${Math.max(1.2, w * 0.3)}" fill="none" stroke-linecap="round" opacity=".7" transform="translate(-${w * 0.18} 0)"/>`;
}

// ---------- nông sản (khung 100×100) ----------
interface Part { defs: string; body: string; }

function wheatEar(a: number, len = 1): string {
  let ears = '';
  for (let k = 0; k < 6; k++) {
    const y = 28 + k * 7.6;
    for (const sgn of [-1, 1]) {
      const x = 50 + sgn * 6;
      ears += `<g transform="rotate(${sgn * 30} ${x} ${y})"><ellipse cx="${x}" cy="${y}" rx="5.4" ry="9" fill="url(#gw)" stroke="#a8691a" stroke-width="1.5"/>
        <ellipse cx="${x - 1.5}" cy="${y - 3}" rx="1.6" ry="3.6" fill="#fff8d0" opacity=".85"/></g>`;
    }
  }
  ears += `<ellipse cx="50" cy="20" rx="5.4" ry="9.5" fill="url(#gw)" stroke="#a8691a" stroke-width="1.5"/><ellipse cx="48.6" cy="17" rx="1.6" ry="3.6" fill="#fff8d0" opacity=".85"/>`;
  ears += `<path d="M50 11 L49 -2 M44.5 15 L37 3 M55.5 15 L63 3 M43 24 L33 14 M57 24 L67 14" stroke="#e7b44e" stroke-width="1.3" stroke-linecap="round"/>`;
  return `<g transform="rotate(${a} 50 98) translate(50 98) scale(1 ${len}) translate(-50 -98)">
    <path d="M50 98 C49 80 51 60 50 32" stroke="#b9822e" stroke-width="4.2" stroke-linecap="round" fill="none"/>
    <path d="M50 98 C49 80 51 60 50 32" stroke="#ecc062" stroke-width="2" stroke-linecap="round" fill="none"/>${ears}</g>`;
}

const PROD: Record<string, () => Part> = {
  wheat: () => ({
    defs: `<linearGradient id="gw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff2a6"/><stop offset=".5" stop-color="#ffcf4d"/><stop offset="1" stop-color="#e3941f"/></linearGradient>`,
    body: wheatEar(-20) + wheatEar(20) + wheatEar(0),
  }),
  carrot: () => {
    const shape = 'M27 40 Q50 28 73 40 Q70 70 53 96 Q48 99 45 94 Q30 70 27 40Z';
    return {
      defs: `<linearGradient id="gc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffc178"/><stop offset=".45" stop-color="#ff8f2e"/><stop offset="1" stop-color="#d95a12"/></linearGradient>
        ${leafGrad('gcl', '#6cc95a')}`,
      body: `
        ${leaf(50, 40, -128, 36, 'gcl', '#2f7a33', 0.3)}${leaf(50, 40, -88, 40, 'gcl', '#2f7a33', 0.3)}${leaf(50, 40, -52, 36, 'gcl', '#2f7a33', 0.3)}
        <path d="${shape}" fill="url(#gc)"/>
        <path d="${shape}" fill="url(#rim)"/>
        <path d="M33 50 L43 52 M57 58 L67 56 M37 68 L46 70 M53 78 L60 77" stroke="#b64a0e" stroke-width="2.2" stroke-linecap="round" opacity=".75"/>
        <ellipse cx="38" cy="54" rx="5" ry="13" fill="url(#hl)" transform="rotate(-14 38 54)" filter="url(#blur2)"/>
        <path d="${shape}" fill="none" stroke="#8a3a0c" stroke-width="2.4" stroke-linejoin="round"/>`,
    };
  },
  tomato: () => {
    const shape = 'M50 30 C24 27 11 45 13 62 C15 83 33 95 50 95 C67 95 85 83 87 62 C89 45 76 27 50 30Z';
    return {
      defs: `<radialGradient id="gt" cx=".38" cy=".34" r=".78"><stop offset="0" stop-color="#ff9a85"/><stop offset=".45" stop-color="#f4433a"/><stop offset="1" stop-color="#b8212b"/></radialGradient>
        <linearGradient id="gtc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8be070"/><stop offset="1" stop-color="#3a9a40"/></linearGradient>`,
      body: `
        <path d="${shape}" fill="url(#gt)"/>
        <path d="${shape}" fill="url(#rim)"/>
        <path d="M38 36 C34 50 34 70 40 88 M62 36 C66 50 66 70 60 88" stroke="#a51d27" stroke-width="1.6" fill="none" opacity=".35"/>
        <ellipse cx="33" cy="50" rx="11" ry="7" fill="url(#hl)" transform="rotate(-32 33 50)" filter="url(#blur2)"/>
        <circle cx="30" cy="46" r="2.6" fill="#fff"/>
        <ellipse cx="70" cy="80" rx="7" ry="4" fill="#ffb3a3" opacity=".45" transform="rotate(-40 70 80)" filter="url(#blur2)"/>
        <path d="${shape}" fill="none" stroke="#86141f" stroke-width="2.4"/>
        <path d="M50 34 L36 24 L46 29 L42 15 L51 28 L61 16 L57 30 L69 26 L55 35 Z" fill="url(#gtc)" stroke="#2c7232" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M50 27 C50 20 52 15 55 12" stroke="#2c7232" stroke-width="4" stroke-linecap="round" fill="none"/>`,
    };
  },
  strawberry: () => {
    const shape = 'M50 97 C25 82 14 58 23 44 C31 33 69 33 77 44 C86 58 75 82 50 97Z';
    let seeds = '';
    [[37, 50], [50, 46], [63, 50], [31, 62], [44, 59], [56, 59], [69, 62], [38, 72], [50, 71], [62, 72], [44, 83], [56, 83]].forEach(([x, y]) => {
      seeds += `<ellipse cx="${x}" cy="${y + 1}" rx="2.6" ry="3.2" fill="#9a1030" opacity=".35"/><ellipse cx="${x}" cy="${y}" rx="1.7" ry="2.6" fill="#ffe486"/>`;
    });
    return {
      defs: `<radialGradient id="gs" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ff8c9a"/><stop offset=".5" stop-color="#ee2e4c"/><stop offset="1" stop-color="#b01a38"/></radialGradient>
        <linearGradient id="gsc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9be47e"/><stop offset="1" stop-color="#3d9b45"/></linearGradient>`,
      body: `
        <path d="${shape}" fill="url(#gs)"/><path d="${shape}" fill="url(#rim)"/>${seeds}
        <ellipse cx="35" cy="54" rx="8" ry="12" fill="url(#hl)" transform="rotate(-30 35 54)" filter="url(#blur2)" opacity=".85"/>
        <path d="${shape}" fill="none" stroke="#85122c" stroke-width="2.4"/>
        <path d="M50 41 L31 36 L42 33 L33 22 L50 31 L67 22 L58 33 L69 36 Z" fill="url(#gsc)" stroke="#2c7a37" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M50 31 C50 24 52 19 55 16" stroke="#2c7a37" stroke-width="3.6" stroke-linecap="round" fill="none"/>`,
    };
  },
  corn: () => {
    let k = '';
    for (let r = 0; r < 9; r++) for (let c = 0; c < 4; c++) {
      const w = r > 6 ? 0.8 : 1;
      const x = 50 + (c - 1.5) * 6.6 * w + (r % 2 ? 1.6 : -1.6);
      const y = 20 + r * 7.4;
      k += `<rect x="${x - 3}" y="${y - 3.3}" width="6" height="6.6" rx="2.6" fill="url(#gkk)" stroke="#d39a1c" stroke-width=".8"/><circle cx="${x - 1}" cy="${y - 1.4}" r="1.1" fill="#fffbe0"/>`;
    }
    return {
      defs: `<linearGradient id="gk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff0a0"/><stop offset="1" stop-color="#f2b52c"/></linearGradient>
        <radialGradient id="gkk" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3a6"/><stop offset="1" stop-color="#f5bd2e"/></radialGradient>
        ${leafGrad('ghk', '#7cc75c')}`,
      body: `
        <path d="M50 12 C67 14 73 40 69 64 C67 81 58 91 50 93 C42 91 33 81 31 64 C27 40 33 14 50 12Z" fill="url(#gk)" stroke="#a8711a" stroke-width="2.2"/>${k}
        <path d="M50 98 C28 92 18 70 23 44 C34 60 41 76 50 98Z" fill="url(#ghk)" stroke="#2f7a33" stroke-width="2"/>
        <path d="M50 98 C72 92 82 70 77 44 C66 60 59 76 50 98Z" fill="url(#ghk)" stroke="#2f7a33" stroke-width="2"/>
        <path d="M28 54 C32 70 40 84 48 94 M72 54 C68 70 60 84 52 94" stroke="#cdf2a8" stroke-width="1.6" fill="none" opacity=".7"/>
        <path d="M48 12 C44 4 39 2 34 3 M52 12 C56 4 61 2 66 3 M50 12 L50 1" stroke="#d6a052" stroke-width="2" stroke-linecap="round" fill="none"/>`,
    };
  },
  sunflower: () => {
    let back = '', front = '';
    for (let i = 0; i < 16; i++) {
      back += `<ellipse cx="50" cy="17" rx="7.5" ry="16" fill="#f0a51a" stroke="#c97c0e" stroke-width="1.3" transform="rotate(${i * 22.5 + 11.25} 50 50)"/>`;
      front += `<g transform="rotate(${i * 22.5} 50 50)"><ellipse cx="50" cy="19" rx="7.6" ry="16.5" fill="url(#gf)" stroke="#d08a12" stroke-width="1.4"/><path d="M50 8 L50 30" stroke="#fff6b0" stroke-width="1.6" opacity=".7"/></g>`;
    }
    let d = '';
    for (let i = 0; i < 40; i++) {
      const a = i * 2.39996, r = 2.3 * Math.sqrt(i + 1);
      d += `<circle cx="${(50 + Math.cos(a) * r).toFixed(1)}" cy="${(50 + Math.sin(a) * r).toFixed(1)}" r="1.5" fill="#3a1f0e" opacity=".75"/>`;
    }
    return {
      defs: `<linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff59a"/><stop offset="1" stop-color="#ffc21a"/></linearGradient>
        <radialGradient id="gfc" cx=".42" cy=".38" r=".7"><stop offset="0" stop-color="#b06a32"/><stop offset=".7" stop-color="#6a3a18"/><stop offset="1" stop-color="#3e200c"/></radialGradient>`,
      body: `${back}${front}<circle cx="50" cy="50" r="18" fill="url(#gfc)" stroke="#2e1708" stroke-width="2"/>${d}
        <ellipse cx="44" cy="43" rx="6" ry="4" fill="url(#hl)" opacity=".6" filter="url(#blur2)"/>`,
    };
  },
  pumpkin: () => {
    const lobe = (cx: number, rx: number) => `<ellipse cx="${cx}" cy="62" rx="${rx}" ry="29" fill="url(#gp)" stroke="#9c4410" stroke-width="2.2"/><ellipse cx="${cx}" cy="62" rx="${rx}" ry="29" fill="url(#rim)"/>`;
    return {
      defs: `<radialGradient id="gp" cx=".4" cy=".32" r=".8"><stop offset="0" stop-color="#ffc47a"/><stop offset=".55" stop-color="#ff8c2a"/><stop offset="1" stop-color="#cf5a14"/></radialGradient>
        <linearGradient id="gps" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5f8a22"/><stop offset="1" stop-color="#9cc94a"/></linearGradient>`,
      body: `${lobe(28, 19)}${lobe(72, 19)}${lobe(41, 18)}${lobe(59, 18)}${lobe(50, 19)}
        <ellipse cx="42" cy="50" rx="5" ry="12" fill="url(#hl)" filter="url(#blur2)" opacity=".8"/>
        <path d="M49 35 C48 26 52 19 59 15 L63 19 C57 22 55 28 55 35Z" fill="url(#gps)" stroke="#3f5e14" stroke-width="2" stroke-linejoin="round"/>
        <path d="M56 24 C66 18 74 24 69 31 C66 35 62 31 65 28" stroke="#7cb342" stroke-width="2.4" fill="none" stroke-linecap="round"/>`,
    };
  },
  cloudbloom: () => {
    let puffs = '', inner = '';
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * Math.PI * 2 - Math.PI / 2;
      puffs += `<circle cx="${(50 + Math.cos(a) * 27).toFixed(1)}" cy="${(50 + Math.sin(a) * 27).toFixed(1)}" r="16" fill="url(#gcb)" stroke="#a796ec" stroke-width="1.8"/>`;
      inner += `<circle cx="${(50 + Math.cos(a) * 24 - 4).toFixed(1)}" cy="${(50 + Math.sin(a) * 24 - 5).toFixed(1)}" r="5" fill="#fff" opacity=".85" filter="url(#blur2)"/>`;
    }
    return {
      defs: `<radialGradient id="gcb" cx=".38" cy=".3" r=".85"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e4e6ff"/><stop offset="1" stop-color="#ffb8e0"/></radialGradient>
        <radialGradient id="gcc" cx=".4" cy=".35" r=".75"><stop offset="0" stop-color="#fffbd0"/><stop offset=".7" stop-color="#ffd14a"/><stop offset="1" stop-color="#f2a21a"/></radialGradient>`,
      body: `<circle cx="50" cy="50" r="46" fill="#fff4b8" opacity=".35" filter="url(#blur4)"/>${puffs}${inner}
        <circle cx="50" cy="50" r="18.5" fill="url(#gcc)" stroke="#d98e10" stroke-width="2"/>
        <ellipse cx="44" cy="48" rx="2.6" ry="3.2" fill="#4a2c1a"/><ellipse cx="56" cy="48" rx="2.6" ry="3.2" fill="#4a2c1a"/>
        <circle cx="45" cy="46.8" r="1" fill="#fff"/><circle cx="57" cy="46.8" r="1" fill="#fff"/>
        <path d="M45.5 55 Q50 59.5 54.5 55" stroke="#4a2c1a" stroke-width="2" fill="none" stroke-linecap="round"/>
        <ellipse cx="39.5" cy="54" rx="3.4" ry="2.2" fill="#ff8fb3" opacity=".75"/><ellipse cx="60.5" cy="54" rx="3.4" ry="2.2" fill="#ff8fb3" opacity=".75"/>`,
    };
  },
};

export function itemSVG(id: string, size = 96): string {
  const p = PROD[id]();
  return svg(size, size, '-4 -6 108 108', `<defs>${COMMON}${p.defs}</defs>
    <ellipse cx="50" cy="97" rx="30" ry="4" fill="#3a2a6a" opacity=".18"/>${p.body}`);
}

function placed(id: string, x: number, y: number, s: number, rot = 0): string {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s}) translate(-50 -50)">${PROD[id]().body}</g>`;
}

// ---------- các giai đoạn cây ----------
export function seedSVG(): string {
  return svg(80, 40, '0 0 80 40', `<defs>${COMMON}<radialGradient id="sd" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff0b0"/><stop offset="1" stop-color="#d9a040"/></radialGradient></defs>
    <ellipse cx="40" cy="30" rx="26" ry="8" fill="#6b3f22"/>
    <ellipse cx="40" cy="27" rx="19" ry="7" fill="#8c5631"/>
    <path d="M24 27 Q40 18 56 27" stroke="#a8703f" stroke-width="2" fill="none" opacity=".7"/>
    <ellipse cx="40" cy="20" rx="6" ry="8" fill="url(#sd)" stroke="#9a6a1c" stroke-width="1.6" transform="rotate(14 40 20)"/>
    <ellipse cx="38" cy="17" rx="1.6" ry="2.8" fill="#fff" opacity=".85" transform="rotate(14 40 20)"/>`);
}

export function sproutSVG(): string {
  return svg(100, 90, '0 0 100 90', `<defs>${COMMON}${leafGrad('sp', '#86d66a')}</defs>
    ${stem('M50 90 C49 74 51 60 50 46', '#5fae48', 4.5)}
    ${leaf(50, 50, -152, 34, 'sp', '#2f7a33', 0.48)}${leaf(50, 48, -28, 36, 'sp', '#2f7a33', 0.48)}
    <ellipse cx="50" cy="43" rx="4.5" ry="6" fill="#b4ee8e" stroke="#2f7a33" stroke-width="1.6"/>`);
}

export function youngSVG(col: string): string {
  const d = shade(col, 0.5);
  return svg(130, 140, '0 0 130 140', `<defs>${COMMON}${leafGrad('ya', col)}${leafGrad('yb', shade(col, 1.12))}</defs>
    ${stem('M65 140 C63 110 67 70 65 30', shade(col, 0.85), 5)}
    ${leaf(65, 116, -162, 44, 'ya', d)}${leaf(65, 106, -18, 46, 'yb', d)}
    ${leaf(65, 82, -148, 38, 'yb', d)}${leaf(65, 74, -32, 38, 'ya', d)}
    ${leaf(65, 50, -122, 28, 'ya', d)}${leaf(65, 46, -58, 28, 'yb', d)}
    <ellipse cx="65" cy="30" rx="7" ry="10" fill="${shade(col, 1.3)}" stroke="${d}" stroke-width="2"/>
    <ellipse cx="63" cy="26" rx="2" ry="4" fill="#fff" opacity=".6"/>`);
}

export const RIPE_W = 160, RIPE_H = 200;
export function ripeSVG(id: string, col: string): string {
  const p = PROD[id]();
  const d = shade(col, 0.5);
  const W = RIPE_W, H = RIPE_H, cx = W / 2;
  const defs = `${COMMON}${p.defs}${leafGrad('ra', col)}${leafGrad('rb', shade(col, 1.12))}`;
  const st = (top: number, w = 6) => stem(`M${cx} ${H} C${cx - 2} ${H - 50} ${cx + 2} ${top + 40} ${cx} ${top}`, shade(col, 0.85), w);
  const bush = (y0: number, s = 1) =>
    leaf(cx, y0, -166, 50 * s, 'ra', d) + leaf(cx, y0 - 6, -14, 52 * s, 'rb', d) +
    leaf(cx, y0 - 32, -148, 44 * s, 'rb', d) + leaf(cx, y0 - 36, -32, 44 * s, 'ra', d);
  let body = '';
  switch (id) {
    case 'wheat':
      body = `<g transform="translate(${cx} ${H - 2}) scale(1.8) translate(-50 -98)">${wheatEar(-25, 0.95)}${wheatEar(25, 0.95)}${wheatEar(-9, 1.05)}${wheatEar(10, 1.02)}</g>`;
      break;
    case 'carrot':
      body = [[-160, 64], [-136, 74], [-112, 72], [-90, 80], [-68, 72], [-44, 74], [-20, 64]]
        .map(([r, len], i) => leaf(cx, H - 40, r, len, i % 2 ? 'rb' : 'ra', d, 0.34)).join('') + `
        <clipPath id="cc"><rect x="0" y="0" width="${W}" height="${H - 2}"/></clipPath>
        <g clip-path="url(#cc)"><g transform="translate(${cx} ${H - 18}) scale(1) translate(-50 -50)">
          <path d="M27 40 Q50 28 73 40 Q70 70 53 96 Q48 99 45 94 Q30 70 27 40Z" fill="url(#gc)" stroke="#8a3a0c" stroke-width="2.4"/>
          <ellipse cx="38" cy="50" rx="5" ry="9" fill="url(#hl)" filter="url(#blur2)"/>
          <path d="M33 48 L43 50 M57 52 L67 50" stroke="#b64a0e" stroke-width="2.2" stroke-linecap="round" opacity=".7"/></g></g>`;
      break;
    case 'tomato':
      body = `<path d="M${cx + 30} ${H} L${cx + 30} 34" stroke="#a87a4a" stroke-width="6" stroke-linecap="round"/><path d="M${cx + 29} ${H} L${cx + 29} 34" stroke="#d9b48a" stroke-width="2" stroke-linecap="round"/>` +
        st(36) + bush(H - 30) + bush(H - 82, 0.9) + leaf(cx, 46, -110, 30, 'rb', d) + leaf(cx, 44, -70, 30, 'ra', d) +
        placed('tomato', cx - 30, H - 70, 0.42, -8) + placed('tomato', cx + 22, H - 104, 0.46, 6) + placed('tomato', cx - 8, 70, 0.4);
      break;
    case 'strawberry':
      body = st(80) + bush(H - 26, 1.05) + bush(H - 70) + leaf(cx, 88, -118, 34, 'rb', d) + leaf(cx, 84, -62, 34, 'ra', d) +
        placed('strawberry', cx - 40, H - 58, 0.44, 14) + placed('strawberry', cx + 40, H - 66, 0.44, -14) + placed('strawberry', cx, H - 96, 0.42);
      break;
    case 'corn':
      body = st(10, 7) +
        leaf(cx, H - 20, -172, 68, 'ra', d, 0.26) + leaf(cx, H - 30, -8, 68, 'rb', d, 0.26) + leaf(cx, H - 80, -150, 58, 'rb', d, 0.26) +
        leaf(cx, H - 96, -30, 58, 'ra', d, 0.26) + leaf(cx, 48, -118, 42, 'ra', d, 0.28) + leaf(cx, 44, -62, 42, 'rb', d, 0.28) +
        placed('corn', cx + 26, H - 88, 0.52, 18) + placed('corn', cx - 24, H - 116, 0.46, -16) +
        `<path d="M${cx} 12 L${cx - 10} -2 M${cx} 12 L${cx + 10} -2 M${cx} 12 L${cx} -4" stroke="#e2b85a" stroke-width="3" stroke-linecap="round"/>`;
      break;
    case 'sunflower':
      body = st(56) + bush(H - 20) + leaf(cx, H - 84, -150, 42, 'ra', d) + leaf(cx, H - 92, -30, 42, 'rb', d) +
        placed('sunflower', cx, 56, 1.0);
      break;
    case 'pumpkin':
      body = stem(`M8 ${H - 26} C40 ${H - 50} ${W - 40} ${H - 50} ${W - 8} ${H - 28}`, shade(col, 0.85), 5) +
        leaf(34, H - 40, -128, 50, 'ra', d, 0.5) + leaf(W - 34, H - 40, -52, 50, 'rb', d, 0.5) + leaf(cx, H - 56, -96, 44, 'rb', d, 0.5) +
        `<path d="M20 ${H - 34} c-10 -10 0 -20 8 -12 M${W - 20} ${H - 38} c10 -12 -2 -20 -8 -10" stroke="${d}" stroke-width="2.2" fill="none"/>` +
        placed('pumpkin', cx, H - 66, 1.1);
      break;
    case 'cloudbloom':
      body = st(66) + bush(H - 22) + leaf(cx, H - 84, -150, 38, 'rb', d) + leaf(cx, H - 90, -30, 38, 'ra', d) +
        placed('cloudbloom', cx, 64, 1.05);
      break;
  }
  return svg(W, H, `0 0 ${W} ${H}`, `<defs>${defs}</defs>${body}`);
}

// ---------- chậu sứ bóng ----------
export function potSVG(): string {
  return svg(110, 100, '0 0 110 100', `
    <defs>${COMMON}
      <linearGradient id="pb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfd6ff"/><stop offset=".35" stop-color="#ffffff"/><stop offset=".7" stop-color="#eef0ff"/><stop offset="1" stop-color="#b3b8f0"/></linearGradient>
      <linearGradient id="pbv" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#000" stop-opacity="0"/><stop offset="1" stop-color="#6a5fd0" stop-opacity=".28"/></linearGradient>
      <linearGradient id="pr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3b0"/><stop offset=".5" stop-color="#ffcf4a"/><stop offset="1" stop-color="#d9930f"/></linearGradient>
      <radialGradient id="ps" cx=".5" cy=".4" r=".6"><stop offset="0" stop-color="#8a5634"/><stop offset="1" stop-color="#4e2c16"/></radialGradient>
    </defs>
    <ellipse cx="55" cy="94" rx="36" ry="6" fill="#4a3c9a" opacity=".22" filter="url(#blur2)"/>
    <path d="M17 32 C18 56 22 80 32 89 Q36 92 44 92 L66 92 Q74 92 78 89 C88 80 92 56 93 32Z" fill="url(#pb)"/>
    <path d="M17 32 C18 56 22 80 32 89 Q36 92 44 92 L66 92 Q74 92 78 89 C88 80 92 56 93 32Z" fill="url(#pbv)"/>
    <path d="M24 46 Q55 56 86 46" stroke="#9fb0ff" stroke-width="3" fill="none" opacity=".6"/>
    <g opacity=".9"><circle cx="34" cy="60" r="4" fill="#ffc2d6"/><circle cx="76" cy="60" r="4" fill="#ffc2d6"/>
      <ellipse cx="42" cy="56" rx="2.4" ry="3.2" fill="#4a3c7a"/><ellipse cx="68" cy="56" rx="2.4" ry="3.2" fill="#4a3c7a"/>
      <circle cx="43" cy="55" r=".9" fill="#fff"/><circle cx="69" cy="55" r=".9" fill="#fff"/>
      <path d="M51 61 Q55 65 59 61" stroke="#4a3c7a" stroke-width="2" fill="none" stroke-linecap="round"/></g>
    <path d="M26 38 C26 56 29 72 35 82" stroke="#fff" stroke-width="5" fill="none" stroke-linecap="round" opacity=".85" filter="url(#blur2)"/>
    <path d="M17 32 C18 56 22 80 32 89 Q36 92 44 92 L66 92 Q74 92 78 89 C88 80 92 56 93 32Z" fill="none" stroke="#7f78c8" stroke-width="2.4"/>
    <rect x="9" y="19" width="92" height="17" rx="8.5" fill="url(#pr)" stroke="#b07a0c" stroke-width="2.2"/>
    <path d="M16 24 L52 24" stroke="#fffbe0" stroke-width="3" stroke-linecap="round" opacity=".9"/>
    <circle cx="55" cy="36" r="5" fill="#7cd3ff" stroke="#3a7ab8" stroke-width="1.6"/><circle cx="53.5" cy="34.5" r="1.5" fill="#fff"/>
    <ellipse cx="55" cy="23" rx="40" ry="5" fill="url(#ps)"/>
    <path d="M24 22 Q40 19 52 21 M60 21 Q74 19 86 22" stroke="#a87048" stroke-width="1.6" fill="none" opacity=".8"/>`);
}

// ---------- mây tầng ----------
export function floorCloudSVG(w = 1000, h = 190): string {
  const top = [[40, 70, 36], [112, 56, 46], [196, 64, 40], [270, 52, 48], [352, 62, 42], [430, 52, 46], [512, 64, 40], [588, 52, 48],
    [668, 62, 42], [744, 54, 46], [824, 64, 40], [898, 56, 44], [962, 70, 34]];
  const bot = [[70, 132, 34], [170, 140, 40], [282, 134, 36], [392, 142, 40], [502, 134, 38], [612, 142, 40], [722, 134, 36], [832, 140, 40], [936, 132, 32]];
  const shape = `<rect x="16" y="62" width="968" height="78" rx="39"/>` + [...bot, ...top].map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}"/>`).join('');
  const puffs = top.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#puff)"/>`).join('') +
    bot.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="url(#puffb)"/>`).join('');
  const hi = top.map(([x, y, r]) => `<ellipse cx="${x - r * 0.18}" cy="${y - r * 0.5}" rx="${r * 0.55}" ry="${r * 0.2}"/>`).join('');
  return svg(w, h, '0 0 1000 190', `
    <defs>${COMMON}
      <linearGradient id="fc" gradientUnits="userSpaceOnUse" x1="0" y1="10" x2="0" y2="180">
        <stop offset="0" stop-color="#ffffff"/><stop offset=".45" stop-color="#f4f5ff"/><stop offset=".8" stop-color="#dcdcff"/><stop offset="1" stop-color="#f0d4ff"/></linearGradient>
      <radialGradient id="puff" cx=".42" cy=".35" r=".7"><stop offset=".55" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#b9b6f0" stop-opacity=".16"/></radialGradient>
      <radialGradient id="puffb" cx=".5" cy=".3" r=".7"><stop offset=".4" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#c7a8f5" stop-opacity=".28"/></radialGradient>
    </defs>
    <g fill="#7f6fd8" opacity=".22" transform="translate(0 12)" filter="url(#blur4)">${shape}</g>
    <g fill="url(#fc)">${shape}</g>
    ${puffs}
    <g fill="#fff" opacity=".9" filter="url(#blur2)">${hi}</g>`);
}

// dải cầu vồng mềm nằm dưới tầng mây
export function rainbowSVG(): string {
  const cols = ['#ff9aa8', '#ffc98a', '#fff1a0', '#b9f0a0', '#9fd8ff', '#c7b4ff'];
  return svg(1000, 70, '0 0 1000 70', `<defs><filter id="rb" x="-5%" y="-50%" width="110%" height="200%"><feGaussianBlur stdDeviation="3"/></filter>
    <linearGradient id="fade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset=".12" stop-color="#fff"/><stop offset=".88" stop-color="#fff"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></linearGradient>
    <mask id="m"><rect width="1000" height="70" fill="url(#fade)"/></mask></defs>
    <g mask="url(#m)" filter="url(#rb)">${cols.map((c, i) => `<rect x="0" y="${8 + i * 9}" width="1000" height="10" fill="${c}"/>`).join('')}</g>`);
}

export function bgCloudSVG(): string {
  return svg(440, 200, '0 0 440 200', `
    <defs><linearGradient id="bc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset=".7" stop-color="#eef2ff"/><stop offset="1" stop-color="#dfe4ff"/></linearGradient>
    <filter id="sb"><feGaussianBlur stdDeviation="1.5"/></filter></defs>
    <g fill="url(#bc)" filter="url(#sb)"><circle cx="110" cy="116" r="62"/><circle cx="205" cy="84" r="76"/><circle cx="305" cy="112" r="60"/><circle cx="370" cy="140" r="42"/><circle cx="60" cy="146" r="40"/>
    <rect x="60" y="126" width="310" height="58" rx="29"/></g>
    <g fill="#fff" opacity=".9"><ellipse cx="190" cy="40" rx="40" ry="12"/><ellipse cx="100" cy="70" rx="26" ry="8"/></g>`);
}

// ---------- dây leo đậu thần ----------
export function vineSVG(): string {
  const d = '#236b2a', c = '#4fb24a', l = '#9be27a';
  const stalk = (dy: number) => `<g transform="translate(0 ${dy})">
    <path d="M60 0 C92 110 28 330 60 440" stroke="${d}" stroke-width="36" fill="none"/>
    <path d="M60 0 C92 110 28 330 60 440" stroke="${c}" stroke-width="27" fill="none"/>
    <path d="M54 0 C85 110 21 330 54 440" stroke="${l}" stroke-width="7" fill="none" opacity=".75"/>
    <path d="M66 0 C98 110 34 330 66 440" stroke="#1b5a22" stroke-width="3" fill="none" opacity=".35"/></g>`;
  const curl = (x: number, y: number, s: number) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 0 c22 -8 34 10 22 22 c-10 9 -22 0 -14 -9 c5 -5 11 -1 8 3" stroke="${d}" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path transform="translate(${x} ${y}) scale(${s})" d="M0 0 c22 -8 34 10 22 22 c-10 9 -22 0 -14 -9" stroke="${l}" stroke-width="1.6" fill="none" stroke-linecap="round" opacity=".8"/>`;
  return svg(130, 440, '0 0 130 440', `${stalk(-440)}${stalk(440)}${stalk(0)}
    ${curl(74, 150, 1)}${curl(40, 300, -1)}${curl(70, 40, 0.7)}`);
}

export function vineLeafSVG(): string {
  return svg(90, 60, '0 0 90 60', `<defs>${leafGrad('vl', '#5cc152')}</defs>${leaf(4, 34, -14, 82, 'vl', '#236b2a', 0.5)}`);
}

// ---------- môi trường ----------
export function raysSVG(): string {
  let r = '';
  for (let i = 0; i < 12; i++) {
    const a = i * 30 + (i % 2) * 8;
    r += `<path d="M300 300 L${300 + Math.cos((a - 4) * Math.PI / 180) * 300} ${300 + Math.sin((a - 4) * Math.PI / 180) * 300} L${300 + Math.cos((a + 4) * Math.PI / 180) * 300} ${300 + Math.sin((a + 4) * Math.PI / 180) * 300}Z" fill="url(#ray)"/>`;
  }
  return svg(600, 600, '0 0 600 600', `<defs><radialGradient id="ray" gradientUnits="userSpaceOnUse" cx="300" cy="300" r="300">
    <stop offset="0" stop-color="#fffbe0" stop-opacity=".9"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></radialGradient></defs>${r}`);
}

export function glowSVG(): string {
  return svg(200, 200, '0 0 200 200', `<defs><radialGradient id="g"><stop offset="0" stop-color="#fff7c2" stop-opacity=".95"/><stop offset=".45" stop-color="#ffe98a" stop-opacity=".45"/><stop offset="1" stop-color="#ffe98a" stop-opacity="0"/></radialGradient></defs>
    <circle cx="100" cy="100" r="100" fill="url(#g)"/>`);
}

export function softDotSVG(): string {
  return svg(32, 32, '0 0 32 32', `<defs><radialGradient id="g"><stop offset="0" stop-color="#fff"/><stop offset=".4" stop-color="#fff" stop-opacity=".7"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="16" cy="16" r="16" fill="url(#g)"/>`);
}

export function birdSVG(frame: 0 | 1): string {
  const wing = frame === 0
    ? `<path d="M44 36 C40 14 58 4 70 8 C62 18 58 28 54 38Z" fill="url(#bw)" stroke="#2c5aa0" stroke-width="2.2" stroke-linejoin="round"/>`
    : `<path d="M44 40 C38 58 54 70 68 66 C60 58 56 50 54 40Z" fill="url(#bw)" stroke="#2c5aa0" stroke-width="2.2" stroke-linejoin="round"/>`;
  return svg(100, 80, '0 0 100 80', `<defs>
    <radialGradient id="bb" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#bfe6ff"/><stop offset=".6" stop-color="#5aaef5"/><stop offset="1" stop-color="#2f74c8"/></radialGradient>
    <linearGradient id="bw" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#8fd0ff"/><stop offset="1" stop-color="#3a86d8"/></linearGradient></defs>
    <path d="M22 40 L4 32 L8 44 L2 52 L24 46Z" fill="#3a86d8" stroke="#2c5aa0" stroke-width="2" stroke-linejoin="round"/>
    <ellipse cx="48" cy="44" rx="28" ry="20" fill="url(#bb)" stroke="#2c5aa0" stroke-width="2.4"/>
    <ellipse cx="52" cy="52" rx="16" ry="10" fill="#fff4e0"/>
    <circle cx="70" cy="34" r="15" fill="url(#bb)" stroke="#2c5aa0" stroke-width="2.4"/>
    <path d="M83 33 L96 37 L83 41Z" fill="#ffb02e" stroke="#b86e08" stroke-width="1.8" stroke-linejoin="round"/>
    <circle cx="74" cy="31" r="3.6" fill="#1d2a4a"/><circle cx="75.2" cy="29.8" r="1.3" fill="#fff"/>
    <circle cx="71" cy="39" r="3" fill="#ff9bb8" opacity=".7"/>${wing}`);
}

export function butterflySVG(frame: 0 | 1): string {
  const sx = frame === 0 ? 1 : 0.35;
  return svg(70, 60, '0 0 70 60', `<defs><radialGradient id="w1" cx=".3" cy=".3" r=".9"><stop offset="0" stop-color="#fff0f6"/><stop offset=".5" stop-color="#ff9ed0"/><stop offset="1" stop-color="#c25fd6"/></radialGradient></defs>
    <g transform="translate(35 0) scale(${sx} 1) translate(-35 0)">
      <path d="M35 30 C24 6 4 6 6 22 C8 34 24 34 35 30Z" fill="url(#w1)" stroke="#8a3aa8" stroke-width="2"/>
      <path d="M35 30 C46 6 66 6 64 22 C62 34 46 34 35 30Z" fill="url(#w1)" stroke="#8a3aa8" stroke-width="2"/>
      <path d="M35 31 C26 36 14 46 22 52 C28 56 34 42 35 31Z" fill="url(#w1)" stroke="#8a3aa8" stroke-width="2"/>
      <path d="M35 31 C44 36 56 46 48 52 C42 56 36 42 35 31Z" fill="url(#w1)" stroke="#8a3aa8" stroke-width="2"/>
      <circle cx="18" cy="20" r="3.5" fill="#fff" opacity=".8"/><circle cx="52" cy="20" r="3.5" fill="#fff" opacity=".8"/></g>
    <ellipse cx="35" cy="32" rx="3" ry="12" fill="#5a2a6a"/>
    <path d="M34 21 C31 13 28 10 25 9 M36 21 C39 13 42 10 45 9" stroke="#5a2a6a" stroke-width="1.6" fill="none" stroke-linecap="round"/>`);
}
