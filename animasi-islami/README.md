# Animasi Islami 3D

Aplikasi web untuk HP: membuat video animasi 3D Islami tegak (9:16) langsung di browser.
Gaya gambar dan teks berjalan mengikuti skill `video-konstruksi-3d`.

- `index.html` tampilan, `app.js` pemutar, penyunting, suara, dan pembuat MP4
- `adegan.js` mesin 3D: 7 tempat, 4 waktu, 5 pilihan tokoh, 3 gerak kamera
- `cerita.js` contoh cerita (ubah atau tambah di sini)
- `lib/` Three.js 0.170.0 dan mp4-muxer 5.2.1 (lisensi MIT)

Menjalankan sendiri: `python3 -m http.server 8000` di folder ini, lalu buka `http://localhost:8000`.
Pembuatan video cepat (WebCodecs) memerlukan `https` atau `localhost`; selain itu dipakai perekaman langsung.
"Tulis cerita dengan Claude" hanya muncul bila halaman dibuka di claude.ai.

Nabi, malaikat, dan sahabat tidak digambarkan sebagai tokoh. Periksa ayat dan hadis sebelum membagikan video.
