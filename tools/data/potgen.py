# Danh mục 250 chậu sự kiện = 50 dòng × 5 bậc (I–V).
# Sinh: src/potdata.ts (dữ liệu cho game) và tools/data/pots.csv (bảng để điền chỉ số).
# Chỉ số (giảm thời gian / thêm vàng / thêm kinh nghiệm, đơn vị %) lấy từ tools/data/pot_stats.csv nếu có
# (bảng người thiết kế điền), nếu không thì dùng giá trị mặc định tính theo bậc + "thiên hướng" của dòng.
import csv, json, os
HERE = os.path.dirname(__file__); ROOT = os.path.join(HERE, '..', '..')
# (mã, tên, bộ, bậc gốc, thiên hướng, sự kiện, mô tả hình)
# thiên hướng: speed = nghiêng giảm thời gian, gold = nghiêng vàng, xp = nghiêng kinh nghiệm, even = cân bằng
ZD = [('capricorn', 'Ma Kết'), ('aquarius', 'Bảo Bình'), ('pisces', 'Song Ngư'), ('aries', 'Bạch Dương'), ('taurus', 'Kim Ngưu'), ('gemini', 'Song Tử'),
      ('cancer', 'Cự Giải'), ('leo', 'Sư Tử'), ('virgo', 'Xử Nữ'), ('libra', 'Thiên Bình'), ('scorpio', 'Bọ Cạp'), ('sagittarius', 'Nhân Mã')]
