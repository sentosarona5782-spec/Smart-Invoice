# Animasi 3D Rumah — CV Griya Mitra Sentosa

Skrip untuk membuat video animasi 3D 9:16 (Reels/TikTok) dari denah rumah.
Contoh: rumah 6×10 m, 2 kamar tidur, carport, taman.

## Versi Blender (lebih realistis)

Kebutuhan: `apt-get install -y blender xvfb` dan `pip install pycairo numpy`, serta ffmpeg.

```bash
cd animasi-3d/blender
blender -b -P build.py -- EEVEE 75 16        # bangun scene -> rumah6x10.blend
xvfb-run -a -s "-screen 0 1280x1024x24" blender -b rumah6x10.blend -o //frames/f_ -a   # render 480 frame (~40 menit)
python3 music.py 20                           # musik latar -> music.wav
python3 compose.py                            # teks, branding, musik -> rumah_6x10_blender_3d_9x16.mp4
```

Ubah denah di `build.py`: `ROOMS`, `WALLS`, `WINDOWS`, `DOORS`, daftar `furn` (satuan cm).
Ubah teks/branding di `compose.py`: `STEPS` dan fungsi `overlay`.
Preview cepat satu frame: `xvfb-run -a blender -b rumah6x10.blend -o //prev/p_ -f 300`.

## Versi Three.js (cepat, ~3–4 menit render)

```bash
cd animasi-3d/threejs
npm install
python3 -m http.server 8765 &
node render3d.js 3d_rumah.mp4 20 30
```

Butuh Playwright + Chromium dan ffmpeg.
