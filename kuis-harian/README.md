# Kebun Kuis Harian

Kuis harian interaktif untuk anak SD dengan tiga kelompok:
**Benih** (kelas 1–2), **Tunas** (kelas 3–4), dan **Bunga** (kelas 5–6).

## Isi

- 5 materi dasar: Literasi, Numerasi, Bahasa, Rukun Iman & Islam, Adab.
- Setiap materi punya **4 tahap × 20 soal** (Mudah, Sedang, Menantang, Jagoan) di setiap kelompok.
  Tahap berikutnya terbuka jika anak menjawab benar minimal 12 dari 20 soal.
  - Literasi: 40 bacaan yang ditulis tangan (5 soal per bacaan).
  - Numerasi: 5 soal tulisan tangan + 15 soal yang dibuat otomatis dengan angka yang selalu berbeda.
  - Bahasa, Rukun Iman & Islam, Adab: 5 soal tulisan tangan + 15 soal yang dirangkai dari bank kosakata dan fakta.
- 6 jenis soal: pilihan ganda, benar/salah, isian, susun urutan, pasangkan, susun huruf.
- **Tantangan Hari Ini**: 10 soal campuran, naik tingkat setiap 5 hari. Ada hitungan hari beruntun.
- **Papan Juara** per kelompok, untuk minggu ini (mulai Senin) dan sepanjang waktu. Poin: 10 per jawaban benar, +5 jika benar 3 kali berturut-turut.
- **Ruang Guru** (pakai PIN): pantau capaian setiap anak, tambah soal ke tahap tertentu, tambah materi.
- Beberapa anak bisa bergantian memakai satu HP. Setiap anak mendapat **kode pemain** 6 huruf untuk melanjutkan di HP lain.

## File

| File | Isi |
|---|---|
| `index.html` | Aplikasi |
| `generator.js` | Pembuat soal numerasi dan soal dari bank kosakata, penyusun tahap |
| `soal-dasar.js` | Soal tulisan tangan Numerasi, Bahasa, Iman, Adab |
| `soal-literasi.js` | Bacaan dan soal Literasi |
| `soal-relasi.js` | Bank kosakata dan fakta untuk Bahasa, Iman, Adab |
| `apps-script/Code.gs` | Server Google Apps Script (menyimpan ke Spreadsheet) |
| `apps-script/Index.html` | Semua file di atas digabung jadi satu, siap ditempel ke Apps Script |
| `build.js` | Membuat ulang `apps-script/Index.html` (`node build.js`) |

Jika `index.html` atau file soal diubah, jalankan `node build.js` lalu tempel ulang `Index.html` ke Apps Script.

## Pasang di Google Apps Script (±10 menit)

1. Buka <https://sheets.new> untuk membuat Spreadsheet baru, misalnya **Kebun Kuis Harian**.
2. Klik **Ekstensi → Apps Script**.
3. Hapus isi `Code.gs`, lalu tempel seluruh isi [`apps-script/Code.gs`](apps-script/Code.gs). Klik **Simpan**.
4. Klik **+** di samping *File* → **HTML**, beri nama `Index` (tanpa `.html`). Hapus isinya, lalu tempel seluruh isi [`apps-script/Index.html`](apps-script/Index.html). Klik **Simpan**.
5. Pilih fungsi **`setup`** lalu klik **Jalankan**. Izinkan akses (*Tinjau izin → pilih akun → Lanjutan → Buka proyek → Izinkan*).
   Tab **Hasil, Siswa, Soal, Materi, Pengaturan** dibuat otomatis.
6. Buka tab **Pengaturan** di Spreadsheet dan **ganti PIN Guru** (bawaan `1234`). Isi juga Nama Sekolah jika mau.
7. Klik **Terapkan (Deploy) → Deployment baru**. Klik ikon roda gigi lalu pilih **Aplikasi web**:
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja** (*Anyone*)
8. Klik **Terapkan**, lalu salin **URL aplikasi web** (berakhiran `/exec`). Bagikan URL ini ke anak-anak/orang tua.

> Jika `Code.gs` atau `Index.html` diubah, gunakan **Terapkan → Kelola deployment → Edit (ikon pensil) → Versi: Versi baru → Terapkan** agar URL tetap sama.

## Isi Spreadsheet

- **Hasil**: satu baris setiap kali anak menyelesaikan tahap atau tantangan harian (waktu, kode, nama, kelompok, materi, tahap, benar, nilai, bintang, poin, durasi).
- **Siswa**: satu baris per anak yang selalu diperbarui (terakhir aktif, total poin, bintang, tahap selesai, hari beruntun, capaian per materi, misalnya `2/4`).
- **Soal**: soal tambahan dari guru. Bisa diisi dari Ruang Guru atau diketik langsung di sini:
  | Jenis | Kolom Jawaban | Kolom Pilihan Lain |
  |---|---|---|
  | Pilihan ganda | jawaban benar | pilihan salah, dipisah `\|` |
  | Benar atau salah | `Benar` atau `Salah` | – |
  | Isian singkat | jawaban, alternatif dipisah `\|` | – |
  | Susun urutan | urutan benar, dipisah `\|` | – |
  | Pasangkan | `kiri = kanan`, dipisah `\|` | – |
  | Susun huruf | satu kata | – |

  Kolom **Tahap** 1–4 ikut tahap bawaan, 5 menjadi tahap Ekstra. Kolom **Aktif** `Tidak` menyembunyikan soal.
- **Materi**: materi tambahan. Materi baru muncul di kebun anak setelah ada soalnya.
- **Pengaturan**: PIN Guru dan Nama Sekolah.

Perubahan di tab Soal dan Materi terlihat oleh anak paling lambat 5 menit kemudian.

## Catatan

- Progres anak juga tersimpan di HP masing-masing. Jika internet putus, hasil disimpan dulu lalu dikirim otomatis saat aplikasi dibuka lagi.
- Jika `index.html` dibuka langsung (bukan lewat Apps Script), aplikasi berjalan dalam **mode pratinjau**: semua data hanya tersimpan di perangkat itu dan PIN guru adalah `1234`.
