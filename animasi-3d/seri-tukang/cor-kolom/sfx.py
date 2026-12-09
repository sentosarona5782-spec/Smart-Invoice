import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from sfxlib import *

E = json.load(open('events.json')); m = Mix(E['total'])
t0, dt = E['decking']
for i in range(8): m.add(concrete_tap(), t0 + i * dt + 0.15, 0.35, rng.uniform(-0.4, 0.4)); m.add(tick(), t0 + i * dt + 0.2, 0.2)
PAN = [0, -0.5, 0.5, 0]
for i, a in enumerate(E['panels']):
    m.add(scrape(E['panel_dur'], 400, 2500, 5), a, 0.2, PAN[i]); m.add(knock(260, 0.3), a + E['panel_dur'], 0.6, PAN[i]); m.add(thud(0.25, 120), a + E['panel_dur'], 0.4)
for i, a in enumerate(E['yokes']):
    land = a + E['yoke_dur']; m.add(knock(420, 0.25), land, 0.5)
    for k in range(3): m.add(knock(820, 0.15), land + 0.15 + k * 0.2, 0.45, 0.2); m.add(clank(1500, 0.3, 0.3), land + 0.15 + k * 0.2, 0.08)
p0, p1 = E['plumb']; m.add(scrape(0.6, 2000, 6000, 2), p0, 0.08); m.add(small_ding(), E['plumb_ding'], 0.35)
for a, b in E['pours']:
    m.add(knock(300, 0.2), a - 0.15, 0.25); m.add(slosh(b - a + 0.1), a + 0.2, 0.6)
for a, b in E['pokes']:
    n = int((b - a) * 5)
    for k in range(n): m.add(squelch(), a + (k + 0.5) / 5, 0.45)
    m.add(knock(700, 0.15), a + 0.05, 0.35, -0.3); m.add(knock(700, 0.15), a + 0.45, 0.35, 0.3)
w0, w1 = E['wait']; m.add(clock(w1 - w0, 14), w0, 0.35)
m.add(creak(0.5), E['strip_yokes'], 0.25)
for i in range(3): m.add(clatter(2, 480), E['strip_yokes'] + i * 0.15 + 0.3, 0.45, 0.3)
for i in range(4): s = E['strip_panels'] + i * 0.25; m.add(creak(0.3), s, 0.15); m.add(clatter(3, 300), s + 0.45, 0.5, PAN[i])
c0, c1 = E['cure']; m.add(spray(c1 - c0), c0, 0.35)
m.add(ding(), E['done'], 0.55)
m.save()
