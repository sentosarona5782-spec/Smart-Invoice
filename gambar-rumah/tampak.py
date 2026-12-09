"""Gambar tampak depan & samping rumah (satuan cm, kertas A3, skala 1:50)."""
import math
import sys
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt
from matplotlib.backends.backend_pdf import PdfPages
from matplotlib.patches import Polygon, Rectangle

# ---------------- Data bangunan (cm) ----------------
W = 1285            # lebar bangunan (denah 85+250+165+400+385)
D = 1000            # kedalaman bangunan
SET = 155           # mundur massa utama dari muka depan (teras/carport)
H_GATE = 200        # tinggi gerbang
H_LIS = 300         # tinggi atas lisplang beton
T_LIS = 30          # tebal lisplang
H_WALL = 400        # tinggi dinding / ring balok
SLOPE = 30          # derajat
OV_EAVE = 60        # overstek atap (horizontal)
OV_GABLE = 30       # tritisan di ujung pelana
OV_LIS = 30         # tonjolan lisplang
T_ROOF = 12         # tebal penutup atap (vertikal)
tan = math.tan(math.radians(SLOPE))
SPAN = D - SET
H_RIDGE = H_WALL + SPAN / 2 * tan          # bawah nok
Y_RIDGE = SET + SPAN / 2
H_EAVE = H_WALL - OV_EAVE * tan            # bawah ujung tritisan
H_TOP = H_RIDGE + T_ROOF                   # puncak atap

SCALE = 50
MM = 1 / SCALE * 10   # cm -> mm kertas

LW_THICK, LW_MED, LW_THIN, LW_HAIR = 1.4, 0.8, 0.45, 0.25