ZD_FLAVOR = ['gold', 'xp', 'xp', 'speed', 'gold', 'xp', 'even', 'gold', 'even', 'even', 'speed', 'speed']
CG = [('ty', 'Tý'), ('suu', 'Sửu'), ('dan', 'Dần'), ('mao', 'Mão'), ('thin', 'Thìn'), ('ti', 'Tỵ'), ('ngo', 'Ngọ'), ('mui', 'Mùi'), ('than', 'Thân'), ('dau', 'Dậu'), ('tuat', 'Tuất'), ('hoi', 'Hợi')]
CG_FLAVOR = ['gold', 'xp', 'speed', 'even', 'gold', 'xp', 'speed', 'even', 'xp', 'speed', 'even', 'gold']
F = []
F.append(('noel', 'Chậu Giáng Sinh', 'noel', 2, 'gold', 'Lễ hội Giáng Sinh|12-01|01-10', 'red Christmas bowl with snowy rim, holly and fairy lights'))
F.append(('bangtuyet', 'Chậu Băng Tuyết', 'mua', 2, 'speed', 'Mùa đông băng giá|01-11|01-31', 'icy blue snowflake crystal bowl with frost swirls'))
F.append(('maidao', 'Chậu Mai Đào Tết', 'tet', 3, 'gold', 'Tết Nguyên Đán|01-20|02-20', 'red lacquer bowl with yellow apricot and pink peach blossoms'))
F.append(('lixi', 'Chậu Lì Xì Đỏ', 'tet', 2, 'gold', 'Tết Nguyên Đán|01-20|02-20', 'red envelope shaped bowl with gold coins and lucky knots'))
F.append(('traitim', 'Chậu Trái Tim', 'ngot', 2, 'xp', 'Lễ Tình Nhân|02-07|02-21', 'pink heart shaped bowl with roses and ribbon'))
F.append(('haiduong', 'Chậu Hải Đường', 'hoa', 3, 'xp', 'Hội hoa xuân|03-01|04-15', 'purple begonia bud bowl dotted with glowing pearls'))
F.append(('anhdao', 'Chậu Anh Đào', 'hoa', 2, 'speed', 'Hội hoa xuân|03-01|04-15', 'pale pink cherry blossom petal bowl'))
F.append(('maudon', 'Chậu Mẫu Đơn', 'hoa', 3, 'gold', 'Hội hoa xuân|03-01|04-15', 'ruffled red-gold peony bowl'))
F.append(('sen', 'Chậu Sen Hồng', 'hoa', 2, 'xp', 'Mùa sen|05-01|05-24', 'pink lotus bowl on a lily pad'))
F.append(('keongot', 'Chậu Kẹo Ngọt', 'ngot', 2, 'speed', 'Tết Thiếu nhi|05-25|06-10', 'candy swirl lollipop bowl with gumdrops'))
F.append(('huongduong', 'Chậu Hướng Dương', 'mua', 2, 'speed', 'Nắng hè rực rỡ|06-11|06-30', 'sunflower bloom bowl with orange petals'))
F.append(('ngoctrai', 'Chậu Ngọc Trai Vàng', 'bien', 3, 'gold', 'Lễ hội biển xanh|07-01|07-20', 'golden nautilus pearl shell bowl with rainbow nacre'))
F.append(('sanho', 'Chậu San Hô', 'bien', 2, 'speed', 'Lễ hội biển xanh|07-01|07-20', 'coral reef bowl with starfish and bubbles'))
F.append(('tiencac', 'Chậu Nàng Tiên Cá', 'bien', 3, 'xp', 'Lễ hội biển xanh|07-01|07-20', 'mermaid tail scale bowl with seashell crown'))
F.append(('saobang', 'Chậu Sao Băng', 'huyenthoai', 3, 'speed', 'Đêm mưa sao băng|08-08|08-22', 'deep blue galaxy crystal bowl with a shooting star tail'))
F.append(('thongoc', 'Chậu Thỏ Ngọc', 'trungthu', 2, 'xp', 'Tết Trung Thu|09-01|09-24', 'white jade moon rabbit bowl holding a mooncake'))
F.append(('densao', 'Chậu Đèn Ông Sao', 'trungthu', 2, 'gold', 'Tết Trung Thu|09-01|09-24', 'red star lantern shaped bowl with golden tassels'))
F.append(('laphong', 'Chậu Lá Phong', 'mua', 2, 'gold', 'Mùa thu lá đỏ|09-25|10-14', 'autumn maple leaf bowl in red orange and gold'))
F.append(('hallo', 'Chậu Bí Ngô', 'hallo', 2, 'xp', 'Đêm hội Halloween|10-15|11-15', 'carved jack-o-lantern pumpkin bowl'))
F.append(('banhkem', 'Chậu Bánh Kem', 'ngot', 2, 'xp', 'Sinh nhật Vườn Mây|11-16|11-30', 'layered strawberry birthday cake bowl with candles'))
for (i, (k, n)) in enumerate(ZD): F.append((f'zd_{k}', f'Chậu {n}', 'zd', 2, ZD_FLAVOR[i], 'zd', f'{k} zodiac themed bowl'))
for (i, (k, n)) in enumerate(CG): F.append((f'cg_{k}', f'Chậu {n}', 'cg', 2, CG_FLAVOR[i], 'cg', f'{k} vietnamese zodiac animal themed bowl'))
ROT = [('kylan', 'Chậu Kỳ Lân', 'xp', 'rainbow-maned unicorn bowl with a golden horn'),
       ('phuonghoang', 'Chậu Phượng Hoàng', 'speed', 'flaming phoenix bowl with fiery feather wings'),
       ('cachep', 'Chậu Cá Chép Hóa Rồng', 'gold', 'red-gold koi leaping into a dragon around the bowl'),
       ('cauvong', 'Chậu Cầu Vồng Mây', 'speed', 'rainbow arch bowl resting on fluffy clouds'),
       ('vutru', 'Chậu Hành Tinh', 'xp', 'ringed planet bowl with orbiting moons'),
       ('hoangcung', 'Chậu Hoàng Cung', 'gold', 'royal crown bowl with velvet and jewels')]

