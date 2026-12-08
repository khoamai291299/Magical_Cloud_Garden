// ============================================================
//  NHÂN VẬT GỐC, ICON GIAO DIỆN, ĐỒ TRANG TRÍ, VẬT LIỆU (tự vẽ)
// ============================================================
const svg = (w: number, h: number, vb: string, inner: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}">${inner}</svg>`;
const BLUR = `<filter id="b2" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="2"/></filter>`;
const eye = (x: number, y: number, s = 1) => `
  <ellipse cx="${x}" cy="${y}" rx="${7 * s}" ry="${9 * s}" fill="#2a1c3a"/>
  <ellipse cx="${x}" cy="${y + 2 * s}" rx="${5.5 * s}" ry="${6 * s}" fill="#5a3a8a"/>
  <circle cx="${x - 2.4 * s}" cy="${y - 3.4 * s}" r="${2.8 * s}" fill="#fff"/><circle cx="${x + 2.6 * s}" cy="${y + 3 * s}" r="${1.3 * s}" fill="#fff"/>`;

// ---------- Bé Mây: cô bé hướng dẫn (tóc nâu, kẹp tóc mây, khăn xanh) ----------
export function npcMay(s = 220): string {
  return svg(s, s, '0 0 220 220', `<defs>${BLUR}
    <radialGradient id="sk" cx=".45" cy=".4" r=".7"><stop offset="0" stop-color="#ffe9dc"/><stop offset="1" stop-color="#f7c9ae"/></radialGradient>
    <linearGradient id="hr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a5634"/><stop offset="1" stop-color="#5a3018"/></linearGradient>
    <linearGradient id="sc" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9be27a"/><stop offset="1" stop-color="#3fa83a"/></linearGradient>
    <radialGradient id="cl" cx=".4" cy=".3" r=".8"><stop offset="0" stop-color="#fff"/><stop offset="1" stop-color="#cfd8ff"/></radialGradient></defs>
    <path d="M40 220 C44 178 70 160 110 160 C150 160 176 178 180 220Z" fill="#ffffff" stroke="#6a5aa8" stroke-width="4"/>
    <path d="M70 168 Q110 196 150 168 L146 186 Q110 210 74 186Z" fill="url(#sc)" stroke="#2c7a32" stroke-width="3.5"/>
    <circle cx="58" cy="72" r="24" fill="url(#hr)" stroke="#3e1f0c" stroke-width="4"/>
    <circle cx="162" cy="72" r="24" fill="url(#hr)" stroke="#3e1f0c" stroke-width="4"/>
    <path d="M42 112 C36 50 76 26 110 26 C144 26 184 50 178 112 C182 150 160 170 110 170 C60 170 38 150 42 112Z" fill="url(#hr)" stroke="#3e1f0c" stroke-width="4.5"/>
    <path d="M56 116 C56 82 80 66 110 66 C140 66 164 82 164 116 C164 148 142 164 110 164 C78 164 56 148 56 116Z" fill="url(#sk)" stroke="#a8684a" stroke-width="3.5"/>
    <path d="M52 100 C62 62 96 54 110 76 C124 54 158 62 168 100 C150 84 132 80 120 90 C114 78 106 78 100 90 C88 80 70 84 52 100Z" fill="url(#hr)" stroke="#3e1f0c" stroke-width="3.5" stroke-linejoin="round"/>
    <path d="M74 52 C90 40 120 38 140 48" stroke="#b07a52" stroke-width="5" fill="none" stroke-linecap="round" opacity=".8"/>
    ${eye(88, 120, 1.25)}${eye(132, 120, 1.25)}
    <path d="M76 104 Q86 98 98 103 M122 103 Q134 98 144 104" stroke="#3e1f0c" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    <ellipse cx="74" cy="140" rx="11" ry="7" fill="#ff8fa8" opacity=".55"/><ellipse cx="146" cy="140" rx="11" ry="7" fill="#ff8fa8" opacity=".55"/>
    <path d="M98 142 Q110 154 122 142 Q110 148 98 142Z" fill="#d9475f" stroke="#8a2236" stroke-width="2.5" stroke-linejoin="round"/>
    <g transform="translate(150 52) rotate(18)"><path d="M-22 6 C-26 -6 -12 -14 -4 -8 C0 -20 18 -18 18 -4 C28 -6 30 10 18 12 L-16 12 C-24 12 -26 8 -22 6Z" fill="url(#cl)" stroke="#6a7ad8" stroke-width="3"/>
      <circle cx="-4" cy="2" r="2" fill="#4a3c7a"/><circle cx="8" cy="2" r="2" fill="#4a3c7a"/></g>
    <path d="M110 26 C108 12 116 4 124 4" stroke="#3e9a3a" stroke-width="4" fill="none" stroke-linecap="round"/>
    <path d="M118 10 C126 0 140 4 136 14 C130 20 120 16 118 10Z" fill="#7fd35e" stroke="#2c7a32" stroke-width="3"/>`);
}

