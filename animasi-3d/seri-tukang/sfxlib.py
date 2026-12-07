# Pustaka efek suara sintetis (numpy saja, tanpa sampel/lisensi) untuk seri tukang.
import wave
import numpy as np

SR = 44100
rng = np.random.default_rng(7)


class Mix:
    def __init__(self, total):
        self.N = int(total * SR); self.L = np.zeros(self.N); self.R = np.zeros(self.N); self.total = total

    def add(self, sig, t, gain=1.0, pan=0.0):
        i = int(t * SR); j = min(self.N, i + len(sig))
        if j <= i or i < 0: return
        s = sig[:j - i] * gain
        self.L[i:j] += s * np.sqrt((1 - pan) / 2); self.R[i:j] += s * np.sqrt((1 + pan) / 2)

    def save(self, path='sfx.wav', amb=0.02):
        a = bandnoise(self.total, 60, 400) * amb; self.L += a; self.R += a
        st = np.stack([self.L, self.R], 1); st /= np.abs(st).max() / 0.9
        with wave.open(path, 'wb') as w:
            w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
        print(path, self.total, 's')


def tt(d): return np.arange(int(d * SR)) / SR


def bandnoise(d, lo, hi):
    n = rng.standard_normal(max(2, int(d * SR))); f = np.fft.rfft(n); fr = np.fft.rfftfreq(len(n), 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0; out = np.fft.irfft(f, len(n)); return out / (np.abs(out).max() + 1e-9)


def fade(s, a=0.01, r=0.05):
    t = np.arange(len(s)) / SR; d = len(s) / SR
    return s * np.minimum(1, t / max(a, 1e-4)) * np.minimum(1, (d - t) / max(r, 1e-4))


def clank(base=420, d=1.2, bright=1.0):
    """Besi beradu: parsial inharmonik + derau singkat."""
    t = tt(d); s = np.zeros_like(t)
    for k, (r, a, dec) in enumerate([(1, 1, 5), (2.76, .6, 7), (5.4, .4, 10), (8.93, .25, 14), (13.3, .15, 20)]):
        s += a * np.sin(2 * np.pi * base * r * t + k) * np.exp(-dec * t)
    s += bright * 0.8 * bandnoise(d, 1500, 9000) * np.exp(-60 * t)
    return s / np.abs(s).max()


def thud(d=0.25, f=90):
    t = tt(d); return np.sin(2 * np.pi * f * t * (1 - t)) * np.exp(-18 * t) + 0.3 * bandnoise(d, 80, 600) * np.exp(-30 * t)


def scrape(d, lo=900, hi=5000, rate=13):
    t = tt(d); return fade(bandnoise(d, lo, hi) * (0.6 + 0.4 * np.sin(2 * np.pi * rate * t)), 0.05, 0.08)


def creak(d):
    t = tt(d); f = 140 + 60 * t / d
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * rng.random(len(t)))
    return fade(s * 0.4, 0.05, 0.05)


def tick():
    """Kawat bendrat dipuntir: 3 klik cepat."""
    out = np.zeros(int(0.12 * SR))
    for k, o in enumerate([0, 0.035, 0.07]):
        c = bandnoise(0.02, 2500, 8000) * np.exp(-250 * tt(0.02)); i = int(o * SR); out[i:i + len(c)] += c * (1 - 0.2 * k)
    return out


def ding():
    t = tt(2.5)
    a = sum(g * np.sin(2 * np.pi * f * t) * np.exp(-dk * t) for f, g, dk in [(1046.5, 1, 1.6), (1568, .6, 2.2), (2093, .3, 3)])
    b = sum(g * np.sin(2 * np.pi * f * t) * np.exp(-dk * t) for f, g, dk in [(1318.5, 1, 1.6), (1975.5, .5, 2.4)])
    s2 = np.zeros_like(a); i = int(0.12 * SR); s2[i:] = b[:-i]
    return (0.6 * a + 0.8 * s2) / 2


def small_ding(f=1760):
    t = tt(0.8); return (np.sin(2 * np.pi * f * t) + 0.3 * np.sin(2 * np.pi * f * 2.7 * t)) * np.exp(-6 * t)


def knock(f=650, d=0.18):
    """Ketukan kayu/palu ke papan."""
    t = tt(d); s = sum(a * np.sin(2 * np.pi * f * r * t) * np.exp(-dk * t) for r, a, dk in [(1, 1, 35), (1.58, .5, 45), (2.31, .3, 60)])
    return s + 0.6 * bandnoise(d, 1000, 6000) * np.exp(-200 * t)


def rubber(f=170, d=0.2):
    """Palu karet: tumpul, tanpa dering."""
    t = tt(d); return np.sin(2 * np.pi * f * t) * np.exp(-30 * t) + 0.4 * bandnoise(d, 100, 1200) * np.exp(-60 * t)


def block_land(d=0.3):
    """Blok hebel diletakkan: dentum tumpul + pasir halus."""
    t = tt(d); return thud(d, 110) + 0.25 * bandnoise(d, 800, 4000) * np.exp(-25 * t)


def concrete_tap():
    t = tt(0.12); return bandnoise(0.12, 400, 3000) * np.exp(-60 * t) + 0.5 * np.sin(2 * np.pi * 320 * t) * np.exp(-40 * t)


