// ============================================================
//  BỘ HÌNH VECTOR GỐC — tự vẽ bằng SVG, không dùng tài nguyên bên ngoài
// ============================================================

const svg = (w: number, h: number, vb: string, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${inner}</svg>`;

const OUT = '#5b3a29'; // màu viền ấm

// ---------- nông sản (khung 100×100) ----------
interface Part { defs: string; body: string; }

function wheatStalk(a: number, len = 1): string {
  let ears = '';
  for (let k = 0; k < 5; k++) {
    const y = 30 + k * 8;
    ears += `<ellipse cx="44" cy="${y}" rx="5" ry="8.5" transform="rotate(-28 44 ${y})" fill="url(#gw)" stroke="#b07722" stroke-width="1.4"/>`;
    ears += `<ellipse cx="56" cy="${y}" rx="5" ry="8.5" transform="rotate(28 56 ${y})" fill="url(#gw)" stroke="#b07722" stroke-width="1.4"/>`;
  }
  ears += `<ellipse cx="50" cy="22" rx="5" ry="9" fill="url(#gw)" stroke="#b07722" stroke-width="1.4"/>`;
  ears += `<path d="M50 14 L48 2 M45 17 L38 6 M55 17 L62 6" stroke="#d9a440" stroke-width="1.3" stroke-linecap="round"/>`;
  return `<g transform="rotate(${a} 50 98) translate(50 98) scale(1 ${len}) translate(-50 -98)"><path d="M50 98 L50 30" stroke="#c8963a" stroke-width="3.2" stroke-linecap="round"/>${ears}</g>`;
}

export const PRODUCE: Record<string, () => Part> = {
  wheat: () => ({
    defs: `<linearGradient id="gw" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffeb8f"/><stop offset="1" stop-color="#f0ae3c"/></linearGradient>`,
    body: wheatStalk(-20) + wheatStalk(20) + wheatStalk(0),
  }),
  carrot: () => ({
    defs: `<linearGradient id="gc" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffb35c"/><stop offset=".55" stop-color="#ff8a2a"/><stop offset="1" stop-color="#e0661a"/></linearGradient>`,
    body: `
      <path d="M50 38 C44 22 36 12 30 6 M50 38 C50 22 52 10 54 2 M50 38 C58 24 68 16 76 10" stroke="#4fae4a" stroke-width="7" stroke-linecap="round" fill="none"/>
      <path d="M50 38 C44 22 36 12 30 6 M50 38 C50 22 52 10 54 2 M50 38 C58 24 68 16 76 10" stroke="#7fd36a" stroke-width="3" stroke-linecap="round" fill="none"/>
      <path d="M28 40 Q50 30 72 40 Q68 72 52 96 Q48 98 46 94 Q32 70 28 40Z" fill="url(#gc)" stroke="${OUT}" stroke-width="2.4" stroke-linejoin="round"/>
      <path d="M36 52 L44 53 M54 62 L62 61 M40 72 L47 73" stroke="#c85414" stroke-width="2.2" stroke-linecap="round"/>
      <path d="M36 44 Q40 60 44 70" stroke="#ffd9a8" stroke-width="3" stroke-linecap="round" fill="none" opacity=".8"/>`,
  }),
  tomato: () => ({
    defs: `<radialGradient id="gt" cx=".38" cy=".35" r=".75"><stop offset="0" stop-color="#ff8a7a"/><stop offset=".55" stop-color="#f2453a"/><stop offset="1" stop-color="#c22a2a"/></radialGradient>`,
    body: `
      <path d="M50 30 C24 28 12 46 14 62 C16 82 34 94 50 94 C66 94 84 82 86 62 C88 46 76 28 50 30Z" fill="url(#gt)" stroke="#8e2020" stroke-width="2.4"/>
      <ellipse cx="34" cy="50" rx="9" ry="6" fill="#fff" opacity=".55" transform="rotate(-30 34 50)"/>
      <path d="M50 34 L40 24 L48 30 L44 18 L52 29 L60 20 L56 31 L66 27 L54 35 Z" fill="#4caf50" stroke="#2e7d32" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M50 26 L51 14" stroke="#2e7d32" stroke-width="3.2" stroke-linecap="round"/>`,
  }),
  strawberry: () => {
    let seeds = '';
    const pts = [[38, 50], [50, 46], [62, 50], [33, 62], [45, 60], [57, 60], [68, 62], [40, 72], [52, 72], [62, 72], [47, 83], [56, 82]];
    pts.forEach(([x, y]) => { seeds += `<ellipse cx="${x}" cy="${y}" rx="1.8" ry="2.6" fill="#ffe28a"/>`; });
    return {
      defs: `<radialGradient id="gs" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ff7a8a"/><stop offset=".6" stop-color="#ec2f4b"/><stop offset="1" stop-color="#b81d38"/></radialGradient>`,
      body: `
        <path d="M50 96 C26 80 16 56 24 44 C32 34 68 34 76 44 C84 56 74 80 50 96Z" fill="url(#gs)" stroke="#8a1530" stroke-width="2.4"/>
        ${seeds}
        <ellipse cx="36" cy="52" rx="6" ry="4" fill="#fff" opacity=".45" transform="rotate(-35 36 52)"/>
        <path d="M50 40 L34 34 L44 32 L36 22 L50 30 L64 22 L56 32 L66 34 Z" fill="#5cbf4f" stroke="#2f8a3a" stroke-width="1.8" stroke-linejoin="round"/>
        <path d="M50 30 L52 18" stroke="#2f8a3a" stroke-width="3" stroke-linecap="round"/>`,
    };
  },
  corn: () => {
    let k = '';
    for (let r = 0; r < 8; r++) for (let c = 0; c < 4; c++) {
      const x = 40 + c * 6.5 + (r % 2 ? 3 : 0) - (r > 5 ? (r - 5) * 1.2 : 0) * (c - 1.5) * 0.5;
      const y = 22 + r * 8;
      if (r > 6 && (c === 0 || c === 3)) continue;
      k += `<rect x="${x - 2.8}" y="${y - 3.2}" width="5.6" height="6.4" rx="2.4" fill="#ffe066" stroke="#e0a72a" stroke-width=".9"/>`;
    }
    return {
      defs: `<linearGradient id="gk" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#ffe98a"/><stop offset="1" stop-color="#f5c13a"/></linearGradient>`,
      body: `
        <path d="M50 14 C66 16 72 40 68 64 C66 80 58 90 50 92 C42 90 34 80 32 64 C28 40 34 16 50 14Z" fill="url(#gk)" stroke="${OUT}" stroke-width="2.2"/>
        ${k}
        <path d="M50 96 C30 90 20 70 24 48 C34 62 40 76 50 96Z" fill="#7cc35e" stroke="#3f8a3a" stroke-width="2"/>
        <path d="M50 96 C70 90 80 70 76 48 C66 62 60 76 50 96Z" fill="#69b84f" stroke="#3f8a3a" stroke-width="2"/>
        <path d="M48 14 C44 6 40 4 36 4 M52 14 C56 6 60 4 64 4" stroke="#c9934a" stroke-width="2" stroke-linecap="round" fill="none"/>`,
    };
  },
  sunflower: () => {
    let p = '';
    for (let i = 0; i < 16; i++) {
      p += `<ellipse cx="50" cy="20" rx="7.5" ry="16" fill="url(#gf)" stroke="#d8901a" stroke-width="1.4" transform="rotate(${i * 22.5} 50 50)"/>`;
    }
    let d = '';
    for (let i = 0; i < 18; i++) {
      const a = i * 2.4, r = 3.2 * Math.sqrt(i + 1);
      d += `<circle cx="${(50 + Math.cos(a) * r).toFixed(1)}" cy="${(50 + Math.sin(a) * r).toFixed(1)}" r="1.6" fill="#3e2415" opacity=".7"/>`;
    }
    return {
      defs: `<linearGradient id="gf" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff07a"/><stop offset="1" stop-color="#ffc21a"/></linearGradient>
             <radialGradient id="gfc" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#a0602e"/><stop offset="1" stop-color="#5d3418"/></radialGradient>`,
      body: `${p}<circle cx="50" cy="50" r="17" fill="url(#gfc)" stroke="#3e2415" stroke-width="2"/>${d}`,
    };
  },
  pumpkin: () => ({
    defs: `<radialGradient id="gp" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffb866"/><stop offset=".6" stop-color="#ff8c2e"/><stop offset="1" stop-color="#d9631a"/></radialGradient>`,
    body: `
      <ellipse cx="30" cy="62" rx="20" ry="28" fill="url(#gp)" stroke="#a24a14" stroke-width="2.2"/>
      <ellipse cx="70" cy="62" rx="20" ry="28" fill="url(#gp)" stroke="#a24a14" stroke-width="2.2"/>
      <ellipse cx="50" cy="62" rx="22" ry="31" fill="url(#gp)" stroke="#a24a14" stroke-width="2.2"/>
      <ellipse cx="42" cy="50" rx="5" ry="9" fill="#fff" opacity=".35"/>
      <path d="M50 33 C50 24 54 18 60 15" stroke="#6b8e23" stroke-width="6" stroke-linecap="round" fill="none"/>
      <path d="M54 24 C64 20 70 26 66 32" stroke="#7cb342" stroke-width="2.5" fill="none" stroke-linecap="round"/>`,
  }),
  cloudbloom: () => {
    let puffs = '';
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2 - Math.PI / 2;
      const x = 50 + Math.cos(a) * 26, y = 50 + Math.sin(a) * 26;
      puffs += `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="17" fill="url(#gcb)" stroke="#9b8fe0" stroke-width="1.8"/>`;
    }
    return {
      defs: `<radialGradient id="gcb" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#e3e8ff"/><stop offset="1" stop-color="#ffc4e6"/></radialGradient>
             <radialGradient id="gcc" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#fff6b0"/><stop offset="1" stop-color="#ffc94a"/></radialGradient>`,
      body: `${puffs}
        <circle cx="50" cy="50" r="18" fill="url(#gcc)" stroke="#e5a21a" stroke-width="2"/>
        <circle cx="44" cy="48" r="2.4" fill="#5b3a29"/><circle cx="56" cy="48" r="2.4" fill="#5b3a29"/>
        <path d="M45 55 Q50 59 55 55" stroke="#5b3a29" stroke-width="2" fill="none" stroke-linecap="round"/>
        <circle cx="40" cy="54" r="2.6" fill="#ff9bb8" opacity=".7"/><circle cx="60" cy="54" r="2.6" fill="#ff9bb8" opacity=".7"/>`,
    };
  },
};

