import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from sfxlib import *

E = json.load(open('events.json')); m = Mix(E['total'])
for c in E['cams'][1:]: m.add(whoosh(0.9), c[0] - 0.2, 0.14)
for i in range(4): m.add(block_land(), E['walls'] + i * 0.25 + 0.8, 0.35, [-0.4, 0.4, 0.2, -0.2][i])
m.add(scrape(0.8, 600, 3000, 6), E['dims'], 0.12, -0.3); m.add(scrape(0.8, 600, 3000, 6), E['dims'] + 0.2, 0.12, 0.3)
m.add(whoosh(1.2), 5.8, 0.18)
m.add(creak(1.6), E['roof'], 0.3); m.add(thud(0.3, 110), E['roof'] + 1.6, 0.35)
m.add(thud(0.3, 90), E['limas'] + 0.6, 0.25); m.add(creak(2.2), E['morph'][0], 0.3); m.add(thud(0.3, 110), E['morph'][1], 0.35)
for j in range(4): m.add(scrape(0.5, 1500, 6000, 9), E['jurai'] + 0.2 + j * 0.2, 0.12, [0.4, -0.4, 0.3, -0.3][j])
m.add(small_ding(1320), E['tiles'] + 0.3, 0.25)
for a, b, lines in E['cards']:
    m.add(whoosh(0.5), a, 0.08)
    for t, txt, kind in lines:
        if kind == 'big': m.add(ding(), t, 0.45)
        elif kind in ('r', 'g'): m.add(small_ding(1760 if kind == 'r' else 2093), t, 0.3)
        else:
            for k in range(3): m.add(tick(), t + k * 0.07, 0.2)
m.add(whoosh(0.8), E['summary'] - 0.3, 0.2); m.add(ding(), E['summary'] + 0.2, 0.55)
m.save()
