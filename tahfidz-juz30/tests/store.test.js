/* Tes penyimpanan, streak harian, lencana, papan peringkat lokal, dan antrean online. */
'use strict';
const assert = require('assert');
const S = require('../js/store.js');
const O = require('../js/online.js');
let n = 0;
const ok = (c, m) => { n++; assert.ok(c, m); };
const mem = () => { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, _m: m }; };

(async () => {
  // simpan & muat
  const ls = mem();
  let st = S.load(ls);
  ok(Object.keys(st.players).length === 0, 'awal kosong');
  const p = S.newPlayer('  Aisyah<script>  ', 'TPQ A', '🐰');
  ok(p.name === 'Aisyahscript' && p.avatar === '🐰', 'nama dibersihkan');
  st.players[p.id] = p; st.current = p.id; S.save(ls, st);
  st = S.load(ls);
  ok(st.current === p.id && st.players[p.id].name === 'Aisyahscript', 'muat ulang');

  // data rusak
  ls.setItem(S.KEY, '{rusak'); ok(Object.keys(S.load(ls).players).length === 0, 'JSON rusak → kosong');
  ls.setItem(S.KEY, JSON.stringify({ version: 1, current: 'pX', players: { pX: { name: 'B', points: -5, hafalan: [1, 114, 'x'], daily: null, byType: [] }, bad: {} } }));
  const r = S.load(ls);
  ok(r.players.pX.points === 0 && r.players.pX.hafalan.join() === '114' && r.players.pX.daily.scores && !r.players.bad, 'data rusak diperbaiki');

  // streak harian
  const q = st.players[p.id];
  const day = (date, pts) => S.recordSession(q, { mode: 'harian', date, points: pts, answered: 10, correct: 10, bestCombo: 10, items: [{ type: 'sambung', s: 114, i: 0, perfect: true }] });
  let b = day('2026-12-01', 100);
  ok(q.daily.streak === 1 && q.points === 100, 'hari 1');
  ok(b.some(x => x.id === 'first') && b.some(x => x.id === 'perfect') && b.some(x => x.id === 'p100') && b.some(x => x.id === 'combo10'), 'lencana awal');
  day('2026-12-02', 50); day('2026-12-03', 50);
  ok(q.daily.streak === 3 && q.daily.best === 3 && q.badges.streak3, 'streak 3 hari');
  // main dua kali sehari: skor harian tidak berubah
  S.recordSession(q, { mode: 'harian', date: '2026-12-03', points: 999, answered: 1, correct: 1, items: [] });
  ok(q.daily.scores['2026-12-03'] === 50 && q.daily.streak === 3, 'harian hanya sekali per hari');
  ok(S.currentStreak(q, '2026-12-04') === 3 && S.currentStreak(q, '2026-12-05') === 0, 'streak putus jika bolos sehari');
  day('2026-12-06', 30);
  ok(q.daily.streak === 1 && q.daily.best === 3, 'streak mulai lagi');
  ok(S.dayDiff('2026-12-31', '2027-01-01') === 1, 'selisih hari lintas tahun');

  // ayat lemah
  S.recordSession(q, { mode: 'latihan', date: '2026-12-06', points: 0, answered: 1, correct: 0, items: [{ type: 'susun', s: 112, i: 2, perfect: false }] });
  ok(q.weak['112:2'] === 1 && q.bySurah[112].a === 1 && q.bySurah[112].c === 0, 'ayat lemah dicatat');
  S.recordSession(q, { mode: 'latihan', date: '2026-12-06', points: 10, answered: 1, correct: 1, items: [{ type: 'susun', s: 112, i: 2, perfect: true }] });
  ok(!q.weak['112:2'] && S.surahMastery(q, 112) === 50, 'ayat lemah hilang setelah benar');

  // papan lokal
  const p2 = S.newPlayer('Umar', '', '🦁'); st.players[p2.id] = p2;
  S.recordSession(p2, { mode: 'harian', date: '2026-12-06', points: 80, answered: 10, correct: 8, items: [] });
  const today = S.localBoard(st, 'today', '2026-12-06');
  ok(today.length === 2 && today[0].name === 'Umar' && today[1].points === 30, 'papan harian');
  ok(S.weekStart('2026-12-06') === '2026-11-30', 'awal minggu = Senin');
  const week = S.localBoard(st, 'week', '2026-12-06');
  ok(week.find(x => x.name === 'Umar').points === 80 && week.find(x => x.name === 'Aisyahscript').points === 100 + 50 + 50 + 999 + 30 + 0 + 10, 'papan mingguan');
  ok(S.localBoard(st, 'all', '2026-12-06')[0].name === 'Aisyahscript', 'papan semua');

  // lencana hafalan
  q.hafalan = require('../js/quiz.js').NUMS.slice();
  const hb = S.checkBadges(q, null);
  ok(hb.some(x => x.id === 'juz30') && q.badges.hafalan10, 'lencana hafalan');

  // antrean online
  ok(O.validUrl('https://script.google.com/macros/s/abc/exec') && !O.validUrl('http://evil.com'), 'validasi URL');
  const store = mem(); let calls = []; let fail = true;
  const fakeFetch = async (u, o) => { calls.push([u, o]); if (fail) throw new Error('offline'); return { json: async () => (u.includes('leaderboard') ? { ok: true, rows: [{ name: 'A', points: 5 }] } : u.includes('ping') ? { ok: true, app: 'tahfidz-juz30' } : { ok: true }) }; };
  let url = '';
  const on = O.create({ getUrl: () => url, storage: store, fetch: fakeFetch });
  let res = await on.submit({ app: 'tahfidz-juz30', points: 1 });
  ok(res.disabled && calls.length === 0, 'tanpa URL tidak mengirim');
  url = 'https://script.google.com/macros/s/abc/exec';
  res = await on.submit({ app: 'tahfidz-juz30', points: 1 });
  ok(res.left === 1 && on.pending() === 1, 'offline → antre');
  await on.submit({ app: 'tahfidz-juz30', points: 2 });
  fail = false;
  res = await on.flush();
  ok(res.sent === 2 && res.left === 0, 'online → antrean terkirim');
  ok(calls[calls.length - 1][1].headers['Content-Type'].startsWith('text/plain'), 'POST text/plain (tanpa preflight)');
  const rows = await on.board('week', '2026-12-06', 'TPQ A');
  ok(rows[0].name === 'A' && calls[calls.length - 1][0].includes('period=week') && calls[calls.length - 1][0].includes('kelas=TPQ%20A'), 'ambil papan');
  ok((await on.ping(url)).app === 'tahfidz-juz30', 'ping');

  console.log(`store.test.js: ${n} pemeriksaan lulus ✓`);
})().catch(e => { console.error(e); process.exit(1); });
