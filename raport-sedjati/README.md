# Raport Sedjati: Laporan Perkembangan Belajar

Formulir raport untuk tutor Taman Belajar Sedjati. Tutor mengisi lewat link (bisa dari HP) lalu menekan
**Simpan Raport**. PDF raport (2 halaman, dengan desain latar Taman Belajar Sedjati) otomatis tersimpan di
**Google Drive admin**, dan datanya masuk ke **Google Sheets** untuk diperiksa admin.

## Program dan indikator

| Program | Indikator |
|---|---|
| Kelas Bahasa | Vocabulary · Pronunciation · Reading · Writing · Speaking |
| Kelas Tahfidz | Capaian Hafalan · Kelancaran Hafalan · Tajwid dan Makhraj · Muroja'ah |
| Kelas TKA | Memahami Bacaan Panjang · Kosakata Literasi · Numerasi Dasar · Kemampuan Numerasi · Memahami Soal Numerasi |

Setiap indikator dinilai 1–5 bintang (★ Perlu bimbingan · ★★ Mulai berkembang · ★★★ Berkembang sesuai harapan ·
★★★★ Berkembang sangat baik · ★★★★★ Istimewa) dan boleh diberi keterangan singkat (maks. 120 karakter).

Catatan perkembangan (sama untuk semua program, wajib, maks. 350 karakter):
Kekuatan Ananda · Perkembangan Ananda · Fokus Semester Depan · Catatan Tutor.

Isi raport PDF:
- **Halaman 1**: identitas ananda (di kotak "Identitas Ananda" pada desain) dan tabel penilaian bintang.
- **Halaman 2**: 4 catatan perkembangan dan tanda tangan tutor serta kepala.

Indikator dan arti bintang diatur di satu tempat, yaitu `PROGRAMS` dan `STAR_LABELS` di `apps-script/Render.gs`.

## Daftar file

| File | Fungsi | Disalin ke Apps Script? |
|---|---|---|
| `apps-script/Code.gs` | Backend: simpan raport, simpan PDF ke Drive, menu admin, setup | Ya |
| `apps-script/Render.gs` | Program, indikator, dan desain raport | Ya |
| `apps-script/Index.html` | Formulir tutor + pratinjau raport | Ya |
| `apps-script/PdfMaker.html` | Membuat PDF di browser (html2canvas + jsPDF) | Ya |
| `apps-script/AdminPdf.html` | Dialog admin: pratinjau & buat ulang PDF | Ya |
| `apps-script/appsscript.json` | Manifest (izin akses, zona waktu, web app) | Ya |
| `assets/background-raport.jpg` | Gambar latar raport | Upload ke Google Drive |
| `tools/`, `preview/` | Alat pratinjau dan contoh PDF | Tidak |

## Cara upload ke Apps Script

### A. Siapkan gambar latar
1. Upload `assets/background-raport.jpg` ke Google Drive admin (folder mana saja).
2. Klik kanan file → **Bagikan → Salin link**. Simpan link ini untuk langkah C.4. File tidak perlu dibagikan ke siapa pun.

