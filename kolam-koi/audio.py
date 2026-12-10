"""Synthesise the soundtrack (sound effects + light background music) for kitchen.html.

Usage: python3 audio.py sfx.json out.wav
sfx.json holds {"duration": seconds, "events": [{"type", "t", ...}]} exported by the page,
so every sound lines up with the animation. Everything is generated from scratch (no samples).
"""
import json
import sys

import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 44100
rng = np.random.default_rng(42)


def tt(dur):
    return np.arange(int(dur * SR)) / SR


def noise(dur):
    return rng.standard_normal(int(dur * SR))


def bp(x, lo, hi, order=2):
    return sosfilt(butter(order, [lo, hi], btype='band', fs=SR, output='sos'), x)


def lp(x, f, order=2):
    return sosfilt(butter(order, f, btype='low', fs=SR, output='sos'), x)


def hp(x, f, order=2):
    return sosfilt(butter(order, f, btype='high', fs=SR, output='sos'), x)


def env_ad(n, a, d):
    """Attack/decay envelope over n samples (a, d in seconds)."""
    t = np.arange(n) / SR
    return np.minimum(1, t / max(a, 1e-4)) * np.exp(-np.maximum(0, t - a) / max(d, 1e-4))


def fade(x, fi=0.05, fo=0.05):
    n = len(x)
    e = np.ones(n)
    a, b = int(fi * SR), int(fo * SR)
    if a: e[:a] = np.linspace(0, 1, a)
    if b: e[-b:] *= np.linspace(1, 0, b)
    return x * e


def chirp(f0, f1, dur, curve=1.0):
    t = tt(dur)
    f = f0 + (f1 - f0) * (t / dur) ** curve
    return np.sin(2 * np.pi * np.cumsum(f) / SR)


def norm(x):
    m = np.max(np.abs(x))
    return x / m if m > 0 else x


# ---------------- sound effects ----------------
def s_pop(pitch=1.0, **_):
    d = 0.09
    x = chirp(520 * pitch, 900 * pitch, d, 0.5) * env_ad(int(d * SR), 0.002, 0.025)
    return x * 0.8


def s_tick(pitch=1.0, **_):
    d = 0.25
    t = tt(d)
    x = (np.sin(2 * np.pi * 1320 * pitch * t) + 0.5 * np.sin(2 * np.pi * 1980 * pitch * t)) * env_ad(len(t), 0.002, 0.06)
    return x * 0.6


def s_whoosh(dur=0.8, **_):
    n = noise(dur)
    t = tt(dur)
    # sweep the band upward by crossfading a low and a high filtered copy
    lo, hi = bp(n, 200, 900), bp(n, 1200, 5000)
    m = t / dur
    x = lo * (1 - m) + hi * m * 0.6
    e = np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 2
    return norm(x * e) * 0.7


def s_bubble(pitch=1.0, **_):
    d = 0.11
    f0 = 380 * pitch
    x = chirp(f0, f0 * 2.6, d, 1.6) * env_ad(int(d * SR), 0.004, 0.04)
    return x * 0.7


def s_bloop(pitch=1.0, **_):
    d = 0.16
    return chirp(260 * pitch, 640 * pitch, d, 1.2) * env_ad(int(d * SR), 0.005, 0.06) * 0.7


def s_plop(pitch=1.0, **_):
    d = 0.22
    x = chirp(420 * pitch, 110 * pitch, d, 0.4) * env_ad(int(d * SR), 0.003, 0.07)
    x += lp(noise(d), 1500) * env_ad(int(d * SR), 0.001, 0.02) * 0.3
    return x * 0.8


def s_drip(pitch=1.0, **_):
    d = 0.3
    x = chirp(900 * pitch, 2300 * pitch, 0.05, 1.5)
    x = np.concatenate([x, np.zeros(int((d - 0.05) * SR))])
    x *= env_ad(len(x), 0.002, 0.035)
    echo = np.zeros_like(x)
    k = int(0.07 * SR)
    echo[k:] = x[:-k] * 0.3
    return (x + echo) * 0.6


def s_hiss(**_):
    d = 0.7
    x = hp(noise(d), 3000) * np.sin(np.pi * tt(d) / d) ** 2
    return norm(x) * 0.35


