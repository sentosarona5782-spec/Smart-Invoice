import os, sys, json
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from sfxlib import *

E = json.load(open('events.json')); m = Mix(E['total'])
for i, a in enumerate(E['deck']):
    m.add(thud(0.3, 100), a + E['deck_dur'], 0.6, -0.3 + 0.2 * i); m.add(concrete_tap(), a + E['deck_dur'], 0.35)
for i, a in enumerate(E['bars']):
    m.add(scrape(E['bar_dur'] + 0.1), a, 0.3, -0.5); m.add(clank(360 + 30 * i, 1.2), a + E['bar_dur'], 0.55, 0.1 * (-1) ** i)
a0, dt, n = E['stirrups']
for i in range(n):
    m.add(clank(760 + 25 * i, 0.5, 0.8), a0 + i * dt + 0.3, 0.3, rng.uniform(-0.4, 0.4)); m.add(tick(), a0 + i * dt + 0.33, 0.15)
t0, dt = E['ties']
for i in range(n * 4): m.add(tick(), t0 + i * dt, 0.26 + 0.06 * rng.random(), rng.uniform(-0.5, 0.5))
for i, a in enumerate(E['lap']):
    m.add(scrape(E['lap_dur'] + 0.1), a, 0.28, 0.5); m.add(clank(400 + 25 * i, 1.0), a + E['lap_dur'], 0.5, 0.3)
t0, dt = E['lapties']
for i in range(12): m.add(tick(), t0 + i * dt, 0.3, rng.uniform(-0.3, 0.3))
m.add(ding(), E['done'], 0.55)
m.save()
