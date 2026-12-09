import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from sfxlib import *

E = json.load(open('events.json')); m = Mix(E['total'])
for c in E['cams'][1:]: m.add(whoosh(0.9), c[0] - 0.2, 0.14)
r0, r1 = E['rain']; m.add(spray(r1 - r0 + 0.6), r0 - 0.2, 0.22); m.add(soak(r1 - r0), r0 + 0.3, 0.3)
m.add(slosh(E['fill'][1] - E['fill'][0]), E['fill'][0], 0.18)
g0, g1 = E['gate']; m.add(creak(g1 - g0), g0, 0.35); m.add(clank(260, 1.0), g1, 0.35)
for name, kind, pts, t0, t1 in E['paths']:
    if name.startswith('h'): continue
    m.add(slosh(t1 - t0 + 0.8), t0, 0.22 if kind == 'canal' else 0.16, -0.3 if pts[0][0] < 0 else 0.3)
for a, b in E['ipa_fill']: m.add(soak(b - a + 0.4), a, 0.35, 0.3)
w0, w1 = E['wet']; m.add(soak(w1 - w0 + 0.5), w0, 0.35, -0.4)
g0, g1 = E['grow']
for i in range(10): m.add(tick(), g0 + i * (g1 - g0) / 10, 0.12, -0.4)
m.add(small_ding(1320), 25.4, 0.3, -0.3)
for x, z, t in E['houses']: m.add(small_ding(1568 + 200 * (z > 6)), t + 0.1, 0.26, 0.3 if x > 4 else -0.1)
m.add(whoosh(1.4), E['dry'][0], 0.2)
m.add(whoosh(0.8), E['summary'] - 0.3, 0.2); m.add(ding(), E['summary'] + 0.2, 0.55)
m.save()
