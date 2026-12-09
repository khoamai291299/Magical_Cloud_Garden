# Cắt sheet 5 bậc của một dòng chậu sự kiện: python3 cutfam.py RAW OUT fam [fam...]
import sys, os
exec(open(os.path.join(os.path.dirname(__file__), 'cut5.py')).read().split("G = ['ty'")[0])
for fam in sys.argv[3:]:
    sheet(fam, 5, [f'pot_{fam}_{l}' for l in range(1, 6)])
