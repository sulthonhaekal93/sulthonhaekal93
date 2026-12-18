/*
 * PENYIMPANAN — Tahfidz Juz 30
 * Semua data pemain disimpan di perangkat (localStorage) dalam satu objek berversi.
 * Beberapa anak bisa bergantian memakai satu HP.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory(require('./quiz.js'));
  else { root.TJ = root.TJ || {}; root.TJ.Store = factory(root.TJ.Quiz); }
})(typeof self !== 'undefined' ? self : this, function (Q) {
  'use strict';

  const KEY = 'tahfidz-juz30:v1';
  const AVATARS = ['🐱', '🦁', '🐰', '🐼', '🦊', '🐯', '🐨', '🐸', '🐧', '🦄', '🐢', '🐝', '🐳', '🦉', '🐞', '🐫'];

  const BADGES = [
    { id: 'first', icon: '🌱', name: 'Langkah Pertama', desc: 'Menyelesaikan latihan pertama' },
    { id: 'perfect', icon: '💯', name: 'Mumtaz!', desc: 'Semua soal benar dalam satu latihan' },
    { id: 'daily1', icon: '☀️', name: 'Pejuang Harian', desc: 'Menyelesaikan Tantangan Harian' },
    { id: 'streak3', icon: '🔥', name: '3 Hari Beruntun', desc: 'Tantangan Harian 3 hari berturut-turut' },
    { id: 'streak7', icon: '🏅', name: 'Sepekan Istiqamah', desc: 'Tantangan Harian 7 hari berturut-turut' },
    { id: 'streak30', icon: '👑', name: 'Sebulan Istiqamah', desc: 'Tantangan Harian 30 hari berturut-turut' },
    { id: 'p100', icon: '⭐', name: '100 Poin', desc: 'Mengumpulkan 100 poin' },
    { id: 'p500', icon: '🌟', name: '500 Poin', desc: 'Mengumpulkan 500 poin' },
    { id: 'p2000', icon: '💎', name: '2000 Poin', desc: 'Mengumpulkan 2000 poin' },
    { id: 'allTypes', icon: '🎨', name: 'Serba Bisa', desc: 'Mencoba kelima jenis soal' },
    { id: 'combo10', icon: '⚡', name: 'Kombo 10', desc: '10 soal benar beruntun' },
    { id: 'hafalan10', icon: '📖', name: 'Hafal 10 Surat', desc: 'Menandai 10 surat di Hafalanku' },
    { id: 'juz30', icon: '🏆', name: 'Hafiz Juz 30', desc: 'Menandai semua surat Juz 30 di Hafalanku' }
  ];

  function blank() {
    return { version: 1, current: null, players: {}, settings: { fontScale: 1, sound: true, sheetUrl: '' } };
  }

  function newId() { return 'p' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  function cleanName(s) { return String(s || '').replace(/[<>\r\n\t]/g, '').trim().slice(0, 20); }

  function newPlayer(name, kelas, avatar) {
    return {
      id: newId(), name: cleanName(name) || 'Santri', kelas: cleanName(kelas).slice(0, 20),
      avatar: AVATARS.includes(avatar) ? avatar : AVATARS[0],
      created: Date.now(), points: 0, sessions: 0, answered: 0, correct: 0, bestCombo: 0,
      hafalan: Q.DEFAULT_HAFALAN.slice(),
      daily: { last: '', streak: 0, best: 0, scores: {} },
      byType: {}, bySurah: {}, badges: {}, log: [], weak: {}
    };
  }

  // Perbaiki data lama/rusak agar game tidak macet.
  function normalize(st) {
    if (!st || typeof st !== 'object' || st.version !== 1 || typeof st.players !== 'object' || !st.players) return blank();
    const out = blank();
    out.settings = Object.assign(out.settings, st.settings || {});
    Object.keys(st.players).forEach(id => {
      const p = st.players[id];
      if (!p || typeof p !== 'object' || !/^p[a-z0-9]+$/i.test(id)) return;
      const base = newPlayer(p.name, p.kelas, p.avatar);
      const m = Object.assign(base, p, { id });
      ['points', 'sessions', 'answered', 'correct', 'bestCombo'].forEach(k => { m[k] = Number(m[k]) > 0 ? Number(m[k]) : 0; });
      if (!Array.isArray(m.hafalan)) m.hafalan = Q.DEFAULT_HAFALAN.slice();
      m.hafalan = m.hafalan.map(Number).filter(n => Q.SURAH[n]);
      if (!m.daily || typeof m.daily !== 'object') m.daily = { last: '', streak: 0, best: 0, scores: {} };
      if (!m.daily.scores || typeof m.daily.scores !== 'object') m.daily.scores = {};
      ['streak', 'best'].forEach(k => { m.daily[k] = Number(m.daily[k]) > 0 ? Number(m.daily[k]) : 0; });
      if (typeof m.daily.last !== 'string') m.daily.last = '';
      ['byType', 'bySurah', 'badges', 'weak'].forEach(k => { if (!m[k] || typeof m[k] !== 'object' || Array.isArray(m[k])) m[k] = {}; });
      if (!Array.isArray(m.log)) m.log = [];
      out.players[id] = m;
    });
    out.current = out.players[st.current] ? st.current : null;
    return out;
  }

  function load(storage) {
    try { return normalize(JSON.parse(storage.getItem(KEY))); } catch (e) { return blank(); }
  }
  function save(storage, st) {
    try { storage.setItem(KEY, JSON.stringify(st)); return true; } catch (e) { return false; }
  }

  function dayDiff(a, b) { // b - a dalam hari, format YYYY-MM-DD
    const pa = a.split('-').map(Number), pb = b.split('-').map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
  }

  // Streak yang masih berlaku hari ini (putus jika kemarin tidak main).
  function currentStreak(p, date) {
    if (!p.daily.last) return 0;
    const d = dayDiff(p.daily.last, date);
    return d <= 1 ? p.daily.streak : 0;
  }
  const dailyDone = (p, date) => p.daily.scores[date] != null;

  /*
   * Catat hasil satu sesi.
   * result: { mode:'latihan'|'harian', date, points, answered, correct, bestCombo,
   *           items:[{type, s, i, perfect}], surahs:[n], types:[id] }
   * Mengembalikan daftar lencana baru.
   */
  function recordSession(p, r) {
    p.points += r.points; p.sessions += 1; p.answered += r.answered; p.correct += r.correct;
    p.bestCombo = Math.max(p.bestCombo, r.bestCombo || 0);
    (r.items || []).forEach(it => {
      const t = p.byType[it.type] = p.byType[it.type] || { a: 0, c: 0 };
      t.a++; if (it.perfect) t.c++;
      const s = p.bySurah[it.s] = p.bySurah[it.s] || { a: 0, c: 0 };
      s.a++; if (it.perfect) s.c++;
      const key = it.s + ':' + it.i;
      if (!it.perfect) p.weak[key] = (p.weak[key] || 0) + 1;
      else if (p.weak[key]) { p.weak[key]--; if (p.weak[key] <= 0) delete p.weak[key]; }
    });
    if (r.mode === 'harian' && !dailyDone(p, r.date)) {
      const streak = currentStreak(p, r.date);
      p.daily.streak = (p.daily.last && dayDiff(p.daily.last, r.date) === 1) ? streak + 1 : (p.daily.last === r.date ? streak : 1);
      p.daily.last = r.date;
      p.daily.best = Math.max(p.daily.best, p.daily.streak);
      p.daily.scores[r.date] = r.points;
      const keys = Object.keys(p.daily.scores).sort();
      while (keys.length > 120) delete p.daily.scores[keys.shift()];
    }
    p.log.unshift({ t: Date.now(), date: r.date, mode: r.mode, points: r.points, answered: r.answered, correct: r.correct });
    if (p.log.length > 200) p.log.length = 200;
    return checkBadges(p, r);
  }

  function checkBadges(p, r) {
    const earned = [];
    const give = id => { if (!p.badges[id]) { p.badges[id] = Date.now(); earned.push(BADGES.find(b => b.id === id)); } };
    if (p.sessions >= 1) give('first');
    if (r && r.answered >= 5 && r.correct === r.answered) give('perfect');
    if (Object.keys(p.daily.scores).length >= 1) give('daily1');
    if (p.daily.best >= 3) give('streak3');
    if (p.daily.best >= 7) give('streak7');
    if (p.daily.best >= 30) give('streak30');
    if (p.points >= 100) give('p100');
    if (p.points >= 500) give('p500');
    if (p.points >= 2000) give('p2000');
    if (Q.TYPES.every(t => p.byType[t.id] && p.byType[t.id].a > 0)) give('allTypes');
    if (p.bestCombo >= 10) give('combo10');
    if (p.hafalan.length >= 10) give('hafalan10');
    if (Q.NUMS.every(n => p.hafalan.includes(n))) give('juz30');
    return earned;
  }

  // Poin minggu ini (Senin–Minggu) dari catatan sesi.
  function weekStart(date) {
    const [y, m, d] = date.split('-').map(Number);
    const dt = new Date(Date.UTC(y, m - 1, d));
    const dow = (dt.getUTCDay() + 6) % 7; // Senin = 0
    dt.setUTCDate(dt.getUTCDate() - dow);
    return dt.toISOString().slice(0, 10);
  }
  function weekPoints(p, date) {
    const ws = weekStart(date);
    return p.log.filter(l => l.date && l.date >= ws && l.date <= date).reduce((s, l) => s + l.points, 0);
  }

  // Papan peringkat di perangkat ini. period: 'today' | 'week' | 'all'
  function localBoard(st, period, date) {
    return Object.values(st.players).map(p => ({
      id: p.id, name: p.name, kelas: p.kelas, avatar: p.avatar,
      points: period === 'today' ? (p.daily.scores[date] || 0) : period === 'week' ? weekPoints(p, date) : p.points,
      played: period === 'today' ? dailyDone(p, date) : true
    })).filter(x => x.played && (period === 'all' || x.points > 0))
      .sort((a, b) => b.points - a.points || a.name.localeCompare(b.name));
  }

  function surahMastery(p, n) {
    const s = p.bySurah[n];
    return s && s.a ? Math.round(s.c / s.a * 100) : null;
  }

  /*
   * Ringkasan capaian hafalan seorang anak, untuk tab "Rekap Santri" di spreadsheet guru.
   * Semua nilai berupa teks/angka pendek yang mudah dibaca guru.
   */
  function snapshot(p, date) {
    const order = Q.NUMS.slice().reverse(); // An-Nas dulu
    const mastery = order.filter(n => p.bySurah[n] && p.bySurah[n].a)
      .map(n => `${Q.SURAH[n].name} ${surahMastery(p, n)}% (${p.bySurah[n].a} soal)`);
    const needs = order.filter(n => p.bySurah[n] && p.bySurah[n].a >= 3 && surahMastery(p, n) < 70).map(n => Q.SURAH[n].name);
    const weak = Object.keys(p.weak).sort((a, b) => p.weak[b] - p.weak[a]).slice(0, 8).map(k => {
      const [n, i] = k.split(':').map(Number);
      return Q.SURAH[n] ? `${Q.SURAH[n].name}:${i + 1}` : '';
    }).filter(Boolean);
    const types = Q.TYPES.map(t => {
      const x = p.byType[t.id];
      return x && x.a ? `${t.name} ${Math.round(x.c / x.a * 100)}%` : '';
    }).filter(Boolean);
    return {
      points: p.points, sessions: p.sessions,
      accuracy: p.answered ? Math.round(p.correct / p.answered * 100) : 0,
      streak: currentStreak(p, date), bestStreak: p.daily.best,
      dailyCount: Object.keys(p.daily.scores).length,
      hafalanCount: p.hafalan.length,
      hafalan: order.filter(n => p.hafalan.includes(n)).map(n => Q.SURAH[n].name).join(', '),
      mastery: mastery.join('; '),
      needs: needs.join(', '),
      weak: weak.join(', '),
      types: types.join('; '),
      badges: BADGES.filter(b => p.badges[b.id]).map(b => b.name).join(', ')
    };
  }

  return {
    KEY, AVATARS, BADGES, snapshot, blank, newPlayer, normalize, load, save, recordSession, checkBadges,
    currentStreak, dailyDone, dayDiff, weekStart, weekPoints, localBoard, surahMastery, cleanName
  };
});
