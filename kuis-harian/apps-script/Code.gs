/**
 * Kebun Kuis Harian: backend Google Apps Script.
 *
 * Pasang di Spreadsheet: Ekstensi -> Apps Script, tempel file ini sebagai Code.gs
 * dan file Index.html sebagai Index. Jalankan setup() sekali, lalu
 * Terapkan -> Deployment baru -> Aplikasi web (Jalankan sebagai: Saya, Akses: Siapa saja).
 */

var TAB = { HASIL: 'Hasil', SISWA: 'Siswa', SOAL: 'Soal', MATERI: 'Materi', ATUR: 'Pengaturan' };
var HEAD = {
  Hasil: ['Waktu', 'Kode', 'Nama', 'Kelompok', 'Jenis', 'Materi', 'Tahap', 'Jumlah Soal', 'Benar', 'Nilai (%)', 'Bintang', 'Poin', 'Durasi (detik)'],
  Siswa: ['Kode', 'Nama', 'Kelompok', 'Terakhir Aktif', 'Total Poin', 'Total Bintang', 'Tahap Selesai', 'Hari Beruntun', 'Harian Selesai', 'Harian Terakhir',
          'Literasi', 'Numerasi', 'Bahasa', 'Rukun Iman & Islam', 'Adab', 'Progres (JSON)'],
  Soal: ['ID', 'Waktu', 'Kelompok', 'Materi', 'Tahap', 'Jenis', 'Pertanyaan', 'Jawaban', 'Pilihan Lain', 'Bacaan', 'Penjelasan', 'Aktif'],
  Materi: ['ID', 'Nama', 'Keterangan', 'Warna', 'Aktif']
};
var KEL = { benih: 'Benih', tunas: 'Tunas', bunga: 'Bunga', semua: 'Semua' };
var CORE = { lit: 'Literasi', num: 'Numerasi', bhs: 'Bahasa', iman: 'Rukun Iman & Islam', adab: 'Adab' };
var JENIS = { pg: 'Pilihan ganda', bs: 'Benar atau salah', isi: 'Isian singkat', urut: 'Susun urutan', pas: 'Pasangkan', acak: 'Susun huruf' };
var KODE_RE = /^[A-HJ-NP-Z2-9]{6}$/;

/* ---------------- halaman ---------------- */
function doGet() {
  return HtmlService.createHtmlOutputFromFile('Index')
    .setTitle(namaSekolah_() ? 'Kebun Kuis · ' + namaSekolah_() : 'Kebun Kuis Harian')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1')
    .setXFrameOptionsMode(HtmlService.XFrameOptionsMode.ALLOWALL);
}

