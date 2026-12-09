import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from sfxlib import *

E = json.load(open('events.json')); m = Mix(E['total'])
for c in E['cams'][1:]: m.add(whoosh(0.9), c[0] - 0.2, 0.12)
def grp(key, n, fn, gain, step=1):
    a, gap, dur = E[key]
    for i in range(0, n, step): m.add(fn(), a + i * gap + dur, gain, ((i % 4) / 3 - 0.5) * 0.8)
grp('tiang', 16, lambda: knock(420, 0.2), 0.35)
grp('suri', 4, lambda: knock(300, 0.25), 0.4); grp('kaso', 7, lambda: knock(520, 0.18), 0.35)
grp('ply', 4, lambda: thud(0.3, 120), 0.5)
for k in range(8): m.add(knock(900, 0.08), E['ply'][0] + 2.0 + k * 0.12, 0.2)
grp('tepi', 4, lambda: knock(600, 0.15), 0.35); grp('deck', 16, concrete_tap, 0.25)
for key in ('bx', 'bz', 'tx', 'tz'):
    a, gap, dur = E[key]; m.add(scrape(21 * gap + dur, 1500, 6000, 10), a, 0.08)
    for i in range(0, 21, 2): m.add(clank(700 + 10 * i, 0.4, 0.7), a + i * gap + dur, 0.2, (i / 20 - 0.5) * 0.8)
for key in ('tieB', 'tieT'):
    a, b = E[key]
    for k in range(int((b - a) / 0.08)): m.add(tick(), a + k * 0.08, 0.14, rng.uniform(-0.5, 0.5))
grp('kaki', 16, lambda: clink(1800), 0.2)
c0, c1 = E['cor']; m.add(slosh(c1 - c0), c0, 0.4); m.add(soak(c1 - c0), c0 + 0.3, 0.2)
for a, b, lines in E['cards']:
    m.add(whoosh(0.5), a, 0.1)
    for t, txt, kind in lines:
        if kind == 'big': m.add(ding(), t, 0.4)
        elif kind == 'r': m.add(small_ding(1760), t, 0.28)
        else:
            for k in range(3): m.add(tick(), t + k * 0.07, 0.2)
m.add(whoosh(0.8), E['summary'] - 0.3, 0.2); m.add(ding(), E['summary'] + 0.2, 0.55)
m.save()
