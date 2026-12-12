/* Data contoh (fiktif) untuk pratinjau dan contoh PDF. Tidak perlu disalin ke Apps Script. */
'use strict';

const SETTINGS = {
  nama_lembaga: 'Taman Belajar Sedjati',
  alamat: '',
  kota: 'Yogyakarta',
  nama_penanggung_jawab: '',
  jabatan_penanggung_jawab: 'Kepala Taman Belajar Sedjati',
  periode_aktif: 'Semester 1 · 2026/2027',
  pdf_langsung_untuk_tutor: 'ya',
  tutors: ['Kak Aisyah', 'Kak Dini', 'Ustadzah Rina', 'Kak Fajar'],
  limits: { field: 80, ket: 120, catatan: 350 }
};

const SAMPLES = [
  {
    raportId: 'R261212-CNTH',
    program: 'bahasa', nama: 'Aisyah Putri Ramadhani', level: 'Level 2 (Elementary)', tutor: 'Kak Aisyah',
    periode: 'Semester 1 · 2026/2027', tanggal: '2026-12-12', hadir: 22, totalPertemuan: 24,
    nilai: [
      { bintang: 5, ket: 'Menguasai ±150 kosakata tema keluarga, hewan, dan sekolah.' },
      { bintang: 4, ket: 'Pengucapan sudah jelas; bunyi "th" masih perlu latihan.' },
      { bintang: 4, ket: 'Lancar membaca cerita pendek dan menjawab pertanyaannya.' },
      { bintang: 3, ket: 'Menulis kalimat sederhana, masih tertukar ejaan beberapa kata.' },
      { bintang: 4, ket: 'Berani memperkenalkan diri dan bercerita di depan kelas.' }
    ],
    kekuatan: 'Aisyah sangat antusias dan cepat menghafal kosakata baru. Ia selalu aktif bertanya dan senang membantu teman yang kesulitan.',
    perkembangan: 'Di awal semester Aisyah masih malu berbicara. Sekarang ia berani bercerita tentang keluarganya dalam bahasa Inggris dengan kalimat sederhana.',
    fokus: 'Latihan menulis paragraf pendek (3–5 kalimat) dan memperbaiki ejaan. Di rumah, ajak Aisyah membaca satu cerita pendek berbahasa Inggris setiap akhir pekan.',
    catatan: 'Terima kasih atas dukungan Ayah dan Bunda. Aisyah anak yang ceria dan semangat belajarnya menular ke teman-temannya. Pertahankan, Aisyah!'
  },
  {
    raportId: 'R261212-CNT2',
    program: 'tahfidz', nama: 'Muhammad Raihan Al-Fatih', level: 'Juz 30', tutor: 'Ustadzah Rina',
    periode: 'Semester 1 · 2026/2027', tanggal: '2026-12-12', hadir: 30, totalPertemuan: 32,
    nilai: [
      { bintang: 4, ket: 'Hafal An-Naba sampai Al-Ghasyiyah (18 surat), target 20 surat.' },
      { bintang: 4, ket: 'Setoran lancar, sesekali perlu dibantu di awal ayat.' },
      { bintang: 3, ket: 'Mad dan ghunnah sudah baik; makhraj ain dan ha perlu diperhalus.' },
      { bintang: 5, ket: "Rutin muroja'ah setiap pekan, hafalan lama terjaga." }
    ],
    kekuatan: 'Raihan disiplin dan selalu datang dengan hafalan yang sudah disiapkan. Daya ingatnya baik dan ia sabar saat dikoreksi.',
    perkembangan: 'Hafalan bertambah 9 surat selama semester ini. Bacaan semakin tartil dan ia mulai bisa membenarkan sendiri kesalahan kecil.',
    fokus: 'Menyelesaikan Juz 30 (Al-Fajr dan Al-Balad) serta memperbaiki makhraj huruf ain dan ha. Mohon bantu simak muroja\'ah 10 menit setelah Maghrib.',
    catatan: 'Barakallahu fiik, Raihan. Semoga istiqomah menjaga hafalan. Terima kasih Ayah Bunda yang telah mendampingi di rumah.'
  },
  {
    raportId: 'R261212-CNT3',
    program: 'tka', nama: 'Nadia Salsabila', level: 'Kelas 6 SD', tutor: 'Kak Fajar',
    periode: 'Semester 1 · 2026/2027', tanggal: '2026-12-12', hadir: 18, totalPertemuan: 20,
    nilai: [
      { bintang: 4, ket: 'Mampu menemukan ide pokok tiap paragraf pada teks 4–5 paragraf.' },
      { bintang: 3, ket: 'Memahami istilah umum; istilah sains masih perlu diperkaya.' },
      { bintang: 5, ket: 'Operasi hitung pecahan dan desimal cepat dan tepat.' },
      { bintang: 4, ket: 'Mampu memakai konsep perbandingan dan skala dalam soal.' },
      { bintang: 3, ket: 'Kadang terburu-buru sehingga salah membaca maksud soal cerita.' }
    ],
    kekuatan: 'Nadia teliti dan cepat dalam berhitung. Ia tekun mengerjakan latihan dan tidak mudah menyerah pada soal yang sulit.',
    perkembangan: 'Nilai latihan soal TKA naik dari rata-rata 62 menjadi 78. Kemampuan membaca teks panjang juga meningkat pesat.',
    fokus: 'Membiasakan membaca soal cerita dua kali dan menandai informasi penting. Memperkaya kosakata melalui bacaan sains dan berita ringan.',
    catatan: 'Nadia punya potensi besar. Dengan sedikit lebih sabar saat membaca soal, hasilnya akan semakin baik. Semangat, Nadia!'
  }
];

module.exports = { SETTINGS, SAMPLES };