// ---------- Bác Gấu: thương lái thu mua & giao hàng (mũ rơm, khăn đỏ) ----------
export function npcGau(s = 220): string {
  return svg(s, s, '0 0 220 220', `<defs>${BLUR}
    <radialGradient id="fu" cx=".45" cy=".35" r=".75"><stop offset="0" stop-color="#d9a06a"/><stop offset="1" stop-color="#9a5e30"/></radialGradient>
    <radialGradient id="mz" cx=".5" cy=".4" r=".7"><stop offset="0" stop-color="#fff3e0"/><stop offset="1" stop-color="#f0d2a8"/></radialGradient>
    <linearGradient id="st" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffe6a0"/><stop offset="1" stop-color="#e0aa4a"/></linearGradient></defs>
    <path d="M36 220 C40 176 70 158 110 158 C150 158 180 176 184 220Z" fill="#4a8ad8" stroke="#24508a" stroke-width="4"/>
    <path d="M78 162 L110 190 L142 162 L134 156 L110 176 L86 156Z" fill="#e5484d" stroke="#8a1f24" stroke-width="3.5" stroke-linejoin="round"/>
    <circle cx="52" cy="78" r="22" fill="url(#fu)" stroke="#5a3214" stroke-width="4.5"/><circle cx="52" cy="78" r="11" fill="#f0c896"/>
    <circle cx="168" cy="78" r="22" fill="url(#fu)" stroke="#5a3214" stroke-width="4.5"/><circle cx="168" cy="78" r="11" fill="#f0c896"/>
    <ellipse cx="110" cy="112" rx="66" ry="58" fill="url(#fu)" stroke="#5a3214" stroke-width="4.5"/>
    <ellipse cx="110" cy="134" rx="32" ry="24" fill="url(#mz)" stroke="#a8743e" stroke-width="3"/>
    <ellipse cx="110" cy="122" rx="11" ry="8" fill="#3a2214"/><ellipse cx="107" cy="119" rx="4" ry="2.4" fill="#fff" opacity=".7"/>
    <path d="M110 130 L110 138 M100 142 Q110 150 120 142" stroke="#3a2214" stroke-width="3.5" fill="none" stroke-linecap="round"/>
    ${eye(84, 104, 1.05)}${eye(136, 104, 1.05)}
    <ellipse cx="70" cy="128" rx="10" ry="6" fill="#ff8a8a" opacity=".45"/><ellipse cx="150" cy="128" rx="10" ry="6" fill="#ff8a8a" opacity=".45"/>
    <ellipse cx="110" cy="66" rx="84" ry="18" fill="url(#st)" stroke="#9a6a1c" stroke-width="4"/>
    <path d="M66 64 C68 30 152 30 154 64Z" fill="url(#st)" stroke="#9a6a1c" stroke-width="4"/>
    <path d="M68 58 Q110 70 152 58 L152 66 Q110 78 68 66Z" fill="#e5484d" stroke="#8a1f24" stroke-width="2.5"/>
    <path d="M80 44 L140 44 M76 54 L144 54" stroke="#c98a2e" stroke-width="2" opacity=".6"/>
    <circle cx="140" cy="58" r="9" fill="#ffd36a" stroke="#c98a10" stroke-width="2.5"/><circle cx="140" cy="58" r="3.5" fill="#ff8a3a"/>`);
}

