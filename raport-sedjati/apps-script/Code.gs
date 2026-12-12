/**
 * Raport Sedjati — Laporan Perkembangan Belajar, Taman Belajar Sedjati
 * Backend Google Apps Script (V8). Pasang sebagai script yang terikat (bound)
 * ke Google Sheets: buka Sheets > Ekstensi > Apps Script.
 *
 * Dipanggil dari browser tutor (google.script.run):
 *   getBootstrap()          -> pengaturan publik untuk formulir
 *   submitReport(payload)   -> simpan ke sheet Raport (+ PDF bila diizinkan)
 *
 * Menu admin di Sheets: "Raport Sedjati".
 * Fungsi yang namanya diakhiri garis bawah (_) tidak bisa dipanggil dari browser.
 */

var CONFIG = {
  SHEETS: { RAPORT: 'Raport', SETTING: 'Pengaturan' },
  STATUS: ['Menunggu review', 'Perlu revisi', 'Disetujui', 'Terkirim ke orang tua'],
  STATUS_AWAL: 'Menunggu review',
  SLOT: 5,             // jumlah kolom indikator di sheet (program terbanyak punya 5)
  MAX_FIELD: 80,       // nama, level, tutor, periode
  MAX_KET: 120,        // keterangan per indikator
  MAX_CATATAN: 350,    // tiap catatan perkembangan (agar raport muat 1 halaman)
  MAX_FAILED: 8,       // salah kode tutor sebelum dikunci sementara
  LOCK_SECONDS: 900
};

function headers_() {
  var h = ['raport_id', 'dibuat', 'status', 'program', 'nama_anak', 'level', 'tutor', 'periode',
    'tanggal_raport', 'hadir', 'total_pertemuan'];
  for (var i = 1; i <= CONFIG.SLOT; i++) h.push('indikator_' + i, 'bintang_' + i, 'ket_' + i);
  return h.concat(['kekuatan', 'perkembangan', 'fokus_semester_depan', 'catatan_tutor', 'pdf_url', 'diperbarui']);
}

var DEFAULT_SETTINGS = [
  ['nama_lembaga', 'Taman Belajar Sedjati', 'Tampil di kop raport.'],
  ['alamat', '', 'Alamat / kontak lembaga di bawah nama (boleh kosong).'],
  ['kota', '', 'Kota untuk tanda tangan, mis. "Yogyakarta".'],
  ['logo_url', '', 'Logo: ID file Google Drive atau alamat https://... (kosong = logo teks "TBS").'],
  ['nama_penanggung_jawab', '', 'Nama yang menandatangani raport di kanan bawah.'],
  ['jabatan_penanggung_jawab', 'Kepala Taman Belajar Sedjati', 'Jabatan penanda tangan.'],
  ['periode_aktif', 'Semester 1 · 2026/2027', 'Periode yang otomatis terisi di formulir tutor.'],
  ['daftar_tutor', '', 'Nama tutor dipisah koma, untuk pilihan cepat di formulir.'],
  ['kode_tutor', '', 'Kode yang wajib diisi tutor saat mengirim raport. Dibuat otomatis saat setup.'],
  ['pdf_langsung_untuk_tutor', 'ya', '"ya" = tutor langsung mengunduh PDF setelah kirim. "tidak" = PDF hanya dibuat admin setelah review.'],
  ['bagikan_pdf_dengan_link', 'tidak', '"ya" = file PDF di Drive bisa dibuka siapa saja yang punya link (untuk dikirim ke orang tua).'],
  ['folder_pdf_id', '', 'Folder Google Drive penyimpan PDF. Dibuat otomatis bila kosong.']
];

var PUBLIC_KEYS = ['nama_lembaga', 'alamat', 'kota', 'nama_penanggung_jawab', 'jabatan_penanggung_jawab',
  'periode_aktif', 'pdf_langsung_untuk_tutor'];

