/* Tes apps-script/Code.gs dengan Spreadsheet tiruan (tanpa Google). */
'use strict';
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const S = require('../js/store.js');
let n = 0;
const ok = (c, m) => { n++; assert.ok(c, m); };

function fakeSheet(name) {
  const rows = [];
  return {
    name, rows,
    getLastRow: () => rows.length,
    appendRow: r => rows.push(r.slice()),
    setFrozenRows() {}, setFrozenColumns() {}, setColumnWidth() {},
    getRange(r, c, nr, nc) {
      if (typeof r === 'string') return { setNumberFormat() {} };
      return {
        setFontWeight() { return this; }, setBackground() { return this; },
        getValues: () => rows.slice(r - 1, r - 1 + nr).map(x => x.slice(c - 1, c - 1 + nc)),
        setValues: v => { v.forEach((row, k) => { rows[r - 1 + k] = row.slice(); }); }
      };
    }
  };
}
const sheets = {};
const ctx = {
  SpreadsheetApp: { getActiveSpreadsheet: () => ({ getSheetByName: x => sheets[x] || null, insertSheet: x => (sheets[x] = fakeSheet(x)), setActiveSheet() {} }) },
  ContentService: { MimeType: { JSON: 'json' }, createTextOutput: t => ({ setMimeType: () => JSON.parse(t) }) },
  LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
  CacheService: { getScriptCache: () => ({ get: () => null, put() {} }) },
  Utilities: { formatDate: d => d.toISOString().slice(0, 10) },
  JSON, Date, Math, Number, String, Object, isFinite
};
vm.createContext(ctx);
vm.runInContext(fs.readFileSync(path.join(__dirname, '..', 'apps-script', 'Code.gs'), 'utf8'), ctx);

ok(/siap/.test(ctx.setup()), 'setup membuat sheet');
ok(sheets['Skor'] && sheets['Rekap Santri'], 'tab Skor & Rekap Santri ada');
const post = d => ctx.doPost({ postData: { contents: JSON.stringify(d) } });

const p = S.newPlayer('Aisyah', 'TPQ A', '🐰');
S.recordSession(p, { mode: 'harian', date: '2026-12-18', points: 120, answered: 10, correct: 8, bestCombo: 4, items: [{ type: 'susun', s: 112, i: 2, perfect: false }, { type: 'sambung', s: 114, i: 0, perfect: true }] });
const base = { app: 'tahfidz-juz30', playerId: p.id, name: 'Aisyah', kelas: 'TPQ A', avatar: '🐰', mode: 'harian', date: '2026-12-18', points: 120, correct: 8, answered: 10, surahs: 'Al-Ikhlas', types: 'Susun Ayat', wrong: 'Al-Ikhlas:3', time: Date.now() };
ok(post(Object.assign({}, base, { snapshot: S.snapshot(p, '2026-12-18') })).ok, 'kirim sesi harian');
const skor = sheets['Skor'].rows, rekap = sheets['Rekap Santri'].rows;
ok(skor.length === 2 && skor[1][12] === 'Al-Ikhlas:3' && skor[1][7] === 120, 'baris Skor + ayat perlu diulang');
ok(rekap.length === 2 && rekap[1][1] === 'Aisyah' && rekap[1][4] === 120 && rekap[1][10] === 10, 'baris Rekap Santri dibuat');
ok(/Al-Ikhlas/.test(rekap[1][11]) && /An-Nas 100% \(1 soal\)/.test(rekap[1][12]) && /Al-Ikhlas:3/.test(rekap[1][14]), 'hafalan, ketepatan per surat, ayat sering salah');

// sesi kedua: rekap diperbarui, bukan baris baru; harian ganda tidak masuk Skor
p.hafalan.push(93);
S.recordSession(p, { mode: 'latihan', date: '2026-12-18', points: 50, answered: 5, correct: 5, items: [] });
ok(post(Object.assign({}, base, { mode: 'latihan', points: 50, snapshot: S.snapshot(p, '2026-12-18') })).ok, 'kirim latihan');
ok(post(Object.assign({}, base, { snapshot: S.snapshot(p, '2026-12-18') })).duplicate, 'harian ganda ditolak');
ok(skor.length === 3 && rekap.length === 2 && rekap[1][4] === 170 && rekap[1][10] === 11, 'rekap diperbarui di baris yang sama');

// anak kedua, data jahat
ok(post({ app: 'tahfidz-juz30', playerId: 'p2', name: '=HACK()', mode: 'latihan', points: 99999, snapshot: { points: 5 } }).ok, 'anak kedua');
ok(rekap.length === 3 && rekap[2][1] === "'=HACK()" && skor[3][7] === 400, 'rumus dinetralkan & poin dibatasi');
ok(!post({ app: 'lain', playerId: 'p3' }).ok && !post({ app: 'tahfidz-juz30', playerId: 'x y' }).ok, 'data asing ditolak');
ok(post({ app: 'tahfidz-juz30', playerId: 'p4', name: 'Lama', mode: 'latihan', points: 1 }).ok && rekap.length === 3, 'tanpa snapshot (versi lama) tetap tercatat di Skor');

const lb = ctx.doGet({ parameter: { action: 'leaderboard', period: 'all', date: '2026-12-18' } });
ok(lb.ok && lb.rows[0].name === "'=HACK()" && lb.rows.find(r => r.name === 'Aisyah').points === 170, 'papan peringkat dari Skor');
console.log(`appsscript.test.js: ${n} pemeriksaan lulus ✓`);
