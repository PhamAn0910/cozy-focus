"""Retouches the studying girl and animates her writing hand.
  python3 site/girl.py    (needs numpy, scipy, Pillow)
Reads  src/assets/little-studying-girl.png   the untouched original
Writes src/assets/little-studying-girl.webp  soft eyebrows and a small smile
       src/assets/writing-hand.webp          looping overlay for BOX, a part of that picture
"""
import math
import sys
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageDraw, ImageFilter
from scipy import ndimage as nd

ASSETS = Path(__file__).resolve().parent.parent / 'src/assets'
INK = (22, 14, 14)
FPS = 16

original = Image.open(ASSETS / 'little-studying-girl.png').convert('RGBA')
alpha = original.getchannel('A')
picture = original.convert('RGB')


# --- Face -------------------------------------------------------------------

def erase(image, box):
    """Fills an ellipse with a smooth blend of the skin around it."""
    x0, y0, x1, y1 = box
    pad = 6
    area = (x0 - pad, y0 - pad, x1 + pad, y1 + pad)
    hole = Image.new('L', (area[2] - area[0], area[3] - area[1]))
    ImageDraw.Draw(hole).rounded_rectangle((pad, pad, pad + x1 - x0, pad + y1 - y0), 5, fill=255)
    inside = np.array(hole) > 0
    pixels = np.array(image.crop(area), dtype=float)
    pixels[inside] = np.median(pixels[~inside], axis=0)
    for _ in range(1500):
        smooth = nd.uniform_filter(pixels, (3, 3, 1), mode='nearest')
        pixels[inside] = smooth[inside]
    image.paste(Image.fromarray(pixels.round().astype('uint8')), area[:2])


def stroke(image, points, width, scale=8):
    """A round-ended ink line, drawn large and scaled down so its edge is soft."""
    size = (image.width * scale, image.height * scale)
    line = Image.new('L', size)
    draw = ImageDraw.Draw(line)
    for (x, y) in points:
        r = width * scale / 2
        draw.ellipse((x * scale - r, y * scale - r, x * scale + r, y * scale + r), fill=255)
    image.paste(INK, mask=line.resize(image.size, Image.LANCZOS).filter(ImageFilter.GaussianBlur(0.5)))


def curve(a, b, c, steps=80):
    """Quadratic Bezier from a to c, pulled towards b."""
    for t in np.linspace(0, 1, steps):
        yield tuple((1 - t) ** 2 * p + 2 * t * (1 - t) * q + t * t * r for p, q, r in zip(a, b, c))


erase(picture, (596, 194, 627, 207))  # flat eyebrow
erase(picture, (600, 258, 622, 269))  # frown
face = picture.crop((590, 185, 680, 275))
stroke(face, list(curve((10, 15), (19, 8), (31, 14))), 3.2)  # raised, gently arched eyebrow
stroke(face, list(curve((64, 29), (71, 26), (75, 35))), 2.8)  # the far one, shorter and steeper as the head is turned
stroke(face, list(curve((13.5, 75.5), (20, 81.5), (27.5, 75))), 3.6)  # smile
picture.paste(face, (590, 185))


# --- Hand -------------------------------------------------------------------
# Points below are in an 8x enlargement whose corner sits at (410, 420) in the picture.

ORIGIN = (410, 420)
SIZE = (240, 140)
BIG = 8
BOX = (*ORIGIN, ORIGIN[0] + SIZE[0], ORIGIN[1] + SIZE[1])
big_size = (SIZE[0] * BIG, SIZE[1] * BIG)

still = picture.crop(BOX)
large = still.resize(big_size, Image.BICUBIC)