// ---------- icon HUD ----------
const ico = (inner: string, defs = '') => svg(96, 96, '0 0 96 96', `<defs>${defs}</defs>${inner}`);

export const ICONS: Record<string, () => string> = {
  quest: () => ico(`
    <rect x="18" y="12" width="60" height="76" rx="8" fill="url(#q)" stroke="#7a3e18" stroke-width="4"/>
    <rect x="34" y="6" width="28" height="14" rx="5" fill="#c9cfe0" stroke="#5a6080" stroke-width="3"/>
    <path d="M30 36 l6 6 l10 -12 M52 38 L68 38 M30 56 l6 6 l10 -12 M52 58 L68 58 M32 76 L68 76" stroke="#4a8a2a" stroke-width="5" fill="none" stroke-linecap="round" stroke-linejoin="round"/>`,
    `<linearGradient id="q" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffdf2"/><stop offset="1" stop-color="#f2e0b0"/></linearGradient>`),
  mail: () => ico(`
    <rect x="10" y="24" width="76" height="54" rx="8" fill="url(#m)" stroke="#5a6aa8" stroke-width="4"/>
    <path d="M12 28 L48 56 L84 28" fill="#fff" stroke="#5a6aa8" stroke-width="4" stroke-linejoin="round"/>
    <circle cx="48" cy="56" r="9" fill="#e5484d" stroke="#8a1f24" stroke-width="3"/>`,
    `<linearGradient id="m" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset="1" stop-color="#d8e0ff"/></linearGradient>`),
  trophy: () => ico(`
    <path d="M28 14 L68 14 L66 44 C64 58 56 64 48 64 C40 64 32 58 30 44Z" fill="url(#t)" stroke="#9a6a08" stroke-width="4" stroke-linejoin="round"/>
    <path d="M28 20 C12 20 12 42 30 44 M68 20 C84 20 84 42 66 44" stroke="#9a6a08" stroke-width="5" fill="none"/>
    <rect x="42" y="62" width="12" height="12" fill="#e0a21a" stroke="#9a6a08" stroke-width="3"/>
    <rect x="28" y="72" width="40" height="12" rx="4" fill="#a86a2e" stroke="#6a3a14" stroke-width="3"/>
    <path d="M38 22 L40 44" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".7"/>`,
    `<linearGradient id="t" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset="1" stop-color="#ffb81a"/></linearGradient>`),
  gift: () => ico(`
    <rect x="14" y="40" width="68" height="44" rx="6" fill="url(#g)" stroke="#8a1f4a" stroke-width="4"/>
    <rect x="10" y="30" width="76" height="16" rx="5" fill="#ff7aa8" stroke="#8a1f4a" stroke-width="4"/>
    <rect x="42" y="30" width="12" height="54" fill="#ffd36a" stroke="#b0800c" stroke-width="3"/>
    <path d="M48 30 C36 10 18 18 28 28 C34 32 44 30 48 30 C52 30 62 32 68 28 C78 18 60 10 48 30Z" fill="#ffd36a" stroke="#b0800c" stroke-width="3.5"/>`,
    `<linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff9cc0"/><stop offset="1" stop-color="#e0487a"/></linearGradient>`),
  truck: () => ico(`
    <rect x="6" y="30" width="54" height="36" rx="5" fill="url(#tr)" stroke="#7a3e18" stroke-width="4"/>
    <path d="M60 40 L78 40 L90 54 L90 66 L60 66Z" fill="#4a9ad8" stroke="#24508a" stroke-width="4" stroke-linejoin="round"/>
    <path d="M66 44 L76 44 L84 54 L66 54Z" fill="#cfeaff"/>
    <circle cx="24" cy="70" r="10" fill="#4a4a5a" stroke="#222" stroke-width="3"/><circle cx="24" cy="70" r="4" fill="#ccc"/>
    <circle cx="74" cy="70" r="10" fill="#4a4a5a" stroke="#222" stroke-width="3"/><circle cx="74" cy="70" r="4" fill="#ccc"/>
    <ellipse cx="22" cy="28" rx="10" ry="9" fill="#e8c28a" stroke="#8a5a2c" stroke-width="3"/><ellipse cx="42" cy="26" rx="10" ry="10" fill="#e8c28a" stroke="#8a5a2c" stroke-width="3"/>`,
    `<linearGradient id="tr" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2b46a"/><stop offset="1" stop-color="#c0702e"/></linearGradient>`),
  grid: () => ico(`
    <rect x="8" y="8" width="80" height="80" rx="12" fill="#3a5aa8" stroke="#1e2f68" stroke-width="4"/>
    ${[0, 1, 2].map(r => [0, 1, 2].map(c => `<rect x="${16 + c * 23}" y="${16 + r * 23}" width="18" height="18" rx="4" fill="${['#7fd35e', '#ffd36a', '#ff9cc0', '#8fd0ff'][(r + c) % 4]}"/>`).join('')).join('')}`),
  friends: () => ico(`
    <circle cx="34" cy="38" r="16" fill="#ffd3b0" stroke="#8a5a3a" stroke-width="4"/><path d="M10 82 C10 62 58 62 58 82Z" fill="#5aaef5" stroke="#24508a" stroke-width="4"/>
    <circle cx="62" cy="34" r="16" fill="#ffd3b0" stroke="#8a5a3a" stroke-width="4"/><path d="M38 80 C38 58 86 58 86 80Z" fill="#ff8ab0" stroke="#8a1f4a" stroke-width="4"/>`),
  shop: () => ico(`
    <rect x="14" y="40" width="68" height="44" rx="4" fill="#f2d2a0" stroke="#7a3e18" stroke-width="4"/>
    <path d="M8 40 L16 16 L80 16 L88 40Z" fill="#ff7a6a" stroke="#8a1f24" stroke-width="4" stroke-linejoin="round"/>
    <path d="M24 16 L22 40 M40 16 L40 40 M56 16 L58 40 M72 16 L76 40" stroke="#fff" stroke-width="6" opacity=".85"/>
    <rect x="26" y="52" width="20" height="32" fill="#a86a2e" stroke="#6a3a14" stroke-width="3"/>
    <rect x="54" y="52" width="20" height="16" rx="3" fill="#cfeaff" stroke="#3a7ab8" stroke-width="3"/>`),
  up: () => ico(`<path d="M48 14 L84 56 L62 56 L62 84 L34 84 L34 56 L12 56Z" fill="url(#u)" stroke="#2c7a32" stroke-width="5" stroke-linejoin="round"/>`,
    `<linearGradient id="u" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b4f08e"/><stop offset="1" stop-color="#4aaa3a"/></linearGradient>`),
  hand: () => ico(`
    <path d="M40 90 C26 80 18 66 22 56 C24 50 32 50 36 56 L38 60 L38 18 C38 10 50 10 50 18 L50 46 C52 40 62 40 62 48 C64 42 74 42 74 50 C76 46 86 46 86 54 L86 70 C86 82 78 90 66 90Z" fill="#fff4ea" stroke="#4a3a6a" stroke-width="5" stroke-linejoin="round"/>
    <path d="M50 46 L50 58 M62 48 L62 58 M74 50 L74 58" stroke="#4a3a6a" stroke-width="3.5" stroke-linecap="round"/>`),
};