export function itemSVG(id: string, size = 96): string {
  const p = PRODUCE[id]();
  return svg(size, size, '0 0 100 100', `<defs>${p.defs}</defs>${p.body}`);
}

// ---------- cây theo giai đoạn (khung 140×180, gốc ở đáy giữa) ----------
function leaf(x: number, y: number, rot: number, len: number, col: string, dark: string): string {
  const l = len;
  return `<g transform="translate(${x} ${y}) rotate(${rot})">
    <path d="M0 0 Q${l * 0.45} ${-l * 0.42} ${l} 0 Q${l * 0.45} ${l * 0.32} 0 0Z" fill="${col}" stroke="${dark}" stroke-width="2"/>
    <path d="M2 0 Q${l * 0.5} ${-l * 0.06} ${l * 0.86} 0" stroke="${dark}" stroke-width="1.4" fill="none" opacity=".6"/></g>`;
}
function shade(hex: string, k: number): string {
  const n = parseInt(hex.slice(1), 16);
  let r = (n >> 16) & 255, g = (n >> 8) & 255, b = n & 255;
  r = Math.max(0, Math.min(255, Math.round(r * k)));
  g = Math.max(0, Math.min(255, Math.round(g * k)));
  b = Math.max(0, Math.min(255, Math.round(b * k)));
  return '#' + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
}

