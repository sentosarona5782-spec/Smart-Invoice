# Sintesis efek suara (gratis, tanpa sampel) yang disamakan dengan events.json -> sfx.wav
import json, wave
import numpy as np

SR = 44100
E = json.load(open('events.json'))
N = int(E['total'] * SR)
L = np.zeros(N); R = np.zeros(N)
rng = np.random.default_rng(7)

def add(sig, t, gain=1.0, pan=0.0):
    i = int(t * SR); j = min(N, i + len(sig))
    if j <= i: return
    s = sig[:j - i] * gain
    L[i:j] += s * np.sqrt((1 - pan) / 2); R[i:j] += s * np.sqrt((1 + pan) / 2)

def tt(d): return np.arange(int(d * SR)) / SR

def bandnoise(d, lo, hi):
    n = rng.standard_normal(int(d * SR)); f = np.fft.rfft(n); fr = np.fft.rfftfreq(len(n), 1 / SR)
    f[(fr < lo) | (fr > hi)] = 0; out = np.fft.irfft(f, len(n)); return out / (np.abs(out).max() + 1e-9)

def clank(base=420, d=1.2, bright=1.0):
    """Besi beradu: parsial inharmonik + ledakan derau singkat."""
    t = tt(d); s = np.zeros_like(t)
    for k, (r, a, dec) in enumerate([(1, 1, 5), (2.76, .6, 7), (5.4, .4, 10), (8.93, .25, 14), (13.3, .15, 20)]):
        s += a * np.sin(2 * np.pi * base * r * t + k) * np.exp(-dec * t)
    s += bright * 0.8 * bandnoise(d, 1500, 9000) * np.exp(-60 * t)
    return s / np.abs(s).max()

def thud(d=0.25):
    t = tt(d); return np.sin(2 * np.pi * 90 * t * (1 - t)) * np.exp(-18 * t) + 0.3 * bandnoise(d, 80, 600) * np.exp(-30 * t)

def scrape(d):
    t = tt(d); env = np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.08)
    return bandnoise(d, 900, 5000) * env * (0.6 + 0.4 * np.sin(2 * np.pi * 13 * t))

def grinder(d):
    t = tt(d); env = np.minimum(1, t / 0.15) * np.minimum(1, (d - t) / 0.2)
    f0 = 2600 + 200 * np.sin(2 * np.pi * 3 * t)
    whine = np.sin(2 * np.pi * np.cumsum(f0) / SR) + 0.4 * np.sin(2 * np.pi * np.cumsum(f0 * 2.01) / SR)
    return (0.5 * whine + 0.9 * bandnoise(d, 2500, 11000) + 0.3 * bandnoise(d, 150, 500)) * env

def creak(d):
    t = tt(d); f = 140 + 60 * t / d
    s = np.sign(np.sin(2 * np.pi * np.cumsum(f) / SR)) * (0.5 + 0.5 * rng.random(len(t)))
    return s * 0.4 * np.minimum(1, t / 0.05) * np.minimum(1, (d - t) / 0.05)

def tick():
    """Kawat bendrat dipuntir: 3 klik cepat."""
    out = np.zeros(int(0.12 * SR))
    for k, o in enumerate([0, 0.035, 0.07]):
        c = bandnoise(0.02, 2500, 8000) * np.exp(-250 * tt(0.02)); i = int(o * SR); out[i:i + len(c)] += c * (1 - 0.2 * k)
    return out

def ding():
    t = tt(2.5); s = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-dk * t) for f, a, dk in [(1046.5, 1, 1.6), (1568, .6, 2.2), (2093, .3, 3)])
    s2 = np.zeros_like(s); i = int(0.12 * SR); s2[i:] = s[:-i] * 1.2  # dua nada naik
    t2 = t; up = sum(a * np.sin(2 * np.pi * f * t2) * np.exp(-dk * t2) for f, a, dk in [(1318.5, 1, 1.6), (1975.5, .5, 2.4)])
    s2[i:] = up[:-i]; return (0.6 * s + 0.8 * s2) / 2

# 1) besi masuk (gesekan di lantai) + berhenti
add(scrape(0.8), 0.6, 0.35, -0.4); add(clank(380, 0.8, 0.6), E['slide_in'], 0.45)
# 2) potong gerinda + potongan jatuh
add(grinder(E['cut'][1] - E['cut'][0] + 0.2), E['cut'][0] - 0.1, 0.42, 0.5)
add(clank(900, 0.6), E['offcut_land'], 0.35, 0.6); add(clank(1100, 0.4), E['offcut_land'] + 0.18, 0.15, 0.6)
# 3) tekuk: derit lalu "klunk" tiap sudut
prev = E['bend'][0]
for c in E['bend_corners']:
    add(creak(c - prev - 0.05), prev + 0.05, 0.12); add(clank(300, 0.6, 0.5), c, 0.5); add(thud(), c, 0.4); prev = c
# 4) kotak jatuh ke tempat / digeser masuk
for i, a in enumerate(E['xloops']): add(clank(330 + 25 * i, 1.0), a + E['xloop_dur'], 0.55, (-1) ** i * 0.3); add(thud(), a + E['xloop_dur'], 0.5)
for i, a in enumerate(E['zloops']):
    pan = 0.6 if i % 2 == 0 else -0.6
    add(scrape(E['zloop_dur']), a, 0.25, pan); add(clank(360 + 20 * i, 0.8, 0.7), a + E['zloop_dur'], 0.45, pan * 0.5)
# 5) ikat kawat (50 titik)
t0, dt = E['ties']
for i in range(50): add(tick(), t0 + i * dt, 0.28 + 0.06 * rng.random(), rng.uniform(-0.5, 0.5))
# 6) besi kolom masuk
for i, a in enumerate(E['colbars']):
    add(scrape(E['colbar_dur']), a, 0.22, 0); add(clank(250 + 30 * i, 1.4), a + E['colbar_dur'], 0.6, (-1) ** i * 0.25); add(thud(), a + E['colbar_dur'], 0.5)
t0, dt = E['colties']
for i in range(8): add(tick(), t0 + i * dt, 0.3, rng.uniform(-0.3, 0.3))
# 7) sengkang
a0, dt, n = E['stirrups']
for i in range(n): add(clank(700 + 40 * i, 0.5, 0.8), a0 + i * dt + 0.25, 0.32, rng.uniform(-0.3, 0.3)); add(tick(), a0 + i * dt + 0.3, 0.2)
# 8) selesai
add(ding(), E['done'], 0.55)
# ambience bengkel tipis
amb = bandnoise(E['total'], 60, 400) * 0.02; L += amb; R += amb

st = np.stack([L, R], 1); st /= np.abs(st).max() / 0.9
with wave.open('sfx.wav', 'wb') as w:
    w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st * 32767).astype('<i2').tobytes())
print('sfx.wav', E['total'], 's')
