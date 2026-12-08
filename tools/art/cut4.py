# v7: chậu dáng bát rộng & thấp (theo ảnh tham khảo của người dùng)
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from cut import key_white, grid_split
from PIL import Image
RAW = sys.argv[1]; OUT = sys.argv[2]
def save(im, name, ms=280):
    if max(im.size) > ms:
        s = ms / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=88, method=6)
def sheet(n, cols, names):
    ims = grid_split(key_white(Image.open(os.path.join(RAW, n + '.png'))), cols, 1)
    print(n, len(ims))
    for nm, im in zip(names, ims): save(im, nm)
G = ['ty', 'suu', 'dan', 'mao', 'thin', 'ti', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi']
Z = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
sheet('pots_a', 5, [f'pot_t{i}' for i in range(5)])
sheet('pots_b', 4, [f'pot_t{i}' for i in range(5, 9)])
sheet('noel', 5, [f'pot_noel{i}' for i in range(1, 6)])
sheet('hallo', 5, [f'pot_hallo{i}' for i in range(1, 6)])
sheet('giap_a', 6, ['pot_cg_' + g for g in G[:6]])
sheet('giap_b', 6, ['pot_cg_' + g for g in G[6:]])
sheet('zod_a', 6, ['pot_zd_' + z for z in Z[:6]])
sheet('zod_b', 6, ['pot_zd_' + z for z in Z[6:]])
