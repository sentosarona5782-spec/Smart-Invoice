"""ASMR animation: koi pond circulation with a 4-chamber gravity filter, isometric view.

Usage:
  python3 koi.py still OUT.png t [t ...]       test frames (montage, 720x1280 each)
  python3 koi.py chunk A B OUT.mp4             render frames [A, B) to a video chunk
  python3 koi.py sfx OUT.json                  export the sound-event timeline
"""
import math, sys, json, os, subprocess, functools
import numpy as np
import cv2
from PIL import Image, ImageDraw, ImageFont

W, H, FPS = 2160, 3840, 30
FONT = '/usr/share/fonts/opentype/inter/Inter-{}.otf'

# ---------------- example numbers (computed, see README in the chat) ----------------
POND = (300, 200, 100)    # cm, inner
WL = 90                   # water level cm
VOL = POND[0] * POND[1] * WL / 1000          # 5400 L
CH = [(30, 90), (90, 150), (150, 210), (210, 270)]   # filter chambers along x
FY0, FY1 = 310, 370                                 # filter inner y range

# scene boundaries (s)
G = [0, 6, 16, 28, 40, 54, 66, 90, 104, 110]
DUR = G[-1]

# ---------------- colours (RGB) ----------------
BG_TOP, BG_BOT = np.array([28, 36, 44]), np.array([12, 16, 21])
ORANGE = (240, 128, 52)
WHITE = (255, 255, 255)
CONC_TOP, CONC_L, CONC_R = (196, 198, 194), (150, 153, 152), (124, 127, 128)
POND_FLOOR, POND_WX, POND_WY = (52, 60, 68), (70, 79, 89), (88, 97, 108)
FIL_FLOOR, FIL_WALL_X, FIL_WALL_Y = (120, 124, 126), (140, 144, 146), (158, 162, 163)
PIPE = (226, 228, 222)
PIPE_DK = (120, 124, 122)

# ---------------- camera / iso ----------------
S, OX, OY = 3.1, 1100.0, 1360.0
C30 = math.cos(math.radians(30))


def P(x, y, z):
    return (OX + (x - y) * C30 * S, OY + (x + y) * 0.5 * S - z * S)


SH = 3  # subpixel bits


def ipts(pts):
    return (np.array(pts, dtype=np.float64) * (1 << SH)).round().astype(np.int32)


def fill(img, pts2, color, alpha=1.0):
    pts = np.array(pts2, dtype=np.float64)
    if alpha >= 0.999:
        cv2.fillPoly(img, [ipts(pts)], color, cv2.LINE_AA, SH)
        return
    x0, y0 = np.floor(pts.min(0)).astype(int) - 2
    x1, y1 = np.ceil(pts.max(0)).astype(int) + 2
    x0, y0 = max(x0, 0), max(y0, 0)
    x1, y1 = min(x1, img.shape[1]), min(y1, img.shape[0])
    if x1 <= x0 or y1 <= y0:
        return
    roi = img[y0:y1, x0:x1]
    ov = roi.copy()
    cv2.fillPoly(ov, [ipts(pts - [x0, y0])], color, cv2.LINE_AA, SH)
    cv2.addWeighted(ov, alpha, roi, 1 - alpha, 0, roi)


def quad(img, pts3, color, alpha=1.0, edge=None, et=3):
    p2 = [P(*p) for p in pts3]
    fill(img, p2, color, alpha)
    if edge is not None:
        cv2.polylines(img, [ipts(p2)], True, edge, et, cv2.LINE_AA, SH)


def line(img, a, b, color, t=3):
    cv2.line(img, tuple(ipts(P(*a))), tuple(ipts(P(*b))), color, max(1, int(t)), cv2.LINE_AA, SH)


def pline(img, pts3, color, t=3, closed=False):
    cv2.polylines(img, [ipts([P(*p) for p in pts3])], closed, color, max(1, int(t)), cv2.LINE_AA, SH)


def circ(img, c2, r, color, t=-1):
    cv2.circle(img, tuple(ipts(c2)), max(1, int(round(r * (1 << SH)))), color, t, cv2.LINE_AA, SH)


def rect_xy(x0, x1, y0, y1, z):
    return [(x0, y0, z), (x1, y0, z), (x1, y1, z), (x0, y1, z)]


def rect_xz(x0, x1, y, z0, z1):
    return [(x0, y, z0), (x1, y, z0), (x1, y, z1), (x0, y, z1)]


def rect_yz(x, y0, y1, z0, z1):
    return [(x, y0, z0), (x, y1, z0), (x, y1, z1), (x, y0, z1)]


def box(img, x0, x1, y0, y1, z0, z1, top=CONC_TOP, fl=CONC_L, fr=CONC_R, alpha=1.0, edge=None):
    quad(img, rect_xz(x0, x1, y1, z0, z1), fl, alpha, edge, 2)   # front-left face (y = y1)
    quad(img, rect_yz(x1, y0, y1, z0, z1), fr, alpha, edge, 2)   # front-right face (x = x1)
    quad(img, rect_xy(x0, x1, y0, y1, z1), top, alpha, edge, 2)  # top


def shade(c, k):
    return tuple(int(max(0, min(255, v * k))) for v in c)


def lerp(a, b, p):
    return a + (b - a) * p


def clamp(x, a=0.0, b=1.0):
    return max(a, min(b, x))


def prog(t, s, d):
    return clamp((t - s) / d)


def ease(p):
    return 1 - (1 - p) ** 3


def ease_io(p):
    return 4 * p ** 3 if p < 0.5 else 1 - (-2 * p + 2) ** 3 / 2


def ease_back(p):
    c = 1.7
    return 1 + (c + 1) * (p - 1) ** 3 + c * (p - 1) ** 2


# ---------------- pipes ----------------
def path_len(pts):
    return sum(math.dist(a, b) for a, b in zip(pts, pts[1:]))


def path_cut(pts, frac):
    """First `frac` of a polyline."""
    if frac >= 1:
        return list(pts)
    total = path_len(pts) * frac
    out = [pts[0]]
    for a, b in zip(pts, pts[1:]):
        d = math.dist(a, b)
        if total <= d:
            f = total / d if d else 0
            out.append(tuple(a[i] + (b[i] - a[i]) * f for i in range(3)))
            return out
        out.append(b)
        total -= d
    return out


def path_at(pts, s):
    """Point at arc length s."""
    for a, b in zip(pts, pts[1:]):
        d = math.dist(a, b)
        if s <= d:
            f = s / d if d else 0
            return tuple(a[i] + (b[i] - a[i]) * f for i in range(3))
        s -= d
    return pts[-1]


def pipe(img, pts3, dia, color=PIPE, frac=1.0, alpha=1.0):
    pts3 = path_cut(pts3, frac)
    if len(pts3) < 2:
        return
    p2 = ipts([P(*p) for p in pts3])
    w = dia * S
    tgt = img
    if alpha < 1:
        tgt = img.copy()
    cv2.polylines(tgt, [p2], False, shade(color, 0.55), int(w + 6), cv2.LINE_AA, SH)
    cv2.polylines(tgt, [p2], False, color, int(w), cv2.LINE_AA, SH)
    hl = ipts([(P(*p)[0], P(*p)[1] - w * 0.22) for p in pts3])
    cv2.polylines(tgt, [hl], False, shade(color, 1.12), max(2, int(w * 0.22)), cv2.LINE_AA, SH)
    for p in p2[1:-1]:
        cv2.circle(tgt, tuple(p), int((w / 2 + 4) * (1 << SH)), shade(color, 0.85), -1, cv2.LINE_AA, SH)
    if alpha < 1:
        cv2.addWeighted(tgt, alpha, img, 1 - alpha, 0, img)


DRAIN_PIPE = [(150, 100, -12), (150, 262, -12), (70, 262, -12), (70, 320, -12), (70, 320, 18)]
SKIM_PIPE = [(55, 200, 72), (45, 224, 72), (45, 224, -12), (45, 330, -12), (45, 330, 18)]
RET_PIPE = [(240, 340, 26), (240, 340, 125), (120, 340, 125), (120, 340, 112), (120, 262, 112),
            (-28, 262, 112), (-28, 100, 112), (8, 100, 112)]
UV_SEG = ((222, 340, 125), (150, 340, 125))
FLUSH = [[((a + b) / 2, 370, 8), ((a + b) / 2, 392, 8)] for a, b in CH]
FLUSH_MAIN = [(60, 392, 8), (330, 392, 8)]
AIR_PUMP = (300, 330, 112)
STONES_POND = [(70, 60, 3), (230, 130, 3)]
STONES_BIO = [(168, 325, 3), (192, 355, 3)]
HOSES = [[(310, 330, 120), (310, 250, 106), (232, 210, 104), (230, 196, 95), (230, 130, 5)],
         [(310, 330, 120), (310, 258, 108), (70, 216, 104), (70, 196, 95), (70, 60, 5)],
         [(304, 336, 120), (275, 340, 106), (180, 340, 104), (180, 340, 5)]]

# particle route through the whole system
ROUTE = ([(150, 100, 30), (150, 100, 6)] + DRAIN_PIPE[:-1] +
         [(70, 320, 20), (72, 340, 55), (86, 340, 75), (100, 340, 76), (120, 340, 50), (130, 340, 18),
          (150, 340, 13), (170, 340, 20), (180, 340, 55), (198, 340, 75), (214, 340, 76), (232, 340, 45),
          (240, 340, 26)] + RET_PIPE[1:] + [(22, 100, 92), (60, 108, 70), (120, 115, 55)])
