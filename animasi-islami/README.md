# Animasi Islami 3D

Aplikasi web untuk HP: membuat video animasi 3D Islami tegak (9:16) langsung di browser.
Gaya gambar dan teks berjalan mengikuti skill `video-konstruksi-3d`.

- `index.html` tampilan, `app.js` pemutar, penyunting, suara, dan pembuat MP4
- `adegan.js` mesin 3D: 7 tempat, 4 waktu, 7 pilihan tokoh, 3 gerak kamera
- `cerita.js` contoh cerita (ubah atau tambah di sini)
- `lib/` Three.js 0.170.0 dan mp4-muxer 5.2.1 (lisensi MIT)

Menjalankan sendiri: `python3 -m http.server 8000` di folder ini, lalu buka `http://localhost:8000`.
Pembuatan video cepat (WebCodecs) memerlukan `https` atau `localhost`; selain itu dipakai perekaman langsung.
Menulis dari topik, cek fakta (pencarian web), dan suara ElevenLabs hanya berjalan bila halaman dibuka di claude.ai,
memakai konektor ElevenLabs milik pengguna. Tidak ada kunci API di kode ini.
File MP3 diunduh dari tautan ElevenLabs lalu dipilih di aplikasi, karena halaman tidak boleh mengambil file dari server lain.

Nabi, malaikat, dan sahabat tidak digambarkan sebagai tokoh. Periksa ayat dan hadis sebelum membagikan video.

## Versi mandiri untuk orang lain

`python3 mandiri/bangun.py` membuat versi tanpa akun Claude ke folder `docs/` (jangan ubah `docs/` langsung).
Bisa dipasang ke layar utama dan dipakai tanpa internet; tidak ada cek fakta dan suara otomatis.
Untuk GitHub Pages: Settings, Pages, Deploy from a branch, pilih cabang ini dan folder `/docs`.