# ---- bản 0.8: thêm 50 dòng theo lịch sự kiện cả năm (→ 100 dòng × 5 bậc = 500 chậu) ----
F += [
 ('phaohoa', 'Chậu Pháo Hoa Năm Mới', 'lehoi', 2, 'speed', 'Đón Năm Mới|12-29|01-05', 'night-blue bowl bursting with colorful fireworks and confetti'),
 ('banhchung', 'Chậu Bánh Chưng', 'tet', 2, 'gold', 'Tết Nguyên Đán|01-20|02-20', 'square green banh chung rice-cake bowl wrapped in dong leaves tied with bamboo strings'),
 ('caudoi', 'Chậu Câu Đối Đỏ', 'tet', 3, 'xp', 'Tết Nguyên Đán|01-20|02-20', 'red scroll calligraphy bowl with gold paper and plum blossoms'),
 ('hoadang', 'Chậu Hoa Đăng', 'lehoi', 2, 'xp', 'Rằm tháng Giêng|02-21|03-02', 'floating lotus lantern bowl glowing on water'),
 ('socola', 'Chậu Sô-cô-la', 'ngot', 2, 'gold', 'Lễ Tình Nhân|02-07|02-21', 'glossy chocolate bowl with heart truffles and pink drizzle'),
 ('hongnhung', 'Chậu Hồng Nhung', 'hoa', 3, 'gold', 'Quốc tế Phụ nữ|03-03|03-10', 'velvet red rose bouquet bowl with pearl ribbon'),
 ('chuahuong', 'Chậu Hoa Mơ Chùa Hương', 'hoa', 2, 'xp', 'Lễ hội mùa xuân|02-20|03-15', 'white apricot blossom bowl with misty pagoda motif'),
 ('maymanxanh', 'Chậu Cỏ May Mắn', 'lehoi', 2, 'gold', 'Ngày Thánh Patrick|03-14|03-20', 'emerald four-leaf clover bowl with gold coins and tiny rainbow'),
 ('chuhe', 'Chậu Chú Hề Vui Nhộn', 'lehoi', 2, 'speed', 'Cá tháng Tư|03-30|04-03', 'jester clown bowl with polka dots, ruffle collar and bells'),
 ('trungpsinh', 'Chậu Trứng Phục Sinh', 'lehoi', 2, 'xp', 'Lễ Phục Sinh|04-04|04-14', 'painted pastel easter egg bowl with bunny ears'),
 ('trongdong', 'Chậu Trống Đồng', 'vanhoa', 3, 'xp', 'Giỗ Tổ Hùng Vương|04-15|04-21', 'bronze dong son drum bowl with bird and sun engravings'),
 ('traidat', 'Chậu Trái Đất Xanh', 'thiennhien', 2, 'even', 'Ngày Trái Đất|04-22|04-28', 'blue-green earth globe bowl wrapped in leaves'),
 ('bocau', 'Chậu Bồ Câu Hòa Bình', 'lehoi', 2, 'even', 'Mùa hòa bình|04-29|05-03', 'white dove wings bowl with olive branch'),
 ('camchuong', 'Chậu Cẩm Chướng Mẹ', 'hoa', 2, 'xp', 'Ngày của Mẹ|05-08|05-14', 'pink carnation bowl with heart locket'),
 ('banhtro', 'Chậu Bánh Tro Đoan Ngọ', 'vanhoa', 2, 'speed', 'Tết Đoan Ngọ|06-01|06-07', 'leaf-wrapped rice dumpling bowl with five-color threads'),
 ('chame', 'Chậu Của Cha', 'lehoi', 2, 'gold', 'Ngày của Cha|06-14|06-21', 'navy bowl with a bow tie, mustache and gold watch'),
 ('bongda', 'Chậu Bóng Đá', 'thethao', 2, 'speed', 'Mùa bóng đá|06-11|07-10', 'soccer ball bowl with goal net and golden trophy'),
 ('hachi', 'Chậu Mặt Trời Hạ Chí', 'mua', 3, 'speed', 'Hạ chí|06-19|06-25', 'blazing sun disc bowl with golden rays'),
 ('phaohoadn', 'Chậu Pháo Hoa Sông Hàn', 'lehoi', 3, 'gold', 'Lễ hội pháo hoa|06-26|07-08', 'river bridge bowl with dragon bridge and fireworks'),
 ('domdom', 'Chậu Đom Đóm', 'thiennhien', 2, 'xp', 'Đêm hè đom đóm|07-07|07-14', 'dark green bowl glowing with fireflies and grass'),
 ('maymua', 'Chậu Mây Mưa', 'thiennhien', 2, 'speed', 'Mùa mưa|07-21|07-31', 'rain cloud bowl with raindrops, umbrella and puddle'),
 ('ochuoc', 'Chậu Cầu Ô Thước', 'lehoi', 3, 'xp', 'Thất Tịch|08-01|08-07', 'magpie bridge bowl with two magpies and milky way stars'),
 ('vulan', 'Chậu Hoa Hồng Vu Lan', 'hoa', 2, 'xp', 'Lễ Vu Lan|08-23|08-31', 'soft pink and red roses bowl with candle light'),
 ('khaigiang', 'Chậu Bút Chì Khai Giảng', 'hoctap', 2, 'xp', 'Mùa khai giảng|09-02|09-10', 'pencil cup bowl with crayons, ruler and books'),
 ('aodai', 'Chậu Áo Dài', 'vanhoa', 3, 'gold', 'Phụ nữ Việt Nam|10-15|10-21', 'silk ao dai fabric bowl with lotus embroidery and conical hat'),
 ('namrung', 'Chậu Nấm Rừng', 'thiennhien', 2, 'speed', 'Mùa nấm|10-01|10-14', 'red spotted mushroom cap bowl with moss and snails'),
 ('trian', 'Chậu Tri Ân', 'hoctap', 3, 'xp', 'Ngày Nhà giáo|11-15|11-21', 'open book bowl with quill pen and bouquet'),
 ('muagat', 'Chậu Mùa Gặt', 'mua', 2, 'gold', 'Lễ Tạ Ơn|11-22|11-30', 'harvest cornucopia basket bowl overflowing with produce'),
 ('hoadalat', 'Chậu Hoa Đà Lạt', 'hoa', 3, 'even', 'Festival hoa Đà Lạt|12-10|12-25', 'flower cart bowl with mimosa, hydrangea and pine'),
 ('dongchi', 'Chậu Đông Chí', 'mua', 2, 'xp', 'Đông chí|12-20|12-24', 'warm soup bowl with colorful sweet rice balls and steam'),
]
ROT += [
 ('rongbang', 'Chậu Rồng Băng', 'speed', 'ice dragon coiling around a frosty crystal bowl'),
 ('thienthan', 'Chậu Thiên Thần', 'xp', 'white bowl with angel wings and a golden halo'),
 ('tiennu', 'Chậu Tiên Nữ Bướm', 'xp', 'butterfly fairy wings bowl with flower petals'),
 ('lauphale', 'Chậu Lâu Đài Pha Lê', 'gold', 'crystal castle bowl with spires'),
 ('dongho', 'Chậu Đồng Hồ Thời Gian', 'speed', 'golden clockwork bowl with gears and clock face'),
 ('longchau', 'Chậu Ngọc Long Châu', 'gold', 'dragon pearl orb bowl held by dragon claws'),
 ('bachho', 'Chậu Bạch Hổ', 'speed', 'white tiger bowl with silver stripes'),
 ('huyenvu', 'Chậu Huyền Vũ', 'even', 'black tortoise shell bowl with serpent'),
 ('thanhlong', 'Chậu Thanh Long', 'xp', 'azure dragon wrapping a blue jade bowl'),
 ('chutuoc', 'Chậu Chu Tước', 'gold', 'vermilion bird spreading flame wings around a red bowl'),
 ('giacmo', 'Chậu Giấc Mơ', 'xp', 'dreamy pastel moon and sleeping stars bowl'),
 ('bongbong', 'Chậu Bong Bóng', 'speed', 'iridescent soap bubble bowl'),
 ('xuongrong', 'Chậu Xương Rồng Sa Mạc', 'even', 'desert terracotta bowl with flowering cacti'),
 ('gaubong', 'Chậu Gấu Bông', 'xp', 'plush teddy bear bowl with stitched heart'),
 ('robot', 'Chậu Robot', 'speed', 'cute robot bowl with antenna and glowing eyes'),
 ('khinhkhicau', 'Chậu Khinh Khí Cầu', 'speed', 'hot air balloon basket bowl with colorful balloon'),
 ('hopnhac', 'Chậu Hộp Nhạc', 'xp', 'music box bowl with tiny dancer and notes'),
 ('coixay', 'Chậu Cối Xay Gió', 'gold', 'windmill bowl with spinning sails and tulips'),
 ('mattrang', 'Chậu Mặt Trăng', 'xp', 'crescent moon cradle bowl with stars'),
 ('nguyetque', 'Chậu Vòng Nguyệt Quế', 'gold', 'golden laurel wreath bowl with victory ribbon'),
]

