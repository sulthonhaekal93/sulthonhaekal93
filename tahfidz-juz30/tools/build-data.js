/*
 * Membuat js/data-juz30.js dari paket npm "quran-json" (teks Utsmani
 * dari QuranEnc / The Noble Qur'an Encyclopedia + terjemahan Indonesia).
 *
 *   npm install          (sekali saja)
 *   npm run build:data
 *
 * Teks ayat TIDAK diketik manual: selalu diambil dari sumber di atas
 * agar tidak ada salah tulis. Jangan mengedit data-juz30.js dengan tangan.
 */
'use strict';
const fs = require('fs');
const path = require('path');

const SRC = path.join(__dirname, '..', 'node_modules', 'quran-json', 'dist', 'chapters', 'id');
const OUT = path.join(__dirname, '..', 'js', 'data-juz30.js');

// Nama latin ejaan Indonesia yang umum dipakai di TPQ / sekolah.
const LATIN = {
  78: "An-Naba'", 79: "An-Nazi'at", 80: "'Abasa", 81: 'At-Takwir', 82: 'Al-Infitar',
  83: 'Al-Mutaffifin', 84: 'Al-Insyiqaq', 85: 'Al-Buruj', 86: 'At-Tariq', 87: "Al-A'la",
  88: 'Al-Gasyiyah', 89: 'Al-Fajr', 90: 'Al-Balad', 91: 'Asy-Syams', 92: 'Al-Lail',
  93: 'Ad-Duha', 94: 'Al-Insyirah', 95: 'At-Tin', 96: "Al-'Alaq", 97: 'Al-Qadr',
  98: 'Al-Bayyinah', 99: 'Az-Zalzalah', 100: "Al-'Adiyat", 101: "Al-Qari'ah", 102: 'At-Takasur',
  103: "Al-'Asr", 104: 'Al-Humazah', 105: 'Al-Fil', 106: 'Quraisy', 107: "Al-Ma'un",
  108: 'Al-Kausar', 109: 'Al-Kafirun', 110: 'An-Nasr', 111: 'Al-Lahab', 112: 'Al-Ikhlas',
  113: 'Al-Falaq', 114: 'An-Nas'
};

const surahs = [];
for (let n = 78; n <= 114; n++) {
  const c = JSON.parse(fs.readFileSync(path.join(SRC, n + '.json'), 'utf8'));
  if (c.id !== n || c.verses.length !== c.total_verses) throw new Error('Data surah ' + n + ' tidak lengkap');
  surahs.push({
    n,
    name: LATIN[n],
    ar: c.name,
    arti: c.translation,
    ayat: c.verses.map(v => {
      if (!v.text || !v.text.trim()) throw new Error(`Ayat ${n}:${v.id} kosong`);
      return [v.text.trim(), (v.translation || '').trim()];
    })
  });
}

const total = surahs.reduce((s, x) => s + x.ayat.length, 0);
const body = `/*
 * DATA JUZ 30 — dibuat otomatis oleh tools/build-data.js. JANGAN DIEDIT MANUAL.
 * Teks Al-Qur'an: Rasm Utsmani dari QuranEnc (quranenc.com) melalui paket
 * npm "quran-json" v3.1.2 (CC BY-SA 4.0). Terjemahan: Bahasa Indonesia (QuranEnc).
 * ${surahs.length} surah, ${total} ayat. Format ayat: [teks Arab, terjemahan].
 */
(function (root, data) {
  if (typeof module === 'object' && module.exports) module.exports = data;
  else { root.TJ = root.TJ || {}; root.TJ.DATA = data; }
})(typeof self !== 'undefined' ? self : this, ${JSON.stringify(surahs)});
`;
fs.writeFileSync(OUT, body);
console.log(`Ditulis ${path.relative(process.cwd(), OUT)}: ${surahs.length} surah, ${total} ayat, ${(body.length / 1024).toFixed(0)} KB`);
