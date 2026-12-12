/**
 * Raport Sedjati — Laporan Perkembangan Belajar, Taman Belajar Sedjati
 * Backend Google Apps Script (V8). Pasang sebagai script yang terikat (bound)
 * ke Google Sheets: buka Sheets > Ekstensi > Apps Script.
 *
 * Alur: tutor mengisi formulir -> browser membuat PDF (desain dengan gambar latar)
 * -> submitReport() menyimpan data ke sheet "Raport" dan PDF ke Google Drive admin.
 *
 * Dipanggil dari browser tutor (google.script.run):
 *   getBootstrap()          -> pengaturan untuk formulir + gambar latar
 *   submitReport(payload)   -> simpan data + PDF
 * Dipanggil dari dialog admin di Sheets (hanya untuk editor spreadsheet):
 *   getRowsForPdf(rows), savePdfForRow(row, base64)
 *
 * Fungsi yang namanya diakhiri garis bawah (_) tidak bisa dipanggil dari browser.
 */

var CONFIG = {
  SHEETS: { RAPORT: 'Raport', SETTING: 'Pengaturan' },
  STATUS: ['Menunggu review', 'Perlu revisi', 'Disetujui', 'Terkirim ke orang tua'],
  STATUS_AWAL: 'Menunggu review',
  SLOT: 5,             // jumlah kolom indikator di sheet (program terbanyak punya 5)
  MAX_FIELD: 80,       // nama, level, tutor, periode
  MAX_KET: 120,        // keterangan per indikator
  MAX_CATATAN: 350,    // tiap catatan perkembangan (agar muat di kotak raport)
  MAX_PDF_BYTES: 15 * 1024 * 1024,
  MAX_FAILED: 8,       // salah kode tutor (jika dipakai) sebelum dikunci sementara
  LOCK_SECONDS: 900
};

function headers_() {
  var h = ['raport_id', 'dibuat', 'status', 'program', 'nama_anak', 'level', 'tutor', 'periode', 'tanggal_raport'];
  for (var i = 1; i <= CONFIG.SLOT; i++) h.push('indikator_' + i, 'bintang_' + i, 'ket_' + i);
  return h.concat(['kekuatan', 'perkembangan', 'fokus_semester_depan', 'catatan_tutor', 'pdf_url', 'diperbarui']);
}

var DEFAULT_SETTINGS = [
  ['background_raport', '', 'Link atau ID file gambar latar raport di Google Drive (desain A4).'],
  ['kota', '', 'Kota untuk tanda tangan, mis. "Yogyakarta".'],
  ['nama_penanggung_jawab', '', 'Nama yang menandatangani raport di kanan bawah halaman 2.'],
  ['jabatan_penanggung_jawab', 'Kepala Taman Belajar Sedjati', 'Jabatan penanda tangan.'],
  ['periode_aktif', 'Semester 1 · 2026/2027', 'Periode yang otomatis terisi di formulir tutor.'],
  ['daftar_tutor', '', 'Nama tutor dipisah koma, untuk pilihan cepat di formulir.'],
  ['nama_lembaga', 'Taman Belajar Sedjati', 'Nama lembaga di judul formulir.'],
  ['kode_tutor', '', 'Opsional. Jika diisi, tutor wajib memasukkan kode ini saat menyimpan raport.'],
  ['bagikan_pdf_dengan_link', 'tidak', '"ya" = file PDF bisa dibuka siapa saja yang punya link (untuk dikirim ke orang tua).'],
  ['folder_pdf_id', '', 'Folder Google Drive penyimpan PDF. Dibuat otomatis bila kosong.']
];

var PUBLIC_KEYS = ['nama_lembaga', 'kota', 'nama_penanggung_jawab', 'jabatan_penanggung_jawab', 'periode_aktif'];

// ======================================================================
// Web app (tutor)
// ======================================================================

function doGet() {
  return HtmlService.createTemplateFromFile('Index').evaluate()
    .setTitle('Raport Sedjati · Formulir Tutor')
    .addMetaTag('viewport', 'width=device-width, initial-scale=1');
}

/** Dipakai di template HTML: <?!= include_('PdfMaker') ?> */
function include_(name) {
  return HtmlService.createHtmlOutputFromFile(name).getContent();
}

/** Sumber kode Render.gs untuk browser (satu sumber untuk pratinjau dan PDF). */
function rendererSource_() {
  return 'var RAPORT = (' + raportLib_.toString() + ')();';
}

