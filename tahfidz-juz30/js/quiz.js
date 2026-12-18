/*
 * MESIN SOAL — Tahfidz Juz 30
 * Membuat soal murojaah dari data ayat (js/data-juz30.js).
 * Lima jenis soal: sambung, cocok, susun, urutkan, tebak.
 * Semua acak memakai "seed" agar Tantangan Harian sama untuk hari yang sama.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./data-juz30.js'));
  else { root.TJ = root.TJ || {}; root.TJ.Quiz = factory(root.TJ.DATA); }
})(typeof self !== 'undefined' ? self : this, function (DATA) {
  'use strict';

  const TYPES = [
    { id: 'sambung', name: 'Sambung Ayat', icon: '🔗', desc: 'Lanjutkan ayat berikutnya', color: '#22c55e' },
    { id: 'cocok', name: 'Cocokkan Ayat', icon: '🧩', desc: 'Pasangkan awal & akhir ayat', color: '#3b82f6' },
    { id: 'susun', name: 'Susun Ayat', icon: '🧱', desc: 'Susun kata menjadi ayat', color: '#f59e0b' },
    { id: 'urutkan', name: 'Urutkan Ayat', icon: '🔢', desc: 'Urutkan ayat yang teracak', color: '#a855f7' },
    { id: 'tebak', name: 'Tebak Surat', icon: '🕵️', desc: 'Ayat ini dari surat apa?', color: '#ef4444' }
  ];
  const TYPE_BY_ID = {};
  TYPES.forEach(t => { TYPE_BY_ID[t.id] = t; });

  const SURAH = {};
  DATA.forEach(s => { SURAH[s.n] = s; });
  const NUMS = DATA.map(s => s.n);

  /* ---------- acak dengan seed ---------- */
  function hashStr(str) {
    let h = 1779033703 ^ str.length;
    for (let i = 0; i < str.length; i++) { h = Math.imul(h ^ str.charCodeAt(i), 3432918353); h = (h << 13) | (h >>> 19); }
    return (h >>> 0);
  }
  function rng(seed) {
    let a = (typeof seed === 'number' ? seed : hashStr(String(seed))) >>> 0;
    const next = function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    next.int = n => Math.floor(next() * n);
    next.pick = arr => arr[Math.floor(next() * arr.length)];
    next.shuffle = arr => { const a2 = arr.slice(); for (let i = a2.length - 1; i > 0; i--) { const j = Math.floor(next() * (i + 1)); [a2[i], a2[j]] = [a2[j], a2[i]]; } return a2; };
    return next;
  }

  const words = t => t.split(/\s+/).filter(Boolean);
  const text = (n, i) => SURAH[n].ayat[i][0];
  const arti = (n, i) => SURAH[n].ayat[i][1];
  const ref = (n, i) => ({ s: n, i, name: SURAH[n].name, no: i + 1 });
  const sameOrder = (a, b) => a.length === b.length && a.every((x, k) => x === b[k]);

  // Surat terdekat (dalam urutan mushaf) untuk pengecoh.
  function nearSurahs(n, exclude) {
    return NUMS.filter(x => x !== n && !(exclude && exclude.includes(x)))
      .sort((a, b) => Math.abs(a - n) - Math.abs(b - n));
  }

  // Acak sampai urutannya tidak sama dengan jawaban (jika memungkinkan).
  function shuffleNotSame(R, arr, key) {
    const k = key || (x => x);
    const target = arr.map(k);
    if (new Set(target).size < 2) return arr.slice();
    for (let t = 0; t < 20; t++) {
      const s = R.shuffle(arr);
      if (!sameOrder(s.map(k), target)) return s;
    }
    return arr.slice().reverse();
  }

  /* ---------- 1. Sambung Ayat ---------- */
  function makeSambung(R, surahs) {
    const cand = [];
    surahs.forEach(n => {
      const ay = SURAH[n].ayat;
      for (let i = 0; i < ay.length - 1; i++) cand.push([n, i]);
    });
    if (!cand.length) return null;
    const [n, i] = R.pick(cand);
    const ay = SURAH[n].ayat;
    const promptText = text(n, i);
    // Jika ayat ini muncul lebih dari sekali di surat yang sama, tampilkan ayat sebelumnya sebagai konteks.
    const ambiguous = ay.some((a, k) => k !== i && a[0] === promptText);
    const answer = text(n, i + 1);
    const used = new Set([answer, promptText]);
    const distract = [];
    const local = R.shuffle(ay.map((a, k) => k).filter(k => k !== i + 1 && k !== i));
    // dahulukan ayat yang berdekatan agar mirip
    local.sort((a, b) => Math.abs(a - i) - Math.abs(b - i));
    const pool = local.slice(0, 6);
    R.shuffle(pool).forEach(k => { const t = text(n, k); if (distract.length < 3 && !used.has(t)) { used.add(t); distract.push({ text: t, ref: ref(n, k) }); } });
    for (const m of nearSurahs(n)) {
      if (distract.length >= 3) break;
      const k = R.int(SURAH[m].ayat.length); const t = text(m, k);
      if (!used.has(t)) { used.add(t); distract.push({ text: t, ref: ref(m, k) }); }
    }
    const options = R.shuffle([{ text: answer, ref: ref(n, i + 1), correct: true }].concat(distract.map(d => Object.assign(d, { correct: false }))));
    return {
      type: 'sambung', surah: n, ref: ref(n, i), answerRef: ref(n, i + 1),
      context: ambiguous && i > 0 ? text(n, i - 1) : null,
      prompt: promptText, answer, options
    };
  }

  /* ---------- 2. Cocokkan Ayat (awal ↔ akhir) ---------- */
  function splitAyah(t) {
    const w = words(t);
    const cut = Math.ceil(w.length / 2);
    return [w.slice(0, cut).join(' '), w.slice(cut).join(' ')];
  }
  function makeCocok(R, surahs) {
    const eligible = n => SURAH[n].ayat.map((a, k) => k).filter(k => words(text(n, k)).length >= 3);
    // Dahulukan surat pilihan anak; surat tetangga hanya jika pasangan kurang dari 3.
    const own = R.shuffle(surahs), extra = nearSurahs(R.pick(surahs), surahs);
    const order = own.concat(extra);
    const pairs = []; const L = new Set(); const Rt = new Set();
    for (let oi = 0; oi < order.length; oi++) {
      if (oi === own.length && pairs.length >= 3) break;
      const n = order[oi];
      for (const k of R.shuffle(eligible(n))) {
        if (pairs.length >= 4) break;
        const [a, b] = splitAyah(text(n, k));
        if (L.has(a) || Rt.has(b)) continue;
        L.add(a); Rt.add(b);
        pairs.push({ key: n + ':' + k, left: a, right: b, ref: ref(n, k), full: text(n, k) });
      }
      if (pairs.length >= 4) break;
    }
    if (pairs.length < 3) return null;
    return {
      type: 'cocok', surah: pairs[0].ref.s, ref: pairs[0].ref, pairs,
      lefts: R.shuffle(pairs.map(p => p.key)),
      rights: shuffleNotSame(R, pairs.map(p => p.key))
    };
  }

  /* ---------- 3. Susun Ayat ---------- */
  function makeSusun(R, surahs) {
    let cand = [];
    const collect = (min, max) => {
      cand = [];
      surahs.forEach(n => SURAH[n].ayat.forEach((a, k) => { const w = words(a[0]).length; if (w >= min && w <= max) cand.push([n, k]); }));
    };
    collect(3, 9);
    if (!cand.length) collect(2, 14);
    if (!cand.length) return null;
    const [n, i] = R.pick(cand);
    const w = words(text(n, i));
    const tiles = shuffleNotSame(R, w.map((x, k) => k), k => w[k]);
    return {
      type: 'susun', surah: n, ref: ref(n, i),
      context: i > 0 ? text(n, i - 1) : null,
      words: w, tiles, answer: text(n, i)
    };
  }

  /* ---------- 4. Urutkan Ayat ---------- */
  function makeUrutkan(R, surahs) {
    const cand = [];
    surahs.forEach(n => {
      const ay = SURAH[n].ayat;
      const size = Math.min(4, ay.length);
      for (let st = 0; st + size <= ay.length; st++) {
        let wc = 0; for (let k = st; k < st + size; k++) wc += words(ay[k][0]).length;
        cand.push({ n, st, size, wc });
      }
    });
    if (!cand.length) return null;
    const light = cand.filter(c => c.wc <= 28);
    const c = R.pick(light.length ? light : cand);
    const items = [];
    for (let k = c.st; k < c.st + c.size; k++) items.push({ i: k, text: text(c.n, k) });
    return {
      type: 'urutkan', surah: c.n, ref: ref(c.n, c.st), items,
      shuffled: shuffleNotSame(R, items.map((x, k) => k), k => items[k].text)
    };
  }

  /* ---------- 5. Tebak Surat ---------- */
  function makeTebak(R, surahs) {
    const cand = [];
    surahs.forEach(n => SURAH[n].ayat.forEach((a, k) => { if (words(a[0]).length >= 3) cand.push([n, k]); }));
    if (!cand.length) surahs.forEach(n => SURAH[n].ayat.forEach((a, k) => cand.push([n, k])));
    const [n, i] = R.pick(cand);
    const near = nearSurahs(n).slice(0, 7);
    const others = R.shuffle(near).slice(0, 3);
    const options = R.shuffle([n].concat(others)).map(m => ({ n: m, name: SURAH[m].name, ar: SURAH[m].ar, correct: m === n }));
    return { type: 'tebak', surah: n, ref: ref(n, i), prompt: text(n, i), answer: n, options };
  }

  const MAKERS = { sambung: makeSambung, cocok: makeCocok, susun: makeSusun, urutkan: makeUrutkan, tebak: makeTebak };

  /*
   * opts: { surahs: [nomor], types: [id], count, seed }
   * Mengembalikan daftar soal. Jenis soal dibagi rata & diacak.
   */
  function makeSession(opts) {
    const surahs = (opts.surahs || []).map(Number).filter(n => SURAH[n]);
    if (!surahs.length) throw new Error('Pilih minimal satu surat');
    const types = (opts.types || []).filter(t => MAKERS[t]);
    if (!types.length) throw new Error('Pilih minimal satu jenis soal');
    const count = Math.max(1, Math.min(30, opts.count || 10));
    const R = rng(opts.seed == null ? Date.now() + ':' + Math.random() : opts.seed);
    let plan = [];
    while (plan.length < count) plan = plan.concat(R.shuffle(types));
    plan = R.shuffle(plan.slice(0, count));
    const out = []; const seen = new Set();
    plan.forEach(t => {
      let q = null;
      for (let tries = 0; tries < 8 && !q; tries++) {
        const c = MAKERS[t](R, surahs);
        if (!c) break;
        const sig = t + '|' + c.ref.s + ':' + c.ref.i;
        if (!seen.has(sig) || tries === 7) { seen.add(sig); q = c; }
      }
      if (!q) { // jenis ini tidak bisa untuk surat terpilih: pakai jenis lain
        for (const alt of ['sambung', 'tebak', 'urutkan', 'susun']) { q = MAKERS[alt](R, surahs); if (q) break; }
      }
      out.push(q);
    });
    return out;
  }

  /* ---------- penilaian ---------- */
  // Poin untuk satu soal. mistakes = jumlah ketukan salah (soal susun/urutkan/cocok)
  function points(q, res) {
    if (q.type === 'sambung' || q.type === 'tebak') return res.correct ? 10 : 0;
    const m = res.mistakes || 0;
    return m === 0 ? 10 : m === 1 ? 7 : m === 2 ? 4 : 2;
  }
  const isPerfect = (q, res) => (q.type === 'sambung' || q.type === 'tebak') ? !!res.correct : (res.mistakes || 0) === 0;
  const COMBO_BONUS = 2;     // tambahan per soal saat 3+ benar beruntun
  const DAILY_BONUS = 20;    // tambahan saat menyelesaikan Tantangan Harian

  function stars(percent) { return percent >= 90 ? 3 : percent >= 70 ? 2 : percent >= 40 ? 1 : 0; }

  // Tanggal lokal "YYYY-MM-DD"
  function today(d) {
    const x = d || new Date();
    return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
  }

  /*
   * Tantangan Harian: 10 soal campuran, sama untuk semua anak yang
   * hafalannya sama pada hari yang sama.
   */
  const DAILY_COUNT = 10;
  function makeDaily(date, surahs) {
    const list = (surahs && surahs.length ? surahs : DEFAULT_HAFALAN).slice().sort((a, b) => a - b);
    return makeSession({ surahs: list, types: TYPES.map(t => t.id), count: DAILY_COUNT, seed: 'harian:' + date + ':' + list.join(',') });
  }
  const DEFAULT_HAFALAN = [105, 106, 107, 108, 109, 110, 111, 112, 113, 114];

  const audioUrl = (n, i) => 'https://everyayah.com/data/Alafasy_128kbps/' + String(n).padStart(3, '0') + String(i + 1).padStart(3, '0') + '.mp3';

  return {
    TYPES, TYPE_BY_ID, SURAH, NUMS, DATA, DEFAULT_HAFALAN, DAILY_COUNT, COMBO_BONUS, DAILY_BONUS,
    rng, hashStr, words, splitAyah, makeSession, makeDaily, points, isPerfect, stars, today, audioUrl, arti, text,
    _makers: MAKERS
  };
});