// ---------- vật liệu nâng cấp kho ----------
export const MATS: Record<string, () => string> = {
  plank: () => ico(`<g transform="rotate(-18 48 48)">
    <rect x="10" y="30" width="76" height="20" rx="5" fill="url(#w)" stroke="#6a3a14" stroke-width="4"/>
    <rect x="16" y="52" width="70" height="20" rx="5" fill="url(#w)" stroke="#6a3a14" stroke-width="4"/>
    <path d="M22 38 Q40 34 60 40 M28 60 Q50 56 74 62" stroke="#8a5428" stroke-width="2.5" fill="none"/></g>`,
    `<linearGradient id="w" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f2b46a"/><stop offset="1" stop-color="#b8692e"/></linearGradient>`),
  paint: () => ico(`
    <path d="M20 34 L76 34 L70 84 Q48 92 26 84Z" fill="url(#p)" stroke="#3a4a8a" stroke-width="4"/>
    <ellipse cx="48" cy="34" rx="28" ry="9" fill="#ff7aa8" stroke="#8a1f4a" stroke-width="4"/>
    <path d="M30 40 C30 54 34 58 36 62 C38 58 38 50 40 40Z" fill="#ff7aa8" stroke="#8a1f4a" stroke-width="2.5"/>
    <path d="M20 34 C20 10 76 10 76 34" stroke="#6a6a7a" stroke-width="4" fill="none"/>`,
    `<linearGradient id="p" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#bfd0ff"/><stop offset=".5" stop-color="#ffffff"/><stop offset="1" stop-color="#9fb0e8"/></linearGradient>`),
  nail: () => ico(`
    ${[[-30, 30], [0, 48], [28, 62]].map(([r, x]) => `<g transform="translate(${x} 50) rotate(${r})"><rect x="-4" y="-30" width="8" height="54" rx="3" fill="url(#n)" stroke="#3a3a4a" stroke-width="3"/><rect x="-11" y="-34" width="22" height="8" rx="3" fill="url(#n)" stroke="#3a3a4a" stroke-width="3"/><path d="M-4 24 L0 34 L4 24Z" fill="#9aa0b0" stroke="#3a3a4a" stroke-width="2.5"/></g>`).join('')}`,
    `<linearGradient id="n" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#e8ecf4"/><stop offset="1" stop-color="#8a90a4"/></linearGradient>`),
};

