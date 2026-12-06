import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from sfxlib import *

E = json.load(open('events.json')); m = Mix(E['total'])
m0, m1 = E['mortar']; m.add(scrape(m1 - m0, 300, 2500, 3), m0, 0.45)
for r in range(E['rows']):
    n = 3 if r % 2 == 0 else 4
    if r > 0:
        S = E['row_start'] + (r - 1) * E['row_gap']; m.add(scrape(E['glue_dur'], 1200, 6000, 7), S, 0.3, -0.3)
    for j in range(n):
        if r == 0: a, d = E['row0'][j], E['row0_dur']
        else: a, d = S + E['glue_dur'] + 0.2 + j * E['blk_gap'], E['blk_dur']
        land = a + d; pan = (j - (n - 1) / 2) * 0.3
        m.add(block_land(), land, 0.55, pan)
        for k in ([land + 0.15, land + 0.32] if r == 0 else [land + 0.12]): m.add(rubber(), k, 0.5, pan)
l0, l1 = E['level']; m.add(plastic_clack(), l0 + 0.35, 0.4); m.add(small_ding(), E['level_ding'], 0.35)
p0, p1 = E['plumb']; m.add(plastic_clack(), p0 + 0.35, 0.4); m.add(small_ding(1975), E['plumb_ding'], 0.35)
m.add(ding(), E['done'], 0.55)
m.save()
