/* Tes data: jumlah surat & ayat Juz 30, dan teks sama persis dengan sumber. */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const D = require('../js/data-juz30.js');

const COUNTS = { 78: 40, 79: 46, 80: 42, 81: 29, 82: 19, 83: 36, 84: 25, 85: 22, 86: 17, 87: 19, 88: 26, 89: 30, 90: 20, 91: 15, 92: 21, 93: 11, 94: 8, 95: 8, 96: 19, 97: 5, 98: 8, 99: 8, 100: 11, 101: 11, 102: 8, 103: 3, 104: 9, 105: 5, 106: 4, 107: 7, 108: 3, 109: 6, 110: 3, 111: 5, 112: 4, 113: 5, 114: 6 };
let n = 0;
const ok = (c, m) => { n++; assert.ok(c, m); };

ok(D.length === 37, '37 surat');
D.forEach((s, k) => {
  ok(s.n === 78 + k, 'urutan surat ' + s.n);
  ok(s.ayat.length === COUNTS[s.n], `jumlah ayat ${s.name} = ${COUNTS[s.n]}`);
  ok(s.name && s.ar && s.arti, 'nama surat ' + s.n);
  s.ayat.forEach((a, i) => {
    ok(/[\u0621-\u064A\u0671]/.test(a[0]), `ayat ${s.n}:${i + 1} berisi huruf Arab`);
    ok(a[1].length > 0, `terjemahan ${s.n}:${i + 1}`);
  });
});
ok(D.reduce((t, s) => t + s.ayat.length, 0) === 564, 'total 564 ayat');

const SRC = path.join(__dirname, '..', 'node_modules', 'quran-json', 'dist', 'chapters', 'id');
if (fs.existsSync(SRC)) {
  D.forEach(s => {
    const c = JSON.parse(fs.readFileSync(path.join(SRC, s.n + '.json'), 'utf8'));
    s.ayat.forEach((a, i) => ok(a[0] === c.verses[i].text.trim(), `teks ${s.n}:${i + 1} sama dengan sumber`));
  });
} else console.log('  (lewati perbandingan sumber: jalankan npm install)');
ok(D[34].name === 'Al-Ikhlas' && D[34].ar === 'الإخلاص', 'surat 112 = Al-Ikhlas');
ok(D[36].name === 'An-Nas' && D[36].ar === 'الناس', 'surat 114 = An-Nas');
console.log(`data.test.js: ${n} pemeriksaan lulus ✓`);
