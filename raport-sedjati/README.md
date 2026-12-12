# Raport Sedjati: Laporan Perkembangan Belajar

Formulir raport untuk tutor Taman Belajar Sedjati. Tutor mengisi lewat link (bisa dari HP), lalu PDF raport
langsung jadi untuk dikirim ke orang tua. Semua raport juga tercatat di Google Sheets sehingga admin bisa
memeriksa, mengedit, dan membuat ulang PDF.

| Bagian | Teknologi |
|---|---|
| Formulir tutor | HTML + CSS + JavaScript murni, Apps Script Web App |
| Database | Google Sheets (sheet `Raport` dan `Pengaturan`) |
| PDF | Konverter HTML→PDF bawaan Apps Script, disimpan di Google Drive |

## Program dan indikator

| Program | Indikator |
|---|---|
| Kelas Bahasa | Vocabulary · Pronunciation · Reading · Writing · Speaking |
| Kelas Tahfidz | Capaian Hafalan · Kelancaran Hafalan · Tajwid dan Makhraj · Muroja'ah |
| Kelas TKA | Memahami Bacaan Panjang · Kosakata Literasi · Numerasi Dasar · Kemampuan Numerasi · Memahami Soal Numerasi |

Setiap indikator dinilai **1–5 bintang** dan boleh diberi keterangan singkat (maks. 120 karakter):

| Bintang | Arti |
|---|---|
| ★ | Perlu bimbingan |
| ★★ | Mulai berkembang |
| ★★★ | Berkembang sesuai harapan |
| ★★★★ | Berkembang sangat baik |
| ★★★★★ | Istimewa |

Catatan perkembangan (sama untuk semua program, wajib diisi, maks. 350 karakter agar raport muat 1 halaman):
Kekuatan Ananda · Perkembangan Ananda · Fokus Semester Depan · Catatan Tutor.

Indikator, deskripsinya, dan arti bintang diatur di **satu tempat**: `PROGRAMS` dan `STAR_LABELS` di
`apps-script/Render.gs`. Formulir dan PDF otomatis ikut berubah.

## Daftar file

| File | Fungsi |
|---|---|
| `apps-script/Code.gs` | Backend: web app, simpan raport, buat PDF, menu admin, `setupSpreadsheet()` |
| `apps-script/Render.gs` | Program, indikator, dan desain raport (dipakai untuk pratinjau **dan** PDF) |
| `apps-script/Index.html` | Formulir tutor dengan pratinjau raport langsung |
| `apps-script/appsscript.json` | Manifest: zona waktu, izin akses, pengaturan web app |
| `tools/build-preview.js` | Membuat pratinjau tanpa akun Google dan contoh PDF (tidak disalin ke Apps Script) |
| `preview/` | Hasil pratinjau: `formulir-tutor.html` dan `contoh-raport-*.pdf` |

## Alur kerja

```
Tutor buka link ─► pilih program ─► isi identitas, bintang, catatan ─► (pratinjau raport di samping)
   │
   ▼  "Simpan & Buat PDF" + kode tutor
Server ─► cek kode & isian ─► tambah baris di sheet Raport (status "Menunggu review")
   │                        └► buat PDF di folder Drive "Raport Sedjati - PDF" (link di kolom pdf_url)
   ▼
Tutor langsung mengunduh PDF ─► kirim ke orang tua
   │
Admin (Sheets) ─► baca / edit baris ─► menu "Buat / perbarui PDF" ─► ubah status
```

Mau semua raport diperiksa admin dulu? Isi `pdf_langsung_untuk_tutor` = `tidak`. Tutor hanya mengirim,
dan PDF dibuat admin lewat menu setelah raport direview.

## Pemasangan (sekitar 10 menit)

1. Buat Google Sheets baru, mis. **"Raport Sedjati"**.
2. Buka **Ekstensi → Apps Script**. Hapus isi `Code.gs` bawaan.
3. Buat file sesuai daftar di bawah, lalu salin isinya dari folder `apps-script/`:
   - `Code.gs` (sudah ada, tempel isinya)
   - **+ → Skrip**, beri nama `Render` → tempel `Render.gs`
   - **+ → HTML**, beri nama `Index` → tempel `Index.html`
   - **Setelan proyek (ikon gir)** → centang *Tampilkan file manifes "appsscript.json"* → tempel `appsscript.json`
