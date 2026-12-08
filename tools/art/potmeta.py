# Sinh src/potmeta.ts: miệng chậu (tâm x, đường cắt đất) + hệ số chuẩn khổ cho mọi ảnh public/assets/pot_*.webp
# Chạy: python3 tools/art/potmeta.py
import glob, os, re, json
import numpy as np
from PIL import Image
from scipy import ndimage as ndi
ROOT = os.path.join(os.path.dirname(__file__), '..', '..')
MANUAL = {'hallo_4': [0.5, 0.26], 'cg_dau': [0.45, 0.40], 'cg_hoi': [0.45, 0.39], 'cg_mui': [0.5, 0.46], 'cg_ngo': [0.55, 0.38],
          'cg_than': [0.55, 0.40], 'cg_tuat': [0.42, 0.30], 'cg_thin': [0.35, 0.30]}
BOX = (140, 118)
def detect(k, im):
    a = np.asarray(im.convert('RGBA')).astype(float); H, W = a.shape[:2]
    r, g, b, al = [a[..., i] for i in range(4)]; lum = 0.3 * r + 0.59 * g + 0.11 * b
    m = (al > 200) & (lum < 85) & (r - b > (4 if k.startswith('cg') or k.startswith('hallo') else -4)) & (r - b < 75) & (np.abs(r - g) < 50)
    m[int(H * 0.75):] = False
    m = ndi.binary_opening(m, iterations=2); lab, n = ndi.label(m); best = None
    for i, o in enumerate(ndi.find_objects(lab)):
        sz = (lab[o] == i + 1).sum(); w = o[1].stop - o[1].start; h = o[0].stop - o[0].start
        if sz > W * H * 0.008 and w > W * 0.15 and w > h * 1.2 and (best is None or sz > best[1]): best = (o, sz)
    if not best: return None
    o = best[0]; y0, y1 = o[0].start, o[0].stop; x0, x1 = o[1].start, o[1].stop
    return [(x0 + x1) / 2 / W, (y0 + (y1 - y0) * 0.6) / H, (x1 - x0) / W]
info = {}
for f in sorted(glob.glob(os.path.join(ROOT, 'public/assets/pot_*.webp'))):
    k = os.path.basename(f)[4:-5]; im = Image.open(f)
    W, H = im.size; bx = min(BOX[0] / W, BOX[1] / H)
    d = detect(k, im)
    mo = MANUAL.get(k) or (d[:2] if d else [0.5, 0.3])
    mw = (d[2] if d else 0.5) * W * bx
    area = (np.asarray(im.convert('RGBA'))[..., 3] > 128).sum() * bx * bx
    info[k] = dict(mouth=[round(mo[0], 3), round(mo[1], 3)], mw=mw, area=area, w=W * bx, h=H * bx)
singles = {k: v for k, v in info.items() if not re.search(r'_[2-5]$', k)}
A0 = float(np.median([v['area'] for v in singles.values()]))
norm = {}
for k, v in info.items():
    if re.search(r'_[2-5]$', k): continue
    n = max(0.85, min(1.15, (A0 / v['area']) ** 0.5)); n = min(n, 148 / v['w'], 124 / v['h']); norm[k] = n
# các bậc II–V: giữ miệng chậu (thân chậu) bằng bậc I; hào quang được phép tràn khung lớn hơn
for k, v in info.items():
    m = re.match(r'(.*)_([2-5])$', k)
    if not m: continue
    base = info.get(m.group(1) + '_1'); nb = norm.get(m.group(1) + '_1', 1)
    n = nb * base['mw'] / v['mw'] if base and v['mw'] > 10 and base['mw'] > 10 else nb * base['w'] / v['w'] if base else 1
    n = max(0.8, min(n, 175 / v['w'], 150 / v['h'], 1.5)); norm[k] = n
out = '// TỰ SINH bởi tools/art/potmeta.py — không sửa tay\n'
out += 'export const POT_MOUTH: Record<string, [number, number]> = ' + json.dumps({k: v['mouth'] for k, v in info.items()}) + ';\n'
out += 'export const POT_NORM: Record<string, number> = ' + json.dumps({k: round(v, 3) for k, v in norm.items()}) + ';\n'
open(os.path.join(ROOT, 'src/potmeta.ts'), 'w').write(out)
print(len(info), 'chậu')