// ======================================================================
// Web app
// ======================================================================

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Raport Sedjati · Formulir Tutor')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Sumber kode Render.gs untuk browser (satu sumber untuk pratinjau dan PDF). */
function rendererSource_() {
  return 'var RAPORT = (' + raportLib_.toString() + ')();';
}

function getBootstrap() {
  var s = getSettings_();
  var out = {};
  PUBLIC_KEYS.forEach(function (k) { out[k] = s[k] || ''; });
  out.tutors = String(s.daftar_tutor || '').split(',').map(function (t) { return t.trim(); })
    .filter(String);
  out.logo_src = logoForBrowser_(s.logo_url);
  out.limits = { field: CONFIG.MAX_FIELD, ket: CONFIG.MAX_KET, catatan: CONFIG.MAX_CATATAN };
  return out;
}

/**
 * payload: { kodeTutor, program, nama, level, tutor, periode, tanggal, hadir, totalPertemuan,
 *            nilai: [{bintang, ket}], kekuatan, perkembangan, fokus, catatan }
 */
function submitReport(payload) {
  var s = getSettings_();
  checkTutorCode_(payload && payload.kodeTutor, s);
  var data = validate_(payload);

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var row, id;
  try {
    var sh = getSheet_(CONFIG.SHEETS.RAPORT);
    id = newId_();
    data.raportId = id;
    row = sh.getLastRow() + 1;
    if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
    // Kolom teks diformat "teks biasa" agar isian seperti "1/2" tidak berubah jadi tanggal.
    var h = headers_();
    var formats = h.map(function (k) { return /^(bintang_\d|hadir|total_pertemuan)$/.test(k) ? '0' : '@'; });
    sh.getRange(row, 1, 1, h.length).setNumberFormats([formats]);
    sh.getRange(row, 1, 1, h.length).setValues([dataToRow_(data, CONFIG.STATUS_AWAL)]);
  } finally {
    lock.releaseLock();
  }

  var result = { ok: true, raportId: id, pdf: null };
  if (yes_(s.pdf_langsung_untuk_tutor)) {
    var file = savePdf_(data, s, row);
    result.pdf = {
      fileName: file.getName(),
      base64: Utilities.base64Encode(file.getBlob().getBytes())
    };
  }
  return result;
}

// ======================================================================
// Validasi
// ======================================================================

function validate_(p) {
  if (!p || typeof p !== 'object') fail_('Data raport kosong.');
  var prog = RAPORT.findProgram(p.program);
  if (!prog) fail_('Program kelas tidak dikenal.');

  var d = {
    program: prog.key,
    nama: text_(p.nama, CONFIG.MAX_FIELD, 'Nama ananda', true),
    level: text_(p.level, CONFIG.MAX_FIELD, 'Level / kelompok', false),
    tutor: text_(p.tutor, CONFIG.MAX_FIELD, 'Nama tutor', true),
    periode: text_(p.periode, CONFIG.MAX_FIELD, 'Periode', true),
    tanggal: String(p.tanggal || ''),
    hadir: numOrEmpty_(p.hadir, 'Jumlah hadir'),
    totalPertemuan: numOrEmpty_(p.totalPertemuan, 'Total pertemuan'),
    nilai: [],
    kekuatan: text_(p.kekuatan, CONFIG.MAX_CATATAN, 'Kekuatan Ananda', true),
    perkembangan: text_(p.perkembangan, CONFIG.MAX_CATATAN, 'Perkembangan Ananda', true),
    fokus: text_(p.fokus, CONFIG.MAX_CATATAN, 'Fokus Semester Depan', true),
    catatan: text_(p.catatan, CONFIG.MAX_CATATAN, 'Catatan Tutor', true)
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal)) fail_('Tanggal raport tidak valid.');
  if (d.hadir !== '' && d.totalPertemuan !== '' && d.hadir > d.totalPertemuan) {
    fail_('Jumlah hadir tidak boleh lebih dari total pertemuan.');
  }
  var nilai = Array.isArray(p.nilai) ? p.nilai : [];
  prog.indikator.forEach(function (ind, i) {
    var v = nilai[i] || {};
    var b = Number(v.bintang);
    if (!(b >= 1 && b <= 5 && Math.floor(b) === b)) fail_('Bintang untuk "' + ind.nama + '" belum dipilih.');
    d.nilai.push({ nama: ind.nama, bintang: b, ket: text_(v.ket, CONFIG.MAX_KET, 'Keterangan ' + ind.nama, false) });
  });
  return d;
}

