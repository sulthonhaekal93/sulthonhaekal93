# 🌙 Tahfidz Juz 30 — Murojaah Seru

**Taman Belajar Sedjati — game murojaah hafalan Al-Qur'an untuk anak.**

Anak mengulang (murojaah) hafalan Juz 30 lewat 5 jenis permainan, mengumpulkan poin, menjaga 🔥 hari beruntun lewat **Tantangan Harian**, dan berlomba dengan teman di **Papan Peringkat**. Dibuat untuk HP (Android/iPhone), juga jalan di tablet dan laptop. Tanpa iklan, tanpa server, tanpa daftar akun.

## Isi permainan

| Jenis soal | Cara main |
|---|---|
| 🔗 **Sambung Ayat** | Satu ayat ditampilkan, anak memilih ayat **berikutnya** dari 4 pilihan (pengecoh diambil dari surat yang sama agar benar-benar menguji hafalan). |
| 🧩 **Cocokkan Ayat** | 3–4 ayat dipotong dua. Anak memasangkan **awal ayat** dengan **akhir ayat**-nya. |
| 🧱 **Susun Ayat** | Kata-kata satu ayat diacak. Anak mengetuk kata sesuai urutan. Ayat sebelumnya ditampilkan sebagai petunjuk. |
| 🔢 **Urutkan Ayat** | 3–4 ayat berurutan diacak. Anak mengetuk sesuai urutan yang benar. |
| 🕵️ **Tebak Surat** | Satu ayat ditampilkan, anak menebak dari surat apa. |

- **Pilih sendiri:** surat mana saja (bisa banyak sekaligus, ada tombol cepat *Hafalanku*, *An-Nas–Ad-Duha*, *Semua*), jenis soal apa saja, dan jumlah soal (5 / 10 / 15).
- **Tantangan Harian ☀️:** 10 soal campuran dari surat di *Hafalanku*, berganti setiap hari, hanya sekali sehari, bonus +20 poin. Main setiap hari untuk menjaga 🔥 hari beruntun. Anak dengan hafalan yang sama mendapat soal yang sama di hari yang sama, jadi adil untuk dilombakan.
- **Ramah anak:** jika salah, jawaban benar langsung ditunjukkan beserta terjemahan dan tombol 🔊 *Dengar* (murottal Syaikh Mishary Alafasy). Untuk soal susun/urutkan/cocokkan, setelah 3 kali salah muncul petunjuk yang menyala. Kalimat pujian: *MasyaAllah, Barakallah, Mumtaz!*
- **Poin:** 10 poin per soal benar (susun/urutkan/cocokkan: 7/4/2 poin jika ada salah ketuk), +2 kombo saat 3 soal benar beruntun, +20 bonus Tantangan Harian.
- **Hafalanku 📖:** anak menandai surat yang sudah hafal. Setiap surat menampilkan persentase ketepatan murojaah.
- **Prestasi 🎖️:** 13 lencana (Langkah Pertama, Mumtaz, Sepekan Istiqamah, Hafiz Juz 30, dll.), ketepatan per jenis soal, dan daftar **ayat yang sering tertukar** untuk diulang.
- **Papan Peringkat 🏆:** *Harian* (Tantangan Harian hari ini), *Minggu ini*, dan *Semua*. Dua sumber: **📱 HP ini** (semua anak yang bergantian memakai satu HP) dan **🏫 Kelas (online)** jika ustadz/guru menghubungkan Google Spreadsheet (lihat di bawah).
- Beberapa anak bisa bergantian di satu HP. Ukuran huruf Arab bisa diperbesar. Bisa dipasang ke layar utama HP dan dibuka tanpa internet setelah sekali dibuka (kecuali audio & papan online).

## Teks Al-Qur'an

