# Tách bảng hình cây chín (5x2 hoặc 6x2) thành ripe_{id}.webp theo danh sách thứ tự trong crop_batches.txt
import sys, os, re
sys.path.insert(0, os.path.dirname(__file__))
exec(open(os.path.join(os.path.dirname(__file__), 'cut5.py')).read().split("G = ['ty'")[0])
batches = {}
for line in open(sys.argv[3]):
    m = re.match(r'^(\d+) (.*)$', line.strip())
    if m: batches[int(m.group(1))] = [x.strip() for x in m.group(2).split('|')]
batches[18] = batches[18] + batches.pop(19, [])   # bảng cuối 6x2 gộp cây lẻ
for i, ids in sorted(batches.items()):
    cols = 6 if len(ids) > 10 else 5
    if all(os.path.exists(os.path.join(OUT, f'ripe_{n}.webp')) for n in ids): continue   # đã tách
    ims = grid_split(key_white(Image.open(os.path.join(RAW, f'c{i}.png'))), cols, 2)
    print(i, len(ims), len(ids))
    for nm, im in zip(ids, ims): save(im, f'ripe_{nm}', 420)
