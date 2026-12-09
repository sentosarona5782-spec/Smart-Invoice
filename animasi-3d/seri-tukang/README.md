# Seri Animasi Tukang

Video vertikal 9:16 (1080×1920, 24 fps), tanpa musik atau branding. Semua video memakai efek suara saja, kecuali `jenis-genteng/` yang memakai narasi.
Semua efek suara disintesis dengan kode (`sfxlib.py`, numpy), jadi gratis dan bebas lisensi.

| Folder | Video | Durasi | Isi |
|---|---|---|---|
| `sloof/` | `rakit_besi_sloof_9x16.mp4` | 30 dtk | Ganjal beton → besi utama 4 Ø10 → sengkang Ø8 jarak 15 cm (10×10 cm) → ikat kawat → sambungan overlap 40 cm |
| `dinding-hebel/` | `pasang_dinding_hebel_9x16.mp4` | 27 dtk | Adukan dasar → baris pertama → cek waterpass → perekat instan ±3 mm, susun selang-seling ½ blok, ketuk palu karet → cek tegak |
| `cor-kolom/` | `bekisting_cor_kolom_9x16.mp4` | 30 dtk | Beton decking → bekisting multipleks + kayu pengaku → unting-unting → cor 1:2:3 bertahap, tusuk & ketuk → tunggu mengeras → bongkar → siram air |
| `atap-baja-ringan/` | `pasang_atap_baja_ringan_9x16.mp4` | 53 dtk | Atap pelana: kuda-kuda baja ringan + angkur → aluminium foil (di atas kuda-kuda, di bawah reng, overlap) → reng baja ringan → genteng morando dari bawah ke atas → nok |
| `benar-salah/` | `benar_vs_salah_cakar_ayam_9x16.mp4` | 51 dtk | Layar terbagi (atas SALAH, bawah BENAR): besi menempel tanah vs diganjal beton decking · tanpa lantai kerja vs pasir + lantai kerja · besi kolom lurus vs kaki ditekuk & diikat |
| `jenis-genteng/` | `4_jenis_genteng_9x16.mp4` | 53 dtk | **Dengan narasi AI (suara Bayu) + subtitle, tanpa musik.** Tanah liat · keramik · beton · metal pasir, tiap jenis dengan kartu Berat & Harga relatif, lalu ringkasan 2×2 → ajakan komentar. Buat ulang: render 53.5 dtk lalu `jenis-genteng/mix.sh` |
| `hitung-atap/` | `hitung_atap_pelana_limas_9x16.mp4` | 61 dtk | Rumah 6×12, kemiringan 30°, tritis 60 cm: denah atap 7,2×13,2 → panjang miring 3,6 ÷ cos 30° = 4,16 m → pelana 2 bidang = 109,8 m² → limas (nok 6,0 m, 2 trapesium + 2 segitiga) = 109,8 m² juga → genteng (contoh 14/m²) pelana +5% ≈ 1.614, limas +10% ≈ 1.691 |
| `bendungan/` | `cara_kerja_bendungan_9x16.mp4` | 53 dtk | Bendungan umum (tanpa nama): musim hujan waduk terisi → menara pengambilan, pintu dibuka, terowongan (potongan melintang) → irigasi: saluran primer → pintu bagi → sekunder → tersier → sawah → air baku: pipa → IPA → rumah warga → musim kemarau tetap ada cadangan → ringkasan |
| `dag-beton/` | `penulangan_dag_beton_3x3_9x16.mp4` | 60 dtk | Dag 3×3 m tebal 12 cm, Ø10-150 dua lapis: tiang perancah ± 1 m → suri & kaso 5/7 @ 50 cm → multiplek 12 mm + tepi → beton decking 2 cm → tulangan bawah 2 arah + ikat bendrat → kaki ayam → tulangan atas → cor → kebutuhan material (besi ± 22 batang, bendrat ± 3 kg, beton K-225 ± 1,13 m³: semen ± 11 sak, pasir ± 0,6 m³, kerikil ± 0,9 m³, air ± 245 L; multiplek 4 lbr, kaso 11, tiang 16) |

## Struktur
- `common.js` / `common.css`: kerangka bersama (renderer, lantai, label, langkah, kamera, "SELESAI").
- `sfxlib.py`: pustaka efek suara sintetis (dentang besi, kawat, palu kayu/karet, adukan, air, jam, dll.).
- Tiap folder: `events.json` (waktu kejadian, dipakai bersama oleh `scene.js` dan `sfx.py` agar suara pas dengan gerakan), `index.html`, `scene.js`, `sfx.py`.

## Cara membuat ulang
```bash
npm install
python3 -m http.server 8769 &
node render.js sloof sloof/video_raw.mp4 30 24
./mix.sh sloof rakit_besi_sloof_9x16.mp4
# dinding-hebel: durasi 27 · cor-kolom: durasi 30
```

## Catatan teknis
Angka di label mengikuti praktik umum di lapangan: overlap 40 × diameter, perekat hebel ± 3 mm,
1 m² ≈ 8,3 blok hebel 60×20, campuran beton 1:2:3, jarak kuda-kuda ± 1–1,2 m, dan jarak reng ± 21–25 cm
(data pabrikan genteng morando tidak konsisten, jadi cek ke produsen/toko). Isi genteng per m² sangat bervariasi (± 10–28 buah tergantung jenis & ukuran), jadi video hitung atap memakai contoh 14/m². Perbandingan berat & harga genteng sengaja relatif (tanpa angka), karena berbeda per merek dan daerah. Campuran beton dag memakai angka umum K-225 per m³ (semen 371 kg, pasir 698 kg, kerikil 1.047 kg, air 215 L; berat isi pasir ± 1,4 t/m³, kerikil ± 1,35 t/m³). Untuk bangunan sungguhan, ikuti gambar dan hitungan struktur.