def s_flush(**_):
    d = 2.6
    t = tt(d)
    n = noise(d)
    body = bp(n, 250, 2500) * (np.minimum(1, t / 0.08) * np.exp(-np.maximum(0, t - 0.4) / 0.9))
    swirl = lp(n, 400) * (0.5 + 0.5 * np.sin(2 * np.pi * 5 * t)) * np.exp(-t / 1.2)
    x = norm(body) * 0.8 + norm(swirl) * 0.5
    # gurgles at the end
    for _ in range(14):
        st = rng.uniform(1.0, 2.3)
        b = s_bubble(pitch=rng.uniform(0.5, 1.1)) * rng.uniform(0.3, 0.6)
        i = int(st * SR)
        x[i:i + len(b)] += b[:len(x) - i]
    # metallic handle click
    c = s_tick(pitch=0.6)[:int(0.08 * SR)] * 0.5
    x[:len(c)] += c
    return x * 0.9


def s_flow(dur=5.0, bright=0, **_):
    t = tt(dur)
    n = noise(dur)
    x = bp(n, 300, 2600 if bright else 1200)
    am = 0.7 + 0.3 * lp(rng.standard_normal(len(t)), 3) * 25
    x = norm(x * np.clip(am, 0.2, 1.3))
    for _ in range(int(dur * (5 if bright else 2.5))):
        b = s_bubble(pitch=rng.uniform(0.9, 1.8) if bright else rng.uniform(0.5, 0.9)) * rng.uniform(0.15, 0.35)
        i = int(rng.uniform(0, dur - 0.2) * SR)
        x[i:i + len(b)] += b
    return fade(x * 0.55, 0.5, 0.6)


def s_truck(dur=12.0, **_):
    t = tt(dur)
    arrive = np.clip(t / 2.4, 0, 1)
    f = 38 + 16 * (1 - arrive) + 3 * np.sin(2 * np.pi * 0.3 * t)  # revs drop as it parks
    ph = 2 * np.pi * np.cumsum(f) / SR
    eng = sum(np.sin(k * ph) / k for k in range(1, 9))
    eng *= 0.75 + 0.25 * np.sin(ph * 0.5)  # firing pulses
    eng = lp(eng, 500) + lp(noise(dur), 250) * 0.15
    vol = np.minimum(1, 0.25 + t / 2.0)
    out = np.clip((dur - t) / 1.5, 0, 1)
    return fade(norm(eng) * vol * out * 0.8, 0.3, 0.2)


def s_suction(dur=5.0, **_):
    t = tt(dur)
    n = noise(dur)
    x = bp(n, 180, 1400)
    gurgle = np.clip(lp(rng.standard_normal(len(t)), 8) * 40, -1, 1)
    x = norm(x * (0.6 + 0.4 * gurgle))
    hum = np.sin(2 * np.pi * 110 * t) * 0.15 + np.sin(2 * np.pi * 220 * t) * 0.05
    for _ in range(int(dur * 4)):
        b = s_plop(pitch=rng.uniform(0.4, 0.8)) * rng.uniform(0.2, 0.4)
        i = int(rng.uniform(0, dur - 0.3) * SR)
        x[i:i + len(b)] += b
    return fade((x + hum) * 0.6, 0.3, 0.3)


def s_clank(pitch=1.0, **_):
    d = 0.8
    t = tt(d)
    parts = [(523, 1, 0.35), (1307, 0.6, 0.2), (2110, 0.4, 0.12), (3150, 0.3, 0.08)]
    x = sum(a * np.sin(2 * np.pi * f * pitch * t) * np.exp(-t / dc) for f, a, dc in parts)
    x += hp(noise(d), 2000) * env_ad(len(t), 0.001, 0.01) * 0.6
    return norm(x) * 0.6


def s_thunk(**_):
    d = 0.35
    t = tt(d)
    x = np.sin(2 * np.pi * chirp_freq(140, 60, t)) * env_ad(len(t), 0.002, 0.08)
    return x * 0.8


def chirp_freq(f0, f1, t):
    f = f0 + (f1 - f0) * t / t[-1]
    return np.cumsum(f) / SR


def s_chime(pitch=1.0, **_):
    d = 1.8
    out = np.zeros(int((d + 0.3) * SR))
    for k, f in enumerate([659.25, 783.99, 1046.5]):
        t = tt(d)
        x = sum(a * np.sin(2 * np.pi * f * pitch * m * t) * np.exp(-t / (0.9 / m)) for m, a in [(1, 1), (2.0, 0.4), (3.01, 0.2), (4.2, 0.1)])
        x *= np.minimum(1, t / 0.003)
        i = int(k * 0.12 * SR)
        out[i:i + len(x)] += x
    return norm(out) * 0.6


