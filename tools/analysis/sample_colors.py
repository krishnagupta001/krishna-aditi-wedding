"""Sample ink and fill colours from the reference cards."""
import numpy as np
from PIL import Image

S = "reference/extracted/"
cache = {}


def img(name):
    if name not in cache:
        cache[name] = np.asarray(Image.open(S + name).convert("RGB")).astype(int)
    return cache[name]


def ink(name, box, pct=8):
    x0, y0, x1, y1 = box
    a = img(name)[y0:y1, x0:x1].reshape(-1, 3)
    lum = a @ np.array([0.299, 0.587, 0.114])
    sel = a[lum <= np.percentile(lum, pct)]
    return "#%02x%02x%02x" % tuple(np.median(sel, axis=0).astype(int))


def fill(name, box):
    x0, y0, x1, y1 = box
    a = img(name)[y0:y1, x0:x1].reshape(-1, 3)
    return "#%02x%02x%02x" % tuple(np.median(a, axis=0).astype(int))


print("names olive (VIVEK)      ", ink("c02_scroll_open.jpeg", (416, 1015, 746, 1137), 5))
print("TANYA KAPOOR olive       ", ink("c04_families.jpeg", (172, 870, 546, 964), 5))
print("gold label WEDDING INV.  ", ink("c02_scroll_open.jpeg", (324, 927, 833, 986), 5))
print("gold AND                 ", ink("c02_scroll_open.jpeg", (525, 1158, 631, 1210), 5))
print("gold FOR VIVEK & TANYA   ", ink("c07_wishes.jpeg", (349, 505, 811, 552), 5))
print("gold 20TH (mehndi)       ", ink("c05_mehndi.jpeg", (209, 546, 488, 642), 5))
print("gold Ring Exchange       ", ink("c05_sangeet.jpeg", (451, 838, 700, 890), 5))
print("body text (Rambagh..)    ", ink("c02_scroll_open.jpeg", (375, 1480, 790, 1594), 5))
print("italic body (families)   ", ink("c04_families.jpeg", (167, 694, 998, 816), 5))
print("hint italic gold         ", ink("c02_scroll_closed.jpeg", (413, 1080, 754, 1144), 5))
print("tap dot gold             ", fill("c02_scroll_closed.jpeg", (572, 1038, 592, 1058)))
print("shloka brown             ", ink("c01_ganesh.jpeg", (300, 300, 880, 460), 4))
print("om line brown            ", ink("c01_ganesh.jpeg", (360, 180, 780, 250), 4))
print("monogram olive           ", ink("c02_scroll_closed.jpeg", (450, 620, 640, 800), 5))
print("scroll paper fill        ", fill("c02_scroll_closed.jpeg", (240, 830, 420, 880)))
print("scroll paper fill (open) ", fill("c02_scroll_open.jpeg", (240, 1200, 380, 1300)))
print("paper edge line          ", [tuple(img("c02_scroll_open.jpeg")[1100, x]) for x in range(205, 216)])
print("date pill fill           ", fill("c02_scroll_open.jpeg", (450, 1395, 700, 1402)))
print("date pill border         ", [tuple(img("c02_scroll_open.jpeg")[y, 560]) for y in range(1330, 1342)])
print("send btn fill            ", fill("c07_wishes.jpeg", (380, 1100, 420, 1115)))
print("send btn border          ", [tuple(img("c07_wishes.jpeg")[y, 560]) for y in range(1014, 1026)])
print("input fill               ", fill("c07_wishes.jpeg", (600, 700, 1000, 750)))
print("input border             ", [tuple(img("c07_wishes.jpeg")[y, 560]) for y in range(663, 673)])
print("placeholder              ", ink("c07_wishes.jpeg", (128, 700, 280, 740), 10))
print("wish card fill           ", fill("c07_wishes.jpeg", (500, 1300, 900, 1320)))
print("wish card left bar       ", [tuple(img("c07_wishes.jpeg")[1250, x]) for x in range(92, 102)])
print("wish text                ", ink("c07_wishes.jpeg", (118, 1180, 1000, 1260), 5))
print("wish author gold         ", ink("c07_wishes.jpeg", (125, 1275, 270, 1300), 5))
print("dropzone fill            ", fill("c08_photos.jpeg", (150, 880, 300, 900)))
print("dropzone dash            ", ink("c08_photos.jpeg", (300, 840, 800, 850), 3))
print("camera icon              ", ink("c08_photos.jpeg", (534, 905, 618, 950), 5))
print("maps btn fill            ", fill("c10_venue.jpeg", (420, 1190, 460, 1205)))
print("pin icon                 ", ink("c10_venue.jpeg", (310, 1145, 360, 1190), 5))
print("page bg (corner)         ", fill("c03_blessings.jpeg", (0, 0, 6, 6)))
print("rod profile x=560        ")
for y in range(508, 596, 3):
    print("   ", y, "#%02x%02x%02x" % tuple(img("c02_scroll_closed.jpeg")[y, 560]))
print("cap profile x=172        ")
for y in range(508, 596, 3):
    print("   ", y, "#%02x%02x%02x" % tuple(img("c02_scroll_closed.jpeg")[y, 172]))
print("cap horizontal y=550     ")
for x in range(146, 206, 3):
    print("   ", x, "#%02x%02x%02x" % tuple(img("c02_scroll_closed.jpeg")[550, x]))
print("below rod shadow x=560   ")
for y in range(586, 610, 2):
    print("   ", y, "#%02x%02x%02x" % tuple(img("c02_scroll_closed.jpeg")[y, 560]))