# A loose outline of forearm, hand and pen. It is exact only where other ink touches the arm.
loose = [(0, 262), (140, 262), (290, 290), (420, 360), (500, 385), (640, 393), (720, 430), (772, 480),
         (840, 496), (940, 492), (1005, 546), (1055, 534), (1090, 528), (1100, 470), (1150, 440), (1135, 405), (1112, 385),
         (1085, 330), (1062, 280), (1010, 180), (975, 110), (980, 50), (1070, 25), (1130, 50), (1180, 150),
         (1206, 250), (1224, 300), (1250, 350), (1285, 400), (1350, 520), (1450, 590), (1500, 655), (1512, 690),
         (1545, 760), (1545, 830), (1530, 850), (1570, 1040), (1550, 1080), (1500, 1075), (1390, 960), (1330, 1050),
         (1230, 1085), (1120, 1060), (1080, 1030), (880, 1025), (610, 1025), (500, 1052), (430, 1062), (350, 1052),
         (240, 1060), (90, 1030), (0, 1010)]


def region(points):
    mask = Image.new('L', big_size)
    ImageDraw.Draw(mask).polygon(points, fill=255)
    return np.array(mask) > 0


# Peel away the light background between the loose outline and the ink.
allowed = region(loose)
light = np.array(large.convert('L')) > 112
outside = nd.binary_propagation(~allowed, mask=~allowed | light)
arm = nd.binary_opening(~outside, iterations=4)
arm[:, :8] = ~outside[:, :8]

# The white gap beside the pen is part of the other hand: tint it like the rest of that hand.
flat = lambda x, y: tuple(int(v) for v in np.median(np.array(large.crop((x - 30, y - 30, x + 30, y + 30))).reshape(-1, 3), axis=0))
SWEATER, DESK, FRONT, SKIN, PAGE = flat(700, 250), flat(960, 460), flat(200, 1088), flat(1480, 440), flat(1650, 850)
scene = np.array(large, dtype=float)
gap = region([(1040, 545), (1060, 480), (1110, 420), (1160, 410), (1175, 470), (1120, 480), (1110, 540)]) & ~arm
scene[gap] *= np.array(SKIN) / 255

# What the arm covers: sweater, desk, notebook and the other hand, painted in the same flat colors.
behind = Image.new('RGB', big_size, SWEATER)
draw = ImageDraw.Draw(behind)


def ink(points, width):
    draw.line(points, fill=INK, width=width, joint='curve')


hem = [(760, 492), (900, 420), (1100, 338), (1230, 283), (1420, 195)]
page_edge = [(1700, 580), (1500, 672), (1000, 850), (400, 1040)]
other_hand = [(1010, 640), (1022, 545), (1050, 480), (1100, 420), (1170, 372), (1260, 335), (1400, 290)]
draw.polygon([*hem, (1920, 195), (1920, 1120), (0, 1120), (0, 1000), (700, 520)], fill=DESK)
draw.polygon([*other_hand, (1560, 340), (1690, 580), *page_edge[1:3]], fill=SKIN)
draw.polygon([(0, 990), (330, 1025), (430, 1120), (0, 1120)], fill=FRONT)
draw.polygon([*page_edge, (330, 1025), (430, 1120), (1920, 1120), (1920, 700)], fill=PAGE)
ink(hem, 34)
ink(other_hand, 34)
ink(page_edge, 34)
ink([(335, 1025), (445, 1125)], 26)
ink([(465, 1030), (610, 1125)], 30)
behind = behind.filter(ImageFilter.GaussianBlur(5))

# Repaint only close to the arm. Further left the arm never moves and the original stays.
near = nd.gaussian_filter(nd.binary_dilation(arm, iterations=30).astype(float), 5)
near *= np.clip((np.arange(big_size[0]) - 170) / 90, 0, 1)
plate = scene * (1 - near[..., None]) + np.array(behind, dtype=float) * near[..., None]

sprite = np.dstack([scene * arm[..., None], arm * 255.0])
yy, xx = np.mgrid[0:big_size[1], 0:big_size[0]].astype(float)
WRIST = (850, 780)


def follow(x):
    """How much of the hand's movement the sleeve shares: 0 at the elbow, 1 from the cuff on."""
    f = np.clip((x - 230) / 560, 0, 1)
    return f * f * (3 - 2 * f)