// ---------- đồ trang trí treo ----------
export const DECOR: Record<string, () => string> = {
  lantern: () => svg(70, 110, '0 0 70 110', `<defs><radialGradient id="l" cx=".4" cy=".35" r=".8"><stop offset="0" stop-color="#ffb08a"/><stop offset=".55" stop-color="#f2433a"/><stop offset="1" stop-color="#a81a24"/></radialGradient></defs>
    <path d="M35 0 L35 16" stroke="#8a5a2c" stroke-width="2.5"/>
    <rect x="22" y="14" width="26" height="8" rx="3" fill="#ffcf4a" stroke="#9a6a08" stroke-width="2.5"/>
    <ellipse cx="35" cy="48" rx="28" ry="28" fill="url(#l)" stroke="#7a1018" stroke-width="3"/>
    <path d="M35 20 C20 32 20 64 35 76 M35 20 C50 32 50 64 35 76 M10 48 L60 48" stroke="#7a1018" stroke-width="2" fill="none" opacity=".6"/>
    <ellipse cx="25" cy="38" rx="5" ry="10" fill="#fff" opacity=".45"/>
    <rect x="22" y="74" width="26" height="8" rx="3" fill="#ffcf4a" stroke="#9a6a08" stroke-width="2.5"/>
    <path d="M28 82 L26 106 M35 82 L35 108 M42 82 L44 106" stroke="#ffcf4a" stroke-width="3" stroke-linecap="round"/>`),
  star: () => svg(80, 110, '0 0 80 110', `<defs><linearGradient id="s" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff3a0"/><stop offset="1" stop-color="#ff9a1a"/></linearGradient></defs>
    <path d="M40 0 L40 18" stroke="#8a5a2c" stroke-width="2.5"/>
    <path d="M40 18 L49 42 L75 43 L55 59 L62 84 L40 70 L18 84 L25 59 L5 43 L31 42Z" fill="url(#s)" stroke="#b0600c" stroke-width="3" stroke-linejoin="round"/>
    <path d="M40 30 L40 70 M14 46 L66 46" stroke="#fff" stroke-width="2" opacity=".5"/>
    <path d="M34 84 L32 104 M46 84 L48 104" stroke="#ff7a3a" stroke-width="3" stroke-linecap="round"/>`),
  moon: () => svg(80, 110, '0 0 80 110', `<defs><linearGradient id="mo" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fffbd0"/><stop offset="1" stop-color="#ffc83a"/></linearGradient></defs>
    <path d="M42 0 L42 22" stroke="#8a5a2c" stroke-width="2.5"/>
    <path d="M52 24 C30 22 16 40 18 58 C20 76 38 88 58 82 C42 78 32 64 34 50 C36 36 44 28 52 24Z" fill="url(#mo)" stroke="#c98a10" stroke-width="3"/>
    <circle cx="34" cy="56" r="2.4" fill="#5a3a1a"/><path d="M30 64 Q34 67 38 64" stroke="#5a3a1a" stroke-width="2" fill="none" stroke-linecap="round"/>
    <path d="M14 92 C8 84 18 78 24 84 C28 76 42 78 40 88 C48 88 48 98 40 98 L18 98 C10 98 10 94 14 92Z" fill="#fff" stroke="#b9b4ec" stroke-width="2.5"/>`),
  bell: () => svg(70, 110, '0 0 70 110', `<defs><linearGradient id="be" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#cfefff"/><stop offset=".5" stop-color="#8fd0ff"/><stop offset="1" stop-color="#4a8ad8"/></linearGradient></defs>
    <path d="M35 0 L35 20" stroke="#8a5a2c" stroke-width="2.5"/>
    <circle cx="35" cy="22" r="5" fill="#ffcf4a" stroke="#9a6a08" stroke-width="2.5"/>
    <path d="M35 26 C18 26 14 46 14 62 C14 70 8 74 8 80 L62 80 C62 74 56 70 56 62 C56 46 52 26 35 26Z" fill="url(#be)" stroke="#2c5aa0" stroke-width="3"/>
    <path d="M24 38 C20 48 20 60 22 70" stroke="#fff" stroke-width="4" fill="none" stroke-linecap="round" opacity=".7"/>
    <circle cx="35" cy="86" r="7" fill="#ffcf4a" stroke="#9a6a08" stroke-width="2.5"/>
    <path d="M22 52 Q35 58 48 52" stroke="#ff8ab0" stroke-width="4" fill="none" stroke-linecap="round"/>`),
};

