# v8: chậu rực rỡ, mỗi chậu một tạo hình riêng + bộ hoa + nguyên liệu nâng cấp chậu
import sys, os
sys.path.insert(0, os.path.dirname(__file__))
from cut import key_white, grid_split
from PIL import Image
import numpy as np
from scipy import ndimage as ndi
RAW = sys.argv[1]; OUT = sys.argv[2]
def clean(im):
    a = np.asarray(im).copy(); al = a[..., 3] > 10
    lab, n = ndi.label(ndi.binary_dilation(al, iterations=2))
    if n > 1:
        sz = ndi.sum(al, lab, range(1, n + 1)); big = sz.max(); W = al.shape[1]
        for i in range(n):
            xs = np.where(lab == i + 1)[1]
            if sz[i] < big * 0.12 and (xs.min() <= 2 or xs.max() >= W - 3): a[lab == i + 1] = 0
    out = Image.fromarray(a); return out.crop(out.getbbox())
def save(im, name, ms=280):
    im = clean(im)
    if max(im.size) > ms:
        s = ms / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=88, method=6)
def sheet(n, cols, names, ms=280):
    ims = grid_split(key_white(Image.open(os.path.join(RAW, n + '.png'))), cols, 1)
    print(n, len(ims))
    for nm, im in zip(names, ims): save(im, nm, ms)
G = ['ty', 'suu', 'dan', 'mao', 'thin', 'ti', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi']
Z = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
sheet('pots_a', 5, [f'pot_t{i}' for i in range(5)])
sheet('pots_b', 4, [f'pot_t{i}' for i in range(5, 9)])
sheet('flower', 5, ['pot_hoa_haiduong', 'pot_hoa_sen', 'pot_hoa_maudon', 'pot_hoa_anhdao', 'pot_hoa_huongduong'])
sheet('zod_a', 6, ['pot_zd_' + z for z in Z[:6]])
sheet('zod_b', 6, ['pot_zd_' + z for z in Z[6:]])
sheet('giap_a', 6, ['pot_cg_' + g for g in G[:6]])
sheet('giap_b', 6, ['pot_cg_' + g for g in G[6:]])
sheet('forge', 9, ['mat_ing_cu', 'mat_ing_ag', 'mat_ing_au', 'mat_ing_pt', 'mat_gem_pu', 'mat_gem_or', 'mat_gem_gr', 'mat_gem_rb', 'mat_luck'], 160)