### B. Buat spreadsheet dan project Apps Script
1. Buka [sheets.new](https://sheets.new), lalu beri nama mis. **Raport Sedjati**.
2. Menu **Ekstensi → Apps Script**. Beri nama project mis. **Raport Sedjati**.
3. Klik ikon **gir (Setelan project)** → centang **Tampilkan file manifes "appsscript.json" di editor**.
4. Kembali ke **Editor (ikon `< >`)**, lalu buat file-file berikut dan **tempel isinya persis** dari folder `apps-script/`:

   | Di editor Apps Script | Cara membuat | Isi dari |
   |---|---|---|
   | `Code.gs` | Sudah ada; hapus isinya lalu tempel | `Code.gs` |
   | `Render.gs` | **+ → Skrip**, ketik `Render` | `Render.gs` |
   | `Index.html` | **+ → HTML**, ketik `Index` | `Index.html` |
   | `PdfMaker.html` | **+ → HTML**, ketik `PdfMaker` | `PdfMaker.html` |
   | `AdminPdf.html` | **+ → HTML**, ketik `AdminPdf` | `AdminPdf.html` |
   | `appsscript.json` | Sudah ada; hapus isinya lalu tempel | `appsscript.json` |

   Nama file harus sama persis, termasuk huruf besar/kecil (ekstensi `.gs`/`.html` ditambahkan otomatis).
5. Klik **Simpan (ikon disket)**.

### C. Jalankan setup
1. Di toolbar editor, pilih fungsi **`setupSpreadsheet`** → klik **Jalankan**.
2. Muncul permintaan izin: **Tinjau izin** → pilih akun admin → **Lanjutan → Buka Raport Sedjati (tidak aman)** → **Izinkan**.
   (Peringatan ini wajar untuk script buatan sendiri. Izin yang diminta: spreadsheet ini, membuat file PDF di Drive,
   dan membaca gambar latar.)
3. Buka lagi tab spreadsheet. Sheet **Raport** dan **Pengaturan** sudah dibuat.
4. Di sheet **Pengaturan**, isi kolom `value`:
   - `background_raport`: tempel link gambar latar dari langkah A.2
   - `kota`, mis. `Yogyakarta`
   - `nama_penanggung_jawab`: nama kepala yang tanda tangan
   - `periode_aktif`, mis. `Semester 1 · 2026/2027`
   - `daftar_tutor`, mis. `Kak Aisyah, Kak Dini, Ustadzah Rina`
5. Muat ulang (refresh) spreadsheet. Menu **Raport Sedjati** akan muncul di bar menu.

### D. Terbitkan formulir untuk tutor
1. Di editor Apps Script: **Terapkan → Deployment baru**.
2. Ikon gir di samping "Pilih jenis" → **Aplikasi web**.
3. Isi:
   - Deskripsi: `Formulir raport`
   - Jalankan sebagai: **Saya (email admin)**
   - Yang memiliki akses: **Siapa saja**
4. Klik **Terapkan**, lalu salin **URL aplikasi web** (berakhiran `/exec`).
5. Uji sendiri dulu: buka URL itu, isi satu raport, lalu tekan **Simpan Raport**. Cek apakah baris baru muncul
   di sheet **Raport** dan PDF-nya ada di folder Drive **Raport Sedjati - PDF** (link di kolom `pdf_url`).
6. Bagikan URL ke para tutor.

### E. Jika nanti kode diubah
Simpan, lalu **Terapkan → Kelola deployment → ikon pensil → Versi: Versi baru → Terapkan**.
URL untuk tutor tetap sama. (Perubahan di sheet Pengaturan langsung berlaku tanpa deploy ulang.)

## Sehari-hari untuk admin

- Setiap raport yang disimpan tutor masuk ke sheet **Raport** dengan status **Menunggu review**, dan PDF-nya
  ada di kolom `pdf_url`.
- Menu **Raport Sedjati**:
  - **Pratinjau & buat ulang PDF (baris terpilih)**: setelah mengedit sel (mis. memperbaiki salah ketik atau
    bintang), pilih barisnya lalu buat ulang PDF. PDF lama otomatis dipindah ke sampah. Bisa beberapa baris sekaligus.
  - **Tandai: Disetujui / Perlu revisi / Terkirim ke orang tua**: mengubah status (berwarna).
  - **Buka folder PDF**.
- Kirim ke orang tua: unduh PDF dari Drive lalu kirim lewat WhatsApp. Atau isi `bagikan_pdf_dengan_link` = `ya`
  agar link `pdf_url` bisa langsung dikirim.

## Pengaturan lain (sheet Pengaturan)

| key | Fungsi |
|---|---|
| `jabatan_penanggung_jawab` | Jabatan di bawah tanda tangan (default: Kepala Taman Belajar Sedjati) |
| `nama_lembaga` | Nama di judul formulir |
| `kode_tutor` | Opsional. Jika diisi, formulir meminta kode ini sebelum menyimpan (mencegah orang luar mengirim raport) |
| `bagikan_pdf_dengan_link` | `ya` = PDF bisa dibuka siapa saja yang punya link-nya |
| `folder_pdf_id` | Folder Drive penyimpan PDF (dibuat otomatis) |

## Catatan teknis

- PDF dibuat di browser tutor dengan html2canvas + jsPDF (dimuat dari cdnjs), karena konverter PDF bawaan
  Apps Script tidak bisa menampilkan gambar latar. Hasilnya sama persis dengan pratinjau. Isi PDF berupa gambar
  (sekitar 800 KB per raport), jadi teksnya tidak bisa diblok atau disalin.
- Raport memakai font bawaan perangkat (Segoe UI / Roboto / Arial). Font web sengaja tidak dipakai karena
  membuat html2canvas menghilangkan spasi dan tanda baca.
- Jika memakai gambar latar dengan tata letak berbeda, sesuaikan angka `LAYOUT` di `Render.gs`.
- Pratinjau tanpa akun Google: `node tools/build-preview.js --pdf` (butuh paket npm `html2canvas@1.4.1`,
  `jspdf@2.5.1`, dan Playwright).

## Keamanan

- Spreadsheet tidak dibagikan. Web app berjalan sebagai akun admin, sehingga tutor tidak mendapat akses ke Sheets maupun Drive.
- Fungsi admin (membaca data baris, membuat ulang PDF) hanya bisa dipakai dari spreadsheet oleh editornya,
  tidak bisa dari formulir publik.
- Semua isian divalidasi ulang di server, dan file yang diterima diperiksa harus berupa PDF (maks. 15 MB).
- Isian yang diawali `=`, `+`, `-`, atau `@` disimpan sebagai teks, bukan rumus.
- Formulir bisa diakses siapa saja yang tahu link-nya. Jika khawatir link tersebar, isi `kode_tutor`.