export function seedSVG(): string {
  return svg(70, 34, '0 0 70 34', `
    <ellipse cx="35" cy="26" rx="22" ry="7" fill="#7a4a2c"/>
    <ellipse cx="35" cy="23" rx="16" ry="6" fill="#8d5a36"/>
    <ellipse cx="35" cy="18" rx="5" ry="6.5" fill="#f3d27a" stroke="#a0722a" stroke-width="1.6"/>
    <ellipse cx="33.5" cy="16" rx="1.4" ry="2.2" fill="#fff" opacity=".7"/>`);
}

export function sproutSVG(): string {
  return svg(90, 80, '0 0 90 80', `
    <path d="M45 78 C45 62 44 52 45 40" stroke="#4e9e3f" stroke-width="4.5" stroke-linecap="round" fill="none"/>
    ${leaf(45, 44, -150, 30, '#8ed873', '#3f8a3a')}
    ${leaf(45, 42, -30, 32, '#7fcf66', '#3f8a3a')}
    <circle cx="45" cy="38" r="3.5" fill="#a8e68e"/>`);
}

export function youngSVG(col: string): string {
  const d = shade(col, 0.62), l2 = shade(col, 1.15);
  return svg(120, 130, '0 0 120 130', `
    <path d="M60 128 C58 100 62 70 60 30" stroke="${d}" stroke-width="5" stroke-linecap="round" fill="none"/>
    ${leaf(60, 104, -160, 40, col, d)}
    ${leaf(60, 96, -20, 42, l2, d)}
    ${leaf(60, 72, -150, 36, l2, d)}
    ${leaf(60, 64, -30, 36, col, d)}
    ${leaf(60, 40, -120, 26, l2, d)}
    ${leaf(60, 36, -60, 26, col, d)}
    <ellipse cx="60" cy="28" rx="7" ry="9" fill="${l2}" stroke="${d}" stroke-width="2"/>`);
}