ROUTE_LEN = path_len(ROUTE)
SKIM_ROUTE = [(80, 150, 89), (55, 190, 89)] + SKIM_PIPE
# where the colour of a particle turns from dirty to clean (arc-length fraction)
def _frac_of(pt):
    s, best = 0, (1e9, 0)
    for a, b in zip(ROUTE, ROUTE[1:]):
        d = math.dist(a, b)
        for k in range(11):
            q = tuple(a[i] + (b[i] - a[i]) * k / 10 for i in range(3))
            e = math.dist(q, pt)
            if e < best[0]:
                best = (e, (s + d * k / 10) / ROUTE_LEN)
        s += d
    return best[1]
F_CH2, F_CH3, F_PUMP, F_UV = _frac_of((100, 340, 76)), _frac_of((170, 340, 20)), _frac_of((240, 340, 26)), _frac_of((150, 340, 125))


# ---------------- English version (KOI_LANG=en) ----------------
EN = os.environ.get('KOI_LANG') == 'en'
TR = {
    'Sirkulasi Kolam Koi': 'Koi Pond Circulation',
    'Filter 4 ruang gravitasi  ·  3 × 2 × 1 m': '4-chamber gravity filter  ·  3 × 2 × 1 m',
    'Kolam koi jernih': 'A crystal-clear koi pond',
    'Air kolam disaring terus-menerus, 24 jam.': 'Pond water is filtered non-stop, 24 hours a day.',
    'Pipa PVC': 'PVC pipes',
    '3"  ·  2"  ·  1½" + stop kran': '3"  ·  2"  ·  1½" + ball valves',
    'Sikat filter': 'Filter brushes',
    'Media bio (kaldnes)': 'Bio media (K1)',
    '± 100 liter': '± 100 litres',
    'Pompa celup': 'Submersible pump',
    '5.000 liter/jam': '5,000 L/h',
    'Lampu UV & aerator': 'UV lamp & air pump',
    'UV 18 W  ·  aerator 40 L/mnt': 'UV 18 W  ·  air pump 40 L/min',
    'Bahan & Alat': 'Materials & Tools',
    'Siapkan bahan': 'Get the materials ready',
    'Ukuran contoh untuk kolam 3 × 2 × 1 m (± 5.400 L air).': 'Example sizes for a 3 × 2 × 1 m pond (± 5,400 L of water).',
    'Ruang 1': 'Chamber 1', 'Ruang 2': 'Chamber 2', 'Ruang 3': 'Chamber 3', 'Ruang 4': 'Chamber 4',
    'Volume air ± 5.400 L': 'Water volume ± 5,400 L',
    'Filter 4 × (60×60×100) ≈ 24% volume kolam': 'Filter 4 × (60×60×100) ≈ 24% of pond volume',
    'GAMBAR KERJA': 'PLAN',
    'Ukuran kolam & filter': 'Pond & filter sizes',
    'Volume filter idealnya ± 20–30% volume kolam.': 'Ideally the filter holds ± 20–30% of the pond volume.',
    'Pipa 3" ke ruang 1': '3" pipe to chamber 1',
    'LANGKAH 1': 'STEP 1', 'LANGKAH 2': 'STEP 2', 'LANGKAH 3': 'STEP 3', 'LANGKAH 4': 'STEP 4',
    'Drain di titik terendah, skimmer ambil kotoran permukaan.': 'Drain at the lowest point, skimmer takes surface debris.',
    'Ruang 1 · endap': 'Chamber 1 · settling',
    '16 sikat filter': '16 filter brushes',
    'Kaldnes ± 100 L': 'K1 media ± 100 L',
    'Kran kuras': 'Flush valves',
    'Isi ruang filter': 'Fill the filter chambers',
    'Endap → sikat → bio media → pompa. Tiap ruang ada kran kuras.': 'Settle → brushes → bio media → pump. Each has a flush valve.',
    'Lampu UV 18 W': 'UV lamp 18 W',
    'Pipa balik 1½"': '1½" return pipe',
    'Air terjun': 'Waterfall',
    'Aerator 40 L/mnt': 'Air pump 40 L/min',
    'Batu aerasi': 'Air stones',
    'UV, pipa balik & aerator': 'UV, return pipe & aeration',
    'UV bikin air tidak hijau, aerator tambah oksigen.': 'UV stops green water, the air pump adds oxygen.',
    'Kotoran dari dasar & permukaan tersedot ke filter.': 'Dirt from the bottom & surface is drawn to the filter.',
    'Kotoran berat turun & mengendap di dasar.': 'Heavy debris sinks and settles on the floor.',
    'Ruang 2 · sikat': 'Chamber 2 · brushes',
    'Sikat menahan kotoran halus yang melayang.': 'Brushes trap the fine floating particles.',
    'Ruang 3 · bio': 'Chamber 3 · bio',
    'Bakteri baik di kaldnes mengurai amonia.': 'Good bacteria on the media break down ammonia.',
    'Pompa → UV → kolam': 'Pump → UV → pond',
    'Air jernih kembali lewat UV & air terjun.': 'Clean water returns through the UV & waterfall.',
    'Sirkulasi berjalan': 'Circulation running',
    'Isi air & nyalakan': 'Fill up & switch on',
    'Air kolam & filter sama tinggi (sistem gravitasi).': 'Pond & filter share one water level (gravity-fed).',
    'Air kolam berputar ± 1× tiap 1–1,5 jam.': 'The whole pond turns over about once every 1–1.5 hours.',
    'Skimmer dinding 2"': '2" wall skimmer',
    'Pipa PVC 3" (± 3,3 m)': 'PVC pipe 3" (± 3.3 m)',
    'Pipa PVC 2" (± 6 m)': 'PVC pipe 2" (± 6 m)',
    'Pipa PVC 1½" (± 6,6 m)': 'PVC pipe 1½" (± 6.6 m)',
    '1 batang': '1 length', '2 batang': '2 lengths',
    'Tee 2" + stop kran 2"': '2" tees + 2" ball valves',
    'Sikat filter Ø15 × 60 cm': 'Filter brushes Ø15 × 60 cm',
    'Media kaldnes': 'K1 bio media',
    'Pompa celup 5.000 L/jam': 'Submersible pump 5,000 L/h',
    'Aerator 40 L/mnt + 4 batu': 'Air pump 40 L/min + 4 stones',
    'Lem PVC & seal tape': 'PVC cement & thread tape',
    'secukupnya': 'as needed',
    'Daftar Bahan': 'Materials List',
    'Kolam 3 × 2 × 1 m  ·  filter 4 ruang': '3 × 2 × 1 m pond  ·  4-chamber filter',
    'Angka = contoh hitungan': 'Numbers are examples',
    'Cek spesifikasi produk & kondisi lapangan.': 'Check product specs & your site conditions.',
    'Air jernih,': 'Clear water,',
    'koi sehat': 'healthy koi',
    'Kuras ruang 1 & 2 rutin': 'Flush chambers 1 & 2 regularly',
    'Buka kran kuras 1–2× seminggu, jangan cuci media bio dengan kaporit.': 'Open the flush valves 1–2× a week; never rinse bio media in tap water.',
}


def tr(s):
    return TR.get(s, s) if EN else s

# ---------------- text sprites ----------------
@functools.lru_cache(maxsize=512)
def font(w, size):
    return ImageFont.truetype(FONT.format(w), size)


@functools.lru_cache(maxsize=1024)
def text_sprite(txt, size, w='Bold', color=WHITE, bg=None, pad=(36, 18), radius=None):
    txt = tr(txt)
    f = font(w, size)
    l, tp, r, b = f.getbbox(txt)
    tw, th = r - l, int(size * 1.0)
    px, py = pad if bg else (4, 4)
    im = Image.new('RGBA', (tw + 2 * px, th + 2 * py + int(size * 0.25)), (0, 0, 0, 0))
    d = ImageDraw.Draw(im)
    if bg:
        rr = radius if radius is not None else im.height // 2
        d.rounded_rectangle([0, 0, im.width - 1, im.height - 1], rr, fill=tuple(bg))
    d.text((px - l, py + int(size * 0.08)), txt, font=f, fill=tuple(color))
    return np.array(im)


def blit(img, spr, x, y, anchor='lt', alpha=1.0, scale=1.0):
    if alpha <= 0.003:
        return
    if scale != 1.0:
        if scale <= 0.01:
            return
        spr = cv2.resize(spr, (max(1, int(spr.shape[1] * scale)), max(1, int(spr.shape[0] * scale))), interpolation=cv2.INTER_AREA)
    h, w = spr.shape[:2]
    if 'c' in anchor:
        x -= w / 2
    if 'r' in anchor:
        x -= w
    if 'm' in anchor:
        y -= h / 2
    if 'b' in anchor:
        y -= h
    x, y = int(round(x)), int(round(y))
    x0, y0, x1, y1 = max(x, 0), max(y, 0), min(x + w, img.shape[1]), min(y + h, img.shape[0])
    if x1 <= x0 or y1 <= y0:
        return
    s = spr[y0 - y:y1 - y, x0 - x:x1 - x]
    a = s[..., 3:4].astype(np.float32) / 255 * alpha
    roi = img[y0:y1, x0:x1]
    roi[:] = (roi * (1 - a) + s[..., :3] * a).astype(np.uint8)


