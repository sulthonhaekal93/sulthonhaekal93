/**
 * Tahfidz Juz 30 — Papan Peringkat Online di Google Spreadsheet
 * ---------------------------------------------------------------
 * Cara pakai singkat (lihat README.md untuk versi lengkap):
 * 1. Buat Google Spreadsheet baru.
 * 2. Menu Ekstensi > Apps Script, hapus isi Code.gs, tempel file ini.
 * 3. Simpan, pilih fungsi "setup", klik Jalankan, izinkan akses.
 * 4. Terapkan (Deploy) > Deployment baru > jenis "Aplikasi web":
 *      Jalankan sebagai : Saya (Me)
 *      Yang memiliki akses: Siapa saja (Anyone)
 * 5. Salin URL aplikasi web (berakhiran /exec) ke config.js
 *    atau ke menu Pengaturan di game.
 *
 * Dua sheet dibuat otomatis:
 *  - "Skor"         : satu baris setiap sesi latihan / Tantangan Harian.
 *                     Papan peringkat dihitung dari sheet ini.
 *  - "Rekap Santri" : satu baris per anak, selalu diperbarui: surat yang
 *                     sudah hafal, ketepatan per surat, ayat yang sering
 *                     salah, hari beruntun, lencana, dll.
 */

var SHEET = 'Skor';
var HEADERS = ['Waktu', 'Tanggal', 'ID Pemain', 'Nama', 'Kelas', 'Avatar', 'Mode',
  'Poin', 'Benar', 'Jumlah Soal', 'Surat', 'Jenis Soal', 'Ayat Perlu Diulang'];

var REKAP = 'Rekap Santri';
var REKAP_HEADERS = ['ID Pemain', 'Nama', 'Kelas', 'Terakhir Main', 'Total Poin', 'Jumlah Latihan',
  'Ketepatan (%)', 'Hari Beruntun', 'Rekor Hari Beruntun', 'Tantangan Harian Diikuti',
  'Jumlah Surat Hafal', 'Surat yang Hafal', 'Ketepatan per Surat', 'Surat Perlu Dimurojaah',
  'Ayat Sering Salah', 'Ketepatan per Jenis Soal', 'Lencana'];
var MAX_POINTS = 400;   // batas wajar poin satu sesi (anti salah input)
var TZ = 'Asia/Jakarta';

function setup() {
  rekapSheet_();
  var sh = sheet_();
  SpreadsheetApp.getActiveSpreadsheet().setActiveSheet(sh);
  return 'Sheet "' + SHEET + '" siap.';
}

function sheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(SHEET);
  if (!sh) sh = ss.insertSheet(SHEET);
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADERS);
    sh.setFrozenRows(1);
    sh.getRange(1, 1, 1, HEADERS.length).setFontWeight('bold').setBackground('#bbf7d0');
    sh.getRange('B:B').setNumberFormat('@'); // tanggal sebagai teks
  }
  return sh;
}

function rekapSheet_() {
  var ss = SpreadsheetApp.getActiveSpreadsheet();
  var sh = ss.getSheetByName(REKAP);
  if (!sh) sh = ss.insertSheet(REKAP);
  if (sh.getLastRow() === 0) {
    sh.appendRow(REKAP_HEADERS);
    sh.setFrozenRows(1);
    sh.setFrozenColumns(2);
    sh.getRange(1, 1, 1, REKAP_HEADERS.length).setFontWeight('bold').setBackground('#fde68a');
    sh.setColumnWidth(12, 300); sh.setColumnWidth(13, 360);
  }
  return sh;
}

// Perbarui baris anak (berdasarkan ID Pemain) atau tambahkan baris baru.
function upsertRekap_(pid, d, when) {
  var s = d.snapshot;
  if (!s || typeof s !== 'object') return;
  var row = [
    pid, clean_(d.name, 20) || 'Santri', clean_(d.kelas, 20), when,
    num_(s.points, 10000000), num_(s.sessions, 1000000), num_(s.accuracy, 100),
    num_(s.streak, 10000), num_(s.bestStreak, 10000), num_(s.dailyCount, 100000),
    num_(s.hafalanCount, 37), clean_(s.hafalan, 600), clean_(s.mastery, 1500), clean_(s.needs, 600),
    clean_(s.weak, 300), clean_(s.types, 300), clean_(s.badges, 500)
  ];
  var sh = rekapSheet_();
  var last = sh.getLastRow();
  if (last >= 2) {
    var ids = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var i = 0; i < ids.length; i++) {
      if (String(ids[i][0]) === pid) { sh.getRange(i + 2, 1, 1, row.length).setValues([row]); return; }
    }
  }
  sh.appendRow(row);
}