# ---- construction sounds ----
def s_knock(pitch=1.0, **_):
    """Hammer on timber."""
    d = 0.25
    t = tt(d)
    x = sum(a * np.sin(2 * np.pi * f * pitch * t) * np.exp(-t / dc) for f, a, dc in [(210, 1, 0.05), (480, 0.5, 0.03), (1150, 0.3, 0.015)])
    x += bp(noise(d), 800, 4000) * env_ad(len(t), 0.0005, 0.008) * 0.8
    return norm(x) * 0.8


def s_twang(**_):
    d = 0.8
    t = tt(d)
    f = 220 * (1 + 0.02 * np.exp(-t / 0.1))
    x = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t / 0.25) * (1 + 0.3 * np.sin(2 * np.pi * 7 * t))
    return x * 0.5


def s_dig(pitch=1.0, **_):
    """Shovel biting into soil: scrape + dull thud + a few grains."""
    d = 0.45
    t = tt(d)
    scrape = bp(noise(d), 1200 * pitch, 4500) * env_ad(len(t), 0.01, 0.08)
    thud = np.sin(2 * np.pi * chirp_freq(150 * pitch, 70, t)) * env_ad(len(t), 0.002, 0.07)
    x = norm(scrape) * 0.5 + thud * 0.8
    for _ in range(6):
        g = lp(noise(0.02), 3000) * env_ad(int(0.02 * SR), 0.001, 0.005)
        i = int(rng.uniform(0.15, 0.4) * SR)
        x[i:i + len(g)] += g * 0.3
    return x * 0.8


def s_pour(dur=2.0, grain=0, **_):
    """Granular pour (sand / soil)."""
    t = tt(dur)
    x = bp(noise(dur), 1500, 7000) * 0.3
    for _ in range(int(dur * 160)):
        g = noise(0.004) * np.hanning(int(0.004 * SR))
        i = int(rng.uniform(0, dur - 0.01) * SR)
        x[i:i + len(g)] += g * rng.uniform(0.1, 0.5)
    x = hp(x, 600)
    return fade(norm(x) * 0.6, 0.3, 0.5)


def s_thump(**_):
    """Plate tamper hitting the ground."""
    d = 0.3
    t = tt(d)
    x = np.sin(2 * np.pi * chirp_freq(95, 45, t)) * env_ad(len(t), 0.001, 0.09)
    x += lp(noise(d), 600) * env_ad(len(t), 0.001, 0.03) * 0.5
    return norm(x) * 0.9


def s_slosh(dur=3.0, **_):
    """Wet concrete sliding down a chute."""
    t = tt(dur)
    x = lp(noise(dur), 700) * (0.7 + 0.3 * np.sin(2 * np.pi * 1.7 * t + 2 * np.sin(2 * np.pi * 0.6 * t)))
    x = norm(x)
    for _ in range(int(dur * 6)):
        b = s_plop(pitch=rng.uniform(0.35, 0.7)) * rng.uniform(0.2, 0.45)
        i = int(rng.uniform(0, dur - 0.3) * SR)
        x[i:i + len(b)] += b
    return fade(x * 0.6, 0.3, 0.5)


def s_tok(**_):
    d = 0.15
    t = tt(d)
    return (np.sin(2 * np.pi * 900 * t) * np.exp(-t / 0.02) + bp(noise(d), 1500, 5000) * np.exp(-t / 0.004) * 0.5) * 0.6


def s_clink(pitch=1.0, **_):
    """Steel bar landing on steel."""
    d = 0.6
    t = tt(d)
    parts = [(1870, 1, 0.12), (2950, 0.7, 0.08), (4210, 0.45, 0.05), (720, 0.3, 0.1)]
    x = sum(a * np.sin(2 * np.pi * f * pitch * t) * np.exp(-t / dc) for f, a, dc in parts)
    x += hp(noise(d), 3000) * np.exp(-t / 0.004) * 0.5
    return norm(x) * 0.5