for (k, n, fl, d) in ROT: F.append((k, n, 'huyenthoai', 3, fl, 'rot', d))
assert len(F) == 100, len(F)
assert len({f[0] for f in F}) == 100
SETS = {'noel': 'Giáng Sinh', 'tet': 'Tết', 'hoa': 'Hội hoa', 'ngot': 'Ngọt ngào', 'mua': 'Bốn mùa', 'bien': 'Biển xanh', 'trungthu': 'Trung Thu',
        'hallo': 'Halloween', 'huyenthoai': 'Huyền thoại', 'zd': '12 cung hoàng đạo', 'cg': '12 con giáp',
        'lehoi': 'Lễ hội', 'vanhoa': 'Văn hóa Việt', 'thiennhien': 'Thiên nhiên', 'thethao': 'Thể thao', 'hoctap': 'Học đường'}
ROMAN = ['', 'I', 'II', 'III', 'IV', 'V']
MUL = {'speed': (1.3, 0.85, 0.85), 'gold': (0.8, 1.35, 0.9), 'xp': (0.8, 0.9, 1.35), 'even': (1, 1, 1)}
def default(grade, fl):
    ms, mg, mx = MUL[fl]
    return round(min(50, 5.5 * grade * ms)), round(10 * grade * mg), round(10 * grade * mx)
