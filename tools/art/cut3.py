# v6: chậu 9 cấp, chậu sự kiện, côn trùng, vật phẩm, tầng mặt đất, trang trí dưới tầng mây
import sys, os, json
sys.path.insert(0, os.path.dirname(__file__))
from cut import key_white, trim, grid_split, grid_split_even
from PIL import Image
RAW = sys.argv[1]; OUT = sys.argv[2]
def L(n): return key_white(Image.open(os.path.join(RAW, n + '.png')))
def save(im, name, ms):
    if max(im.size) > ms:
        s = ms / max(im.size); im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    im.save(os.path.join(OUT, name + '.webp'), quality=88, method=6); return im.size
sizes = {}
def sheet(n, cols, rows, names, ms, even=False):
    ims = (grid_split_even if even else grid_split)(L(n), cols, rows)
    for nm, im in zip(names, ims):
        if nm: sizes[nm] = save(im, nm, ms)
sheet('pots_a', 5, 1, ['pot_t0', 'pot_t1', 'pot_t2', 'pot_t3', 'pot_t4'], 260)
sheet('pots_b', 4, 1, ['pot_t5', 'pot_t6', 'pot_t7', 'pot_t8'], 260)
sheet('noel', 5, 1, [f'pot_noel{i}' for i in range(1, 6)], 260)
sheet('hallo', 5, 1, [f'pot_hallo{i}' for i in range(1, 6)], 260)
G = ['ty', 'suu', 'dan', 'mao', 'thin', 'ti', 'ngo', 'mui', 'than', 'dau', 'tuat', 'hoi']
sheet('giap_a', 6, 1, ['pot_cg_' + g for g in G[:6]], 260)
sheet('giap_b', 6, 1, ['pot_cg_' + g for g in G[6:]], 260)
Z = ['aries', 'taurus', 'gemini', 'cancer', 'leo', 'virgo', 'libra', 'scorpio', 'sagittarius', 'capricorn', 'aquarius', 'pisces']
sheet('zod_a', 6, 1, ['pot_zd_' + z for z in Z[:6]], 260)
sheet('zod_b', 6, 1, ['pot_zd_' + z for z in Z[6:]], 260)
sheet('bugs', 5, 2, ['bug_ladybug', 'bug_caterpillar', 'bug_grasshopper', 'bug_bee', 'bug_butterfly', 'bug_beetle', 'bug_snail', 'bug_firefly', 'bug_dragonfly', 'bug_moth'], 160)
sheet('items', 6, 1, ['ic_net', 'ic_jar', 'mat_feather', 'mat_dew', 'mat_shard', 'mat_star'], 160)
sheet('gbuild', 4, 1, ['g_shop', 'g_barn', 'g_deco', 'g_post'], 520)
sheet('decor2', 4, 2, ['dc_pinwheel', 'dc_rainbow', 'dc_clover4', 'dc_clover3', 'dc_kite', 'dc_lanterns', 'dc_chime', 'dc_bunting'], 260)
g = trim(L('ground'), 0); sizes['ground'] = save(g, 'ground', 2048)
json.dump(sizes, open(os.path.join(OUT, 'sizes.json'), 'w'), indent=0)
print(len(sizes))
