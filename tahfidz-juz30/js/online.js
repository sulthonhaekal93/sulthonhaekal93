/*
 * PAPAN PERINGKAT ONLINE (opsional) — Tahfidz Juz 30
 * Jika URL Google Apps Script diisi (config.js atau menu Pengaturan), skor
 * setiap sesi dikirim ke Google Spreadsheet guru, dan papan peringkat
 * bersama (satu kelas/TPQ) diambil dari sana. Jika offline, skor disimpan
 * di antrean dan dikirim ulang otomatis.
 */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory();
  else { root.TJ = root.TJ || {}; root.TJ.Online = factory(); }
})(typeof self !== 'undefined' ? self : this, function () {
  'use strict';

  const QUEUE_KEY = 'tahfidz-juz30:antrean';
  const MAX_QUEUE = 200;
  const URL_RE = /^https:\/\/script\.google(usercontent)?\.com\/[^\s"'<>]+$/;
  const validUrl = u => typeof u === 'string' && URL_RE.test(u.trim());

  /* opts: { getUrl(), storage, fetch } */
  function create(opts) {
    const doFetch = opts.fetch;
    const store = opts.storage;
    let sending = false;

    const readQueue = () => { try { const q = JSON.parse(store.getItem(QUEUE_KEY)); return Array.isArray(q) ? q : []; } catch (e) { return []; } };
    const writeQueue = q => { try { store.setItem(QUEUE_KEY, JSON.stringify(q.slice(-MAX_QUEUE))); } catch (e) { /* penuh */ } };

    async function post(url, rec) {
      // text/plain agar tidak ada preflight CORS ke Apps Script
      const res = await doFetch(url, { method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' }, body: JSON.stringify(rec) });
      const j = await res.json();
      if (!j || (!j.ok && !j.duplicate)) throw new Error((j && j.error) || 'Gagal menyimpan');
      return j;
    }

    async function flush() {
      const url = opts.getUrl();
      if (!validUrl(url) || sending) return { sent: 0, left: readQueue().length };
      sending = true;
      let sent = 0;
      try {
        let q = readQueue();
        while (q.length) {
          try { await post(url, q[0]); } catch (e) { if (/tidak valid|bukan dari/i.test(String(e.message))) { /* buang data rusak */ } else break; }
          q = readQueue(); q.shift(); writeQueue(q); sent++;
        }
      } finally { sending = false; }
      return { sent, left: readQueue().length };
    }

    // record: { app, playerId, name, kelas, avatar, mode, date, points, correct, answered, surahs, types, time }
    function submit(record) {
      if (!validUrl(opts.getUrl())) return Promise.resolve({ sent: 0, left: 0, disabled: true });
      const q = readQueue(); q.push(record); writeQueue(q);
      return flush();
    }

    async function board(period, date, kelas) {
      const url = opts.getUrl();
      if (!validUrl(url)) throw new Error('Papan online belum diatur');
      const qs = '?action=leaderboard&period=' + encodeURIComponent(period) + '&date=' + encodeURIComponent(date) + (kelas ? '&kelas=' + encodeURIComponent(kelas) : '');
      const res = await doFetch(url + qs, { method: 'GET' });
      const j = await res.json();
      if (!j || !j.ok) throw new Error((j && j.error) || 'Gagal memuat papan peringkat');
      return j.rows || [];
    }

    async function ping(url) {
      if (!validUrl(url)) throw new Error('URL harus berawalan https://script.google.com/');
      const res = await doFetch(url.trim() + '?action=ping', { method: 'GET' });
      const j = await res.json();
      if (!j || j.app !== 'tahfidz-juz30') throw new Error('URL ini bukan untuk Tahfidz Juz 30');
      return j;
    }

    return { submit, flush, board, ping, pending: () => readQueue().length };
  }

  return { create, validUrl, QUEUE_KEY };
});
