# Animasi Merakit Cakar Ayam Kotak · Besi Ø10 (efek suara)

Video vertikal 9:16 (1080×1920), 31 detik, 24 fps. Tanpa narasi, musik, atau branding.
Semua efek suara disintesis dengan kode (numpy), jadi gratis dan tanpa lisensi.

Urutan: potong besi ±170 cm (gerinda) → tekuk kotak 60×20 → susun 5 + 5 menyilang, jarak 15 cm →
ikat kawat bendrat → besi kolom 4 Ø10 dengan kaki 30 cm → sengkang Ø8 jarak 15 cm → selesai.

## File
- `events.json`: waktu setiap kejadian. Dipakai bersama oleh animasi (`index.html`) dan suara (`sfx.py`), jadi suara selalu pas dengan gerakan.
- `index.html`: adegan Three.js (deterministik, `renderFrame(t)`).
- `sfx.py`: sintesis efek suara → `sfx.wav`.
- `render.js`: Playwright → ffmpeg → `video_raw.mp4`.
- `mix.sh`: gabung video + suara → `rakit_cakar_ayam_9x16.mp4`.

## Cara membuat ulang
```bash
npm install
python3 -m http.server 8768 &
node render.js video_raw.mp4 31 24
./mix.sh
```
