/* Tes mesin soal: setiap soal dari setiap surat harus benar & tidak ambigu. */
'use strict';
const assert = require('assert');
const Q = require('../js/quiz.js');
let n = 0;
const ok = (c, m) => { n++; if (!c) { console.error('GAGAL: ' + m); } assert.ok(c, m); };
const W = t => t.split(/\s+/);

function checkSambung(q) {
  const ay = Q.SURAH[q.ref.s].ayat;
  ok(q.prompt === ay[q.ref.i][0], 'sambung: prompt sesuai ayat');
  ok(q.answer === ay[q.ref.i + 1][0], 'sambung: jawaban = ayat berikutnya');
  ok(q.options.length === 4, 'sambung: 4 pilihan');
  ok(q.options.filter(o => o.correct).length === 1, 'sambung: tepat 1 jawaban benar');
  ok(q.options.find(o => o.correct).text === q.answer, 'sambung: pilihan benar = jawaban');
  ok(new Set(q.options.map(o => o.text)).size === 4, 'sambung: pilihan unik');
  ok(!q.options.some(o => o.text === q.prompt), 'sambung: prompt tidak muncul sebagai pilihan');
  // tidak ambigu: (konteks, prompt) hanya muncul satu kali dalam surat
  const sig = k => (q.context ? (ay[k - 1] ? ay[k - 1][0] : '') + '|' : '') + ay[k][0];
  const same = ay.map((a, k) => k).filter(k => k < ay.length - 1 && sig(k) === sig(q.ref.i));
  ok(same.every(k => ay[k + 1][0] === q.answer), `sambung ${q.ref.s}:${q.ref.no}: lanjutan tidak ambigu`);
}
function checkTebak(q) {
  ok(q.options.length === 4 && new Set(q.options.map(o => o.n)).size === 4, 'tebak: 4 surat unik');
  ok(q.options.filter(o => o.correct).length === 1 && q.options.find(o => o.correct).n === q.answer, 'tebak: 1 benar');
  ok(Q.SURAH[q.answer].ayat[q.ref.i][0] === q.prompt, 'tebak: ayat dari surat jawaban');
  q.options.filter(o => !o.correct).forEach(o => ok(!Q.SURAH[o.n].ayat.some(a => a[0] === q.prompt), 'tebak: ayat tidak ada di surat pengecoh'));
}
function checkSusun(q) {
  ok(q.words.join(' ') === Q.SURAH[q.ref.s].ayat[q.ref.i][0], 'susun: kata membentuk ayat');
  ok(q.tiles.slice().sort((a, b) => a - b).join() === q.words.map((w, k) => k).join(), 'susun: kartu = permutasi kata');
  if (new Set(q.words).size > 1) ok(q.tiles.map(k => q.words[k]).join(' ') !== q.words.join(' '), 'susun: kartu teracak');
  ok(q.context === (q.ref.i > 0 ? Q.SURAH[q.ref.s].ayat[q.ref.i - 1][0] : null), 'susun: konteks = ayat sebelumnya');
}
function checkUrutkan(q) {
  const ay = Q.SURAH[q.ref.s].ayat;
  ok(q.items.length >= 3 && q.items.length <= 4, 'urutkan: 3-4 ayat');
  q.items.forEach((it, k) => { ok(it.i === q.ref.i + k && it.text === ay[it.i][0], 'urutkan: ayat berurutan'); });
  ok(q.shuffled.slice().sort().join() === q.items.map((x, k) => k).join(), 'urutkan: permutasi');
  ok(q.shuffled.map(k => q.items[k].text).join('|') !== q.items.map(x => x.text).join('|'), 'urutkan: teracak');
}
function checkCocok(q) {
  ok(q.pairs.length >= 3 && q.pairs.length <= 4, 'cocok: 3-4 pasang');
  q.pairs.forEach(p => {
    ok(p.left + ' ' + p.right === p.full, 'cocok: awal + akhir = ayat');
    ok(p.full === Q.SURAH[p.ref.s].ayat[p.ref.i][0], 'cocok: ayat asli');
    ok(p.left && p.right, 'cocok: dua bagian terisi');
  });
  ok(new Set(q.pairs.map(p => p.left)).size === q.pairs.length && new Set(q.pairs.map(p => p.right)).size === q.pairs.length, 'cocok: bagian unik');
  ok(q.lefts.length === q.pairs.length && q.rights.length === q.pairs.length, 'cocok: kolom lengkap');
}
const CHECK = { sambung: checkSambung, tebak: checkTebak, susun: checkSusun, urutkan: checkUrutkan, cocok: checkCocok };