def text(img, txt, x, y, size, w='Bold', color=WHITE, anchor='lt', alpha=1.0, bg=None, scale=1.0):
    blit(img, text_sprite(txt, size, w, tuple(color), tuple(bg) if bg else None), x, y, anchor, alpha, scale)


def rrect(img, x0, y0, x1, y1, r, color, alpha=1.0, edge=None, et=4):
    x0, y0, x1, y1 = map(int, (x0, y0, x1, y1))
    pad = 4
    X0, Y0 = max(x0 - pad, 0), max(y0 - pad, 0)
    X1, Y1 = min(x1 + pad, img.shape[1]), min(y1 + pad, img.shape[0])
    if X1 <= X0 or Y1 <= Y0:
        return
    roi = img[Y0:Y1, X0:X1]
    ov = roi.copy()
    m = np.zeros(roi.shape[:2], np.uint8)
    ox, oy = x0 - X0, y0 - Y0
    w, h = x1 - x0, y1 - y0
    r = int(min(r, w / 2, h / 2))
    cv2.rectangle(m, (ox + r, oy), (ox + w - r, oy + h), 255, -1)
    cv2.rectangle(m, (ox, oy + r), (ox + w, oy + h - r), 255, -1)
    for cx, cy in ((ox + r, oy + r), (ox + w - r, oy + r), (ox + r, oy + h - r), (ox + w - r, oy + h - r)):
        cv2.circle(m, (cx, cy), r, 255, -1, cv2.LINE_AA)
    ov[m > 0] = color
    if edge is not None:
        cnts, _ = cv2.findContours(m, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_NONE)
        cv2.drawContours(ov, cnts, -1, edge, et, cv2.LINE_AA)
    a = (m.astype(np.float32) / 255 * alpha)[..., None] if edge is None else np.full(m.shape + (1,), alpha, np.float32) * (cv2.dilate(m, np.ones((et * 2 + 1, et * 2 + 1), np.uint8)) > 0)[..., None]
    roi[:] = (roi * (1 - a) + ov * a).astype(np.uint8)


# ---------------- static base ----------------
_BG = None


def background():
    global _BG
    if _BG is None:
        g = np.linspace(0, 1, H)[:, None]
        col = BG_TOP[None, :] * (1 - g) + BG_BOT[None, :] * g
        _BG = np.repeat(col[:, None, :], W, axis=1).astype(np.uint8)
        # soft vignette glow behind the model
        yy, xx = np.mgrid[0:H, 0:W]
        d = np.sqrt(((xx - 1080) / 1300.0) ** 2 + ((yy - 1600) / 1500.0) ** 2)
        glow = np.clip(1 - d, 0, 1)[..., None] * 26
        _BG = np.clip(_BG + glow, 0, 255).astype(np.uint8)
    return _BG.copy()


def draw_shells_back(img):
    """Everything behind the water: plate, pond floor/back walls, filter floor/back walls."""
    # base plate
    box(img, -70, 350, -70, 420, -45, -28, top=(64, 72, 80), fl=(44, 50, 57), fr=(36, 41, 47))
    # pond slab + walls (outer concrete block, cut open at the front)
    box(img, -12, 312, -12, 212, -28, 0, top=CONC_TOP, fl=CONC_L, fr=CONC_R)
    # back walls (thick) - top rims and inner faces
    quad(img, rect_xy(-12, 312, -12, 0, 100), CONC_TOP, edge=shade(CONC_TOP, .8), et=2)
    quad(img, rect_xy(-12, 0, 0, 212, 100), CONC_TOP, edge=shade(CONC_TOP, .8), et=2)
    quad(img, rect_xy(0, 300, 0, 200, 0), POND_FLOOR)
    quad(img, rect_yz(0, 0, 200, 0, 100), POND_WX)
    quad(img, rect_xz(0, 300, 0, 0, 100), POND_WY)
    # subtle tile lines on the pond floor & walls
    for x in range(30, 300, 30):
        line(img, (x, 0, 0), (x, 200, 0), shade(POND_FLOOR, 1.15), 2)
        line(img, (x, 0, 0), (x, 0, 100), shade(POND_WY, 1.1), 2)
    for y in range(25, 200, 25):
        line(img, (0, y, 0), (300, y, 0), shade(POND_FLOOR, 1.15), 2)
        line(img, (0, y, 0), (0, y, 100), shade(POND_WX, 1.12), 2)
    for z in range(25, 100, 25):
        line(img, (0, 0, z), (300, 0, z), shade(POND_WY, 1.1), 2)
        line(img, (0, 0, z), (0, 200, z), shade(POND_WX, 1.12), 2)

    # ground deck between pond and filter (lets the buried pipes show through later)
    # filter slab + walls
    box(img, 22, 278, 302, 378, -28, 0, top=CONC_TOP, fl=CONC_L, fr=CONC_R)
    quad(img, rect_xy(22, 278, 302, FY0, 100), CONC_TOP, edge=shade(CONC_TOP, .8), et=2)
    quad(img, rect_xy(22, 30, FY0, 378, 100), CONC_TOP, edge=shade(CONC_TOP, .8), et=2)
    quad(img, rect_xy(30, 270, FY0, FY1, 0), FIL_FLOOR)
    quad(img, rect_yz(30, FY0, FY1, 0, 100), FIL_WALL_X)
    quad(img, rect_xz(30, 270, FY0, 0, 100), FIL_WALL_Y)


def partition(img, x, window, alpha=0.55):
    """Wall between chambers at plane x with an opening (z0, z1)."""
    z0, z1 = window
    col = (176, 180, 181)
    for (ya, yb, za, zb) in [(FY0, FY1, 0, z0), (FY0, FY1, z1, 100), (FY0, 322, z0, z1), (358, FY1, z0, z1)]:
        if zb > za:
            quad(img, rect_yz(x, ya, yb, za, zb), col, alpha)
    pline(img, rect_yz(x, FY0, FY1, 0, 100), shade(col, .7), 3, True)
    pline(img, rect_yz(x, 322, 358, z0, z1), shade(col, .55), 3, True)
    # wall top
    quad(img, rect_xy(x - 3, x + 3, FY0, FY1, 100), CONC_TOP)


PART = {90: (64, 86), 150: (4, 24), 210: (64, 86)}


def front_glass_pond(img):
    edge = (210, 225, 235)
    # front rims
    quad(img, rect_xy(0, 312, 200, 212, 100), CONC_TOP, edge=shade(CONC_TOP, .8), et=2)
    quad(img, rect_xy(300, 312, -12, 200, 100), CONC_TOP, edge=shade(CONC_TOP, .8), et=2)
    # rim front faces
    quad(img, rect_xz(-12, 312, 212, 92, 100), CONC_L)
    quad(img, rect_yz(312, -12, 212, 92, 100), CONC_R)
    # cut edges of the front walls (section, hatched)
    for (a, b) in [((0, 212, 0), (0, 212, 92)), ((312, 212, 0), (312, 212, 92)), ((312, -12, 0), (312, -12, 92))]:
        line(img, a, b, edge, 3)
    pline(img, [(-12, 212, 0), (312, 212, 0), (312, -12, 0)], edge, 3)
    pline(img, rect_xz(-12, 312, 212, 0, 92), edge, 2, True)
    pline(img, rect_yz(312, -12, 212, 0, 92), edge, 2, True)


def front_glass_filter(img):
    edge = (210, 225, 235)
    quad(img, rect_xy(22, 278, FY1, 378, 100), CONC_TOP, edge=shade(CONC_TOP, .8), et=2)
    quad(img, rect_xy(270, 278, FY0, FY1, 100), CONC_TOP, edge=shade(CONC_TOP, .8), et=2)
    quad(img, rect_xz(22, 278, 378, 92, 100), CONC_L)
    quad(img, rect_yz(278, 302, 378, 92, 100), CONC_R)
    pline(img, rect_xz(22, 278, 378, 0, 92), edge, 2, True)
    pline(img, rect_yz(278, 302, 378, 0, 92), edge, 2, True)


# ---------------- dynamic parts ----------------
def bottom_drain(img, drop=0.0, alpha=1.0):
    z = drop
    cx, cy = 150, 100
    pts = [(cx + 16 * math.cos(a), cy + 16 * math.sin(a), z + 1) for a in np.linspace(0, 2 * math.pi, 40)]
    p2 = [P(*p) for p in pts]
    fill(img, p2, (40, 44, 48), alpha)
    for r in (12, 8):
        q = [P(cx + r * math.cos(a), cy + r * math.sin(a), z + 1.5) for a in np.linspace(0, 2 * math.pi, 40)]
        cv2.polylines(img, [ipts(q)], True, (150, 156, 160), 3, cv2.LINE_AA, SH)
    # dome
    q = [P(cx + 10 * math.cos(a), cy + 10 * math.sin(a), z + 3) for a in np.linspace(0, 2 * math.pi, 40)]
    fill(img, q, (90, 96, 102), alpha)


