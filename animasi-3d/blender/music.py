# Musik latar sintetis (bebas royalti). python3 music.py [durasi_detik] -> music.wav
import numpy as np, wave, sys, os
SR = 44100; TOT = float(sys.argv[1]) if len(sys.argv) > 1 else 20
N = int(TOT*SR); t = np.arange(N)/SR
chords = [[220, 261.63, 329.63], [174.61, 220, 261.63], [130.81, 196, 261.63], [196, 246.94, 293.66]]
mus = np.zeros(N)
for i in range(int(TOT/4)+1):
    a = int(i*4*SR); b = min(N, int((i+1)*4*SR)+SR)
    if a >= N: break
    tt = np.arange(b-a)/SR; env = np.minimum(1, tt/0.8)*np.exp(-np.maximum(0, tt-4)*3)
    for f in chords[i % 4]: mus[a:b] += env*(np.sin(2*np.pi*f*tt)+0.3*np.sin(2*np.pi*2*f*tt))*0.1
mus *= np.minimum(1, t/1.5)*np.minimum(1, (TOT-t)/2); mus = mus/np.abs(mus).max()*0.12
st = np.stack([mus, mus], 1)
w = wave.open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "music.wav"), "wb")
w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR); w.writeframes((st*32767).astype(np.int16).tobytes()); w.close()