function text_(v, max, label, required) {
  var t = String(v == null ? '' : v).replace(/\r\n/g, '\n').trim();
  if (required && !t) fail_(label + ' wajib diisi.');
  if (t.length > max) fail_(label + ' terlalu panjang (maks. ' + max + ' karakter).');
  // Cegah teks dibaca Sheets sebagai rumus.
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return t;
}

function numOrEmpty_(v, label) {
  if (v === '' || v == null) return '';
  var n = Number(v);
  if (!(n >= 0 && n <= 500 && Math.floor(n) === n)) fail_(label + ' harus berupa angka bulat.');
  return n;
}

function fail_(msg) { throw new Error(msg); }

function checkTutorCode_(code, s) {
  var expected = String(s.kode_tutor || '').trim();
  if (!expected) fail_('Kode tutor belum diatur admin. Hubungi admin.');
  var cache = CacheService.getScriptCache();
  var key = 'fail_tutor';
  var fails = Number(cache.get(key) || 0);
  if (fails >= CONFIG.MAX_FAILED) fail_('Terlalu banyak percobaan kode yang salah. Coba lagi 15 menit lagi.');
  if (String(code || '').trim().toUpperCase() !== expected.toUpperCase()) {
    cache.put(key, String(fails + 1), CONFIG.LOCK_SECONDS);
    fail_('Kode tutor salah.');
  }
}

// ======================================================================
// Sheets <-> data
// ======================================================================

function dataToRow_(d, status) {
  var prog = RAPORT.findProgram(d.program);
  var now = nowStr_();
  var r = [d.raportId, now, status, prog.label, d.nama, d.level, d.tutor, d.periode, d.tanggal,
    d.hadir, d.totalPertemuan];
  for (var i = 0; i < CONFIG.SLOT; i++) {
    var v = d.nilai[i];
    r.push(v ? v.nama : '', v ? v.bintang : '', v ? v.ket : '');
  }
  return r.concat([d.kekuatan, d.perkembangan, d.fokus, d.catatan, '', now]);
}

function rowToData_(row) {
  var h = headers_();
  var o = {};
  h.forEach(function (k, i) { o[k] = row[i]; });
  var prog = RAPORT.findProgram(o.program);
  if (!prog) fail_('Program "' + o.program + '" tidak dikenal di baris ini.');
  var nilai = [];
  for (var i = 1; i <= prog.indikator.length; i++) {
    nilai.push({ nama: String(o['indikator_' + i] || prog.indikator[i - 1].nama),
      bintang: Number(o['bintang_' + i]) || 0, ket: unq_(o['ket_' + i]) });
  }
  return {
    raportId: String(o.raport_id || ''), program: prog.key, nama: unq_(o.nama_anak), level: unq_(o.level),
    tutor: unq_(o.tutor), periode: unq_(o.periode), tanggal: dateIso_(o.tanggal_raport),
    hadir: o.hadir, totalPertemuan: o.total_pertemuan, nilai: nilai,
    kekuatan: unq_(o.kekuatan), perkembangan: unq_(o.perkembangan),
    fokus: unq_(o.fokus_semester_depan), catatan: unq_(o.catatan_tutor)
  };
}