def skimmer(img, alpha=1.0):
    box(img, 40, 70, 186, 200, 66, 100, top=(60, 66, 72), fl=(80, 86, 92), fr=(60, 66, 72), alpha=alpha)
    quad(img, rect_xz(42, 68, 186, 82, 96), (20, 24, 28), alpha)


def brush(img, x, y, ztop, alpha=1.0):
    zb = ztop - 60
    for k in range(13):
        z = zb + 2 + k * 4.5
        a, b = P(x - 7, y + 7, z), P(x + 7, y - 7, z)
        cv2.line(img, tuple(ipts(a)), tuple(ipts(b)), (46, 120, 70), 7, cv2.LINE_AA, SH)
        a, b = P(x - 7, y - 7, z + 2), P(x + 7, y + 7, z + 2)
        cv2.line(img, tuple(ipts(a)), tuple(ipts(b)), (60, 150, 86), 6, cv2.LINE_AA, SH)
    line(img, (x, y, zb), (x, y, ztop + 6), (190, 190, 190), 3)


BRUSHES = [(97 + 15 * i, 317 + 15 * j) for j in range(4) for i in range(4)]
BRUSHES.sort(key=lambda p: p[0] + p[1])
rng = np.random.default_rng(7)
KALD = [(rng.uniform(154, 206), rng.uniform(314, 366), rng.uniform(4, 40), rng.uniform(0, 6.28)) for _ in range(150)]
KALD.sort(key=lambda p: p[0] + p[1])


def kaldnes(img, n, t, moving):
    for i in range(int(n)):
        x, y, z, ph = KALD[i]
        if moving:
            x += 3 * math.sin(t * 2.1 + ph)
            y += 3 * math.cos(t * 1.7 + ph)
            z = 8 + (z * 1.4 + 10 * math.sin(t * 0.9 + ph * 2)) % 70
        c = P(x, y, z)
        circ(img, c, 2.2 * S, (236, 236, 226))
        circ(img, c, 2.2 * S, (150, 150, 140), 2)
        circ(img, c, 0.8 * S, (150, 150, 140), -1)


def pump(img, drop=0, alpha=1.0, on=False):
    z = drop
    box(img, 226, 254, 326, 354, z, z + 24, top=(60, 64, 70), fl=(44, 48, 54), fr=(34, 37, 42), alpha=alpha)
    for k in range(4):
        line(img, (228, 354, z + 4 + k * 5), (252, 354, z + 4 + k * 5), (24, 26, 30), 3)
    if on:
        c = P(240, 354, z + 21)
        circ(img, c, 6, (90, 230, 120))


def uv_lamp(img, on, t, alpha=1.0):
    a, b = UV_SEG
    pts = [a, b]
    pipe(img, pts, 13, (210, 212, 216), alpha=alpha)
    if on:
        ov = img.copy()
        pipe(ov, [(a[0] - 4, a[1], a[2]), (b[0] + 4, b[1], b[2])], 6, (190, 120, 255))
        k = 0.55 + 0.15 * math.sin(t * 9)
        cv2.addWeighted(ov, k, img, 1 - k, 0, img)
    for e in (a, b):
        circ(img, P(*e), 8 * S, (90, 94, 100))


def air_pump(img, alpha=1.0, on=False, t=0):
    x, y, z = AIR_PUMP
    jitter = 0.6 * math.sin(t * 60) if on else 0
    box(img, x - 14, x + 14, y - 10, y + 10, z - 12 + jitter, z + 4 + jitter, top=(232, 232, 228), fl=(200, 202, 200), fr=(176, 178, 176), alpha=alpha)


def stone(img, p, alpha=1.0):
    c = P(*p)
    cv2.ellipse(img, tuple(ipts(c)), (int(6 * S * (1 << SH)), int(3 * S * (1 << SH))), 0, 0, 360, (88, 108, 140), -1, cv2.LINE_AA, SH)


def bubbles(img, src, t, rate=6, height=86, spread=4, seed=0, r=1.3):
    r_ = np.random.default_rng(seed)
    n = 14
    for k in range(n):
        ph = r_.uniform(0, 1)
        life = (t * rate / n * 1.4 + ph) % 1
        z = src[2] + life * (height - src[2])
        x = src[0] + spread * math.sin(t * 5 + k * 1.7) * life + r_.uniform(-3, 3)
        y = src[1] + spread * math.cos(t * 4 + k) * life + r_.uniform(-3, 3)
        c = P(x, y, z)
        circ(img, c, r * S * (0.7 + life * 0.6), (235, 248, 255), 2)


# ---------------- koi ----------------
KOI = [  # x0,y0, ax, ay, wx, wy, phase, z, length, colours (base, patch, patch2)
    (150, 100, 105, 60, 0.21, 0.33, 0.0, 52, 46, (248, 246, 240), (232, 84, 40), None),
    (150, 100, 95, 55, 0.27, 0.19, 2.1, 38, 40, (242, 128, 40), (250, 200, 120), None),
    (150, 100, 110, 62, 0.17, 0.29, 4.0, 62, 42, (246, 244, 238), (30, 30, 34), (226, 70, 36)),
    (150, 100, 85, 50, 0.24, 0.37, 1.2, 30, 36, (250, 220, 90), (255, 240, 170), None),
    (150, 100, 100, 58, 0.31, 0.23, 5.1, 46, 38, (236, 60, 40), (250, 246, 240), None),
]


def koi_points(k, t):
    x0, y0, ax, ay, wx, wy, ph, z, L, *_ = k
    x = x0 + ax * math.sin(wx * t + ph)
    y = y0 + ay * math.sin(wy * t + ph * 1.3)
    dx = ax * wx * math.cos(wx * t + ph)
    dy = ay * wy * math.cos(wy * t + ph * 1.3)
    h = math.atan2(dy, dx)
    n = 14
    spine = []
    for i in range(n + 1):
        s = i / n  # 0 head .. 1 tail
        bend = 0.35 * math.sin(t * 7 + ph - s * 3.2) * s ** 1.5
        ang = h + math.pi + bend
        if not spine:
            spine.append((x, y, ang))
        else:
            px, py, _ = spine[-1]
            spine.append((px + math.cos(ang) * L / n, py + math.sin(ang) * L / n, ang))
    return spine, z, h


def koi_poly(spine, z, a, b, wscale=1.0):
    left, right = [], []
    n = len(spine) - 1
    for i in range(int(a * n), int(b * n) + 1):
        s = i / n
        w = (0.5 * math.sin(math.pi * min(1, s * 1.25 + 0.1)) ** 0.8 + 0.04) * 11 * wscale
        x, y, ang = spine[i]
        nx, ny = -math.sin(ang), math.cos(ang)
        left.append(P(x + nx * w, y + ny * w, z))
        right.append(P(x - nx * w, y - ny * w, z))
    return left + right[::-1]


def draw_koi(img, k, t, alpha=1.0):
    spine, z, h = koi_points(k, t)
    base, patch, patch2 = k[9], k[10], k[11]
    tgt = img.copy() if alpha < 1 else img
    # shadow on floor
    sh = [(p[0], p[1]) for p in koi_poly(spine, 1, 0, 1)]
    fill(tgt, sh, (30, 40, 46), 0.35)
    # tail fin
    x, y, ang = spine[-1]
    tail_sw = 0.5 * math.sin(t * 7 + k[6] - 3.2)
    tl = []
    for sgn in (1, -1):
        a2 = ang + sgn * 0.55 + tail_sw
        tl.append(P(x + math.cos(a2) * 13, y + math.sin(a2) * 13, z))
    fill(tgt, [P(x, y, z), tl[0], P(x + math.cos(ang + tail_sw) * 8, y + math.sin(ang + tail_sw) * 8, z), tl[1]], shade(base, 0.92), 0.92)
    # pectoral fins
    x, y, ang = spine[3]
    for sgn in (1, -1):
        a2 = ang + sgn * 2.1 + 0.25 * math.sin(t * 5 + sgn)
        fill(tgt, [P(x, y, z), P(x + math.cos(a2) * 9, y + math.sin(a2) * 9, z), P(x + math.cos(a2 + 0.5 * sgn) * 6, y + math.sin(a2 + 0.5 * sgn) * 6, z)], shade(base, 0.95), 0.9)
    fill(tgt, koi_poly(spine, z, 0, 1), base)
    fill(tgt, koi_poly(spine, z, 0.08, 0.45, 0.8), patch)
    if patch2:
        fill(tgt, koi_poly(spine, z, 0.55, 0.8, 0.7), patch2)
    else:
        fill(tgt, koi_poly(spine, z, 0.6, 0.78, 0.6), patch)
    # eyes
    x, y, ang = spine[1]
    for sgn in (1, -1):
        nx, ny = -math.sin(ang) * sgn, math.cos(ang) * sgn
        circ(tgt, P(x + nx * 4, y + ny * 4, z), 0.9 * S, (20, 20, 20))
    if alpha < 1:
        cv2.addWeighted(tgt, alpha, img, 1 - alpha, 0, img)


