// Contoh cerita. Susunan: [tempat, waktu, tokoh, kamera, Arab, judul, narasi, sumber]
const b = (...a) => a.map(([tempat, waktu, tokoh, kamera, arab, judul, teks, sumber = '']) => ({ tempat, waktu, tokoh, kamera, arab, judul, teks, sumber }));
const BIS = 'بِسْمِ اللّٰهِ الرَّحْمٰنِ الرَّحِيْمِ';
export const CERITA = [
  { nama: 'Hadis tentang Niat', isi: b(
    ['gurun', 'fajar', 'tanpa', 'naik', '', 'Amal sama, nilainya beda?', 'Dua orang mengerjakan amal yang sama. Mengapa nilainya bisa berbeda di sisi Allah?'],
    ['quran', 'malam', 'tanpa', 'dekat', 'إِنَّمَا الْأَعْمَالُ بِالنِّيَّاتِ', 'Tergantung niatnya', 'Rasulullah shallallahu alaihi wasallam bersabda, sesungguhnya amal itu tergantung niatnya.', 'HR. Bukhari no. 1 dan Muslim no. 1907'],
    ['gurun', 'siang', 'tanpa', 'putar', '', 'Setiap orang mendapat niatnya', 'Dan setiap orang akan mendapatkan sesuai dengan apa yang ia niatkan.', 'HR. Bukhari no. 1 dan Muslim no. 1907'],
    ['kampung', 'siang', 'pria', 'dekat', '', 'Bekerja bisa bernilai ibadah', 'Bekerja mencari nafkah halal untuk keluarga pun bisa bernilai ibadah, bila diniatkan karena Allah.'],
    ['masjid', 'senja', 'wanita', 'dekat', '', 'Luruskan niat hari ini', 'Jadi, sebelum mulai beramal, luruskan dulu niat kita. Simpan video ini sebagai pengingat.']) },
  { nama: 'Lima Rukun Islam', isi: b(
    ['langit', 'malam', 'putra', 'dekat', BIS, 'Lima Rukun Islam', 'Assalamualaikum. Sudah hafal lima rukun Islam? Yuk, kita ulang bersama-sama.'],
    ['masjid', 'fajar', 'tanpa', 'naik', 'الشَّهَادَتَانِ', '1. Syahadat', 'Pertama, syahadat. Kita bersaksi bahwa tiada tuhan selain Allah, dan Nabi Muhammad adalah utusan Allah.'],
    ['sholat', 'siang', 'tanpa', 'dekat', 'الصَّلَاةُ', '2. Sholat', 'Kedua, sholat. Kita mengerjakan sholat wajib lima kali dalam sehari semalam.'],
    ['kampung', 'senja', 'ayah', 'dekat', 'الزَّكَاةُ', '3. Zakat', 'Ketiga, zakat. Di dalam harta kita ada hak orang lain yang membutuhkan.'],
    ['kampung', 'malam', 'tanpa', 'naik', 'الصَّوْمُ', '4. Puasa Ramadan', 'Keempat, puasa Ramadan. Menahan diri dari terbit fajar sampai matahari terbenam.'],
    ['kabah', 'siang', 'tanpa', 'putar', 'الْحَجُّ', '5. Haji', 'Kelima, haji ke Baitullah bagi yang mampu.'],
    ['masjid', 'senja', 'ibu', 'dekat', '', 'Sudah hafal?', 'Coba sebutkan lagi satu per satu. Simpan video ini, lalu ajak temanmu menghafal!']) },
  { nama: 'Sholat Lima Waktu', isi: b(
    ['masjid', 'fajar', 'putra', 'dekat', BIS, 'Sholat Lima Waktu', 'Berapa rakaat sholat wajib kita dalam sehari? Ayo kita hitung!'],
    ['masjid', 'fajar', 'tanpa', 'naik', 'الْفَجْرُ', 'Subuh: 2 rakaat', 'Subuh dua rakaat, sejak terbit fajar sampai sebelum matahari terbit.'],
    ['sholat', 'siang', 'tanpa', 'dekat', 'الظُّهْرُ', 'Zuhur: 4 rakaat', 'Zuhur empat rakaat, setelah matahari tergelincir ke barat.'],
    ['gurun', 'siang', 'tanpa', 'putar', 'الْعَصْرُ', 'Asar: 4 rakaat', 'Asar empat rakaat, di waktu sore.'],
    ['masjid', 'senja', 'tanpa', 'putar', 'الْمَغْرِبُ', 'Magrib: 3 rakaat', 'Magrib tiga rakaat, setelah matahari terbenam.'],
    ['langit', 'malam', 'tanpa', 'dekat', 'الْعِشَاءُ', 'Isya: 4 rakaat', 'Isya empat rakaat, ketika malam sudah gelap.'],
    ['kampung', 'malam', 'ayah', 'dekat', '', 'Semuanya 17 rakaat', 'Jadi semuanya tujuh belas rakaat. Yuk, jaga sholat tepat waktu!']) },
  { nama: 'Sayang Ayah dan Ibu', isi: b(
    ['kampung', 'siang', 'putri', 'dekat', BIS, 'Sayang Ayah dan Ibu', 'Siapa yang merawat kita sejak kecil? Ayah dan ibu, ya!'],
    ['quran', 'siang', 'tanpa', 'dekat', 'وَبِالْوَالِدَيْنِ اِحْسَانًا', "QS Al-Isra' ayat 23", 'Di dalam Al-Quran, Allah memerintahkan kita berbuat baik kepada kedua orang tua.'],
    ['kampung', 'siang', 'ibu', 'putar', '', 'Bicara dengan lembut', 'Berbicaralah dengan lembut. Berkata "ah" saja kepada mereka dilarang.'],
    ['kampung', 'senja', 'ayah', 'dekat', '', 'Bantu pekerjaan rumah', 'Bantu ayah dan ibu di rumah, walaupun hanya merapikan mainan sendiri.'],
    ['quran', 'malam', 'putra', 'dekat', 'رَبِّ ارْحَمْهُمَا كَمَا رَبَّيَانِيْ صَغِيْرًا', "QS Al-Isra' ayat 24", 'Lalu doakan. Ya Tuhanku, sayangilah keduanya, sebagaimana mereka mendidikku waktu kecil.'],
    ['langit', 'malam', 'putri', 'dekat', '', 'Peluk mereka hari ini', 'Kirim video ini kepada ayah dan ibu, dan ucapkan terima kasih.']) },
  { nama: 'Menyambut Ramadan', isi: b(
    ['langit', 'malam', 'tanpa', 'dekat', 'رَمَضَانُ كَرِيْمٌ', 'Marhaban ya Ramadan', 'Hilal sudah terlihat. Bulan yang kita rindukan telah tiba!'],
    ['kampung', 'malam', 'ayah', 'dekat', '', 'Kampung jadi ramai', 'Lentera dinyalakan, dan semua bersiap menyambut bulan suci.'],
    ['quran', 'malam', 'tanpa', 'dekat', 'كُتِبَ عَلَيْكُمُ الصِّيَامُ', 'QS Al-Baqarah ayat 183', 'Allah mewajibkan puasa kepada orang beriman, agar kita bertakwa.'],
    ['kampung', 'fajar', 'ibu', 'putar', '', 'Bangun untuk sahur', 'Bangun sahur bersama keluarga, lalu berniat puasa.'],
    ['sholat', 'malam', 'tanpa', 'dekat', '', 'Tarawih berjamaah', 'Malamnya kita sholat tarawih dan membaca Al-Quran.'],
    ['masjid', 'senja', 'putra', 'dekat', '', 'Selamat berpuasa', 'Selamat menunaikan ibadah puasa. Semoga Allah menerima amal kita. Aamiin.']) },
];
