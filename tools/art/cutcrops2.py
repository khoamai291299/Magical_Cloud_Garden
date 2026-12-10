# Tách bảng cây chín đợt 2 (5x2): python3 cutcrops2.py RAW OUT crop_batches2.txt — sheet tên d{i}.png
import sys, os, re
sys.path.insert(0, os.path.dirname(__file__))
exec(open(os.path.join(os.path.dirname(__file__), 'cut5.py')).read().split("G = ['ty'")[0])
for line in open(sys.argv[3]):
    m = re.match(r'^(\d+) (.*)$', line.strip())
    if not m: continue
    i, ids = int(m.group(1)), [x.strip() for x in m.group(2).split('|')]
    if all(os.path.exists(os.path.join(OUT, f'ripe_{n}.webp')) for n in ids): continue
    ims = grid_split(key_white(Image.open(os.path.join(RAW, f'd{i}.png'))), 5, 2)
    print(i, len(ims), len(ids), flush=True)
    for nm, im in zip(ids, ims): save(im, f'ripe_{nm}', 420)