/* ---------------- persiapan ---------------- */
function setup() {
  var ss = SpreadsheetApp.getActive();
  Object.keys(HEAD).forEach(function (n) {
    var sh = ss.getSheetByName(n) || ss.insertSheet(n);
    var h = HEAD[n];
    sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold').setBackground('#d9f5e3');
    sh.setFrozenRows(1);
  });
  var soal = ss.getSheetByName(TAB.SOAL), max = 1000;
  var v = function (list) { return SpreadsheetApp.newDataValidation().requireValueInList(list, true).setAllowInvalid(false).build(); };
  soal.getRange(2, 3, max).setDataValidation(v(['Benih', 'Tunas', 'Bunga', 'Semua']));
  soal.getRange(2, 5, max).setDataValidation(v(['1', '2', '3', '4', '5']));
  soal.getRange(2, 6, max).setDataValidation(v(Object.keys(JENIS).map(function (k) { return JENIS[k]; })));
  soal.getRange(2, 12, max).setDataValidation(v(['Ya', 'Tidak']));
  soal.getRange(2, 7, max, 5).setNumberFormat('@').setWrap(true);
  soal.setColumnWidth(7, 280); soal.setColumnWidth(8, 160); soal.setColumnWidth(9, 220); soal.setColumnWidth(10, 280);
  soal.getRange('H1').setNote('Cara mengisi Jawaban:\n' +
    '- Pilihan ganda: jawaban yang benar. Pilihan salah ditulis di "Pilihan Lain", dipisah | (contoh: 5 | 7 | 9)\n' +
    '- Benar atau salah: Benar / Salah\n' +
    '- Isian singkat: jawaban; beberapa jawaban yang diterima dipisah | (contoh: 12 | dua belas)\n' +
    '- Susun urutan: urutan benar dipisah | (contoh: Telur | Ulat | Kepompong | Kupu-kupu)\n' +
    '- Pasangkan: kiri = kanan, dipisah | (contoh: Panas = Dingin | Siang = Malam)\n' +
    '- Susun huruf: satu kata (contoh: PISANG)');
  soal.getRange('D1').setNote('Tulis nama materi: Literasi, Numerasi, Bahasa, Rukun Iman & Islam, Adab, atau nama materi dari tab Materi.');
  soal.getRange('E1').setNote('Tahap 1 sampai 4 = ikut tahap bawaan. Tahap 5 = tahap Ekstra setelah tahap 4.');
  soal.getRange('A:A').setNumberFormat('@');
  var mat = ss.getSheetByName(TAB.MATERI);
  mat.getRange('A:A').setNumberFormat('@');
  mat.getRange(2, 5, max).setDataValidation(v(['Ya', 'Tidak']));
  mat.getRange('D1').setNote('Warna (boleh kosong): #2f7fd1 #ff6f59 #8a5cd6 #2f9e5b #f29a1f #e0559a #14a3a3 #7a8a2a');
  ss.getSheetByName(TAB.HASIL).getRange('A:A').setNumberFormat('dd/MM/yyyy HH:mm');
  ss.getSheetByName(TAB.SISWA).getRange('D:D').setNumberFormat('dd/MM/yyyy HH:mm');
  ss.getSheetByName(TAB.HASIL).getRange('B:B').setNumberFormat('@');
  ss.getSheetByName(TAB.SISWA).getRange('A:A').setNumberFormat('@');
  ss.getSheetByName(TAB.SISWA).getRange('J:J').setNumberFormat('@');
  ss.getSheetByName(TAB.SISWA).getRange('K:O').setNumberFormat('@');

  var atur = ss.getSheetByName(TAB.ATUR) || ss.insertSheet(TAB.ATUR);
  if (!atur.getRange('A1').getValue()) {
    atur.getRange('A1:B3').setValues([['Pengaturan', 'Nilai'], ['PIN Guru', '1234'], ['Nama Sekolah', '']]);
    atur.getRange('B2').setNumberFormat('@');
    atur.getRange('A1:B1').setFontWeight('bold').setBackground('#fff1cf');
    atur.getRange('A2').setNote('PIN untuk masuk Ruang Guru. Ganti dengan angka rahasia milikmu.');
  }
  var s1 = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1');
  if (s1 && s1.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(s1);
  bersihkanCache_();
  return 'Siap! Sekarang Terapkan -> Deployment baru -> Aplikasi web.';
}

/* ---------------- bantuan ---------------- */
function sh_(n) {
  var sh = SpreadsheetApp.getActive().getSheetByName(n);
  if (!sh) throw new Error('Tab "' + n + '" belum ada. Jalankan setup() dulu.');
  return sh;
}
function rows_(n) {
  var sh = sh_(n), last = sh.getLastRow();
  if (last < 2) return [];
  return sh.getRange(2, 1, last - 1, sh.getLastColumn()).getDisplayValues();
}
function aman_(v, max) {
  var s = String(v == null ? '' : v).slice(0, max || 2000);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}
function angka_(v, lo, hi) { var n = Math.round(Number(v) || 0); return Math.max(lo, Math.min(hi, n)); }
function atur_(label) {
  var sh = SpreadsheetApp.getActive().getSheetByName(TAB.ATUR);
  if (!sh) return '';
  var v = sh.getDataRange().getDisplayValues();
  for (var i = 0; i < v.length; i++) if (String(v[i][0]).trim().toLowerCase() === label.toLowerCase()) return String(v[i][1]).trim();
  return '';
}
function namaSekolah_() { try { return atur_('Nama Sekolah'); } catch (e) { return ''; } }
function cekPin_(pin) {
  var c = CacheService.getScriptCache(), salah = Number(c.get('pinSalah') || 0);
  if (salah >= 10) throw new Error('Terlalu banyak PIN salah. Tunggu 10 menit.');
  var benar = atur_('PIN Guru') || '1234';
  if (String(pin || '').trim() !== benar) { c.put('pinSalah', String(salah + 1), 600); throw new Error('PIN salah'); }
}
function kunci_(fn) {
  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  try { return fn(); } finally { lock.releaseLock(); }
}
function bersihkanCache_() { CacheService.getScriptCache().removeAll(['bank', 'lb_benih_minggu', 'lb_tunas_minggu', 'lb_bunga_minggu', 'lb_benih_semua', 'lb_tunas_semua', 'lb_bunga_semua']); }
function kelId_(s) {
  s = String(s || '').trim().toLowerCase();
  for (var k in KEL) if (k === s || KEL[k].toLowerCase() === s) return k;
  return '';
}
function jenisId_(s) {
  s = String(s || '').trim().toLowerCase();
  for (var k in JENIS) if (k === s || JENIS[k].toLowerCase() === s) return k;
  if (s === 'benar/salah' || s === 'benar salah') return 'bs';
  if (s === 'isian') return 'isi';
  return '';
}
function belah_(s) { return String(s || '').split('|').map(function (x) { return x.trim(); }).filter(String); }
function tz_() { return Session.getScriptTimeZone() || 'Asia/Jakarta'; }
function fmt_(d, f) { return d instanceof Date && !isNaN(d) ? Utilities.formatDate(d, tz_(), f) : ''; }
function senin_() { var d = new Date(); d.setHours(0, 0, 0, 0); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return d; }

/* ---------------- bank soal tambahan ---------------- */
function bacaMateri_() {
  return rows_(TAB.MATERI).filter(function (r) { return r[1] && !/^(tidak|no|0|false)$/i.test(r[4]); })
    .map(function (r) { return { id: r[0], nama: r[1], sub: r[2], warna: r[3] }; });
}
function materiId_(nama, materi) {
  var s = String(nama || '').trim().toLowerCase();
  for (var k in CORE) if (k === s || CORE[k].toLowerCase() === s) return k;
  if (s === 'rukun iman dan islam' || s === 'rukun iman' || s === 'rukun islam' || s === 'islami') return 'iman';
  for (var i = 0; i < materi.length; i++) if (materi[i].id.toLowerCase() === s || materi[i].nama.toLowerCase() === s) return materi[i].id;
  return '';
}
function barisKeSoal_(r, materi) {
  if (!r[6] || /^(tidak|no|0|false)$/i.test(r[11])) return null;
  var t = jenisId_(r[5]), kel = kelId_(r[2]), mid = materiId_(r[3], materi), jw = String(r[7]).trim();
  if (!t || !kel || !mid || !jw) return null;
  var s = { id: r[0], kel: kel, materi: mid, tahap: angka_(r[4] || 5, 1, 5), t: t, q: r[6] };
  if (r[9]) s.b = r[9];
  if (r[10]) s.e = r[10];
  if (t === 'pg') { var o = [jw].concat(belah_(r[8])); if (o.length < 2) return null; s.o = o; s.a = 0; }
  else if (t === 'bs') s.a = /^(benar|b|ya|true|1)$/i.test(jw);
  else if (t === 'isi') s.a = belah_(jw).join('|');
  else if (t === 'urut') { s.o = belah_(jw); if (s.o.length < 2) return null; }
  else if (t === 'pas') {
    s.p = belah_(jw).map(function (x) { var k = x.indexOf('='); return k < 0 ? null : [x.slice(0, k).trim(), x.slice(k + 1).trim()]; });
    if (s.p.length < 2 || s.p.some(function (p) { return !p || !p[0] || !p[1]; })) return null;
  } else if (t === 'acak') { s.a = jw.toUpperCase().replace(/[^A-Z]/g, ''); if (s.a.length < 2) return null; }
  return s;
}
function ambilBank() {
  var c = CacheService.getScriptCache(), hit = c.get('bank');
  if (hit) return JSON.parse(hit);
  var materi = bacaMateri_();
  var soal = rows_(TAB.SOAL).map(function (r, i) { if (!r[0]) r[0] = 'baris' + (i + 2); return barisKeSoal_(r, materi); }).filter(Boolean);
  var out = { materi: materi, soal: soal };
  var js = JSON.stringify(out);
  if (js.length < 95000) c.put('bank', js, 300);
  return out;
}
function pastikanId_(sh, prefix) {
  var last = sh.getLastRow();
  if (last < 2) return;
  var v = sh.getRange(2, 1, last - 1, sh.getLastColumn()).getDisplayValues();
  var id = sh.getRange(2, 1, last - 1, 1), ids = id.getValues(), ubah = false;
  v.forEach(function (r, i) {
    var isi = r.slice(1).some(function (x) { return String(x).trim() !== ''; });
    if (!r[0] && isi) { ids[i][0] = prefix + Utilities.getUuid().slice(0, 8); ubah = true; }
  });
  if (ubah) id.setValues(ids);
}

/* ---------------- hasil anak ---------------- */
function kirimHasil(p) {
  p = p || {};
  var kode = String(p.kode || '').toUpperCase(), kel = kelId_(p.kel);
  if (!KODE_RE.test(kode) || !kel || kel === 'semua') throw new Error('Data pemain tidak sah');
  var nama = String(p.nama || '').replace(/\s+/g, ' ').trim().slice(0, 24) || 'Tanpa nama';
  var n = angka_(p.n, 1, 60), benar = angka_(p.benar, 0, n), poin = angka_(p.poin, 0, n * 15);
  var rk = p.ringkas || {}, per = rk.per || {};
  var now = new Date();
  return kunci_(function () {
    sh_(TAB.HASIL).appendRow([now, kode, aman_(nama), KEL[kel], aman_(p.jenis, 40), aman_(p.materi, 60), angka_(p.tahap, 0, 5), n, benar,
      Math.round(benar / n * 100), angka_(p.bintang, 0, 3), poin, angka_(p.durasi, 0, 36000)]);
    var sw = sh_(TAB.SISWA), last = sw.getLastRow(), idx = -1;
    if (last >= 2) {
      var kodes = sw.getRange(2, 1, last - 1, 1).getDisplayValues();
      for (var i = 0; i < kodes.length; i++) if (kodes[i][0] === kode) { idx = i + 2; break; }
    }
    var lama = idx > 0 ? Number(sw.getRange(idx, 5).getValue()) || 0 : 0;
    var row = [kode, aman_(nama), KEL[kel], now, Math.max(lama, angka_(rk.poin, 0, 1e7)), angka_(rk.bintang, 0, 9999), angka_(rk.tahap, 0, 999),
      angka_(rk.streak, 0, 9999), angka_(rk.harian, 0, 9999), aman_(rk.harianTerakhir, 10),
      aman_(per['Literasi'] || '', 10), aman_(per['Numerasi'] || '', 10), aman_(per['Bahasa'] || '', 10), aman_(per['Rukun Iman & Islam'] || '', 10), aman_(per['Adab'] || '', 10),
      String(p.data || '').slice(0, 45000)];
    if (idx > 0) sw.getRange(idx, 1, 1, row.length).setValues([row]);
    else sw.appendRow(row);
    CacheService.getScriptCache().removeAll(['lb_' + kel + '_minggu', 'lb_' + kel + '_semua']);
    return { ok: true };
  });
}

function papanJuara(kel, periode, kode) {
  kel = kelId_(kel); periode = periode === 'semua' ? 'semua' : 'minggu'; kode = String(kode || '').toUpperCase();
  if (!kel || kel === 'semua') return { rows: [], me: null };
  var key = 'lb_' + kel + '_' + periode, c = CacheService.getScriptCache(), hit = c.get(key), all;
  if (hit) all = JSON.parse(hit);
  else {
    var siswa = {};
    rows_(TAB.SISWA).forEach(function (r) {
      if (kelId_(r[2]) === kel) siswa[r[0]] = { kode: r[0], nama: r[1], poin: Number(r[4]) || 0, bintang: Number(r[5]) || 0, tahap: Number(r[6]) || 0 };
    });
    if (periode === 'minggu') {
      Object.keys(siswa).forEach(function (k) { siswa[k].poin = 0; });
      var sh = sh_(TAB.HASIL), last = sh.getLastRow(), s0 = senin_().getTime();
      if (last >= 2) sh.getRange(2, 1, last - 1, 12).getValues().forEach(function (r) {
        var t = r[0] instanceof Date ? r[0].getTime() : 0;
        if (t >= s0 && siswa[r[1]]) siswa[r[1]].poin += Number(r[11]) || 0;
      });
    }
    all = Object.keys(siswa).map(function (k) { return siswa[k]; }).filter(function (s) { return s.poin > 0; })
      .sort(function (a, b) { return b.poin - a.poin || b.bintang - a.bintang; });
    all.forEach(function (s, i) { s.rank = i > 0 && all[i - 1].poin === s.poin ? all[i - 1].rank : i + 1; });
    c.put(key, JSON.stringify(all).slice(0, 95000), 60);
  }
  var pub = function (s) { return { rank: s.rank, nama: s.nama, poin: s.poin, bintang: s.bintang, tahap: s.tahap, me: s.kode === kode }; };
  var top = all.slice(0, 30).map(pub), mine = null;
  if (!top.some(function (r) { return r.me; })) all.forEach(function (s) { if (s.kode === kode) mine = pub(s); });
  return { rows: top, me: mine };
}

function pulihkan(kode) {
  kode = String(kode || '').toUpperCase();
  if (!KODE_RE.test(kode)) return null;
  var r = rows_(TAB.SISWA).filter(function (x) { return x[0] === kode; })[0];
  return r ? { kode: r[0], nama: r[1], kel: kelId_(r[2]), data: r[15] } : null;
}

/* ---------------- Ruang Guru ---------------- */
function guruMasuk(pin) { cekPin_(pin); return { ok: true, url: SpreadsheetApp.getActive().getUrl() }; }

function guruPantau(pin, kel) {
  cekPin_(pin);
  kel = kelId_(kel) || 'semua';
  var hari = fmt_(new Date(), 'yyyy-MM-dd');
  var sw = sh_(TAB.SISWA), last = sw.getLastRow(), siswa = [];
  if (last >= 2) {
    var v = sw.getRange(2, 1, last - 1, 15).getValues();
    siswa = v.filter(function (r) { return r[0] && (kel === 'semua' || kelId_(r[2]) === kel); }).map(function (r) {
      var harianT = r[9] instanceof Date ? fmt_(r[9], 'yyyy-MM-dd') : String(r[9]);
      return { kode: String(r[0]), nama: String(r[1]), kel: kelId_(r[2]), t: r[3] instanceof Date ? r[3].getTime() : 0, terakhir: fmt_(r[3], 'dd/MM HH:mm'),
        aktifHariIni: fmt_(r[3], 'yyyy-MM-dd') === hari, harianHariIni: harianT === hari, poin: Number(r[4]) || 0, bintang: Number(r[5]) || 0,
        tahap: Number(r[6]) || 0, streak: Number(r[7]) || 0,
        per: { 'Literasi': String(r[10]), 'Numerasi': String(r[11]), 'Bahasa': String(r[12]), 'Rukun Iman & Islam': String(r[13]), 'Adab': String(r[14]) } };
    }).sort(function (a, b) { return b.t - a.t; });
  }
  var hs = sh_(TAB.HASIL), hl = hs.getLastRow(), terbaru = [];
  if (hl >= 2) {
    var from = Math.max(2, hl - 299);
    terbaru = hs.getRange(from, 1, hl - from + 1, 12).getValues().reverse()
      .filter(function (r) { return kel === 'semua' || kelId_(r[3]) === kel; }).slice(0, 30)
      .map(function (r) { return { waktu: fmt_(r[0], 'dd/MM HH:mm'), nama: String(r[2]), kel: kelId_(r[3]), jenis: String(r[4]), materi: String(r[5]), tahap: Number(r[6]) || 0, n: Number(r[7]) || 0, benar: Number(r[8]) || 0, poin: Number(r[11]) || 0 }; });
  }
  return { siswa: siswa, terbaru: terbaru, url: SpreadsheetApp.getActive().getUrl() };
}

function guruSimpanSoal(pin, s) {
  cekPin_(pin);
  s = s || {};
  var t = jenisId_(s.t), kel = kelId_(s.kel);
  if (!t || !kel || !s.q) throw new Error('Data soal belum lengkap');
  var materi = bacaMateri_(), mid = materiId_(s.materi, materi);
  if (!mid) throw new Error('Materi tidak ditemukan');
  var namaMateri = CORE[mid] || materi.filter(function (m) { return m.id === mid; })[0].nama;
  var jw = '', lain = '';
  if (t === 'pg') { var o = (s.o || []).map(String), a = angka_(s.a, 0, o.length - 1); jw = o[a]; lain = o.filter(function (_, i) { return i !== a; }).join(' | '); }
  else if (t === 'bs') jw = s.a ? 'Benar' : 'Salah';
  else if (t === 'isi') jw = belah_(s.a).join(' | ');
  else if (t === 'urut') jw = (s.o || []).join(' | ');
  else if (t === 'pas') jw = (s.p || []).map(function (p) { return p[0] + ' = ' + p[1]; }).join(' | ');
  else if (t === 'acak') jw = String(s.a || '').toUpperCase();
  if (!jw) throw new Error('Jawaban belum diisi');
  var id = 's' + Utilities.getUuid().slice(0, 8);
  kunci_(function () {
    sh_(TAB.SOAL).appendRow([id, new Date(), KEL[kel], namaMateri, angka_(s.tahap || 5, 1, 5), JENIS[t], aman_(s.q), aman_(jw), aman_(lain), aman_(s.b, 5000), aman_(s.e), 'Ya']);
  });
  bersihkanCache_();
  return { ok: true, id: id };
}
function hapusBaris_(tab, id) {
  kunci_(function () {
    var sh = sh_(tab), last = sh.getLastRow();
    if (last < 2) return;
    var ids = sh.getRange(2, 1, last - 1, 1).getDisplayValues();
    for (var i = ids.length - 1; i >= 0; i--) if (ids[i][0] === id) { sh.deleteRow(i + 2); return; }
    throw new Error('Data tidak ditemukan. Hapus barisnya langsung di spreadsheet.');
  });
  bersihkanCache_();
  return { ok: true };
}
function guruHapusSoal(pin, id) { cekPin_(pin); return hapusBaris_(TAB.SOAL, String(id)); }
function guruSimpanMateri(pin, m) {
  cekPin_(pin);
  m = m || {};
  var nama = String(m.nama || '').trim().slice(0, 40);
  if (!nama) throw new Error('Nama materi kosong');
  if (materiId_(nama, bacaMateri_())) throw new Error('Materi dengan nama itu sudah ada');
  var id = 'm' + Utilities.getUuid().slice(0, 8);
  kunci_(function () { sh_(TAB.MATERI).appendRow([id, aman_(nama), aman_(String(m.sub || '').slice(0, 50)), aman_(String(m.warna || '').slice(0, 9)), 'Ya']); });
  bersihkanCache_();
  return { ok: true, id: id };
}
function guruHapusMateri(pin, id) { cekPin_(pin); return hapusBaris_(TAB.MATERI, String(id)); }

/* Soal dan materi yang diketik langsung di spreadsheet otomatis diberi ID saat diedit. */
function onEdit(e) {
  try {
    var n = e.range.getSheet().getName();
    if (n === TAB.SOAL) pastikanId_(e.range.getSheet(), 's');
    if (n === TAB.MATERI) pastikanId_(e.range.getSheet(), 'm');
    if (n === TAB.SOAL || n === TAB.MATERI) bersihkanCache_();
  } catch (er) {}
}
