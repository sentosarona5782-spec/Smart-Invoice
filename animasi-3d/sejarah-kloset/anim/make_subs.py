# Bagi narasi per adegan jadi potongan subtitle; waktu dibagi proporsional panjang teks, di dalam rentang bicara tiap adegan.
import re, json, subprocess, sys
mp3 = sys.argv[1]
out = subprocess.run(['ffmpeg','-hide_banner','-i',mp3,'-af','silencedetect=noise=-35dB:d=0.6','-f','null','-'],capture_output=True,text=True).stderr
ends = [(float(a), float(b)) for a, b in re.findall(r'silence_end: ([\d.]+) \| silence_duration: ([\d.]+)', out)]
total = float(re.search(r'Duration: (\d+):(\d+):([\d.]+)', out).group(3)) + 60*int(re.search(r'Duration: (\d+):(\d+)', out).group(2))
lines = open('subtitle.txt').read().strip().split('\n')
assert len(ends) == len(lines)-1, (len(ends), len(lines))
starts = [0.0] + [e for e, d in ends]; stops = [e-d for e, d in ends] + [total]
cues, scenes = [], []
for a, b, line in zip(starts, stops, lines):
    scenes.append(round(a, 2))
    parts = re.split(r'(?<=[.?!])\s+', line); chunks = []
    for p in parts:
        if len(p) <= 62: chunks.append(p); continue
        bits = re.split(r'(?<=,)\s+', p); cur = ''
        for bt in bits:
            if cur and len(cur)+len(bt) > 62: chunks.append(cur); cur = bt
            else: cur = (cur+' '+bt).strip()
        chunks.append(cur)
    # gabungkan potongan yang sangat pendek
    merged = []
    for c in chunks:
        if merged and (len(c) < 18 or len(merged[-1]) < 18) and len(merged[-1])+len(c) < 70: merged[-1] += ' '+c
        else: merged.append(c)
    tot = sum(len(c) for c in merged); t = a
    for c in merged:
        d = (b-a)*len(c)/tot; cues.append([round(t, 2), round(t+d+0.25, 2), c]); t += d
json.dump({'scenes': scenes, 'total': total, 'cues': cues}, open('subs.json', 'w'), ensure_ascii=False, indent=0)
print(scenes, total, len(cues))