function placed(id: string, x: number, y: number, s: number, rot = 0): string {
  return `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s}) translate(-50 -50)">${PRODUCE[id]().body}</g>`;
}

export function ripeSVG(id: string, col: string): string {
  const p = PRODUCE[id]();
  const d = shade(col, 0.6), l2 = shade(col, 1.15);
  const W = 150, H = 190;
  const stem = (top: number) => `<path d="M75 ${H - 2} C73 ${H - 50} 77 ${top + 40} 75 ${top}" stroke="${d}" stroke-width="6" stroke-linecap="round" fill="none"/>`;
  const bush = (y0: number) =>
    leaf(75, y0, -165, 48, col, d) + leaf(75, y0 - 6, -15, 50, l2, d) +
    leaf(75, y0 - 30, -150, 42, l2, d) + leaf(75, y0 - 34, -30, 42, col, d);
  let body = '';
  switch (id) {
    case 'wheat':
      body = `<g transform="translate(75 ${H - 2}) scale(1.75) translate(-50 -98)">${wheatStalk(-24, 0.95)}${wheatStalk(24, 0.95)}${wheatStalk(-9, 1.05)}${wheatStalk(10, 1.02)}</g>`;
      break;
    case 'carrot':
      body = [[-160, 62], [-135, 72], [-110, 70], [-90, 76], [-70, 70], [-45, 72], [-20, 62]]
        .map(([r, len], i) => leaf(75, 156, r, len, i % 2 ? l2 : col, d)).join('') + `
        <clipPath id="cc"><rect x="0" y="0" width="${W}" height="${H - 4}"/></clipPath>
        <g clip-path="url(#cc)"><g transform="translate(75 ${H - 20}) scale(.95) translate(-50 -50)"><path d="M28 40 Q50 30 72 40 Q68 72 52 96 Q48 98 46 94 Q32 70 28 40Z" fill="url(#gc)" stroke="${OUT}" stroke-width="2.4"/><path d="M36 46 L44 47 M54 52 L62 51" stroke="#c85414" stroke-width="2.2" stroke-linecap="round"/></g></g>`;
      break;
    case 'tomato':
      body = `<path d="M100 ${H} L100 40" stroke="#b98a5a" stroke-width="5" stroke-linecap="round"/>` + stem(40) + bush(150) + bush(100) +
        placed('tomato', 50, 120, 0.42) + placed('tomato', 98, 92, 0.44) + placed('tomato', 66, 62, 0.4);
      break;
    case 'strawberry':
      body = stem(80) + bush(160) + bush(120) + leaf(75, 86, -100, 34, l2, d) +
        placed('strawberry', 40, 136, 0.42, 10) + placed('strawberry', 112, 128, 0.42, -12) + placed('strawberry', 76, 108, 0.4);
      break;
    case 'corn':
      body = `<path d="M75 ${H - 2} C74 130 76 70 75 10" stroke="${d}" stroke-width="7" stroke-linecap="round" fill="none"/>` +
        leaf(75, 170, -170, 64, col, d) + leaf(75, 160, -10, 64, l2, d) + leaf(75, 110, -150, 56, l2, d) +
        leaf(75, 90, -30, 56, col, d) + leaf(75, 40, -115, 40, col, d) + leaf(75, 36, -65, 40, l2, d) +
        placed('corn', 100, 112, 0.5, 18) + placed('corn', 52, 86, 0.44, -16) +
        `<path d="M75 12 L66 0 M75 12 L84 0 M75 12 L75 -2" stroke="#d8b25a" stroke-width="2.5" stroke-linecap="round"/>`;
      break;
    case 'sunflower':
      body = stem(50) + bush(170) + leaf(75, 110, -150, 40, col, d) + leaf(75, 100, -30, 40, l2, d) +
        placed('sunflower', 75, 50, 0.95);
      break;
    case 'pumpkin':
      body = `<path d="M10 170 C40 150 110 150 140 168" stroke="${d}" stroke-width="5" fill="none" stroke-linecap="round"/>` +
        leaf(30, 160, -130, 46, col, d) + leaf(120, 160, -50, 46, l2, d) + leaf(75, 150, -95, 40, l2, d) +
        `<path d="M20 164 c-8 -8 0 -16 6 -10 M128 160 c8 -10 -2 -16 -6 -8" stroke="${d}" stroke-width="2" fill="none"/>` +
        placed('pumpkin', 75, 128, 1.05);
      break;
    case 'cloudbloom':
      body = stem(60) + bush(172) + leaf(75, 118, -150, 36, l2, d) + leaf(75, 112, -30, 36, col, d) +
        `<circle cx="75" cy="60" r="56" fill="#fff6c8" opacity=".35"/>` + placed('cloudbloom', 75, 60, 0.95);
      break;
  }
  return svg(W, H, `0 0 ${W} ${H}`, `<defs>${p.defs}</defs>${body}`);
}