Teks ayat **tidak diketik manual**. Semua diambil otomatis oleh `tools/build-data.js` dari paket npm [`quran-json`](https://www.npmjs.com/package/quran-json) v3.1.2 yang memuat **Rasm Utsmani dari QuranEnc** (The Noble Qur'an Encyclopedia, quranenc.com) beserta terjemahan Bahasa Indonesia. Tes otomatis memastikan 37 surat dan 564 ayat lengkap dan sama persis dengan sumbernya, serta setiap soal memiliki tepat satu jawaban benar (termasuk ayat yang berulang seperti Al-Kafirun ayat 3 & 5).

Huruf Arab memakai font **Scheherazade New** (SIL) karena dapat menampilkan semua tanda baca Utsmani dengan benar.

> Mohon tetap ditashih oleh ustadz/ustadzah sebelum dipakai luas. Jika menemukan kekeliruan, laporkan agar segera diperbaiki.

## Data santri di Google Spreadsheet + Papan Peringkat Online (opsional, ±10 menit)

Tanpa langkah ini game tetap jalan dengan papan peringkat di HP masing-masing. Hubungkan Google Spreadsheet agar ustadz/ustadzah **punya data semua anak dan capaian hafalannya di satu tempat**, sekaligus agar **anak-anak satu kelas/TPQ bisa saling berlomba dari HP masing-masing**.

Spreadsheet akan berisi dua tab:

| Tab | Isi |
|---|---|
| **Rekap Santri** | Satu baris per anak, selalu diperbarui: nama, kelas, terakhir main, total poin, jumlah latihan, ketepatan, hari beruntun & rekornya, jumlah Tantangan Harian, **jumlah & daftar surat yang sudah hafal**, **ketepatan per surat** (misal *An-Nas 95% (20 soal)*), **surat yang perlu dimurojaah** (ketepatan di bawah 70%), **ayat yang sering salah**, ketepatan per jenis soal, dan lencana. |
| **Skor** | Satu baris setiap kali anak menyelesaikan latihan / Tantangan Harian: waktu, tanggal, nama, kelas, mode, poin, benar, jumlah soal, surat, jenis soal, dan **ayat yang perlu diulang** di sesi itu. Papan peringkat dihitung dari tab ini. |

### Langkah 1 — Buat spreadsheet & tempel kode

1. Buka <https://sheets.new> (masuk dengan akun Google lembaga/TPQ). Beri nama, misalnya **Data Tahfidz Juz 30**.
2. Klik menu **Ekstensi → Apps Script**. Tab baru terbuka.
3. Hapus semua isi `Code.gs`, lalu tempel seluruh isi [`apps-script/Code.gs`](apps-script/Code.gs) (buka file itu di GitHub → klik ikon **Copy raw file**). Klik 💾 **Simpan**.
4. Di atas editor, pilih fungsi **`setup`** lalu klik ▶ **Jalankan**.
5. Muncul permintaan izin: **Tinjau izin → pilih akun → Lanjutan (Advanced) → Buka proyek (tidak aman) → Izinkan**. Peringatan ini wajar karena skrip dibuat sendiri, bukan dari Google.
6. Kembali ke spreadsheet: tab **Skor** dan **Rekap Santri** sudah ada.

### Langkah 2 — Jadikan aplikasi web

1. Di Apps Script klik **Terapkan (Deploy) → Deployment baru**.
2. Klik ikon ⚙️ di samping *Pilih jenis*, pilih **Aplikasi web**.
3. Isi: *Jalankan sebagai*: **Saya** · *Yang memiliki akses*: **Siapa saja** (*Anyone*).
4. Klik **Terapkan**, lalu **salin URL aplikasi web** (berakhiran `/exec`).
5. Cek: tempel URL itu di browser. Jika muncul `{"ok":true,"app":"tahfidz-juz30",...}` berarti sudah aktif.

### Langkah 3 — Sambungkan ke game

- **Cara A (disarankan, berlaku untuk semua anak):** di GitHub buka `tahfidz-juz30/config.js` → ikon ✏️ **Edit** → isi `SHEET_API_URL: 'https://script.google.com/macros/s/XXXX/exec'` → **Commit changes**. Setelah 1–2 menit, semua HP yang membuka game otomatis tersambung.
- **Cara B (hanya HP itu):** buka game → ⚙️ **Pengaturan** → tempel URL → **Tes & simpan**.

### Langkah 4 — Coba

Mainkan satu latihan sampai selesai. Di layar hasil muncul *✅ Skor terkirim ke papan peringkat kelas!*, dan dalam beberapa detik baris baru muncul di tab **Skor** dan **Rekap Santri**.

### Tips untuk ustadz/ustadzah

- Data anak masuk ke spreadsheet **setiap kali ia menyelesaikan latihan atau Tantangan Harian**. Perubahan di *Hafalanku* ikut terkirim pada latihan berikutnya.
- Minta anak mengisi **Kelas / Kelompok** yang sama untuk satu kelas, dan memakai nama + inisial (misal *Aisyah R*) agar tidak tertukar. Di tab Rekap Santri, gunakan **Data → Filter** untuk menyaring per kelas, atau urutkan kolom *Total Poin* / *Jumlah Surat Hafal*.
- Kolom **Surat Perlu Dimurojaah** dan **Ayat Sering Salah** bisa langsung dipakai sebagai bahan setoran/murojaah di kelas.
- Jika internet anak putus, data disimpan dulu di HP lalu dikirim otomatis saat online.
- Tantangan Harian hanya dihitung sekali per anak per hari. Guru bisa menghapus baris yang tidak wajar langsung di tab Skor.
- Gunakan spreadsheet khusus game ini, bukan milik game Sedjati lainnya.
- Jika `Code.gs` diperbarui, tempel kode baru lalu **Terapkan → Kelola deployment → ✏️ Edit → Versi: Versi baru → Terapkan** agar URL tetap sama. Setelah itu jalankan `setup` sekali lagi agar tab baru dibuat.

## Menjalankan

Cukup buka `index.html` di browser. Atau jalankan server lokal:

```bash
cd tahfidz-juz30
npx http-server -p 8080 -c-1 .   # lalu buka http://localhost:8080
```

## Online-kan di GitHub Pages

1. Gabungkan (merge) branch ini ke `main`.
2. Di GitHub buka **Settings → Pages**, pilih *Source*: **Deploy from a branch** → `main` / `(root)` → **Save**.
3. Setelah 1–2 menit, game bisa dibuka (dan dibagikan ke wali santri) di:
   `https://sulthonhaekal93.github.io/sulthonhaekal93/tahfidz-juz30/`
4. Di HP: buka link → menu browser → **Tambahkan ke layar utama** agar tampil seperti aplikasi.

## Tes

```bash
cd tahfidz-juz30
npm install          # sekali saja (mengambil sumber teks Al-Qur'an untuk tes)
npm test             # data ayat, mesin soal (±130.000 pemeriksaan), penyimpanan, antrean online, Apps Script
npm run test:e2e     # main sungguhan di browser ukuran HP (Playwright)
```

## Struktur file

```
tahfidz-juz30/
├── index.html            kerangka semua layar
├── config.js             URL Google Spreadsheet (opsional)
├── manifest.webmanifest  supaya bisa dipasang di layar utama HP
├── sw.js                 penyimpanan offline
├── apps-script/Code.gs   penerima skor, Rekap Santri & papan peringkat di Google Spreadsheet
├── css/style.css         tampilan (mobile-first, mendukung "kurangi gerak")
├── js/data-juz30.js      teks & terjemahan Juz 30 (dibuat otomatis, jangan diedit)
├── js/quiz.js            mesin 5 jenis soal + Tantangan Harian
├── js/store.js           pemain, poin, hari beruntun, lencana, peringkat HP
├── js/online.js          kirim skor & ambil papan online (+ antrean offline)
├── js/app.js             layar & alur permainan
├── tools/build-data.js   pembuat js/data-juz30.js dari sumber
└── tests/                tes Node & Playwright
```

**Menambah juz lain nanti:** ubah rentang surat di `tools/build-data.js`, jalankan `npm run build:data`, lalu sesuaikan daftar surat di tes.

## Data & privasi

Hanya nama panggilan, kelas, dan avatar yang disimpan (di `localStorage` HP, kunci `tahfidz-juz30:v1`). Jika spreadsheet diaktifkan, nama panggilan, kelas, avatar, skor, dan capaian hafalan (surat yang hafal, ketepatan, ayat yang sering salah) dikirim ke spreadsheet milik guru.

## Keterbatasan

- Audio murottal diambil dari everyayah.com, jadi perlu internet.
- Papan peringkat online memakai nama panggilan; anak bisa memakai nama yang sama dengan teman. Sarankan nama + inisial (misal *Aisyah R*).
- Skor dihitung di HP anak, jadi papan online cocok untuk lomba bersahabat di kelas, bukan kompetisi resmi.
- Pindah HP = poin di game mulai dari awal (riwayat skor di spreadsheet tetap ada).

## Sumber

- Teks Al-Qur'an (Rasm Utsmani) & terjemahan Indonesia: QuranEnc.com, melalui paket `quran-json` (CC BY-SA 4.0).
- Audio: Syaikh Mishary Rasyid Alafasy, everyayah.com.
- Font: Scheherazade New (SIL OFL), Fredoka & Nunito (Google Fonts).
