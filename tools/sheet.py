# Joins screenshots into one picture: python tools/sheet.py folder name1 name2 ...
import sys
from PIL import Image
d, fs = sys.argv[1], sys.argv[2:]
W, H = 960, 540
s = Image.new('RGB', (W * 2, H * ((len(fs) + 1) // 2)))
for i, f in enumerate(fs):
    s.paste(Image.open(f'{d}/{f}.png').convert('RGB').resize((W, H)), ((i % 2) * W, (i // 2) * H))
s.save(f'{d}/sheet.jpg', quality=88)