class Sheet:
    def __init__(self, title, sheet_no):
        self.fig = plt.figure(figsize=(420 / 25.4, 297 / 25.4))
        self.ax = self.fig.add_axes([0, 0, 1, 1])
        self.ax.set_xlim(0, 420)
        self.ax.set_ylim(0, 297)
        self.ax.axis("off")
        self.title, self.no = title, sheet_no
        self.frame()

    def frame(self):
        ax = self.ax
        ax.add_patch(Rectangle((10, 10), 400, 277, fill=False, lw=LW_MED))
        ax.add_patch(Rectangle((10, 10), 400, 32, fill=False, lw=LW_MED))
        for x in (150, 260, 340, 385):
            ax.plot([x, x], [10, 42], color="k", lw=LW_THIN)
        ax.text(80, 30, "RUMAH IBU HENI", ha="center", fontsize=11, weight="bold")
        ax.text(80, 21, "TAMAN KAPUK REGENCY", ha="center", fontsize=9)
        ax.text(205, 33, "JUDUL GAMBAR", ha="center", fontsize=6)
        ax.text(205, 22, self.title, ha="center", fontsize=11, weight="bold")
        ax.text(205, 14, f"SKALA 1:{SCALE}  |  SATUAN: cm", ha="center", fontsize=6.5)
        ax.text(300, 33, "DIGAMBAR", ha="center", fontsize=6)
        ax.text(300, 22, "Rona Sentosa", ha="center", fontsize=9)
        ax.text(362.5, 33, "KERTAS", ha="center", fontsize=6)
        ax.text(362.5, 22, "A3", ha="center", fontsize=10, weight="bold")
        ax.text(397.5, 33, "NO.", ha="center", fontsize=6)
        ax.text(397.5, 20, self.no, ha="center", fontsize=13, weight="bold")

    def set_origin(self, ox, oy):
        self.ox, self.oy = ox, oy

    def P(self, x, z):
        return (self.ox + x * MM, self.oy + z * MM)

    def poly(self, pts, lw=LW_MED, fc="none", ec="k", z=2, hatch=None):
        self.ax.add_patch(Polygon([self.P(*p) for p in pts], closed=True, fc=fc, ec=ec,
                                  lw=lw, zorder=z, hatch=hatch))

    def rect(self, x0, z0, x1, z1, **kw):
        self.poly([(x0, z0), (x1, z0), (x1, z1), (x0, z1)], **kw)

    def line(self, x0, z0, x1, z1, lw=LW_THIN, z=3, color="k", ls="-"):
        a, b = self.P(x0, z0), self.P(x1, z1)
        self.ax.plot([a[0], b[0]], [a[1], b[1]], color=color, lw=lw, zorder=z, ls=ls,
                     solid_capstyle="butt")

    def text(self, x, z, s, size=6, rot=0, ha="center", va="center", **kw):
        p = self.P(x, z)
        self.ax.text(p[0], p[1], s, fontsize=size, rotation=rot, ha=ha, va=va, zorder=6, **kw)

    # ---- garis ukur ----
    def _tick(self, x, z):
        d = 1.2 / MM
        self.line(x - d, z - d, x + d, z + d, lw=LW_MED, z=5)

    def dim_h(self, xs, z, ext_from=None, label_off=1.8):
        """Rantai ukuran horizontal pada ketinggian z; xs = titik-titik."""
        self.line(xs[0] - 2 / MM, z, xs[-1] + 2 / MM, z, lw=LW_HAIR, z=5)
        for x in xs:
            self._tick(x, z)
            if ext_from is not None:
                gap = 1.5 / MM if z < ext_from else -1.5 / MM
                self.line(x, ext_from - gap, x, z + (-1.5 / MM if z < ext_from else 1.5 / MM),
                          lw=LW_HAIR, z=5)
        for a, b in zip(xs, xs[1:]):
            self.text((a + b) / 2, z + label_off / MM, f"{b - a:g}", size=6)

    def dim_v(self, zs, x, ext_from=None, label_off=-1.8, fmt="{:g}"):
        self.line(x, zs[0] - 2 / MM, x, zs[-1] + 2 / MM, lw=LW_HAIR, z=5)
        for z in zs:
            self._tick(x, z)
            if ext_from is not None:
                s = 1 if x > ext_from else -1
                self.line(ext_from + s * 1.5 / MM, z, x + s * 1.5 / MM, z, lw=LW_HAIR, z=5)
        for a, b in zip(zs, zs[1:]):
            self.text(x + label_off / MM, (a + b) / 2, fmt.format(round(b - a, 1)), size=6, rot=90)

    def level(self, x, z, label):
        """Tanda peil (segitiga) dengan teks elevasi."""
        px, pz = self.P(x, z)
        s = 1.6
        self.ax.add_patch(Polygon([(px, pz), (px - s, pz + s * 1.4), (px + s, pz + s * 1.4)],
                                  closed=True, fc="k", ec="k", zorder=6))
        self.ax.plot([px - s, px + 18], [pz + s * 1.4] * 2, color="k", lw=LW_HAIR, zorder=6)
        self.ax.text(px + 2.5, pz + s * 1.4 + 0.8, label, fontsize=6, ha="left", va="bottom", zorder=6)

    def caption(self, x, z, title, sub):
        p = self.P(x, z)
        self.ax.text(p[0], p[1], title, fontsize=12, weight="bold", ha="center")
        self.ax.plot([p[0] - 30, p[0] + 30], [p[1] - 1.5] * 2, color="k", lw=LW_MED)
        self.ax.text(p[0], p[1] - 6, sub, fontsize=7, ha="center")


# ---------------- pola ----------------
def roster(s, x0, z0, x1, z1, cell=20):
    s.rect(x0, z0, x1, z1, lw=LW_MED, fc="#d9d9d9", z=3)
    nx = max(1, round((x1 - x0) / cell))
    nz = max(1, round((z1 - z0) / cell))
    cw, ch = (x1 - x0) / nx, (z1 - z0) / nz
    m = 3
    for i in range(nx):
        for j in range(nz):
            s.rect(x0 + i * cw + m, z0 + j * ch + m, x0 + (i + 1) * cw - m, z0 + (j + 1) * ch - m,
                   lw=LW_HAIR, fc="#6e6e6e", z=4)