function publicSettings_(s) {
  var out = {};
  PUBLIC_KEYS.forEach(function (k) { out[k] = s[k] || ''; });
  out.background_src = backgroundDataUri_(s.background_raport);
  return out;
}

function getBootstrap() {
  var s = getSettings_();
  var out = publicSettings_(s);
  out.tutors = String(s.daftar_tutor || '').split(',').map(function (t) { return t.trim(); }).filter(String);
  out.needCode = !!String(s.kode_tutor || '').trim();
  out.limits = { field: CONFIG.MAX_FIELD, ket: CONFIG.MAX_KET, catatan: CONFIG.MAX_CATATAN };
  return out;
}

/**
 * payload: { raportId, program, nama, level, tutor, periode, tanggal, nilai: [{bintang, ket}],
 *            kekuatan, perkembangan, fokus, catatan, pdfBase64, kodeTutor? }
 */
function submitReport(payload) {
  var s = getSettings_();
  checkTutorCode_(payload && payload.kodeTutor, s);
  var data = validate_(payload);
  var blob = pdfBlob_(payload.pdfBase64);

  var lock = LockService.getScriptLock();
  lock.waitLock(20000);
  var row;
  try {
    var sh = getSheet_(CONFIG.SHEETS.RAPORT);
    data.raportId = (/^R\d{6}-[A-Z0-9]{4}$/.test(String(payload.raportId || '')) && !idExists_(sh, payload.raportId))
      ? payload.raportId : newId_();
    row = sh.getLastRow() + 1;
    if (row > sh.getMaxRows()) sh.insertRowsAfter(sh.getMaxRows(), 50);
    // Kolom teks diformat "teks biasa" agar isian seperti "1/2" tidak berubah jadi tanggal.
    var h = headers_();
    var formats = h.map(function (k) { return /^bintang_\d$/.test(k) ? '0' : '@'; });
    sh.getRange(row, 1, 1, h.length).setNumberFormats([formats]);
    sh.getRange(row, 1, 1, h.length).setValues([dataToRow_(data, CONFIG.STATUS_AWAL)]);
  } finally {
    lock.releaseLock();
  }
  savePdf_(blob, data, s, row);
  return { ok: true, raportId: data.raportId };
}

function idExists_(sh, id) {
  if (sh.getLastRow() < 2) return false;
  return sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().some(function (r) { return r[0] === id; });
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
    nilai: [],
    kekuatan: text_(p.kekuatan, CONFIG.MAX_CATATAN, 'Kekuatan Ananda', true),
    perkembangan: text_(p.perkembangan, CONFIG.MAX_CATATAN, 'Perkembangan Ananda', true),
    fokus: text_(p.fokus, CONFIG.MAX_CATATAN, 'Fokus Semester Depan', true),
    catatan: text_(p.catatan, CONFIG.MAX_CATATAN, 'Catatan Tutor', true)
  };
  if (!/^\d{4}-\d{2}-\d{2}$/.test(d.tanggal)) fail_('Tanggal raport tidak valid.');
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

function pdfBlob_(b64) {
  if (!b64 || typeof b64 !== 'string') fail_('PDF raport belum terbentuk. Coba simpan lagi.');
  if (b64.length > CONFIG.MAX_PDF_BYTES * 1.37) fail_('Ukuran PDF terlalu besar.');
  var bytes = Utilities.base64Decode(b64);
  var head = String.fromCharCode.apply(null, bytes.slice(0, 5).map(function (x) { return x & 0xff; }));
  if (head !== '%PDF-') fail_('File PDF tidak valid. Coba simpan lagi.');
  return Utilities.newBlob(bytes, MimeType.PDF);
}

function fail_(msg) { throw new Error(msg); }

function checkTutorCode_(code, s) {
  var expected = String(s.kode_tutor || '').trim();
  if (!expected) return;  // kode tutor tidak dipakai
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
  var r = [d.raportId, now, status, prog.label, d.nama, d.level, d.tutor, d.periode, d.tanggal];
  for (var i = 0; i < CONFIG.SLOT; i++) {
    var v = d.nilai[i];
    r.push(v ? v.nama : '', v ? v.bintang : '', v ? v.ket : '');
  }
  return r.concat([d.kekuatan, d.perkembangan, d.fokus, d.catatan, '', now]);
}