# ---------------- water ----------------
def water_pond(img, level, t, clear=1.0):
    if level <= 0.5:
        return
    top = (110, 190, 214)
    quad(img, rect_xz(0, 300, 200, 0, level), (52, 130, 168), 0.34)
    quad(img, rect_yz(300, 0, 200, 0, level), (40, 112, 150), 0.40)
    quad(img, rect_xy(0, 300, 0, 200, level), top, 0.30)
    # surface glints
    for k in range(9):
        ph = k * 1.37
        x = 25 + (k * 37 + t * 6) % 250
        y = 20 + (k * 53) % 160
        r = 8 + 5 * math.sin(t * 1.3 + ph)
        pts = [P(x + r * math.cos(a), y + r * 0.5 * math.sin(a), level) for a in np.linspace(0, 2 * math.pi, 24)]
        cv2.polylines(img, [ipts(pts)], True, (200, 235, 245), 2, cv2.LINE_AA, SH)
    line(img, (0, 200, level), (300, 200, level), (170, 220, 236), 3)
    line(img, (300, 0, level), (300, 200, level), (170, 220, 236), 3)


CH_WATER = [(130, 120, 80), (104, 128, 104), (70, 140, 160), (52, 140, 190)]


def water_filter(img, level, dirty=1.0):
    if level <= 0.5:
        return
    for i, (a, b) in enumerate(CH):
        c = tuple(int(lerp(CH_WATER[3][j], CH_WATER[i][j], dirty)) for j in range(3))
        quad(img, rect_xz(a, b, FY1, 0, level), c, 0.36)
        quad(img, rect_xy(a, b, FY0, FY1, level), shade(c, 1.35), 0.30)
    quad(img, rect_yz(270, FY0, FY1, 0, level), CH_WATER[3], 0.4)
    line(img, (30, FY1, level), (270, FY1, level), (170, 220, 236), 3)


def sediment(img, amount):
    if amount <= 0:
        return
    h = 2 + 6 * amount
    quad(img, rect_xy(30, 90, FY0, FY1, h), (110, 92, 60), 0.85)
    quad(img, rect_xz(30, 90, FY1, 0, h), (92, 76, 50), 0.85)


# ---------------- particles ----------------
def flow_particles(img, t, strength):
    if strength <= 0:
        return
    n = 160
    speed = 55  # cm/s along the route
    for k in range(n):
        s = (k / n * ROUTE_LEN + t * speed) % ROUTE_LEN
        f = s / ROUTE_LEN
        p = path_at(ROUTE, s)
        if f < F_CH2:
            col = (176, 140, 90)
        elif f < F_CH3:
            col = (170, 176, 120)
        elif f < F_UV:
            col = (150, 220, 230)
        else:
            col = (215, 245, 255)
        c = P(*p)
        r = (1.6 if f < F_CH3 else 1.3) * S
        circ(img, c, r, col)
    for k in range(18):
        L = path_len(SKIM_ROUTE)
        s = (k / 18 * L + t * 45) % L
        circ(img, P(*path_at(SKIM_ROUTE, s)), 1.5 * S, (176, 140, 90))


def waterfall(img, t, on):
    if not on:
        return
    x0, y, z0 = RET_PIPE[-1]
    for k in range(9):
        yy = y - 6 + k * 1.5
        pts = []
        for j in range(12):
            u = j / 11
            pts.append(P(x0 + u * 16, yy, z0 - 2 - u * u * (z0 - WL - 2)))
        cv2.polylines(img, [ipts(pts)], False, (200, 236, 250), 3, cv2.LINE_AA, SH)
    # moving highlights
    for k in range(6):
        u = (t * 2.2 + k / 6) % 1
        circ(img, P(x0 + u * 16, y - 5 + (k * 2) % 10, z0 - 2 - u * u * (z0 - WL - 2)), 1.2 * S, WHITE)
    for k in range(3):
        r = 6 + ((t * 18 + k * 7) % 22)
        a = 1 - ((t * 18 + k * 7) % 22) / 22
        pts = [P(x0 + 16 + r * math.cos(q), y + r * 0.6 * math.sin(q), WL) for q in np.linspace(0, 2 * math.pi, 28)]
        ov = img.copy()
        cv2.polylines(ov, [ipts(pts)], True, (225, 245, 255), 3, cv2.LINE_AA, SH)
        cv2.addWeighted(ov, a, img, 1 - a, 0, img)


# ---------------- labels / dims ----------------
def label(img, txt, anchor3, dx, dy, alpha=1.0, size=50, color=ORANGE, sub=None):
    if alpha <= 0:
        return
    ax, ay = P(*anchor3) if len(anchor3) == 3 else anchor3
    lx, ly = ax + dx, ay + dy
    ov = img.copy()
    cv2.line(ov, (int(ax), int(ay)), (int(lx), int(ly)), WHITE, 4, cv2.LINE_AA)
    cv2.circle(ov, (int(ax), int(ay)), 11, WHITE, -1, cv2.LINE_AA)
    cv2.circle(ov, (int(ax), int(ay)), 6, color, -1, cv2.LINE_AA)
    cv2.addWeighted(ov, alpha, img, 1 - alpha, 0, img)
    spr = text_sprite(txt, size, 'Bold', WHITE, color)
    anc = 'rm' if dx < 0 else 'lm'
    blit(img, spr, lx, ly, anc, alpha)
    if sub:
        blit(img, text_sprite(sub, int(size * 0.78), 'SemiBold', WHITE, (24, 30, 38)), lx, ly + spr.shape[0] * 0.5 + 8, 'rt' if dx < 0 else 'lt', alpha)


def dim(img, a3, b3, off3, txt, alpha=1.0, frac=1.0):
    if alpha <= 0:
        return
    a = np.add(a3, off3)
    b = np.add(b3, off3)
    b = a + (b - a) * frac
    ov = img.copy()
    pa, pb = P(*a), P(*b)
    cv2.line(ov, tuple(ipts(pa)), tuple(ipts(pb)), ORANGE, 5, cv2.LINE_AA, SH)
    for p, q in ((a3, a), (b3, np.add(b3, off3))):
        if q is b and frac < 1:
            continue
        cv2.line(ov, tuple(ipts(P(*p))), tuple(ipts(P(*q))), (220, 220, 220), 2, cv2.LINE_AA, SH)
    for p in (pa, pb):
        circ(ov, p, 9, ORANGE)
    cv2.addWeighted(ov, alpha, img, 1 - alpha, 0, img)
    if frac >= 1:
        m = ((pa[0] + pb[0]) / 2, (pa[1] + pb[1]) / 2)
        blit(img, text_sprite(txt, 50, 'ExtraBold', WHITE, ORANGE), m[0], m[1], 'cm', alpha * prog(frac, 0.9, 0.1) if frac < 1 else alpha)


def highlight_box(img, x0, x1, y0, y1, z0, z1, alpha):
    if alpha <= 0:
        return
    pts = [P(x, y, z) for x in (x0, x1) for y in (y0, y1) for z in (z0, z1)]
    hull = cv2.convexHull(np.array(pts, np.float32))
    ov = img.copy()
    cv2.polylines(ov, [ipts(hull[:, 0, :])], True, (255, 210, 120), 7, cv2.LINE_AA, SH)
    cv2.addWeighted(ov, alpha, img, 1 - alpha, 0, img)


# ---------------- caption panel ----------------
def caption(img, step, title, tip, alpha):
    if alpha <= 0:
        return
    y0 = 2720
    rrect(img, 110, y0, 2050, y0 + 330, 44, (16, 20, 26), 0.82 * alpha)
    if step:
        text(img, step, 170, y0 + 42, 46, 'ExtraBold', WHITE, 'lt', alpha, bg=ORANGE)
    text(img, title, 170 + (0 if not step else text_sprite(step, 46, 'ExtraBold', WHITE, ORANGE).shape[1] + 30), y0 + 40, 74, 'ExtraBold', WHITE, 'lt', alpha)
    text(img, tip, 170, y0 + 175, 50, 'Medium', (214, 222, 228), 'lt', alpha)


# ---------------- scenes ----------------
def scene_of(t):
    for i in range(len(G) - 1):
        if t < G[i + 1]:
            return i, t - G[i], G[i + 1] - G[i]
    return len(G) - 2, t - G[-2], G[-1] - G[-2]