// ---------- chậu ----------
export function potSVG(): string {
  return svg(104, 92, '0 0 104 92', `
    <defs>
      <linearGradient id="pb" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#f6b48a"/><stop offset=".45" stop-color="#ffd2ad"/><stop offset="1" stop-color="#e08a5e"/></linearGradient>
      <linearGradient id="pr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6cf"/><stop offset="1" stop-color="#f3b48a"/></linearGradient>
    </defs>
    <ellipse cx="52" cy="86" rx="34" ry="6" fill="#7a6aa8" opacity=".25"/>
    <path d="M16 30 L24 80 Q26 86 34 86 L70 86 Q78 86 80 80 L88 30Z" fill="url(#pb)" stroke="#9a5434" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M20 52 L84 52 L82 62 L22 62Z" fill="#fff4e8" opacity=".85"/>
    <circle cx="36" cy="57" r="2.6" fill="#ff9e8a"/><circle cx="52" cy="57" r="2.6" fill="#8ec9ff"/><circle cx="68" cy="57" r="2.6" fill="#ffd36a"/>
    <path d="M30 34 L34 76" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".35"/>
    <rect x="8" y="16" width="88" height="18" rx="9" fill="url(#pr)" stroke="#9a5434" stroke-width="2.6"/>
    <ellipse cx="52" cy="21" rx="38" ry="4.5" fill="#6b3f24"/>
    <ellipse cx="52" cy="20" rx="34" ry="3" fill="#86532f"/>
    <path d="M16 20 L40 20" stroke="#fff" stroke-width="2.5" stroke-linecap="round" opacity=".55"/>`);
}