over = {}
sp = os.path.join(HERE, 'pot_stats.csv')
if os.path.exists(sp):
    for r in csv.DictReader(open(sp, encoding='utf-8-sig')):
        try: over[r['Mã']] = (float(r['Giảm thời gian (%)']), float(r['Thêm vàng (%)']), float(r['Thêm kinh nghiệm (%)']))
        except (KeyError, ValueError): pass
rows = []; stats = {}
for (fid, name, st, g, fl, ev, desc) in F:
    for lv in range(1, 6):
        key = f'{fid}@{lv}'
        s = over.get(key, default(g + lv - 1, fl))
        stats[key] = [s[0] / 100, s[1] / 100, s[2] / 100]
        evname = {'zd': 'Mùa cung hoàng đạo (đúng tháng của cung)', 'cg': 'Tháng con giáp (đúng tháng của con giáp)', 'rot': 'Tuần lễ huyền thoại (xoay vòng hằng tuần)'}.get(ev, ev.split('|')[0] + (f" ({ev.split('|')[1]} → {ev.split('|')[2]})" if '|' in ev else ''))
        rows.append({'STT': len(rows) + 1, 'Mã': key, 'Tên chậu': f'{name} {ROMAN[lv]}', 'Dòng': name, 'Bậc': ROMAN[lv], 'Bộ': SETS[st],
                     'Sự kiện nhận/nâng bậc': evname, 'Thiên hướng': {'speed': 'Nhanh', 'gold': 'Vàng', 'xp': 'Kinh nghiệm', 'even': 'Cân bằng'}[fl],
                     'Giảm thời gian (%)': s[0], 'Thêm vàng (%)': s[1], 'Thêm kinh nghiệm (%)': s[2]})
with open(os.path.join(HERE, 'pots.csv'), 'w', encoding='utf-8-sig', newline='') as f:
    w = csv.DictWriter(f, fieldnames=list(rows[0].keys())); w.writeheader(); w.writerows(rows)
fams = [{'id': a, 'name': b, 'set': c, 'grade': d, 'flavor': e, 'ev': f, 'desc': g} for (a, b, c, d, e, f, g) in F]
out = '// TỰ SINH bởi tools/data/potgen.py — sửa chỉ số ở tools/data/pot_stats.csv rồi chạy lại\n'
out += 'export interface FamData { id: string; name: string; set: string; grade: number; flavor: string; ev: string; desc: string; }\n'
out += 'export const POT_SET_NAMES: Record<string, string> = ' + json.dumps(SETS, ensure_ascii=False) + ';\n'
out += 'export const FAMILY_DATA: FamData[] = ' + json.dumps(fams, ensure_ascii=False) + ';\n'
out += '// [giảm thời gian, thêm vàng, thêm kinh nghiệm] (tỉ lệ 0–1) cho từng chậu "dòng@bậc"\n'
out += 'export const POT_STATS: Record<string, [number, number, number]> = ' + json.dumps(stats) + ';\n'
open(os.path.join(ROOT, 'src/potdata.ts'), 'w', encoding='utf-8').write(out)
print(len(rows), 'chậu,', len(F), 'dòng')