def s_twist(**_):
    """Tie wire twisted with pliers: a burst of tiny ticks."""
    d = 0.35
    x = np.zeros(int(d * SR))
    for k in range(9):
        c = hp(noise(0.006), 4000) * np.hanning(int(0.006 * SR))
        i = int((0.02 + k * 0.034 + rng.uniform(0, 0.008)) * SR)
        x[i:i + len(c)] += c * (0.5 + 0.5 * np.sin(k / 9 * np.pi))
    return norm(x) * 0.5


def s_creak(dur=2.0, **_):
    """Chain hoist lowering the cage."""
    t = tt(dur)
    x = np.zeros(len(t))
    for k in np.arange(0, dur - 0.05, 0.11):
        c = s_tick(pitch=rng.uniform(0.35, 0.45))[:int(0.05 * SR)]
        i = int(k * SR)
        x[i:i + len(c)] += c * 0.5
    return fade(x, 0.1, 0.2)


def s_buzz(dur=2.0, **_):
    """Poker vibrator."""
    t = tt(dur)
    ph = 2 * np.pi * 180 * t
    x = sum(np.sin(k * ph) / k for k in range(1, 12))
    x = lp(x, 2500) * (0.8 + 0.2 * np.sin(2 * np.pi * 13 * t)) + bp(noise(dur), 300, 2000) * 0.15
    return fade(norm(x) * 0.5, 0.15, 0.3)


def s_spray(dur=2.0, **_):
    t = tt(dur)
    x = hp(noise(dur), 2500) * (0.85 + 0.15 * np.sin(2 * np.pi * 9 * t))
    return fade(norm(x) * 0.4, 0.2, 0.4)


def s_rise(dur=1.5, **_):
    t = tt(dur)
    x = s_whoosh(dur=dur) * 0.6
    x += np.sin(2 * np.pi * np.cumsum(300 + 500 * (t / dur) ** 2) / SR) * np.sin(np.pi * t / dur) ** 2 * 0.3
    return x


# ---- kitchen sounds ----
def s_tape(**_):
    """Tape measure pulled out: ratchet ticks + zip."""
    d = 0.5
    x = np.zeros(int(d * SR))
    for k in range(10):
        c = hp(noise(0.004), 3500) * np.hanning(int(0.004 * SR))
        i = int((0.02 + k * 0.03) * SR)
        x[i:i + len(c)] += c * 0.6
    z = bp(noise(d), 2000, 6000) * np.sin(np.pi * tt(d) / d) ** 2 * 0.25
    return norm(x + z) * 0.5


def s_switch(**_):
    d = 0.12
    t = tt(d)
    x = hp(noise(d), 2500) * np.exp(-t / 0.004) + np.sin(2 * np.pi * 2200 * t) * np.exp(-t / 0.01) * 0.5
    return norm(x) * 0.6


def s_hum(dur=1.5, **_):
    t = tt(dur)
    x = np.sin(2 * np.pi * 100 * t) * 0.6 + np.sin(2 * np.pi * 200 * t) * 0.3
    return fade(x * 0.4, 0.05, 0.8)


def s_fan(dur=5.0, **_):
    t = tt(dur)
    x = norm(lp(noise(dur), 900)) * 0.7 + np.sin(2 * np.pi * 85 * t) * 0.15
    return fade(x * 0.6, 0.6, 0.8)


def s_scoot(**_):
    d = 0.7
    t = tt(d)
    x = bp(noise(d), 250, 1400) * (0.6 + 0.4 * np.abs(np.sin(2 * np.pi * 23 * t)))
    return fade(norm(x) * 0.5, 0.05, 0.2)


def s_step(**_):
    d = 0.18
    t = tt(d)
    x = np.sin(2 * np.pi * chirp_freq(120, 70, t)) * env_ad(len(t), 0.002, 0.04)
    x += bp(noise(d), 800, 3000) * env_ad(len(t), 0.001, 0.01) * 0.3
    return x * 0.7


def s_scribble(**_):
    d = 0.7
    t = tt(d)
    am = np.clip(np.sin(2 * np.pi * 7 * t + 3 * np.sin(2 * np.pi * 2 * t)), 0, 1)
    x = bp(noise(d), 2500, 7000) * am
    return fade(norm(x) * 0.4, 0.03, 0.1)