def gate(s, x0, x1, h=H_GATE, slats=(0.25, 0.3, 0.35, 0.6, 0.65, 0.7)):
    s.rect(x0, 0, x1, h, lw=LW_MED, fc="#505050", z=4)
    s.rect(x0 + 5, 5, x1 - 5, h - 5, lw=LW_HAIR, fc="#5e5e5e", z=4)
    for f in slats:
        x = x0 + (x1 - x0) * f
        s.line(x, 10, x, h - 10, lw=LW_THIN, color="#bdbdbd", z=5)


def window(s, u0, z0, u1, z1, split=True):
    u0, u1 = min(u0, u1), max(u0, u1)
    s.rect(u0, z0, u1, z1, lw=LW_MED, fc="#cfe3ef", z=4)
    s.rect(u0 + 5, z0 + 5, u1 - 5, z1 - 5, lw=LW_HAIR, fc="none", z=4)
    if split:
        s.line((u0 + u1) / 2, z0 + 5, (u0 + u1) / 2, z1 - 5, lw=LW_THIN, z=5)


def roof_tiles_front(s):
    s.rect(-OV_GABLE, H_EAVE, W + OV_GABLE, H_TOP, lw=LW_MED, fc="#4a4a4a", z=3)
    s.rect(-OV_GABLE, H_EAVE, W + OV_GABLE, H_EAVE + T_ROOF, lw=LW_THIN, fc="#2b2b2b", z=4)
    z = H_EAVE + T_ROOF + 14
    while z < H_TOP - 4:
        s.line(-OV_GABLE, z, W + OV_GABLE, z, lw=LW_HAIR, color="#9a9a9a", z=4)
        z += 14
    s.line(-OV_GABLE, H_TOP, W + OV_GABLE, H_TOP, lw=LW_MED, z=5)


# ---------------- TAMPAK DEPAN ----------------
def tampak_depan(pdf):
    s = Sheet("TAMPAK DEPAN", "01")
    s.set_origin(64, 82)
    # tanah
    s.line(-120, 0, W + 120, 0, lw=LW_THICK, z=7)
    for i in range(-120, W + 120, 25):
        s.line(i, 0, i - 12, -12, lw=LW_HAIR, z=2)
    roof_tiles_front(s)
    # dinding massa utama di atas kanopi
    s.rect(0, H_LIS, W, H_EAVE, lw=LW_MED, fc="#b7ad9f", z=3)
    # lisplang beton
    s.rect(-OV_LIS, H_LIS - T_LIS, W + OV_LIS, H_LIS, lw=LW_MED, fc="#f2f2ee", z=5)
    # latar carport (dinding belakang) & plafon
    s.rect(30, 0, 600, H_LIS - T_LIS, lw=LW_THIN, fc="#cbc3b8", z=2)
    s.rect(0, 0, 30, H_LIS - T_LIS, lw=LW_MED, fc="#b7ad9f", z=3)       # kolom kiri
    gate(s, 30, 480)                                                   # gerbang geser
    gate(s, 480, 600, slats=(0.4, 0.5, 0.6))                           # pintu orang
    roster(s, 600, 0, 800, H_LIS - T_LIS)                              # dinding roster
    s.rect(800, 0, W, H_LIS - T_LIS, lw=LW_MED, fc="#b7ad9f", z=3)      # dinding kamar depan
    roster(s, 840, 90, W - 40, 240)                                    # jendela roster
    # lampu dinding
    s.rect(815, 190, 825, 215, lw=LW_THIN, fc="#222", z=5)
    # garis ukur horizontal
    s.dim_h([0, 30, 480, 600, 800, W], -40, ext_from=0)
    s.dim_h([-OV_LIS, 0, W, W + OV_LIS], -85, ext_from=0)
    s.text(W / 2, -110, f"LEBAR BANGUNAN {W} cm", size=6.5)
    s.dim_h([840, W - 40], 60, label_off=1.8)
    # garis ukur vertikal kiri
    s.dim_v([0, H_GATE], -80, ext_from=0)
    s.dim_v([0, H_LIS - T_LIS, H_LIS, H_WALL], -150, ext_from=-OV_LIS)
    # garis ukur vertikal kanan
    s.dim_v([0, H_LIS, H_WALL, round(H_TOP, 1)], W + 90, ext_from=W + OV_GABLE, label_off=1.8)
    s.dim_v([0, 90, 240], W + 45, ext_from=W - 40, label_off=1.8)
    # peil
    lx = W + 140
    for z, lab in [(0, "±0.00 (lantai/tanah)"), (H_GATE, "+2.00 atas gerbang"),
                   (H_LIS, "+3.00 atas lisplang beton"), (H_WALL, "+4.00 ring balok"),
                   (H_TOP, f"+{H_TOP/100:.2f} puncak nok")]:
        s.level(lx, z, lab)
    # keterangan
    s.text(255, 100, "GERBANG GESER BESI\nTINGGI 200", size=5.5, color="w")
    s.text(700, 135, "DINDING\nROSTER", size=5.5, color="w",
           bbox=dict(fc="#333", ec="none", pad=1))
    s.text(W / 2, (H_EAVE + H_TOP) / 2, "ATAP PELANA GENTENG  •  KEMIRINGAN 30°",
           size=6.5, color="w")
    s.text(W / 2, H_LIS - T_LIS / 2, "LISPLANG BETON", size=5.5)
    s.caption(W / 2, H_TOP + 70, "TAMPAK DEPAN", f"SKALA 1:{SCALE}")
    pdf.savefig(s.fig)
    return s.fig


