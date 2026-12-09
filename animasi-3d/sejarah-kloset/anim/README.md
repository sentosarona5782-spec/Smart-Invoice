# Animasi "Sejarah Kloset dari Masa ke Masa" (9:16)

```bash
cd animasi-3d/sejarah-kloset/anim
npm install
python3 make_subs.py ../audio/narasi_A.mp3   # waktu adegan & subtitle -> subs.json (teks dari subtitle.txt)
python3 -m http.server 8767 &
node render.js video_raw.mp4 171 24          # render animasi (~20 menit)
python3 music.py 171                         # musik latar -> music.wav
./mix.sh                                     # + narasi -> ../sejarah_kloset_9x16.mp4
```

Pratinjau frame: `node render.js prev 0 24 10,50,100` (detik video; video = narasi + 0,6 s).
Isi tiap adegan ada di `index.html` (blok `===== N ... =====`), label `L(...)`, kamera `CAM`, warna latar `BG`.