SFX = {
    'pop': s_pop, 'tick': s_tick, 'whoosh': s_whoosh, 'bubble': s_bubble, 'bloop': s_bloop,
    'plop': s_plop, 'drip': s_drip, 'hiss': s_hiss, 'flush': s_flush, 'flow': s_flow,
    'truck': s_truck, 'suction': s_suction, 'clank': s_clank, 'thunk': s_thunk, 'chime': s_chime,
    'knock': s_knock, 'twang': s_twang, 'dig': s_dig, 'pour': s_pour, 'thump': s_thump, 'slosh': s_slosh,
    'tape': s_tape, 'switch': s_switch, 'hum': s_hum, 'fan': s_fan, 'scoot': s_scoot, 'step': s_step, 'scribble': s_scribble,
    'tok': s_tok, 'clink': s_clink, 'twist': s_twist, 'creak': s_creak, 'buzz': s_buzz, 'spray': s_spray, 'rise': s_rise,
}


# ---------------- background music ----------------
def music(dur):
    bpm = 96
    beat = 60 / bpm
    bar = beat * 4
    n = int(dur * SR)
    out = np.zeros(n)
    midi = lambda m: 440 * 2 ** ((m - 69) / 12)
    chords = [[48, 55, 64, 71], [45, 52, 60, 67], [41, 48, 57, 64], [43, 50, 59, 62]]  # Cmaj7 Am7 Fmaj7 G6
    nbars = int(np.ceil(dur / bar))
    for b in range(nbars):
        ch = chords[b % 4]
        st = b * bar
        # pad
        d = bar + 0.6
        t = tt(d)
        pad = sum(np.sin(2 * np.pi * midi(m + 12) * t) + 0.6 * np.sin(2 * np.pi * midi(m + 12) * 1.004 * t)
                  + 0.15 * np.sin(2 * np.pi * midi(m + 12) * 3 * t) for m in ch[1:])
        pad *= np.minimum(1, t / 0.5) * np.clip((d - t) / 0.6, 0, 1)
        add(out, pad * 0.05, st)
        # bass on beats 1 and 3
        for k in (0, 2):
            t2 = tt(beat * 1.8)
            bass = np.sin(2 * np.pi * midi(ch[0] - 12 + 12) * t2) * env_ad(len(t2), 0.01, 0.5)
            add(out, bass * 0.22, st + k * beat)
        # soft pluck arpeggio (eighth notes)
        arp = [ch[1] + 24, ch[2] + 12, ch[3] + 12, ch[2] + 24]
        for k in range(8):
            t3 = tt(0.6)
            f = midi(arp[k % 4])
            pl = (np.sin(2 * np.pi * f * t3) + 0.3 * np.sin(2 * np.pi * 2 * f * t3)) * env_ad(len(t3), 0.004, 0.18)
            add(out, pl * (0.07 if k % 2 == 0 else 0.045), st + k * beat / 2)
        # light shaker on off-beats
        for k in range(4):
            sh = hp(noise(0.06), 6000) * env_ad(int(0.06 * SR), 0.002, 0.015)
            add(out, sh * 0.03, st + k * beat + beat / 2)
    t = np.arange(n) / SR
    out *= np.minimum(1, t / 2.0) * np.clip((dur - t) / 2.5, 0, 1)
    return out


def add(buf, x, start):
    i = int(start * SR)
    if i >= len(buf) or i + len(x) <= 0:
        return
    if i < 0:
        x, i = x[-i:], 0
    m = min(len(x), len(buf) - i)
    buf[i:i + m] += x[:m]


def main():
    src, dst = sys.argv[1], sys.argv[2]
    data = json.load(open(src))
    dur = data['duration']
    n = int(dur * SR)
    fx = np.zeros(n)
    for e in data['events']:
        fn = SFX[e['type']]
        x = fn(**{k: v for k, v in e.items() if k not in ('type', 't', 'vol')})
        add(fx, x * e.get('vol', 1.0), e['t'])
    mus = music(dur)
    mix = fx * 0.9 + mus * 0.55
    mix = np.tanh(mix * 1.1) / np.tanh(1.1)          # gentle limiter
    mix = mix / max(1e-9, np.max(np.abs(mix))) * 0.89  # about -1 dBFS
    # light stereo: music slightly wide via a short delay on one side
    d = int(0.012 * SR)
    left = mix
    right = np.concatenate([np.zeros(d), mix[:-d]]) * 0.5 + mix * 0.5
    st = np.stack([left, right], axis=1)
    wavfile.write(dst, SR, (st * 32767).astype(np.int16))
    print(f'Wrote {dst} ({dur:.1f}s, {len(data["events"])} sound events)')


if __name__ == '__main__':
    main()
