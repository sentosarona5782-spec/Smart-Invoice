import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from sfxlib import *

E = json.load(open('events.json')); m = Mix(E['total'])
for t in E['cam_moves']: m.add(whoosh(0.9), t, 0.12)
TXP = [-0.6, -0.2, 0.2, 0.6]
for i, a in enumerate(E['truss']):
    land = a + E['truss_dur']; m.add(clank(300 + 20 * i, 1.4, 0.6), land, 0.5, TXP[i]); m.add(thud(0.3, 110), land, 0.4)
    for k in range(3): m.add(screw(0.25), land + 0.3 + k * 0.33, 0.35, TXP[i])
for a, b, side, idx in E['foil']:
    m.add(crinkle(b - a + 0.3), a - 0.1, 0.5, -0.4 * side)
    for k in range(3): m.add(knock(1400, 0.08), b + 0.05 + k * 0.08, 0.15)
for a0, side in E['reng']:
    for i in range(E['reng_n']):
        land = a0 + i * E['reng_gap'] + E['reng_dur']
        m.add(scrape(E['reng_dur'], 1500, 6000, 9), land - E['reng_dur'], 0.12, 0.5)
        m.add(clank(900 + 15 * i, 0.4, 0.6), land, 0.22)
        for k in range(2): m.add(screw(0.12), land + 0.05 + k * 0.14, 0.2, TXP[k * 3] * side)
for a0, side in E['tiles']:
    for r in range(E['rows']):
        for j in range(E['cols']):
            pan = (j / (E['cols'] - 1) - 0.5) * 1.2 * side
            m.add(clink(), a0 + r * E['row_gap'] + j * E['tile_gap'] + E['tile_dur'], 0.16 + 0.05 * rng.random(), pan)
n0, ndt, nn = E['nok']
for k in range(nn):
    m.add(clink(1500), n0 + k * ndt + 0.2, 0.35, (k / (nn - 1) - 0.5)); m.add(thud(0.2, 140), n0 + k * ndt + 0.2, 0.3)
m.add(ding(), E['done'], 0.55)
m.save()
