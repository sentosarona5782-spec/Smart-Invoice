# Animasi tutorial footplat cakar ayam kotak 70×70 (9:16)

```bash
cd animasi-3d/tutorial-footplat/anim
npm install
python3 -m http.server 8766 &
node render.js video_raw.mp4 142.5 24      # render animasi (~16 menit)
python3 music.py 142.5                     # musik latar -> music.wav
./mix.sh                                   # + narasi ../audio/narasi_A.mp3 -> ../footplat_cakar_ayam_70x70_9x16.mp4
```

Pratinjau frame tertentu: `node render.js prev 0 24 10,50,100` (detik video).
Render sebagian: `START=24 node render.js seg.mp4 7 24`.
Ubah label, subtitle, langkah, dan kamera di `index.html` (array `L(...)`, `SUB`, `STEPS`, `CAMS`); waktu memakai detik narasi (video = narasi + 0,6 s).