function unq_(v) { return String(v == null ? '' : v).replace(/^'/, ''); }

function dateIso_(v) {
  if (v instanceof Date) return Utilities.formatDate(v, Session.getScriptTimeZone(), 'yyyy-MM-dd');
  return String(v || '');
}

// ======================================================================
// PDF
// ======================================================================

function buildHtml_(data, s, forPdf) {
  var settings = {};
  Object.keys(s).forEach(function (k) { settings[k] = s[k]; });
  settings.logo_src = forPdf ? logoDataUri_(s.logo_url) : logoForBrowser_(s.logo_url);
  return RAPORT.render(data, settings);
}

function savePdf_(data, s, rowIndex) {
  var prog = RAPORT.findProgram(data.program);
  var html = buildHtml_(data, s, true);
  var name = ['Raport', prog.label.replace('Kelas ', ''), data.nama, data.periode].join(' - ')
    .replace(/[\\\/:*?"<>|]/g, '-') + '.pdf';
  var blob = Utilities.newBlob(html, 'text/html', 'raport.html').getAs(MimeType.PDF).setName(name);

  var folder = getPdfFolder_(s);
  var sh = getSheet_(CONFIG.SHEETS.RAPORT);
  var col = headers_().indexOf('pdf_url') + 1;
  var old = String(sh.getRange(rowIndex, col).getValue() || '');
  var oldId = /\/d\/([\w-]+)/.exec(old);
  if (oldId) { try { DriveApp.getFileById(oldId[1]).setTrashed(true); } catch (e) { /* sudah dihapus */ } }

  var file = folder.createFile(blob);
  if (yes_(s.bagikan_pdf_dengan_link)) {
    file.setSharing(DriveApp.Access.ANYONE_WITH_LINK, DriveApp.Permission.VIEW);
  }
  sh.getRange(rowIndex, col).setValue(file.getUrl());
  sh.getRange(rowIndex, headers_().indexOf('diperbarui') + 1).setValue(nowStr_());
  return file;
}

function getPdfFolder_(s) {
  if (s.folder_pdf_id) {
    try { return DriveApp.getFolderById(s.folder_pdf_id); } catch (e) { /* buat baru di bawah */ }
  }
  var folder = DriveApp.createFolder('Raport Sedjati - PDF');
  setSetting_('folder_pdf_id', folder.getId());
  return folder;
}

function driveId_(v) {
  var t = String(v || '').trim();
  var m = /\/d\/([\w-]{20,})/.exec(t) || /[?&]id=([\w-]{20,})/.exec(t);
  if (m) return m[1];
  return /^[\w-]{20,}$/.test(t) ? t : '';
}

function logoDataUri_(v) {
  if (!v) return '';
  try {
    var blob = driveId_(v) ? DriveApp.getFileById(driveId_(v)).getBlob()
      : UrlFetchApp.fetch(String(v), { muteHttpExceptions: false }).getBlob();
    return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
  } catch (e) {
    return '';
  }
}

function logoForBrowser_(v) {
  if (!v) return '';
  var id = driveId_(v);
  if (!id) return String(v);
  var cache = CacheService.getScriptCache();
  var hit = cache.get('logo_' + id);
  if (hit) return hit;
  var uri = logoDataUri_(v);
  if (uri.length < 90000) cache.put('logo_' + id, uri, 21600);
  return uri;
}

// ======================================================================
// Menu admin
// ======================================================================

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Raport Sedjati')
    .addItem('Pratinjau raport (baris terpilih)', 'menuPreview')
    .addItem('Buat / perbarui PDF (baris terpilih)', 'menuMakePdf')
    .addSeparator()
    .addItem('Tandai: Disetujui', 'menuApprove')
    .addItem('Tandai: Perlu revisi', 'menuRevise')
    .addItem('Tandai: Terkirim ke orang tua', 'menuSent')
    .addSeparator()
    .addItem('Buka folder PDF', 'menuOpenFolder')
    .addItem('Siapkan / perbaiki spreadsheet', 'setupSpreadsheet')
    .addToUi();
}

function selectedRows_() {
  var sh = SpreadsheetApp.getActiveSheet();
  if (sh.getName() !== CONFIG.SHEETS.RAPORT) fail_('Buka sheet "' + CONFIG.SHEETS.RAPORT + '" lalu pilih baris raport.');
  var rows = [];
  var ranges = sh.getActiveRangeList() ? sh.getActiveRangeList().getRanges() : [sh.getActiveRange()];
  ranges.forEach(function (r) {
    for (var i = r.getRow(); i < r.getRow() + r.getNumRows(); i++) if (i > 1 && rows.indexOf(i) < 0) rows.push(i);
  });
  if (!rows.length) fail_('Pilih minimal satu baris raport (bukan baris judul).');
  return rows;
}

function readRow_(i) {
  var sh = getSheet_(CONFIG.SHEETS.RAPORT);
  return sh.getRange(i, 1, 1, headers_().length).getValues()[0];
}

function menuPreview() {
  try {
    var i = selectedRows_()[0];
    var html = buildHtml_(rowToData_(readRow_(i)), getSettings_(), false);
    SpreadsheetApp.getUi().showModalDialog(
      HtmlService.createHtmlOutput(html).setWidth(860).setHeight(900), 'Pratinjau raport baris ' + i);
  } catch (e) { alert_(e.message); }
}

function menuMakePdf() {
  try {
    var rows = selectedRows_();
    var s = getSettings_();
    var done = [];
    rows.forEach(function (i) {
      var f = savePdf_(rowToData_(readRow_(i)), s, i);
      done.push('Baris ' + i + ': ' + f.getName());
    });
    alert_('PDF selesai dibuat:\n\n' + done.join('\n') + '\n\nLink tersimpan di kolom pdf_url.');
  } catch (e) { alert_(e.message); }
}

function menuApprove() { setStatus_('Disetujui'); }
function menuRevise() { setStatus_('Perlu revisi'); }
function menuSent() { setStatus_('Terkirim ke orang tua'); }

function setStatus_(status) {
  try {
    var sh = getSheet_(CONFIG.SHEETS.RAPORT);
    var col = headers_().indexOf('status') + 1;
    selectedRows_().forEach(function (i) {
      sh.getRange(i, col).setValue(status);
      sh.getRange(i, headers_().indexOf('diperbarui') + 1).setValue(nowStr_());
    });
  } catch (e) { alert_(e.message); }
}

function menuOpenFolder() {
  var url = getPdfFolder_(getSettings_()).getUrl();
  SpreadsheetApp.getUi().showModalDialog(HtmlService.createHtmlOutput(
    '<p style="font-family:Arial">Folder PDF raport:</p><p><a href="' + url + '" target="_blank">Buka folder</a></p>')
    .setWidth(320).setHeight(120), 'Folder PDF');
}

// ======================================================================
// Setup & pengaturan
// ======================================================================

function setupSpreadsheet() {
  var ss = SpreadsheetApp.getActive();
  var h = headers_();

  var sh = ss.getSheetByName(CONFIG.SHEETS.RAPORT) || ss.insertSheet(CONFIG.SHEETS.RAPORT);
  sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold')
    .setBackground('#15803D').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(5);
  var statusRule = SpreadsheetApp.newDataValidation().requireValueInList(CONFIG.STATUS, true).build();
  sh.getRange(2, h.indexOf('status') + 1, sh.getMaxRows() - 1, 1).setDataValidation(statusRule);
  var starRule = SpreadsheetApp.newDataValidation().requireNumberBetween(1, 5)
    .setHelpText('Isi 1 sampai 5 bintang.').build();
  for (var i = 1; i <= CONFIG.SLOT; i++) {
    sh.getRange(2, h.indexOf('bintang_' + i) + 1, sh.getMaxRows() - 1, 1).setDataValidation(starRule);
  }
  var colors = { 'Menunggu review': '#FEF9C3', 'Perlu revisi': '#FEE2E2', 'Disetujui': '#DCFCE7',
    'Terkirim ke orang tua': '#E0F2FE' };
  var stRange = sh.getRange(2, h.indexOf('status') + 1, sh.getMaxRows() - 1, 1);
  var rules = sh.getConditionalFormatRules().filter(function (r) {
    return !r.getRanges().some(function (x) { return x.getColumn() === stRange.getColumn(); });
  });
  Object.keys(colors).forEach(function (k) {
    rules.push(SpreadsheetApp.newConditionalFormatRule().whenTextEqualTo(k).setBackground(colors[k])
      .setRanges([stRange]).build());
  });
  sh.setConditionalFormatRules(rules);

  var st = ss.getSheetByName(CONFIG.SHEETS.SETTING) || ss.insertSheet(CONFIG.SHEETS.SETTING);
  st.getRange(1, 1, 1, 3).setValues([['key', 'value', 'keterangan']]).setFontWeight('bold')
    .setBackground('#15803D').setFontColor('#FFFFFF');
  st.setFrozenRows(1);
  var existing = getSettings_();
  DEFAULT_SETTINGS.forEach(function (d) {
    if (!(d[0] in existing)) st.appendRow([d[0], d[1], d[2]]);
  });
  if (!String(getSettings_().kode_tutor || '').trim()) setSetting_('kode_tutor', randomCode_(6));
  st.autoResizeColumns(1, 3);

  var def = ss.getSheetByName('Sheet1') || ss.getSheetByName('Lembar1');
  if (def && def.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(def);

  alert_('Spreadsheet siap.\n\nKode tutor: ' + getSettings_().kode_tutor +
    '\n(Bagikan kode ini hanya ke para tutor. Bisa diganti di sheet Pengaturan.)');
}

function getSettings_() {
  var sh = SpreadsheetApp.getActive().getSheetByName(CONFIG.SHEETS.SETTING);
  var out = {};
  DEFAULT_SETTINGS.forEach(function (d) { out[d[0]] = d[1]; });
  if (!sh || sh.getLastRow() < 2) return out;
  sh.getRange(2, 1, sh.getLastRow() - 1, 2).getValues().forEach(function (r) {
    var k = String(r[0] || '').trim();
    if (k) out[k] = String(r[1] == null ? '' : r[1]).trim();
  });
  return out;
}

function setSetting_(key, value) {
  var sh = getSheet_(CONFIG.SHEETS.SETTING);
  var last = sh.getLastRow();
  if (last >= 2) {
    var keys = sh.getRange(2, 1, last - 1, 1).getValues();
    for (var i = 0; i < keys.length; i++) {
      if (String(keys[i][0]).trim() === key) { sh.getRange(i + 2, 2).setValue(value); return; }
    }
  }
  sh.appendRow([key, value, '']);
}

function getSheet_(name) {
  var sh = SpreadsheetApp.getActive().getSheetByName(name);
  if (!sh) fail_('Sheet "' + name + '" belum ada. Admin: jalankan menu Raport Sedjati > Siapkan spreadsheet.');
  return sh;
}

// ======================================================================
// Utilitas
// ======================================================================

function yes_(v) { return /^(ya|yes|y|true|1)$/i.test(String(v || '').trim()); }

function nowStr_() { return Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyyy-MM-dd HH:mm'); }

function randomCode_(n) {
  var chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  var out = '';
  for (var i = 0; i < n; i++) out += chars.charAt(Math.floor(Math.random() * chars.length));
  return out;
}

function newId_() {
  return 'R' + Utilities.formatDate(new Date(), Session.getScriptTimeZone(), 'yyMMdd') + '-' + randomCode_(4);
}

function alert_(msg) {
  try { SpreadsheetApp.getUi().alert(msg); } catch (e) { Logger.log(msg); }
}