4. Simpan. Pilih fungsi `setupSpreadsheet` lalu klik **Jalankan**, dan izinkan akses.
   Sheet `Raport` dan `Pengaturan` akan dibuat, dan **kode tutor** ditampilkan.
5. Isi sheet `Pengaturan`: `kota`, `nama_penanggung_jawab`, `daftar_tutor`, `periode_aktif`, `logo_url` (opsional).
6. **Terapkan → Deployment baru → Aplikasi web**:
   - Jalankan sebagai: **Saya**
   - Yang memiliki akses: **Siapa saja**
7. Salin URL aplikasi web, lalu bagikan URL dan **kode tutor** ke para tutor.

Setelah kode diubah: **Terapkan → Kelola deployment → edit → Versi: Versi baru**, supaya URL tetap sama.

## Pengaturan (sheet `Pengaturan`)

| key | Fungsi |
|---|---|
| `nama_lembaga` | Nama di kop raport |
| `alamat` | Baris kecil di bawah nama lembaga (opsional) |
| `kota` | Untuk "Kota, tanggal" di tanda tangan |
| `logo_url` | ID file / link Google Drive atau `https://...`. Kosong = logo teks "TBS" |
| `nama_penanggung_jawab`, `jabatan_penanggung_jawab` | Penanda tangan kanan bawah |
| `periode_aktif` | Terisi otomatis di formulir, mis. `Semester 1 · 2026/2027` |
| `daftar_tutor` | Nama tutor dipisah koma, untuk pilihan cepat |
| `kode_tutor` | Kode wajib saat mengirim. Ganti kapan saja bila bocor |
| `pdf_langsung_untuk_tutor` | `ya` / `tidak` (lihat alur kerja) |
| `bagikan_pdf_dengan_link` | `ya` = file PDF di Drive bisa dibuka siapa saja yang punya link-nya |
| `folder_pdf_id` | Folder Drive penyimpan PDF (dibuat otomatis) |

## Menu admin di Sheets: "Raport Sedjati"

- **Pratinjau raport (baris terpilih)**: melihat raport dari data di baris itu.
- **Buat / perbarui PDF (baris terpilih)**: setelah mengedit sel, buat PDF baru. PDF lama dipindah ke sampah. Bisa memilih banyak baris sekaligus.
- **Tandai: Disetujui / Perlu revisi / Terkirim ke orang tua**: mengubah kolom status (berwarna).
- **Buka folder PDF**, **Siapkan / perbaiki spreadsheet**.

## Pratinjau tanpa akun Google

```bash
node tools/build-preview.js --pdf
```

Hasilnya `preview/formulir-tutor.html` (formulir dengan data contoh fiktif; tombol kirim membuka jendela cetak)
dan `preview/contoh-raport-{bahasa,tahfidz,tka}.pdf`. Opsi `--pdf` butuh Playwright + Chromium.

**Catatan:** contoh PDF di `preview/` dibuat dengan Chrome. PDF di Apps Script memakai konverter milik Google
yang dukungan CSS-nya lebih sederhana. Karena itu desain raport sengaja hanya memakai tabel dan CSS dasar,
tetapi sudut membulat dan ukuran huruf bisa sedikit berbeda. Setelah dipasang, coba kirim satu raport dan
periksa hasil PDF-nya.

## Keamanan

- Spreadsheet tidak dibagikan. Web app berjalan sebagai akun admin, sehingga tutor tidak pernah mendapat akses ke Sheets.
- Kiriman wajib memakai kode tutor. Setelah 8 kali salah, pengiriman dikunci 15 menit.
- Semua isian divalidasi ulang di server (wajib isi, panjang maksimum, bintang 1–5).
- Isian yang diawali `=`, `+`, `-`, atau `@` disimpan sebagai teks, bukan rumus.
- Draf formulir tersimpan di perangkat tutor (localStorage) agar tidak hilang bila halaman tertutup, dan terhapus setelah raport terkirim.
