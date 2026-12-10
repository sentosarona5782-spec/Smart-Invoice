"""ASMR soundtrack: synthesised SFX from koi.py's timeline, no music. Usage: python3 mix.py sfx.json out.wav"""
import sys, json
import numpy as np
from scipy.io import wavfile
import audio as A

data = json.load(open(sys.argv[1]))
dur = data['duration']
n = int(dur * A.SR)
mix = np.zeros(n)
for e in data['events']:
    x = A.SFX[e['type']](**{k: v for k, v in e.items() if k not in ('type', 't', 'vol')})
    A.add(mix, x * e.get('vol', 1.0), e['t'])
# soft constant water bed under everything
bed = A.lp(A.noise(dur), 900) * 0.025
mix = mix + bed[:n]
mix = np.tanh(mix * 1.2) / np.tanh(1.2)
mix = mix / max(1e-9, np.abs(mix).max()) * 0.89
t = np.arange(n) / A.SR
mix *= np.minimum(1, t / 0.8) * np.clip((dur - t) / 1.5, 0, 1)
d = int(0.009 * A.SR)
right = np.concatenate([np.zeros(d), mix[:-d]]) * 0.4 + mix * 0.6
wavfile.write(sys.argv[2], A.SR, (np.stack([mix, right], 1) * 32767).astype(np.int16))
print('wrote', sys.argv[2])