// ---------- mây ----------
export function floorCloudSVG(w = 1000, h = 170): string {
  // dải mây ngang: thân bo tròn + bướu trên/dưới không đều
  const top = [[40, 62, 34], [110, 50, 44], [190, 58, 38], [262, 46, 46], [345, 56, 40], [420, 48, 44], [500, 58, 38], [575, 46, 46],
    [655, 56, 40], [730, 48, 44], [810, 58, 38], [885, 50, 42], [955, 62, 34]];
  const bot = [[70, 122, 34], [170, 130, 40], [280, 124, 36], [390, 132, 40], [500, 124, 38], [610, 132, 40], [720, 124, 36], [830, 130, 40], [935, 122, 32]];
  let c = `<rect x="16" y="54" width="968" height="78" rx="39"/>`;
  [...bot, ...top].forEach(([x, y, r]) => { c += `<circle cx="${x}" cy="${y}" r="${r}"/>`; });
  let hi = '';
  top.forEach(([x, y, r]) => { hi += `<ellipse cx="${x - r * 0.15}" cy="${y - r * 0.5}" rx="${r * 0.55}" ry="${r * 0.2}"/>`; });
  return svg(w, h, '0 0 1000 170', `
    <defs><linearGradient id="fc" gradientUnits="userSpaceOnUse" x1="0" y1="4" x2="0" y2="172">
      <stop offset="0" stop-color="#ffffff"/><stop offset=".42" stop-color="#f3f5ff"/><stop offset=".78" stop-color="#dfe0ff"/><stop offset="1" stop-color="#ecd9ff"/></linearGradient></defs>
    <g fill="#a9a2e6" opacity=".3" transform="translate(0 7)">${c}</g>
    <g fill="url(#fc)">${c}</g>
    <g fill="#fff" opacity=".85">${hi}</g>`);
}

export function bgCloudSVG(): string {
  return svg(420, 190, '0 0 420 190', `
    <defs><linearGradient id="bc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#e6ecff"/></linearGradient></defs>
    <g fill="url(#bc)"><circle cx="110" cy="110" r="62"/><circle cx="200" cy="80" r="74"/><circle cx="300" cy="108" r="60"/><circle cx="360" cy="135" r="42"/><circle cx="60" cy="140" r="40"/>
    <rect x="60" y="120" width="300" height="58" rx="29"/></g>`);
}

// ---------- dây leo (ô lặp dọc, nối liền) ----------
export function vineSVG(): string {
  const d = '#2f7d32', c = '#5cb85c', l = '#8ed873';
  // vẽ 3 bản (trên/giữa/dưới) để mép ô lặp liền mạch, không lộ đường nối
  const stalk = (dy: number) => `<g transform="translate(0 ${dy})">
    <path d="M60 0 C90 110 30 330 60 440" stroke="${d}" stroke-width="32" fill="none"/>
    <path d="M60 0 C90 110 30 330 60 440" stroke="${c}" stroke-width="23" fill="none"/>
    <path d="M56 0 C84 110 26 330 56 440" stroke="${l}" stroke-width="5" fill="none" opacity=".7"/></g>`;
  return svg(120, 440, '0 0 120 440', `
    ${stalk(-440)}${stalk(440)}${stalk(0)}
    ${leaf(72, 90, -40, 46, c, d)}${leaf(52, 230, -150, 48, l, d)}${leaf(46, 360, -30, 44, c, d)}
    <path d="M70 150 c20 -6 28 10 18 18 c-8 6 -16 -2 -10 -8" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>
    <path d="M44 300 c-20 -4 -26 12 -16 18 c8 4 14 -4 8 -8" stroke="${d}" stroke-width="3" fill="none" stroke-linecap="round"/>`);
}