def plastic_clack():
    t = tt(0.1); return bandnoise(0.1, 1500, 7000) * np.exp(-90 * t) + 0.5 * np.sin(2 * np.pi * 1200 * t) * np.exp(-70 * t)


def slosh(d):
    """Adukan beton dituang: derau rendah bergelombang + gelembung."""
    t = tt(d); base = bandnoise(d, 80, 900)
    am = 0.55 + 0.45 * np.abs(np.sin(2 * np.pi * 3.3 * t + 2 * np.sin(2 * np.pi * 0.9 * t)))
    s = base * am
    for _ in range(int(d * 9)):
        o = rng.uniform(0, d - 0.08); f0 = rng.uniform(180, 420); bt = tt(0.07)
        b = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 3 * bt)) / SR) * np.exp(-40 * bt); i = int(o * SR); s[i:i + len(b)] += 0.35 * b
    return fade(s, 0.08, 0.2)


def squelch():
    t = tt(0.18); f = 300 - 900 * t
    return bandnoise(0.18, 100, 1500) * np.exp(-15 * t) * 0.7 + 0.4 * np.sin(2 * np.pi * np.cumsum(np.maximum(f, 80)) / SR) * np.exp(-20 * t)


def spray(d):
    t = tt(d); return fade(bandnoise(d, 2000, 11000) * (0.8 + 0.2 * np.sin(2 * np.pi * 7 * t)), 0.1, 0.3)


def clock(d, n):
    out = np.zeros(int(d * SR))
    for k in range(n):
        c = (bandnoise(0.03, 3000, 9000) * np.exp(-200 * tt(0.03))) * (1 if k % 2 else 0.7); i = int(k * d / n * SR); out[i:i + len(c)] += c
    return out


def clatter(n=4, f=520):
    out = np.zeros(int(0.6 * SR))
    for k in range(n):
        s = knock(f * rng.uniform(0.8, 1.3), 0.2) * (1 - 0.18 * k); i = int((k * 0.09 + rng.uniform(0, 0.03)) * SR); out[i:i + len(s)] += s
    return out


def screw(d=0.22):
    """Bor sekrup baja ringan: dengung motor naik + derit logam."""
    t = tt(d); f = 380 + 260 * t / d
    saw = 2 * ((np.cumsum(f) / SR) % 1) - 1
    return fade(0.5 * saw + 0.5 * bandnoise(d, 1500, 7000) * (0.5 + 0.5 * np.sin(2 * np.pi * 45 * t)), 0.02, 0.04)


def crinkle(d, dens=180):
    """Aluminium foil dibentangkan: kresek-kresek."""
    out = 0.15 * bandnoise(d, 3000, 12000) * (0.5 + 0.5 * np.abs(np.sin(2 * np.pi * 2.3 * np.arange(int(d * SR)) / SR)))
    for _ in range(int(d * dens)):
        c = bandnoise(0.008, 2500, 11000) * np.exp(-500 * tt(0.008)) * rng.uniform(0.2, 1); i = int(rng.uniform(0, d - 0.01) * SR); out[i:i + len(c)] += c
    return fade(out, 0.05, 0.1)


def clink(f=None):
    """Genteng tanah liat/keramik diletakkan: denting pendek."""
    f = f or rng.uniform(1800, 2600); t = tt(0.18)
    return (np.sin(2 * np.pi * f * t) + 0.5 * np.sin(2 * np.pi * f * 2.3 * t)) * np.exp(-35 * t) + 0.6 * bandnoise(0.18, 2000, 9000) * np.exp(-120 * t) + 0.4 * thud(0.18, 160)


def whoosh(d=0.9):
    t = tt(d); env = np.sin(np.pi * t / d) ** 2
    return bandnoise(d, 300, 2500) * env * 0.6


def buzzer(d=0.75):
    """Bunyi 'salah': dua dengung kasar."""
    t = tt(d); sq = np.sign(np.sin(2 * np.pi * 140 * t)) + np.sign(np.sin(2 * np.pi * 147 * t))
    gate = ((t % 0.37) < 0.3).astype(float)
    return fade(0.5 * sq * gate, 0.01, 0.05)


def crack(d=0.9):
    """Beton retak: letupan tajam + gemuruh rendah."""
    out = 0.5 * bandnoise(d, 40, 250) * np.exp(-4 * tt(d))
    for k in range(6):
        c = bandnoise(0.03, 1500, 9000) * np.exp(-150 * tt(0.03)) * rng.uniform(0.5, 1); i = int(rng.uniform(0, d * 0.7) * SR); out[i:i + len(c)] += c
    return out


def sizzle(d):
    return fade(bandnoise(d, 4000, 10000) * 0.3, 0.3, 0.3)


def soak(d):
    """Air semen meresap ke tanah: gemericik pelan."""
    s = 0.4 * bandnoise(d, 150, 1200)
    for _ in range(int(d * 6)):
        bt = tt(0.06); f0 = rng.uniform(250, 500); b = np.sin(2 * np.pi * np.cumsum(f0 * (1 + 2 * bt)) / SR) * np.exp(-50 * bt); i = int(rng.uniform(0, d - 0.07) * SR); s[i:i + len(b)] += 0.4 * b
    return fade(s, 0.3, 0.4)
