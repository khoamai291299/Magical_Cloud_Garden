# Cắt bộ hình cho tính năng mới: thân/nhánh đậu thần, 5 cấp chậu × 4 loại đất, nhà sản xuất, sản phẩm, trợ thủ
import json, numpy as np
from PIL import Image
from cut import key_white, trim, grid_split, save, RAW, OUT
L = lambda n: Image.open(RAW + n + '.png')
sizes = {}
def fit(im, h):
    s = h / im.height
    return im.resize((round(im.width * s), h), Image.LANCZOS)

sizes['trunk'] = save(trim(key_white(L('trunk')), 0), 'trunk', 1400)
sizes['branch'] = save(trim(key_white(L('branch')), 0), 'branch', 1600)
for i, im in enumerate(grid_split(key_white(L('sheet_build')), 4, 1)):
    sizes[['b_silk', 'b_bee', 'b_loom', 'b_oven'][i]] = save(im, ['b_silk', 'b_bee', 'b_loom', 'b_oven'][i], 360)
for i, im in enumerate(grid_split(key_white(L('sheet_prod')), 5, 1)):
    n = ['item_mulberry', 'item_silk', 'item_honey', 'item_cloth', 'item_cake'][i]; sizes[n] = save(im, n, 200)
for i, im in enumerate(grid_split(key_white(L('sheet_helpers')), 5, 1)):
    n = f'helper{i}'; sizes[n] = save(im, n, 300)
mb = grid_split(key_white(L('sheet_mulberry')), 4, 1)
for im, n, m in zip(mb, ['ripe_mulberry', 'young_mulberry', 'nav_top', 'nav_bottom'], [420, 300, 200, 200]): sizes[n] = save(im, n, m)
for i, im in enumerate(grid_split(key_white(L('sheet_soil')), 4, 1)):
    n = f'soil{i}'; sizes[n] = save(im, n, 200)

# ---- chậu 5 cấp × 4 loại đất ----
def soil_recolor(rgb, kind):
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    lum = (0.3 * r + 0.59 * g + 0.11 * b)
    if kind == 0: return rgb
    if kind == 1:  # phù sa: nâu đỏ ấm
        return np.dstack([np.clip(lum * 2.3 + 40, 0, 255), np.clip(lum * 1.05 + 10, 0, 255), np.clip(lum * 0.45, 0, 255)])
    if kind == 2:  # đất mùn: đen mịn, ánh xanh rêu
        return np.dstack([lum * 0.5, lum * 0.55, lum * 0.42])
    # đất thần: tím ánh vàng
    t = np.clip(lum / 120, 0, 1)
    return np.dstack([90 + 150 * t, 40 + 150 * t ** 1.5, 150 + 40 * t])

split = {}
pots = grid_split(key_white(L('sheet_pots')), 5, 1)
for t, im in enumerate(pots):
    im = fit(im, 300)
    a = np.asarray(im).astype(np.float32)
    rgb, al = a[..., :3], a[..., 3]
    r, g, b = rgb[..., 0], rgb[..., 1], rgb[..., 2]
    H = a.shape[0]
    top = np.zeros_like(al, bool); top[: int(H * 0.42)] = True
    soil = top & (al > 240) & (r < 130) & (g < 95) & (b < 75) & (r >= g) & ((r - b) > 10)
    rows = soil.sum(1); ys = np.where(rows > a.shape[1] * 0.2)[0]
    mid = int((ys.min() + ys.max()) / 2) + 3 if len(ys) else int(H * 0.2)
    split[t] = round(mid / H, 4)
    for k in range(4):
        out = rgb.copy()
        rec = soil_recolor(rgb, k)
        out[soil] = rec[soil]
        if k == 3:  # lấp lánh
            rng = np.random.default_rng(t)
            yy, xx = np.where(soil)
            for j in rng.choice(len(yy), size=min(40, len(yy)), replace=False):
                out[yy[j], xx[j]] = [255, 240, 160]
        Image.fromarray(np.dstack([out, al]).astype(np.uint8), 'RGBA').save(OUT + f'pot{t}_s{k}.png')
        sizes[f'pot{t}_s{k}'] = im.size
json.dump({'sizes': sizes, 'split': split}, open(OUT + 'sizes2.json', 'w'), indent=0)
print(split)