// ---------- biểu tượng ----------
export function coinSVG(s = 64): string {
  return svg(s, s, '0 0 64 64', `
    <defs><radialGradient id="cg" cx=".35" cy=".3" r=".8"><stop offset="0" stop-color="#fff3a0"/><stop offset=".5" stop-color="#ffcf3a"/><stop offset="1" stop-color="#e09a12"/></radialGradient></defs>
    <circle cx="32" cy="32" r="28" fill="url(#cg)" stroke="#b07208" stroke-width="3"/>
    <circle cx="32" cy="32" r="20" fill="none" stroke="#e8a51c" stroke-width="2.5"/>
    <path d="M32 19 L35.5 28 L45 28.5 L37.5 34.5 L40 44 L32 38.5 L24 44 L26.5 34.5 L19 28.5 L28.5 28Z" fill="#fff0a8" stroke="#d08c10" stroke-width="1.5" stroke-linejoin="round"/>`);
}
export function gemSVG(s = 64): string {
  return svg(s, s, '0 0 64 64', `
    <defs><linearGradient id="gg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#b7f3ff"/><stop offset=".5" stop-color="#5ac8fa"/><stop offset="1" stop-color="#8a6cf0"/></linearGradient></defs>
    <path d="M14 22 L24 10 L40 10 L50 22 L32 56Z" fill="url(#gg)" stroke="#3a4fb8" stroke-width="2.6" stroke-linejoin="round"/>
    <path d="M14 22 L50 22 M24 10 L28 22 L32 56 L36 22 L40 10" stroke="#3a4fb8" stroke-width="1.6" fill="none" opacity=".6"/>
    <path d="M20 21 L26 13" stroke="#fff" stroke-width="3" stroke-linecap="round" opacity=".8"/>`);
}
export function starSVG(s = 64): string {
  return svg(s, s, '0 0 64 64', `
    <defs><linearGradient id="sg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset="1" stop-color="#ffb020"/></linearGradient></defs>
    <path d="M32 5 L39.5 23 L59 24.5 L44 37 L48.8 56 L32 45.8 L15.2 56 L20 37 L5 24.5 L24.5 23Z" fill="url(#sg)" stroke="#c77a06" stroke-width="3" stroke-linejoin="round"/>
    <path d="M24 26 L30 16" stroke="#fff" stroke-width="3.5" stroke-linecap="round" opacity=".7"/>`);
}
export function sparkleSVG(): string {
  return svg(40, 40, '0 0 40 40', `<path d="M20 0 C22 14 26 18 40 20 C26 22 22 26 20 40 C18 26 14 22 0 20 C14 18 18 14 20 0Z" fill="#fff"/>`);
}
export function dotSVG(): string {
  return svg(16, 16, '0 0 16 16', `<rect x="1" y="3" width="14" height="10" rx="3" fill="#fff"/>`);
}
export function lockSVG(s = 80): string {
  return svg(s, s, '0 0 80 80', `
    <path d="M24 36 L24 26 C24 12 56 12 56 26 L56 36" stroke="#8f86b8" stroke-width="8" fill="none" stroke-linecap="round"/>
    <rect x="14" y="34" width="52" height="38" rx="10" fill="#ffd36a" stroke="#b9862a" stroke-width="3"/>
    <circle cx="40" cy="50" r="5" fill="#9a6b1a"/><rect x="37.5" y="52" width="5" height="10" rx="2" fill="#9a6b1a"/>`);
}

// ---------- icon giao diện ----------
export function seedBagSVG(s = 64): string {
  return svg(s, s, '0 0 64 64', `
    <path d="M18 20 C14 32 10 48 16 56 C22 62 42 62 48 56 C54 48 50 32 46 20Z" fill="#e8c28a" stroke="#8a5a2c" stroke-width="3" stroke-linejoin="round"/>
    <path d="M18 20 C26 24 38 24 46 20 L44 12 C36 15 28 15 20 12Z" fill="#d9a865" stroke="#8a5a2c" stroke-width="3" stroke-linejoin="round"/>
    <path d="M22 19 L42 19" stroke="#c0392b" stroke-width="3"/>
    <path d="M32 50 C32 42 32 38 32 34" stroke="#3f8a3a" stroke-width="3" stroke-linecap="round"/>
    ${leaf(32, 38, -150, 12, '#7fcf66', '#3f8a3a')}${leaf(32, 36, -30, 12, '#8ed873', '#3f8a3a')}`);
}
export function crateSVG(s = 64): string {
  return svg(s, s, '0 0 64 64', `
    <rect x="8" y="22" width="48" height="34" rx="5" fill="#e0a868" stroke="#7a4a22" stroke-width="3"/>
    <path d="M8 36 L56 36 M20 22 L20 56 M44 22 L44 56" stroke="#a86c34" stroke-width="2.5"/>
    <circle cx="24" cy="18" r="8" fill="#f2453a" stroke="#8e2020" stroke-width="2"/>
    <circle cx="38" cy="16" r="8" fill="#ffcf3a" stroke="#b07208" stroke-width="2"/>
    <circle cx="31" cy="20" r="7" fill="#7cc35e" stroke="#3f8a3a" stroke-width="2"/>`);
}
export function gearSVG(s = 64): string {
  let t = '';
  for (let i = 0; i < 8; i++) t += `<rect x="28" y="4" width="8" height="12" rx="2" transform="rotate(${i * 45} 32 32)"/>`;
  return svg(s, s, '0 0 64 64', `<g fill="#9aa4d6" stroke="#4b5694" stroke-width="2.5">${t}<circle cx="32" cy="32" r="18"/></g><circle cx="32" cy="32" r="7" fill="#eef1ff" stroke="#4b5694" stroke-width="2.5"/>`);
}