def system(img, t, *, drain=1, skim=1, drain_pipe=1, skim_pipe=1, brushes=16, kald=150, pump_drop=0, pump_a=1,
           ret=1, uv=1, uv_on=False, air=1, hoses=1, stones=1, flush=1, level=WL, flevel=WL, koi_a=1.0,
           flow=0.0, bubbles_on=False, fall=False, sed=0.0, dirty=0.0, kald_move=False, pump_on=False, hl=None):
    draw_shells_back(img)
    # buried pipes (under pond floor / in the gap)
    if drain_pipe > 0:
        pipe(img, DRAIN_PIPE, 8.9, frac=drain_pipe)
    if skim_pipe > 0:
        pipe(img, SKIM_PIPE, 6.0, frac=skim_pipe)
    if drain > 0:
        bottom_drain(img, drop=(1 - drain) * 60, alpha=min(1, drain * 3))
    # pond contents
    if stones > 0:
        for p in STONES_POND:
            stone(img, p)
    if koi_a > 0:
        for k in KOI:
            draw_koi(img, k, t, koi_a)
    if bubbles_on:
        for i, p in enumerate(STONES_POND):
            bubbles(img, p, t, height=level, seed=i)
    if skim > 0:
        skimmer(img, alpha=min(1, skim))
    if flow > 0:
        ov = img.copy()
        flow_particles(ov, t, flow)
        cv2.addWeighted(ov, flow, img, 1 - flow, 0, img)
    water_pond(img, level, t)
    if fall:
        waterfall(img, t, True)
    front_glass_pond(img)

    # filter contents, back to front
    sediment(img, sed)
    partition(img, 90, PART[90])
    for i, (bx, by) in enumerate(BRUSHES):
        if i < brushes:
            d = clamp(brushes - i)
            brush(img, bx, by, 95 + (1 - ease(d)) * 60)
    quad(img, rect_xy(91, 149, 336, 344, 96), (150, 150, 150)) if brushes > 0 else None
    partition(img, 150, PART[150])
    if stones > 0:
        for p in STONES_BIO:
            stone(img, p)
    kaldnes(img, kald, t, kald_move)
    if bubbles_on:
        for i, p in enumerate(STONES_BIO):
            bubbles(img, p, t, height=flevel, seed=10 + i, spread=6)
    partition(img, 210, PART[210])
    if pump_a > 0:
        pump(img, drop=pump_drop, alpha=pump_a, on=pump_on)
    water_filter(img, flevel, dirty)
    front_glass_filter(img)
    # flush valves
    if flush > 0:
        for f in FLUSH:
            pipe(img, f, 6.0, frac=flush)
        pipe(img, FLUSH_MAIN, 6.0, frac=flush)
        for (a, b) in CH:
            c = P((a + b) / 2, 386, 8)
            cv2.rectangle(img, (int(c[0] - 26), int(c[1] - 34)), (int(c[0] + 26), int(c[1] - 22)), (210, 50, 40), -1, cv2.LINE_AA)
    # return line, UV, air
    if ret > 0:
        pipe(img, RET_PIPE, 4.8, frac=ret)
    if uv > 0:
        uv_lamp(img, uv_on, t, alpha=min(1, uv))
    if air > 0:
        air_pump(img, alpha=min(1, air), on=bubbles_on, t=t)
    if hoses > 0:
        for h in HOSES:
            cut = path_cut(h, hoses)
            pline(img, cut, (40, 46, 52), 6)
            pline(img, cut, (120, 190, 220), 3)
    if hl:
        highlight_box(img, *hl)


def scene_title(img, t, lt):
    system(img, t, flow=1, bubbles_on=True, fall=True, uv_on=True, kald_move=True, pump_on=True, sed=0.5, dirty=0.6)
    a = prog(lt, 0.3, 0.6)
    text(img, 'ASMR', 1080, 560, 70, 'ExtraBold', WHITE, 'ct', a, bg=ORANGE)
    text(img, 'Sirkulasi Kolam Koi', 1080, 690, 150, 'Black', WHITE, 'ct', prog(lt, 0.6, 0.6), scale=lerp(0.92, 1, ease(prog(lt, 0.6, 0.6))))
    text(img, 'Filter 4 ruang gravitasi  ·  3 × 2 × 1 m', 1080, 880, 62, 'SemiBold', (240, 200, 160), 'ct', prog(lt, 1.1, 0.6))
    caption(img, None, 'Kolam koi jernih', 'Air kolam disaring terus-menerus, 24 jam.', prog(lt, 1.6, 0.6))


CARDS = [
    ('Bottom drain & skimmer', 'drain 3"  ·  skimmer 2"'),
    ('Pipa PVC', '3"  ·  2"  ·  1½" + stop kran'),
    ('Sikat filter', '16 pcs  ·  Ø15 × 60 cm'),
    ('Media bio (kaldnes)', '± 100 liter'),
    ('Pompa celup', '5.000 liter/jam'),
    ('Lampu UV & aerator', 'UV 18 W  ·  aerator 40 L/mnt'),
]