// Setiap jenis soal untuk setiap surat sendirian, banyak seed.
Q.NUMS.forEach(s => {
  Q.TYPES.forEach(t => {
    for (let seed = 0; seed < 25; seed++) {
      const qs = Q.makeSession({ surahs: [s], types: [t.id], count: 3, seed: `${s}-${t.id}-${seed}` });
      ok(qs.length === 3 && qs.every(Boolean), `sesi ${s}/${t.id} berisi 3 soal`);
      qs.forEach(q => CHECK[q.type](q));
      qs.forEach(q => ok(q.type === t.id || t.id === 'cocok', `jenis ${t.id} tersedia untuk surat ${s}`));
    }
  });
});

// Semua ayat ambigu (Al-Kafirun 3 & 5, Al-Mutaffifin, Al-Insyiqaq) diuji khusus
const R = Q.rng('ambigu');
for (let k = 0; k < 400; k++) { const q = Q._makers.sambung(R, [83, 84, 109]); checkSambung(q); }

// Campuran, determinisme seed, Tantangan Harian
const a = Q.makeSession({ surahs: Q.NUMS, types: Q.TYPES.map(t => t.id), count: 15, seed: 'x' });
const b = Q.makeSession({ surahs: Q.NUMS, types: Q.TYPES.map(t => t.id), count: 15, seed: 'x' });
ok(JSON.stringify(a) === JSON.stringify(b), 'seed sama → soal sama');
ok(new Set(a.map(q => q.type)).size === 5, 'campuran memuat 5 jenis');
const d1 = Q.makeDaily('2026-12-18', [114, 113, 112]), d2 = Q.makeDaily('2026-12-18', [112, 113, 114]);
ok(JSON.stringify(d1) === JSON.stringify(d2), 'harian sama untuk hafalan sama (urutan bebas)');
ok(d1.length === Q.DAILY_COUNT, 'harian 10 soal');
ok(JSON.stringify(Q.makeDaily('2026-12-19', [112, 113, 114])) !== JSON.stringify(d1), 'harian berganti tiap hari');
ok(Q.makeDaily('2026-12-18', []).length === 10, 'harian tanpa hafalan memakai surat bawaan');
assert.throws(() => Q.makeSession({ surahs: [], types: ['sambung'] }));
assert.throws(() => Q.makeSession({ surahs: [114], types: [] }));

// Poin & bintang
ok(Q.points({ type: 'sambung' }, { correct: true }) === 10 && Q.points({ type: 'tebak' }, { correct: false }) === 0, 'poin pilihan ganda');
ok([0, 1, 2, 5].map(m => Q.points({ type: 'susun' }, { mistakes: m })).join() === '10,7,4,2', 'poin susun');
ok(Q.stars(100) === 3 && Q.stars(75) === 2 && Q.stars(40) === 1 && Q.stars(10) === 0, 'bintang');
ok(Q.today(new Date(2026, 0, 5)) === '2026-01-05', 'format tanggal');
ok(Q.audioUrl(114, 0) === 'https://everyayah.com/data/Alafasy_128kbps/114001.mp3', 'url audio');
console.log(`quiz.test.js: ${n} pemeriksaan lulus ✓`);
