"""Cuts the title art, logo and app icons out of art/concept.webp. Needs Pillow."""
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter, ImageEnhance, ImageOps
R = Path(__file__).resolve().parent.parent
im = Image.open(R / 'art/concept.webp').convert('RGB')
W, H = im.size
# logo: a hand-placed outline with a soft edge
box = (22, 14, 728, 332)
pts = [(30,205),(40,130),(75,85),(120,62),(215,92),(290,100),(300,45),(345,30),(376,20),(410,40),(445,40),(462,95),(520,120),(560,80),(590,78),(618,122),(650,120),(705,150),(700,190),(716,235),(700,262),(640,290),(560,292),(470,300),(378,328),(300,306),(200,300),(110,268),(60,250)]
m = Image.new('L', im.size, 0); ImageDraw.Draw(m).polygon(pts, fill=255)
m = m.filter(ImageFilter.GaussianBlur(5))
logo = im.copy(); logo.putalpha(m); logo.crop(box).save(R / 'icons/logo.webp', quality=88, method=6)
# title art: the middle of the picture, with the baked-in logo end hidden under mirrored sky
x0, x1 = 476, 1140
bg = im.crop((x0, 0, x1, H)); e = 726 - x0
patch = ImageOps.mirror(im.crop((726, 0, 726 + e, 345)))
mk = Image.new('L', patch.size, 255); ImageDraw.Draw(mk).rectangle((0, 300, e, 345), fill=0)
bg.paste(patch.filter(ImageFilter.GaussianBlur(3)), (0, 0), mk.filter(ImageFilter.GaussianBlur(14)))
bg.save(R / 'icons/title.webp', quality=84, method=6)
# icon: the heroine's face and hat
ic = im.crop((478, 338, 818, 678))
for s in (512, 192, 180): ic.resize((s, s), Image.LANCZOS).save(R / f'icons/icon-{s}.png', optimize=True)
print('ok', W, H)