def card_icon(img, i, cx, cy, t):
    if i == 0:
        cv2.circle(img, (cx - 110, cy), 110, (40, 44, 48), -1, cv2.LINE_AA)
        for r in (90, 62, 34):
            cv2.circle(img, (cx - 110, cy), r, (170, 176, 180), 6, cv2.LINE_AA)
        cv2.rectangle(img, (cx + 40, cy - 90), (cx + 200, cy + 90), (80, 86, 92), -1)
        cv2.rectangle(img, (cx + 60, cy - 60), (cx + 180, cy), (24, 28, 32), -1)
    elif i == 1:
        for k, (d, lab) in enumerate([(70, '3"'), (52, '2"'), (40, '1½"')]):
            y = cy - 90 + k * 90
            cv2.line(img, (cx - 230, y), (cx + 170, y), shade(PIPE, .55), d + 8, cv2.LINE_AA)
            cv2.line(img, (cx - 230, y), (cx + 170, y), PIPE, d, cv2.LINE_AA)
            cv2.ellipse(img, (cx + 170, y), (d // 4, d // 2), 0, 0, 360, (150, 150, 146), -1, cv2.LINE_AA)
            text(img, lab, cx + 230, y, 46, 'ExtraBold', ORANGE, 'lm')
    elif i == 2:
        for k in range(3):
            x = cx - 160 + k * 160
            cv2.line(img, (x, cy - 120), (x, cy + 120), (200, 200, 200), 5, cv2.LINE_AA)
            for j in range(12):
                y = cy - 100 + j * 18
                cv2.line(img, (x - 46, y), (x + 46, y), (60, 150, 86) if j % 2 else (46, 120, 70), 9, cv2.LINE_AA)
    elif i == 3:
        r_ = np.random.default_rng(3)
        for k in range(26):
            x, y = int(cx + r_.uniform(-240, 240)), int(cy + r_.uniform(-110, 110))
            cv2.circle(img, (x, y), 26, (236, 236, 226), -1, cv2.LINE_AA)
            cv2.circle(img, (x, y), 26, (150, 150, 140), 4, cv2.LINE_AA)
            cv2.line(img, (x - 20, y), (x + 20, y), (150, 150, 140), 3, cv2.LINE_AA)
            cv2.line(img, (x, y - 20), (x, y + 20), (150, 150, 140), 3, cv2.LINE_AA)
    elif i == 4:
        cv2.rectangle(img, (cx - 150, cy - 100), (cx + 110, cy + 120), (50, 54, 60), -1)
        for k in range(6):
            cv2.line(img, (cx - 130, cy - 70 + k * 30), (cx + 90, cy - 70 + k * 30), (28, 30, 34), 6)
        cv2.line(img, (cx + 110, cy - 60), (cx + 230, cy - 60), PIPE, 40, cv2.LINE_AA)
        cv2.line(img, (cx - 150, cy + 100), (cx - 240, cy + 130), (20, 20, 20), 8, cv2.LINE_AA)
        cv2.circle(img, (cx - 20, cy - 80), 10, (90, 230, 120), -1, cv2.LINE_AA)
    elif i == 5:
        cv2.line(img, (cx - 260, cy - 60), (cx + 40, cy - 60), (200, 202, 206), 56, cv2.LINE_AA)
        k = 0.6 + 0.3 * math.sin(t * 8)
        cv2.line(img, (cx - 240, cy - 60), (cx + 20, cy - 60), tuple(int(c * k) for c in (190, 120, 255)), 18, cv2.LINE_AA)
        cv2.rectangle(img, (cx + 90, cy - 10), (cx + 250, cy + 110), (230, 230, 226), -1)
        for k2 in range(6):
            y = cy + 60 - ((t * 120 + k2 * 40) % 220)
            cv2.circle(img, (cx + 170 + int(12 * math.sin(t * 6 + k2)), int(y) - 30), 12, (200, 236, 255), 3, cv2.LINE_AA)


def scene_cards(img, t, lt):
    text(img, 'Bahan & Alat', 1080, 540, 104, 'Black', WHITE, 'ct', prog(lt, 0.1, 0.4))
    for i, (name, spec) in enumerate(CARDS):
        col, row = i % 2, i // 2
        x0, y0 = 130 + col * 970, 760 + row * 640
        p = prog(lt, 0.5 + i * 0.55, 0.5)
        if p <= 0:
            continue
        s = ease_back(p)
        cx, cy = x0 + 440, y0 + 280
        tmp = np.zeros((600, 880, 3), np.uint8)
        tmp[:] = (30, 37, 46)
        sub = img[y0:y0 + 600, x0:x0 + 880]
        layer = sub.copy()
        rrect(layer, 0, 0, 880, 600, 46, (34, 42, 52))
        rrect(layer, 0, 0, 880, 600, 46, (34, 42, 52), 1.0, edge=(70, 84, 98), et=4)
        card_icon(layer, i, 440, 210, t)
        text(layer, name, 440, 400, 58, 'ExtraBold', WHITE, 'ct')
        text(layer, spec, 440, 490, 44, 'SemiBold', (240, 170, 110), 'ct')
        text(layer, f'{i + 1}', 40, 30, 40, 'ExtraBold', WHITE, 'lt', bg=ORANGE)
        if s != 1:
            M = cv2.getRotationMatrix2D((440, 300), 0, s)
            layer = cv2.warpAffine(layer, M, (880, 600), borderMode=cv2.BORDER_REPLICATE)
        cv2.addWeighted(layer, min(1, p * 1.6), sub, 1 - min(1, p * 1.6), 0, sub)
    caption(img, None, 'Siapkan bahan', 'Ukuran contoh untuk kolam 3 × 2 × 1 m (± 5.400 L air).', prog(lt, 0.3, 0.5))


def scene_dims(img, t, lt):
    system(img, t, level=0, flevel=0, koi_a=0, flow=0, kald=0, brushes=0, pump_a=0, ret=0, uv=0, air=0, hoses=0,
           stones=0, flush=0, drain_pipe=0, skim_pipe=0, drain=0, skim=0)
    dim(img, (0, 0, 100), (300, 0, 100), (0, -40, 0), '300 cm', 1, ease(prog(lt, 0.4, 1.0)))
    dim(img, (0, 0, 100), (0, 200, 100), (-45, 0, 0), '200 cm', 1, ease(prog(lt, 1.4, 1.0)))
    dim(img, (-12, -12, 0), (-12, -12, 100), (-30, -30, 0), '100 cm', 1, ease(prog(lt, 2.4, 1.0)))
    # filter chambers
    for i, (a, b) in enumerate(CH):
        dim(img, (a, 378, 0), (b, 378, 0), (0, 36, -20), '60', 1, ease(prog(lt, 4.0 + i * 0.35, 0.5)))
    dim(img, (278, 302, 0), (278, 378, 0), (36, 0, -20), '60 cm', 1, ease(prog(lt, 5.6, 0.6)))
    for i, (a, b) in enumerate(CH):
        cx = (a + b) / 2
        p = prog(lt, 6.6 + i * 0.4, 0.4)
        names = ['Ruang 1', 'Ruang 2', 'Ruang 3', 'Ruang 4']
        blit(img, text_sprite(names[i], 44, 'ExtraBold', WHITE, (34, 42, 52)), *P(cx, 340, 112), 'cb', p)
    a = prog(lt, 8.6, 0.6)
    text(img, 'Volume air ± 5.400 L', 1080, 600, 80, 'ExtraBold', WHITE, 'ct', a, bg=(24, 30, 38))
    text(img, 'Filter 4 × (60×60×100) ≈ 24% volume kolam', 1080, 740, 52, 'SemiBold', (240, 200, 160), 'ct', prog(lt, 9.2, 0.6))
    caption(img, 'GAMBAR KERJA', 'Ukuran kolam & filter', 'Volume filter idealnya ± 20–30% volume kolam.', prog(lt, 0.2, 0.5))


def scene_step1(img, t, lt):
    d = ease(prog(lt, 0.6, 0.8))
    dp = prog(lt, 1.8, 4.0)
    sk = prog(lt, 6.2, 0.6)
    sp = prog(lt, 7.0, 3.0)
    system(img, t, level=0, flevel=0, koi_a=0, kald=0, brushes=0, pump_a=0, ret=0, uv=0, air=0, hoses=0, stones=0, flush=0,
           drain=d, drain_pipe=dp, skim=sk, skim_pipe=sp)
    label(img, 'Bottom drain 3"', (150, 100, 0), 380, -520, prog(lt, 1.2, 0.4))
    label(img, 'Pipa 3" ke ruang 1', (110, 262, -12), 300, 380, prog(lt, 4.6, 0.4))
    label(img, 'Skimmer 2"', (55, 190, 95), 60, -560, prog(lt, 6.6, 0.4))
    caption(img, 'LANGKAH 1', 'Bottom drain & skimmer', 'Drain di titik terendah, skimmer ambil kotoran permukaan.', prog(lt, 0.2, 0.5))


def scene_step2(img, t, lt):
    nb = clamp((lt - 0.6) / 0.28, 0, 16)
    kd = 150 * ease(prog(lt, 6.0, 2.6))
    pd = ease(prog(lt, 9.4, 0.7))
    system(img, t, level=0, flevel=0, koi_a=0, ret=0, uv=0, air=0, hoses=0, stones=0, flush=1,
           brushes=nb, kald=kd, pump_drop=(1 - pd) * 70, pump_a=min(1, pd * 3) if lt > 9.4 else 0)
    label(img, 'Ruang 1 · endap', (60, 340, 40), 40, 520, prog(lt, 0.3, 0.4))
    label(img, '16 sikat filter', (120, 340, 95), 60, -560, prog(lt, 1.2, 0.4))
    label(img, 'Kaldnes ± 100 L', (180, 340, 40), 620, -80, prog(lt, 6.4, 0.4))
    label(img, 'Pompa celup', (240, 340, 12), 380, 80, prog(lt, 10.0, 0.4))
    label(img, 'Kran kuras', (120, 390, 8), 60, 380, prog(lt, 11.0, 0.4))
    caption(img, 'LANGKAH 2', 'Isi ruang filter', 'Endap → sikat → bio media → pompa. Tiap ruang ada kran kuras.', prog(lt, 0.2, 0.5))


def scene_step3(img, t, lt):
    r1 = prog(lt, 0.5, 1.2)
    uvp = prog(lt, 1.9, 0.6)
    r2 = prog(lt, 2.6, 3.4)
    ap = prog(lt, 6.4, 0.5)
    hp = prog(lt, 7.0, 2.6)
    st = 1 if lt > 9.6 else 0
    ret = lerp(0, 0.28, r1) + lerp(0, 0.72, r2)
    system(img, t, level=0, flevel=0, koi_a=0, ret=ret, uv=uvp, air=ap, hoses=hp, stones=st)
    label(img, 'Lampu UV 18 W', (186, 340, 125), 250, -420, prog(lt, 2.2, 0.4))
    label(img, 'Pipa balik 1½"', (-28, 180, 112), 40, -420, prog(lt, 5.0, 0.4))
    label(img, 'Air terjun', (8, 100, 112), 300, -480, prog(lt, 5.8, 0.4))
    label(img, 'Aerator 40 L/mnt', (300, 330, 118), 260, -220, prog(lt, 6.8, 0.4))
    label(img, 'Batu aerasi', (230, 130, 3), 380, 200, prog(lt, 9.8, 0.4))
    caption(img, 'LANGKAH 3', 'UV, pipa balik & aerator', 'UV bikin air tidak hijau, aerator tambah oksigen.', prog(lt, 0.2, 0.5))


STAGES = [
    ('Bottom drain & skimmer', 'Kotoran dari dasar & permukaan tersedot ke filter.', (125, 175, 75, 125, -15, 20)),
    ('Ruang 1 · endap', 'Kotoran berat turun & mengendap di dasar.', (30, 90, FY0, FY1, 0, 100)),
    ('Ruang 2 · sikat', 'Sikat menahan kotoran halus yang melayang.', (90, 150, FY0, FY1, 0, 100)),
    ('Ruang 3 · bio', 'Bakteri baik di kaldnes mengurai amonia.', (150, 210, FY0, FY1, 0, 100)),
    ('Pompa → UV → kolam', 'Air jernih kembali lewat UV & air terjun.', (210, 270, FY0, FY1, 0, 130)),
]


def scene_run(img, t, lt):
    fill_p = ease_io(prog(lt, 0.2, 3.0))
    on = lt > 3.2
    koi_a = prog(lt, 2.6, 1.2)
    flow = prog(lt, 3.4, 1.0)
    si = int(clamp((lt - 3.6) / 4.0, 0, 4.999))
    sl = (lt - 3.6) - si * 4.0
    hl_a = 0 if lt < 3.6 else (prog(sl, 0, 0.3) * (1 - prog(sl, 3.6, 0.4)) if si < 4 else prog(sl, 0, 0.3))
    if lt > 23.6:
        hl_a = 0
    hl = STAGES[si][2] + (hl_a,)
    system(img, t, level=WL * fill_p, flevel=WL * fill_p, koi_a=koi_a, flow=flow, bubbles_on=on, fall=on, uv_on=on,
           kald_move=on, pump_on=on, sed=prog(lt, 4, 14) * 0.9, dirty=0.4 + 0.6 * prog(lt, 4, 4), hl=hl if lt > 3.6 else None)
    if lt > 3.6 and lt < 23.6:
        name, tip, box3 = STAGES[si]
        anchors = [((150, 100, 0), -380, -520), ((60, 340, 50), 40, 520), ((120, 340, 60), 60, 560),
                   ((180, 340, 60), 300, 380), ((186, 340, 125), 280, -360)]
        a3, dx, dy = anchors[si]
        label(img, f'{si + 1}. {tr(name)}', a3, dx, dy, prog(sl, 0.1, 0.3) * (1 - prog(sl, 3.6, 0.4)) if si < 4 else prog(sl, 0.1, 0.3))
        caption(img, 'LANGKAH 4', 'Sirkulasi berjalan', tip, 1)
    elif lt <= 3.6:
        caption(img, 'LANGKAH 4', 'Isi air & nyalakan', 'Air kolam & filter sama tinggi (sistem gravitasi).', prog(lt, 0.2, 0.5))
    else:
        caption(img, 'LANGKAH 4', 'Sirkulasi berjalan', 'Air kolam berputar ± 1× tiap 1–1,5 jam.', 1)


MATERIALS = [
    ('Bottom drain 3"', '1 unit'),
    ('Skimmer dinding 2"', '1 unit'),
    ('Pipa PVC 3" (± 3,3 m)', '1 batang'),
    ('Pipa PVC 2" (± 6 m)', '2 batang'),
    ('Pipa PVC 1½" (± 6,6 m)', '2 batang'),
    ('Elbow 3" · 2" · 1½"', '3 · 4 · 6 pcs'),
    ('Tee 2" + stop kran 2"', '3 + 4 pcs'),
    ('Sikat filter Ø15 × 60 cm', '16 pcs'),
    ('Media kaldnes', '± 100 L'),
    ('Pompa celup 5.000 L/jam', '1 unit'),
    ('Lampu UV 18 W', '1 unit'),
    ('Aerator 40 L/mnt + 4 batu', '1 set'),
    ('Lem PVC & seal tape', 'secukupnya'),
]


def scene_list(img, t, lt):
    text(img, 'Daftar Bahan', 1080, 520, 104, 'Black', WHITE, 'ct', prog(lt, 0.1, 0.4))
    text(img, 'Kolam 3 × 2 × 1 m  ·  filter 4 ruang', 1080, 660, 52, 'SemiBold', (240, 200, 160), 'ct', prog(lt, 0.3, 0.4))
    for i, (a, b) in enumerate(MATERIALS):
        y = 790 + i * 142
        p = prog(lt, 0.8 + i * 0.75, 0.4)
        if p <= 0:
            continue
        off = (1 - ease(p)) * -80
        rrect(img, 130 + off, y, 2030 + off, y + 120, 30, (30, 38, 48), 0.9 * p)
        text(img, f'{i + 1:02d}', 175 + off, y + 60, 46, 'ExtraBold', ORANGE, 'lm', p)
        text(img, a, 290 + off, y + 60, 52, 'Bold', WHITE, 'lm', p)
        text(img, b, 1990 + off, y + 60, 52, 'ExtraBold', (240, 170, 110), 'rm', p)
    caption(img, None, 'Angka = contoh hitungan', 'Cek spesifikasi produk & kondisi lapangan.', prog(lt, 0.4, 0.5))


def scene_end(img, t, lt):
    system(img, t, flow=0.7, bubbles_on=True, fall=True, uv_on=True, kald_move=True, pump_on=True, sed=0.9, dirty=1)
    text(img, 'Air jernih,', 1080, 560, 130, 'Black', WHITE, 'ct', prog(lt, 0.3, 0.6))
    text(img, 'koi sehat', 1080, 720, 130, 'Black', ORANGE, 'ct', prog(lt, 0.6, 0.6))
    caption(img, None, 'Kuras ruang 1 & 2 rutin', 'Buka kran kuras 1–2× seminggu, jangan cuci media bio dengan kaporit.', prog(lt, 0.8, 0.5))


SCENES = [scene_title, scene_cards, scene_dims, scene_step1, scene_step2, scene_step3, scene_run, scene_list, scene_end]


def render(t):
    img = background()
    i, lt, d = scene_of(t)
    SCENES[i](img, t, lt)
    k = min(prog(lt, 0, 0.35), 1 - prog(lt, d - 0.35, 0.35))
    if i == 0:
        k = min(prog(lt, 0, 0.6), 1 - prog(lt, d - 0.35, 0.35))
    if i == len(SCENES) - 1:
        k = min(prog(lt, 0, 0.35), 1 - prog(lt, d - 1.0, 1.0))
    if k < 1:
        img = (img.astype(np.float32) * k).astype(np.uint8)
    return img


# ---------------- sound timeline ----------------
def sfx():
    ev = [{'type': 'flow', 't': 0, 'dur': 6.0, 'vol': 0.22}, {'type': 'chime', 't': 0.9, 'vol': 0.2, 'pitch': 0.9}]
    for k in range(4):
        ev.append({'type': 'bubble', 't': 0.5 + k * 1.3, 'vol': 0.12, 'pitch': 1 + k * 0.1})
    g = G[1]
    for i in range(6):
        ev.append({'type': 'pop', 't': g + 0.5 + i * 0.55, 'vol': 0.2, 'pitch': 1.0 + i * 0.07})
    g = G[2]
    for k in range(3):
        ev.append({'type': 'tape', 't': g + 0.4 + k, 'vol': 0.22})
    for k in range(4):
        ev.append({'type': 'tick', 't': g + 4.0 + k * 0.35, 'vol': 0.15})
    ev.append({'type': 'tape', 't': g + 5.6, 'vol': 0.2})
    for k in range(4):
        ev.append({'type': 'pop', 't': g + 6.6 + k * 0.4, 'vol': 0.14, 'pitch': 1.1 + k * 0.08})
    ev.append({'type': 'chime', 't': g + 8.6, 'vol': 0.18})
    g = G[3]
    ev += [{'type': 'thunk', 't': g + 1.35, 'vol': 0.4}, {'type': 'clank', 't': g + 1.45, 'vol': 0.15}]
    for k in range(5):
        ev.append({'type': 'knock', 't': g + 2.0 + k * 0.8, 'vol': 0.2, 'pitch': 0.9 + k * 0.05})
    ev += [{'type': 'thunk', 't': g + 6.7, 'vol': 0.3}]
    for k in range(4):
        ev.append({'type': 'knock', 't': g + 7.2 + k * 0.75, 'vol': 0.2, 'pitch': 1.1})
    ev.append({'type': 'twist', 't': g + 10.2, 'vol': 0.25})
    g = G[4]
    for k in range(16):
        ev.append({'type': 'tok', 't': g + 0.6 + k * 0.28 + 0.2, 'vol': 0.16})
    ev.append({'type': 'pour', 't': g + 6.0, 'dur': 2.8, 'grain': 1, 'vol': 0.3})
    ev += [{'type': 'thunk', 't': g + 10.1, 'vol': 0.4}, {'type': 'clink', 't': g + 11.0, 'vol': 0.2}]
    g = G[5]
    for k in range(3):
        ev.append({'type': 'knock', 't': g + 0.7 + k * 0.45, 'vol': 0.2})
    ev.append({'type': 'clink', 't': g + 2.4, 'vol': 0.25, 'pitch': 1.2})
    for k in range(6):
        ev.append({'type': 'knock', 't': g + 2.8 + k * 0.55, 'vol': 0.18, 'pitch': 1.0 + 0.03 * k})
    ev.append({'type': 'thunk', 't': g + 6.8, 'vol': 0.25})
    for k in range(4):
        ev.append({'type': 'tok', 't': g + 7.2 + k * 0.6, 'vol': 0.12})
    for k in range(2):
        ev.append({'type': 'clink', 't': g + 9.8 + k * 0.3, 'vol': 0.15, 'pitch': 1.4})
    g = G[6]
    ev.append({'type': 'pour', 't': g + 0.2, 'dur': 3.2, 'grain': 0, 'vol': 0.35})
    ev.append({'type': 'switch', 't': g + 3.2, 'vol': 0.3})
    ev.append({'type': 'hum', 't': g + 3.3, 'dur': 20.5, 'vol': 0.05})
    ev.append({'type': 'flow', 't': g + 3.3, 'dur': 21.0, 'vol': 0.28})
    for k in range(40):
        ev.append({'type': 'bubble', 't': g + 3.6 + k * 0.5 + (k % 3) * 0.13, 'vol': 0.08, 'pitch': 0.8 + (k * 7 % 5) * 0.12})
    for k in range(5):
        ev.append({'type': 'chime', 't': g + 3.6 + k * 4, 'vol': 0.1, 'pitch': 1 + k * 0.12})
    g = G[7]
    ev.append({'type': 'flow', 't': g, 'dur': 14, 'vol': 0.08})
    for i in range(len(MATERIALS)):
        ev.append({'type': 'tick', 't': g + 0.8 + i * 0.75, 'vol': 0.16})
    ev.append({'type': 'chime', 't': g + 0.8 + len(MATERIALS) * 0.75, 'vol': 0.22})
    g = G[8]
    ev.append({'type': 'flow', 't': g, 'dur': 6, 'vol': 0.22})
    for k in range(6):
        ev.append({'type': 'bubble', 't': g + 0.4 + k * 0.8, 'vol': 0.1, 'pitch': 0.9 + k * 0.1})
    ev.append({'type': 'chime', 't': g + 0.6, 'vol': 0.25})
    return ev


# ---------------- entry points ----------------
def main():
    mode = sys.argv[1]
    if mode == 'still':
        out = sys.argv[2]
        ts = [float(x) for x in sys.argv[3:]]
        ims = [cv2.resize(render(t), (720, 1280), interpolation=cv2.INTER_AREA) for t in ts]
        Image.fromarray(np.hstack(ims)).save(out)
    elif mode == 'full':
        t = float(sys.argv[3])
        Image.fromarray(render(t)).save(sys.argv[2])
    elif mode == 'chunk':
        a, b, out = int(sys.argv[2]), int(sys.argv[3]), sys.argv[4]
        part = out.replace('.mp4', '.part.mp4')
        ff = subprocess.Popen(['ffmpeg', '-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgb24', '-s', f'{W}x{H}', '-r', str(FPS),
                               '-i', '-', '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-pix_fmt', 'yuv420p', '-g', '30', part],
                              stdin=subprocess.PIPE)
        for f in range(a, b):
            ff.stdin.write(render(f / FPS).tobytes())
            if f % 150 == 0:
                print(f'frame {f}', flush=True)
        ff.stdin.close()
        if ff.wait() == 0:
            os.replace(part, out)
    elif mode == 'sfx':
        json.dump({'duration': DUR, 'events': sfx()}, open(sys.argv[2], 'w'))


if __name__ == '__main__':
    main()