// ---------- xe giao hàng (khung lớn trong bảng giao hàng) ----------
export function cartSVG(): string {
  return svg(420, 300, '0 0 420 300', `<defs>
    <linearGradient id="wd" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#f6c07a"/><stop offset="1" stop-color="#c0752e"/></linearGradient>
    <linearGradient id="wd2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d9904a"/><stop offset="1" stop-color="#9a5420"/></linearGradient></defs>
    <rect x="20" y="70" width="380" height="160" rx="10" fill="url(#wd2)" stroke="#5a2e10" stroke-width="6"/>
    <rect x="34" y="84" width="352" height="132" rx="6" fill="#7a4418" opacity=".55"/>
    ${[0, 1, 2, 3].map(i => `<rect x="20" y="${180 + i * 0}" width="380" height="0"/>`).join('')}
    <rect x="12" y="200" width="396" height="44" rx="8" fill="url(#wd)" stroke="#5a2e10" stroke-width="6"/>
    <path d="M24 214 Q120 208 210 214 T396 214" stroke="#a8622a" stroke-width="3" fill="none"/>
    <rect x="12" y="56" width="396" height="26" rx="8" fill="url(#wd)" stroke="#5a2e10" stroke-width="6"/>
    <rect x="40" y="40" width="18" height="190" rx="5" fill="url(#wd)" stroke="#5a2e10" stroke-width="5"/>
    <rect x="362" y="40" width="18" height="190" rx="5" fill="url(#wd)" stroke="#5a2e10" stroke-width="5"/>
    ${[96, 324].map(x => `<circle cx="${x}" cy="252" r="38" fill="#8a5428" stroke="#4a2408" stroke-width="6"/><circle cx="${x}" cy="252" r="26" fill="none" stroke="#c98a4a" stroke-width="5"/>
      ${[0, 45, 90, 135].map(a => `<path d="M${x} 252 L${x + Math.cos(a * Math.PI / 180) * 26} ${252 + Math.sin(a * Math.PI / 180) * 26} M${x} 252 L${x - Math.cos(a * Math.PI / 180) * 26} ${252 - Math.sin(a * Math.PI / 180) * 26}" stroke="#c98a4a" stroke-width="4"/>`).join('')}
      <circle cx="${x}" cy="252" r="8" fill="#ffcf4a" stroke="#7a4a08" stroke-width="3"/>`).join('')}`);
}