function rowToData_(row) {
  var o = {};
  headers_().forEach(function (k, i) { o[k] = row[i]; });
  var prog = RAPORT.findProgram(o.program);
  if (!prog) fail_('Program "' + o.program + '" tidak dikenal.');
  var nilai = [];
  for (var i = 1; i <= prog.indikator.length; i++) {
    nilai.push({ nama: String(o['indikator_' + i] || prog.indikator[i - 1].nama),
      bintang: Number(o['bintang_' + i]) || 0, ket: unq_(o['ket_' + i]) });
  }
  return {
    raportId: String(o.raport_id || ''), program: prog.key, nama: unq_(o.nama_anak), level: unq_(o.level),
    tutor: unq_(o.tutor), periode: unq_(o.periode), tanggal: dateIso_(o.tanggal_raport), nilai: nilai,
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
// PDF di Drive
// ======================================================================

function savePdf_(blob, data, s, rowIndex) {
  var prog = RAPORT.findProgram(data.program);
  var name = ['Raport', prog.label.replace('Kelas ', ''), unq_(data.nama), unq_(data.periode)].join(' - ')
    .replace(/[\\\/:*?"<>|]/g, '-') + '.pdf';
  blob.setName(name);

  var sh = getSheet_(CONFIG.SHEETS.RAPORT);
  var col = headers_().indexOf('pdf_url') + 1;
  var old = String(sh.getRange(rowIndex, col).getValue() || '');
  var oldId = /\/d\/([\w-]+)/.exec(old);
  if (oldId) { try { DriveApp.getFileById(oldId[1]).setTrashed(true); } catch (e) { /* sudah dihapus */ } }

  var file = getPdfFolder_(s).createFile(blob);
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

function backgroundDataUri_(v) {
  var id = driveId_(v);
  if (!id) return '';
  try {
    var blob = DriveApp.getFileById(id).getBlob();
    return 'data:' + blob.getContentType() + ';base64,' + Utilities.base64Encode(blob.getBytes());
  } catch (e) {
    return '';  // formulir tetap jalan dengan latar polos
  }
}

// ======================================================================
// Admin (menu di Sheets)
// ======================================================================

function onOpen() {
  SpreadsheetApp.getUi().createMenu('Raport Sedjati')
    .addItem('Pratinjau & buat ulang PDF (baris terpilih)', 'menuPdf')
    .addSeparator()
    .addItem('Tandai: Disetujui', 'menuApprove')
    .addItem('Tandai: Perlu revisi', 'menuRevise')
    .addItem('Tandai: Terkirim ke orang tua', 'menuSent')
    .addSeparator()
    .addItem('Buka folder PDF', 'menuOpenFolder')
    .addItem('Siapkan / perbaiki spreadsheet', 'setupSpreadsheet')
    .addToUi();
}

/**
 * Fungsi admin bisa dipanggil lewat google.script.run, jadi dibatasi: hanya
 * orang yang membuka dialog dari spreadsheet (editor). Pengunjung web app
 * anonim tidak punya email aktif, sehingga ditolak.
 */
function requireAdmin_() {
  var active = Session.getActiveUser().getEmail();
  var effective = Session.getEffectiveUser().getEmail();
  if (!active || active !== effective) fail_('Hanya admin yang boleh melakukan ini.');
}

function selectedRows_() {
  var sh = SpreadsheetApp.getActiveSheet();
  if (sh.getName() !== CONFIG.SHEETS.RAPORT) fail_('Buka sheet "' + CONFIG.SHEETS.RAPORT + '" lalu pilih baris raport.');
  var rows = [];
  sh.getActiveRangeList().getRanges().forEach(function (r) {
    for (var i = r.getRow(); i < r.getRow() + r.getNumRows(); i++) {
      if (i > 1 && i <= sh.getLastRow() && rows.indexOf(i) < 0) rows.push(i);
    }
  });
  if (!rows.length) fail_('Pilih minimal satu baris raport (bukan baris judul).');
  return rows;
}

function menuPdf() {
  try {
    var rows = selectedRows_();
    var t = HtmlService.createTemplateFromFile('AdminPdf');
    t.rows = JSON.stringify(rows);
    SpreadsheetApp.getUi().showModalDialog(t.evaluate().setWidth(900).setHeight(720),
      rows.length === 1 ? 'Raport baris ' + rows[0] : 'Buat ulang PDF untuk ' + rows.length + ' raport');
  } catch (e) { alert_(e.message); }
}

function getRowsForPdf(rows) {
  requireAdmin_();
  var sh = getSheet_(CONFIG.SHEETS.RAPORT);
  var s = getSettings_();
  var items = (rows || []).map(function (i) {
    i = Number(i);
    if (!(i >= 2 && i <= sh.getLastRow())) fail_('Baris ' + i + ' tidak valid.');
    var row = sh.getRange(i, 1, 1, headers_().length).getValues()[0];
    try { return { row: i, data: rowToData_(row) }; } catch (e) { return { row: i, error: e.message }; }
  });
  return { settings: publicSettings_(s), items: items };
}

function savePdfForRow(rowIndex, b64) {
  requireAdmin_();
  var sh = getSheet_(CONFIG.SHEETS.RAPORT);
  var i = Number(rowIndex);
  if (!(i >= 2 && i <= sh.getLastRow())) fail_('Baris tidak valid.');
  var data = rowToData_(sh.getRange(i, 1, 1, headers_().length).getValues()[0]);
  var file = savePdf_(pdfBlob_(b64), data, getSettings_(), i);
  return { url: file.getUrl(), name: file.getName() };
}

function menuApprove() { setStatus_('Disetujui'); }
function menuRevise() { setStatus_('Perlu revisi'); }
function menuSent() { setStatus_('Terkirim ke orang tua'); }

function setStatus_(status) {
  try {
    var sh = getSheet_(CONFIG.SHEETS.RAPORT);
    selectedRows_().forEach(function (i) {
      sh.getRange(i, headers_().indexOf('status') + 1).setValue(status);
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

  var sh = ss.getSheetByName(CONFIG.SHEETS.RAPORT) || ss.insertSheet(CONFIG.SHEETS.RAPORT, 0);
  sh.getRange(1, 1, 1, h.length).setValues([h]).setFontWeight('bold')
    .setBackground('#2E7D32').setFontColor('#FFFFFF');
  sh.setFrozenRows(1);
  sh.setFrozenColumns(5);
  var statusRule = SpreadsheetApp.newDataValidation().requireValueInList(CONFIG.STATUS, true).build();
  var stRange = sh.getRange(2, h.indexOf('status') + 1, sh.getMaxRows() - 1, 1);
  stRange.setDataValidation(statusRule);
  var starRule = SpreadsheetApp.newDataValidation().requireNumberBetween(1, 5)
    .setHelpText('Isi 1 sampai 5 bintang.').build();
  for (var i = 1; i <= CONFIG.SLOT; i++) {
    sh.getRange(2, h.indexOf('bintang_' + i) + 1, sh.getMaxRows() - 1, 1).setDataValidation(starRule);
  }
  var colors = { 'Menunggu review': '#FEF9C3', 'Perlu revisi': '#FEE2E2', 'Disetujui': '#DCFCE7',
    'Terkirim ke orang tua': '#E0F2FE' };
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
    .setBackground('#2E7D32').setFontColor('#FFFFFF');
  st.setFrozenRows(1);
  var existing = existingSettingKeys_(st);
  DEFAULT_SETTINGS.forEach(function (d) {
    if (existing.indexOf(d[0]) < 0) st.appendRow([d[0], d[1], d[2]]);
  });
  st.autoResizeColumns(1, 3);

  ['Sheet1', 'Lembar1', 'Lembar 1'].forEach(function (n) {
    var def = ss.getSheetByName(n);
    if (def && def.getLastRow() === 0 && ss.getSheets().length > 2) ss.deleteSheet(def);
  });

  var s = getSettings_();
  alert_('Spreadsheet siap.\n\n' + (driveId_(s.background_raport)
    ? 'Gambar latar raport sudah diatur.'
    : 'Langkah berikutnya: isi "background_raport" di sheet Pengaturan dengan link gambar latar di Google Drive.'));
}

function existingSettingKeys_(st) {
  if (st.getLastRow() < 2) return [];
  return st.getRange(2, 1, st.getLastRow() - 1, 1).getValues().map(function (r) { return String(r[0]).trim(); });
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
  var keys = existingSettingKeys_(sh);
  var i = keys.indexOf(key);
  if (i >= 0) sh.getRange(i + 2, 2).setValue(value);
  else sh.appendRow([key, value, '']);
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