def pose(dx, dy, degrees):
    """The arm moved by (dx, dy) picture pixels, the hand also turned around the wrist."""
    turn = math.radians(degrees)
    cos, sin = math.cos(turn) - 1, math.sin(turn)
    x, y = xx, yy
    for _ in range(3):
        rx, ry = x - WRIST[0], y - WRIST[1]
        share = follow(x)
        x, y = xx - share * (dx * BIG + cos * rx - sin * ry), yy - share * (dy * BIG + sin * rx + cos * ry)
    moved = np.dstack([nd.map_coordinates(sprite[..., c], (y, x), order=1, mode='nearest') for c in range(4)])
    cover = moved[..., 3:] / 255
    frame = moved[..., :3] + plate * (1 - cover)
    return Image.fromarray(frame.clip(0, 255).round().astype('uint8')).resize(SIZE, Image.BOX)


def ease(t, a, b):
    x = min(1, max(0, (t - a) / (b - a)))
    return x * x * (3 - 2 * x)


# Two short words, then the hand glides back and rests.
SECONDS = 4.5


def moment(t):
    along = 6 * ease(t, 0.1, 1.45) + 2.5 * ease(t, 1.45, 1.8) + 6 * ease(t, 1.8, 3.1) - 14.5 * ease(t, 3.3, 4.0)
    writing = ease(t, 0.05, 0.3) * (1 - ease(t, 1.3, 1.5)) + ease(t, 1.75, 1.95) * (1 - ease(t, 3.0, 3.2))
    lift = math.sin(math.pi * ease(t, 1.4, 1.85)) + 1.6 * math.sin(math.pi * ease(t, 3.15, 4.05))
    letters = math.sin(2 * math.pi * 2.3 * t) * (0.8 + 0.2 * math.sin(5.1 * t))
    dx = 0.92 * along + 0.7 * writing * math.cos(2 * math.pi * 2.3 * t)
    dy = -0.38 * along - 0.5 * writing * letters - 1.2 * lift
    return dx, dy, -2.1 * writing * letters - 0.8 * lift


if __name__ == '__main__':
    small = Image.fromarray(scene.round().astype('uint8')).resize(SIZE, Image.BOX)
    where = Image.fromarray((gap * 255).astype('uint8')).resize(SIZE, Image.BOX).point(lambda v: 255 if v else 0)
    picture.paste(small, ORIGIN, where)
    base = np.array(picture.crop(BOX), dtype=int)
    picture.putalpha(alpha)
    picture.save(ASSETS / 'little-studying-girl.webp', quality=90, method=6)

    with ThreadPoolExecutor(6) as pool:
        frames = list(pool.map(lambda n: pose(*moment(n / FPS)), range(round(SECONDS * FPS))))
    # Opaque only where something moves, with soft edges, so the overlay has no visible border.
    changed = np.max([np.abs(np.array(frame, dtype=int) - base).max(axis=2) for frame in frames], axis=0) > 24
    cover = nd.gaussian_filter(nd.binary_dilation(changed, iterations=5).astype(float), 1.5)
    cover = Image.fromarray((cover * 255).round().astype('uint8'))
    overlay = [frame.copy() for frame in frames]
    for frame in overlay:
        frame.putalpha(cover)
    overlay[0].save(ASSETS / 'writing-hand.webp', save_all=True, append_images=overlay[1:],
                    duration=round(1000 / FPS), loop=0, quality=65, method=6)

    if len(sys.argv) > 1:  # a folder: also save what is needed to check the work
        out = Path(sys.argv[1])
        Image.fromarray(plate.round().astype('uint8')).save(out / 'plate.png')
        Image.fromarray((arm * 255).astype('uint8')).save(out / 'arm.png')
        sheet = Image.new('RGB', (SIZE[0] * 4 * 2, SIZE[1] * 4 * 3))
        for i, n in enumerate((0, 10, 20, 36, 48, 56)):
            sheet.paste(frames[n].resize((SIZE[0] * 4, SIZE[1] * 4), 3), (i % 2 * SIZE[0] * 4, i // 2 * SIZE[1] * 4))
        sheet.save(out / 'sheet.png')
        cover.save(out / 'cover.png')
        picture.crop((490, 110, 740, 300)).resize((1000, 760), 3).save(out / 'face2.png')