# ---------------- TAMPAK SAMPING ----------------
def tampak_samping(pdf, side):
    """side='kiri' dilihat dari sisi garasi (x=0); 'kanan' dari sisi kamar tidur."""
    left = side == "kiri"
    s = Sheet(f"TAMPAK SAMPING {side.upper()}", "02" if left else "03")
    s.set_origin(110, 82)
    # u = koordinat horizontal kertas. Kiri: depan ada di kanan gambar.
    U0 = -OV_LIS - 0
    def u(y):
        return (D + OV_EAVE - y) if left else (y + OV_LIS)
    def U(pts):
        return [(u(y), z) for y, z in pts]
    ymin, ymax = -OV_LIS, D + OV_EAVE
    s.line(min(u(ymin), u(ymax)) - 120, 0, max(u(ymin), u(ymax)) + 120, 0, lw=LW_THICK, z=7)
    for i in range(int(min(u(ymin), u(ymax))) - 120, int(max(u(ymin), u(ymax))) + 120, 25):
        s.line(i, 0, i - 12, -12, lw=LW_HAIR, z=2)
    # dinding pelana
    s.poly(U([(SET, 0), (D, 0), (D, H_WALL), (Y_RIDGE, H_RIDGE), (SET, H_WALL)]),
           lw=LW_MED, fc="#b7ad9f", z=3)
    # atap (profil pelana dengan tritisan)
    y_e0, y_e1 = SET - OV_EAVE, D + OV_EAVE
    s.poly(U([(y_e0, H_EAVE), (Y_RIDGE, H_RIDGE), (y_e1, H_EAVE),
              (y_e1, H_EAVE + T_ROOF), (Y_RIDGE, H_TOP), (y_e0, H_EAVE + T_ROOF)]),
           lw=LW_MED, fc="#3a3a3a", z=5)
    # listplang kayu/papan ujung atap
    # massa depan di bawah kanopi
    if left:
        s.rect(u(0), 0, u(30), H_LIS - T_LIS, lw=LW_MED, fc="#b7ad9f", z=3)   # kolom depan
        s.rect(u(0), 0, u(5), H_GATE, lw=LW_MED, fc="#505050", z=4)          # tebal gerbang
        # bukaan carport di sisi kiri
        s.rect(u(SET), 0, u(525), H_LIS - T_LIS, lw=LW_MED, fc="#e8e4dc", z=4)
        s.text(u((SET + 525) / 2), 130, "BUKAAN\nCARPORT", size=5.5)
        window(s, u(620), 90, u(760), 240)        # K. tidur utama
        window(s, u(880), 180, u(940), 240, split=False)   # KM/WC
        wins = [(SET, 525), (620, 760), (880, 940)]
    else:
        s.rect(u(0), 0, u(SET), H_LIS - T_LIS, lw=LW_MED, fc="#b7ad9f", z=3)  # blok kamar depan
        window(s, u(200), 90, u(340), 240)        # K. tidur depan
        window(s, u(410), 180, u(470), 240, split=False)   # KM/WC
        window(s, u(580), 90, u(720), 240)        # K. tidur belakang
        window(s, u(830), 120, u(950), 240)       # dapur
        wins = [(200, 340), (410, 470), (580, 720), (830, 950)]
    # lisplang beton (profil)
    s.rect(u(-OV_LIS), H_LIS - T_LIS, u(SET), H_LIS, lw=LW_MED, fc="#f2f2ee", z=6)
    # ---- ukuran horizontal ----
    def chain(ys, z, ext=True):
        xs = sorted(u(y) for y in ys)
        s.dim_h(xs, z, ext_from=0 if ext else None)
    chain([0, SET, D], -40)
    chain([-OV_LIS, 0, D], -85)
    edges = [0]
    for a, b in wins:
        edges += [a, b]
    edges.append(D)
    chain(sorted(set(edges)), -130)
    chain([y_e0, SET, Y_RIDGE, D, y_e1], H_TOP + 40, ext=False)
    # ---- ukuran vertikal ----
    outer = max(u(ymin), u(ymax)) + 60
    s.dim_v([0, H_LIS - T_LIS, H_LIS, H_WALL, round(H_TOP, 1)], outer,
            ext_from=outer - 60, label_off=1.8)
    s.dim_v([0, 90, 240], min(u(ymin), u(ymax)) - 50, ext_from=min(u(ymin), u(ymax)),
            label_off=-1.8)
    # sudut kemiringan 30 derajat (busur di kaki atap sisi belakang)
    from matplotlib.patches import Arc
    cx, cz = s.P(u(D), H_WALL)
    sgn = -1 if left else 1          # arah "ke dalam" bangunan pada kertas
    s.line(u(D), H_WALL, u(D) - sgn * 140, H_WALL, lw=LW_HAIR, z=6, ls="--")
    r = 22
    if left:
        th1, th2 = 0, SLOPE
    else:
        th1, th2 = 180 - SLOPE, 180
    s.ax.add_patch(Arc((cx, cz), 2 * r, 2 * r, theta1=th1, theta2=th2, lw=LW_THIN, zorder=6))
    s.text(u(D) - sgn * 150, H_WALL + 20, "30°", size=7, weight="bold")
    # peil
    lx = max(u(ymin), u(ymax)) + 110
    for z, lab in [(0, "±0.00"), (H_LIS, "+3.00 lisplang"), (H_WALL, "+4.00 ring balok"),
                   (H_TOP, f"+{H_TOP/100:.2f} nok")]:
        s.level(lx, z, lab)
    s.text(u(Y_RIDGE), H_WALL + 90, "DINDING\nPELANA", size=6)
    s.text(u((y_e0 + Y_RIDGE) / 2) , (H_EAVE + H_RIDGE) / 2 + 50, "ATAP PELANA 30°", size=6.5,
           rot=(SLOPE if not left else -SLOPE))
    mid = (u(ymin) + u(ymax)) / 2
    s.caption(mid, H_TOP + 110, f"TAMPAK SAMPING {side.upper()}", f"SKALA 1:{SCALE}")
    s.text(u(-OV_LIS), -165, "DEPAN", size=6.5, weight="bold")
    s.text(u(D + OV_EAVE), -165, "BELAKANG", size=6.5, weight="bold")
    pdf.savefig(s.fig)
    return s.fig


if __name__ == "__main__":
    out = sys.argv[1] if len(sys.argv) > 1 else "tampak-rumah.pdf"
    with PdfPages(out) as pdf:
        figs = [tampak_depan(pdf), tampak_samping(pdf, "kiri"), tampak_samping(pdf, "kanan")]
    for i, f in enumerate(figs, 1):
        f.savefig(out.replace(".pdf", f"-{i:02d}.png"), dpi=110)
    print(f"H_EAVE={H_EAVE:.1f} H_RIDGE={H_RIDGE:.1f} H_TOP={H_TOP:.1f}")
