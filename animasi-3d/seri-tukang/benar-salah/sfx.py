import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from sfxlib import *

E = json.load(open('events.json')); R = E['rel']; m = Mix(E['total'])
CFG = [[(0, 0, 0), (1, 1, 1)], [(0, 0, 1), (1, 1, 1)], [(1, 1, 1), (1, 1, 1)]]  # (pasir, lantai kerja, decking) untuk [salah, benar]
for pi, p in enumerate(E['phases']):
    m.add(whoosh(0.8), p - 0.3, 0.2)
    for s, pan in ((0, -0.35), (1, 0.35)):
        sand, lk, deck = CFG[pi][s]
        if sand: m.add(scrape(0.35, 300, 2000, 4), p + R['sand'], 0.25, pan)
        if lk: m.add(thud(0.3, 100), p + R['lk'] + 0.3, 0.35, pan)
        if deck:
            for i in range(4): m.add(concrete_tap(), p + R['deck'] + i * R['deck_gap'] + 0.15, 0.3, pan)
        m.add(clank(330 + 40 * s, 1.0), p + R['cage'][1], 0.38, pan)
        m.add(slosh(R['pour'][1] - R['pour'][0]), p + R['pour'][0], 0.32, pan)
    if pi == 2:
        for s, pan in ((0, -0.35), (1, 0.35)): m.add(clank(260, 1.2), p + R['col'][1], 0.4, pan)
    c0, c1 = R['cons']
    m.add(clock(c1 - c0, 12), p + c0, 0.22)
    if pi == 0:
        m.add(sizzle(2.0), p + c0 + 0.3, 0.12, -0.35)
        for i in range(3): m.add(crack(0.9), p + c0 + 0.6 + i * 0.5, 0.45, -0.35)
    elif pi == 1:
        m.add(soak(2.6), p + c0 + 0.2, 0.45, -0.35)
    else:
        m.add(whoosh(0.8), p + c0, 0.3)
        m.add(creak(1.2), p + c0 + 0.7, 0.3, -0.35); m.add(clank(220, 1.0), p + c1 - 0.3, 0.4, -0.35)
        m.add(clank(520, 0.6, 0.4), p + c0 + 0.75, 0.25, 0.35)
    m.add(buzzer(), p + R['buzz'], 0.35, -0.2)
    m.add(ding(), p + R['ding'], 0.45, 0.2)
m.add(whoosh(0.8), E['done'] - 0.4, 0.2); m.add(ding(), E['done'] + 0.1, 0.55)
m.save()