function json_(obj) {
  return ContentService.createTextOutput(JSON.stringify(obj)).setMimeType(ContentService.MimeType.JSON);
}

// Cegah teks dianggap rumus (=, +, -, @) dan batasi panjang.
function clean_(v, max) {
  var s = String(v == null ? '' : v).replace(/[\r\n\t<>]+/g, ' ').trim();
  if (/^[=+\-@]/.test(s)) s = "'" + s;
  return s.slice(0, max || 40);
}
function num_(v, max) {
  var n = Math.round(Number(v));
  if (!isFinite(n) || n < 0) return 0;
  return Math.min(n, max);
}
function validDate_(d) { return /^\d{4}-\d{2}-\d{2}$/.test(String(d || '')); }
function today_() { return Utilities.formatDate(new Date(), TZ, 'yyyy-MM-dd'); }

function weekStart_(date) {
  var p = date.split('-');
  var dt = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]));
  var dow = (dt.getUTCDay() + 6) % 7; // Senin = 0
  dt.setUTCDate(dt.getUTCDate() - dow);
  return dt.toISOString().slice(0, 10);
}

function doGet(e) {
  var p = (e && e.parameter) || {};
  if (p.action === 'leaderboard') {
    try { return json_({ ok: true, rows: leaderboard_(p.period, p.date, p.kelas) }); }
    catch (err) { return json_({ ok: false, error: String(err) }); }
  }
  return json_({ ok: true, app: 'tahfidz-juz30', message: 'API Tahfidz Juz 30 aktif.' });
}

function rows_() {
  var sh = sheet_();
  var last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, HEADERS.length).getValues();
}

function dateStr_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, TZ, 'yyyy-MM-dd');
  return String(v);
}

// period: today (Tantangan Harian hari itu) | week | all
function leaderboard_(period, date, kelas) {
  var d = validDate_(date) ? date : today_();
  var ws = weekStart_(d);
  var cacheKey = ['lb', period, d, kelas || ''].join('|');
  var cache = CacheService.getScriptCache();
  var hit = cache.get(cacheKey);
  if (hit) return JSON.parse(hit);

  var agg = {};
  rows_().forEach(function (r) {
    var date_ = dateStr_(r[1]), id = String(r[2]), mode = String(r[6]), pts = Number(r[7]) || 0;
    if (kelas && String(r[4]).toLowerCase() !== String(kelas).toLowerCase()) return;
    if (period === 'today' && !(mode === 'harian' && date_ === d)) return;
    if (period === 'week' && !(date_ >= ws && date_ <= d)) return;
    var a = agg[id] || (agg[id] = { name: '', kelas: '', avatar: '', points: 0, sessions: 0 });
    a.name = String(r[3]); a.kelas = String(r[4]); a.avatar = String(r[5]);
    a.points += pts; a.sessions += 1;
  });
  var out = Object.keys(agg).map(function (k) { return agg[k]; })
    .sort(function (a, b) { return b.points - a.points; }).slice(0, 50);
  cache.put(cacheKey, JSON.stringify(out), 30);
  return out;
}

function doPost(e) {
  var lock = LockService.getScriptLock();
  try {
    lock.waitLock(15000);
    var d = JSON.parse(e.postData.contents);
    if (d.app !== 'tahfidz-juz30') return json_({ ok: false, error: 'Data bukan dari Tahfidz Juz 30' });
    var pid = clean_(d.playerId, 40);
    if (!/^p[a-z0-9]{1,40}$/i.test(pid)) return json_({ ok: false, error: 'ID pemain tidak valid' });
    var date = validDate_(d.date) ? d.date : today_();
    var mode = d.mode === 'harian' ? 'harian' : 'latihan';
    var sh = sheet_();
    var when = new Date(num_(d.time, 9e15) || Date.now());
    upsertRekap_(pid, d, when);

    // Tantangan Harian hanya dihitung sekali per anak per hari.
    if (mode === 'harian') {
      var dup = rows_().some(function (r) { return String(r[2]) === pid && String(r[6]) === 'harian' && dateStr_(r[1]) === date; });
      if (dup) return json_({ ok: true, duplicate: true });
    }
    sh.appendRow([
      when, date, pid,
      clean_(d.name, 20) || 'Santri', clean_(d.kelas, 20), clean_(d.avatar, 4), mode,
      num_(d.points, MAX_POINTS), num_(d.correct, 50), num_(d.answered, 50),
      clean_(d.surahs, 200), clean_(d.types, 80), clean_(d.wrong, 300)
    ]);
    return json_({ ok: true });
  } catch (err) {
    return json_({ ok: false, error: String(err) });
  } finally {
    try { lock.releaseLock(); } catch (x) { /* abaikan */ }
  }
}
