# Tách nền trắng / xanh lá cho hình AI, cắt bảng hình thành từng sprite
import numpy as np, sys, json, os
from PIL import Image
from scipy import ndimage as ndi
RAW='/home/claude/art/raw/'; OUT='/home/claude/art/out/'

def key_white(im, T=22, band=3):
    if im.mode == 'RGBA' and np.asarray(im)[..., 3].min() < 250:
        return im  # ảnh đã có nền trong suốt sẵn
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    deficit = (255 - a).max(axis=2)          # 0 = trắng tinh
    cand = deficit < T
    lab, n = ndi.label(cand)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    bg = np.isin(lab, list(border))
    # mềm viền: vùng sát nền nhận alpha theo độ "không trắng"
    near = ndi.binary_dilation(bg, iterations=band) & ~bg
    alpha = np.where(bg, 0.0, 1.0)
    soft = np.clip((deficit - 4) / (T * 2.2), 0, 1)
    alpha = np.where(near, np.minimum(alpha, soft), alpha)
    # khử viền trắng: tách màu khỏi nền trắng
    al = np.clip(alpha, 1e-3, 1)[..., None]
    rgb = np.clip((a - (1 - al) * 255) / al, 0, 255)
    out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def key_green(im):
    a = np.asarray(im.convert('RGB')).astype(np.float32)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    gex = g - np.maximum(r, b)               # độ "xanh lá" vượt trội
    alpha = np.clip(1 - (gex - 20) / 90, 0, 1)
    # khử ánh xanh ở viền
    g2 = np.where(gex > 0, np.maximum(r, b) + np.clip(gex, 0, 0) , g)
    rgb = np.dstack([r, np.minimum(g, np.maximum(r, b) + 8), b])
    out = np.dstack([rgb, alpha * 255]).astype(np.uint8)
    return Image.fromarray(out, 'RGBA')

def trim(im, pad=6):
    a = np.asarray(im)[..., 3]
    ys, xs = np.where(a > 8)
    if len(xs) == 0: return im
    x0, x1, y0, y1 = max(0, xs.min() - pad), min(im.width, xs.max() + pad + 1), max(0, ys.min() - pad), min(im.height, ys.max() + pad + 1)
    return im.crop((x0, y0, x1, y1))

def grid_split(im, cols, rows):
    """tách theo cụm điểm ảnh liền nhau; nếu số cụm không khớp thì cắt lưới đều"""
    al = np.asarray(im)[..., 3] > 20
    lab, n = ndi.label(ndi.binary_dilation(al, iterations=10))
    objs = ndi.find_objects(lab)
    areas = ndi.sum(al, lab, range(1, n + 1))
    keep = [(objs[i], areas[i]) for i in range(n) if areas[i] > al.size * 0.004]
    if len(keep) == cols * rows:
        H = im.height
        keep.sort(key=lambda o: (int(((o[0][0].start + o[0][0].stop) / 2) / (H / rows)), o[0][1].start))
        res = []
        for (sl, _) in keep:
            sub = np.zeros_like(al); sub[sl] = True
            crop = im.crop((sl[1].start, sl[0].start, sl[1].stop, sl[0].stop))
            # chỉ giữ điểm ảnh của cụm này
            m = (lab[sl] == lab[sl][lab[sl] > 0][0]) if False else None
            res.append(trim(crop))
        return res
    print('  grid fallback', len(keep), 'cụm')
    return grid_split_even(im, cols, rows)

def grid_split_even(im, cols, rows):
    """cắt bảng theo ô lưới đều rồi trim từng ô"""
    W, H = im.size; res = []
    for r in range(rows):
        for c in range(cols):
            cell = im.crop((int(c * W / cols), int(r * H / rows), int((c + 1) * W / cols), int((r + 1) * H / rows)))
            res.append(trim(cell))
    return res

def save(im, name, maxside=None):
    if maxside and max(im.size) > maxside:
        s = maxside / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(OUT + name + '.png', optimize=True)
    return im.size

def main():
    sizes = {}
    L = lambda n: Image.open(RAW + n + '.png')
    # nhân vật & chậu & cây chín
    for n, ms in [('npc_may', 640), ('npc_gau', 640), ('pot', 300)]:
        sizes[n] = save(trim(key_white(L(n))), n, ms)
    for c in ['wheat', 'carrot', 'tomato', 'strawberry', 'corn', 'sunflower', 'pumpkin', 'cloudbloom']:
        sizes['ripe_' + c] = save(trim(key_white(L('ripe_' + c))), 'ripe_' + c, 420)
    crops = ['wheat', 'carrot', 'tomato', 'strawberry', 'corn', 'sunflower', 'pumpkin', 'cloudbloom']
    for i, im in enumerate(grid_split(key_white(L('sheet_items')), 4, 2)): sizes['item_' + crops[i]] = save(im, 'item_' + crops[i], 200)
    for i, im in enumerate(grid_split(key_white(L('sheet_young')), 4, 2)): sizes['young_' + crops[i]] = save(im, 'young_' + crops[i], 300)
    hud = ['ic_trophy', 'ic_mail', 'ic_seeds', 'ic_gear', 'ic_friends', 'ic_shop', 'ic_crate', 'ic_cart']
    for i, im in enumerate(grid_split(key_white(L('sheet_hud')), 4, 2)): sizes[hud[i]] = save(im, hud[i], 200)
    cur = ['coin', 'gem', 'star', 'lock', 'mat_plank', 'mat_paint', 'mat_nail', 'ic_gift']
    for i, im in enumerate(grid_split(key_white(L('sheet_cur')), 4, 2)): sizes[cur[i]] = save(im, cur[i], 160)
    dec = ['decor_lantern', 'decor_star', 'decor_moon', 'decor_bell']
    for i, im in enumerate(grid_split(key_white(L('sheet_decor')), 4, 1)): sizes[dec[i]] = save(im, dec[i], 220)
    fly = ['bird0', 'bird1', 'bfly0', 'bfly1']
    for i, im in enumerate(grid_split(key_white(L('sheet_fly')), 4, 1)): sizes[fly[i]] = save(im, fly[i], 200)
    sd = ['seed', 'sprout', 'hand']
    for i, im in enumerate(grid_split(key_white(L('sheet_seed')), 3, 1)): sizes[sd[i]] = save(im, sd[i], 220)
    bt = ['btn_green', 'btn_orange', 'btn_blue', 'btn_purple', 'btn_close', 'ribbon']
    for i, im in enumerate(grid_split(key_white(L('sheet_btn')), 3, 2)): sizes[bt[i]] = save(im, bt[i], 480)
    sizes['floor'] = save(trim(key_green(L('cloud')), 0), 'floor', 1600)
    sizes['vine'] = save(trim(key_white(L('vine')), 0), 'vine_raw', 2000)
    sizes['panel'] = save(trim(key_white(L('panel')), 0), 'panel', 1200)
    sky = L('sky').convert('RGB'); sky.save(OUT + 'sky.jpg', quality=86); sizes['sky'] = sky.size
    json.dump(sizes, open(OUT + 'sizes.json', 'w'), indent=0)
    print(len(sizes))

if __name__ == '__main__':
    main()
