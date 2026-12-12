/**
 * Raport Sedjati — definisi program, indikator, dan tampilan raport.
 *
 * File ini SENGAJA tidak memakai API Apps Script apa pun, sehingga kode yang
 * sama dipakai di tiga tempat:
 *   1. browser tutor: pratinjau langsung + pembuatan PDF,
 *   2. dialog admin di Sheets: membuat ulang PDF,
 *   3. alat pratinjau di komputer (tools/build-preview.js).
 *
 * Untuk mengubah indikator / arti bintang, cukup ubah PROGRAMS atau STAR_LABELS.
 *
 * Tata letak mengikuti gambar latar (desain A4, 794 x 1123 px):
 *   - kotak "Identitas Ananda" sudah tergambar di latar (y 296–418),
 *   - area kosong di tengah (y 432–945) dipakai untuk isi raport,
 *   - halaman 2 memakai latar yang sama; kartu putih menutup kotak identitas.
 * Jika posisi di gambar latar baru berbeda, ubah angka di LAYOUT.
 */

function raportLib_() {
  var PROGRAMS = [
    {
      key: 'bahasa',
      label: 'Kelas Bahasa',
      color: '#2563EB',
      soft: '#DBEAFE',
      indikator: [
        { nama: 'Vocabulary', desc: 'Mengenal, mengingat, dan memakai kosakata sesuai tema.' },
        { nama: 'Pronunciation', desc: 'Ketepatan pengucapan kata dan kalimat.' },
        { nama: 'Reading', desc: 'Membaca teks dengan lancar dan memahami isinya.' },
        { nama: 'Writing', desc: 'Menulis kata, kalimat, dan teks sederhana dengan tepat.' },
        { nama: 'Speaking', desc: 'Berani dan lancar berbicara dalam percakapan sederhana.' }
      ]
    },
    {
      key: 'tahfidz',
      label: 'Kelas Tahfidz',
      color: '#15803D',
      soft: '#DCFCE7',
      indikator: [
        { nama: 'Capaian Hafalan', desc: 'Jumlah surat/ayat yang dihafal dibandingkan target.' },
        { nama: 'Kelancaran Hafalan', desc: 'Menyetorkan hafalan dengan lancar tanpa banyak tersendat.' },
        { nama: 'Tajwid dan Makhraj', desc: 'Ketepatan hukum bacaan dan pengucapan huruf hijaiyah.' },
        { nama: "Muroja'ah", desc: 'Konsisten mengulang dan menjaga hafalan yang sudah dimiliki.' }
      ]
    },
    {
      key: 'tka',
      label: 'Kelas TKA',
      color: '#C2410C',
      soft: '#FFEDD5',
      indikator: [
        { nama: 'Memahami Bacaan Panjang', desc: 'Menemukan ide pokok dan informasi penting dari teks panjang.' },
        { nama: 'Kosakata Literasi', desc: 'Memahami makna kata dan istilah sesuai konteks bacaan.' },
        { nama: 'Numerasi Dasar', desc: 'Operasi hitung dasar dengan cepat dan tepat.' },
        { nama: 'Kemampuan Numerasi', desc: 'Menerapkan konsep matematika untuk memecahkan masalah.' },
        { nama: 'Memahami Soal Numerasi', desc: 'Memahami maksud soal cerita dan memilih langkah penyelesaian.' }
      ]
    }
  ];

  // Satu bintang = satu tingkat perkembangan. Indeks 0 tidak dipakai.
  var STAR_LABELS = ['', 'Perlu bimbingan', 'Mulai berkembang', 'Berkembang sesuai harapan',
    'Berkembang sangat baik', 'Istimewa'];

  var CATATAN = [
    { key: 'kekuatan', label: 'Kekuatan Ananda',
      hint: 'Hal yang sudah dikuasai dengan baik dan sikap belajar yang menonjol.' },
    { key: 'perkembangan', label: 'Perkembangan Ananda',
      hint: 'Kemajuan yang terlihat dibandingkan awal semester.' },
    { key: 'fokus', label: 'Fokus Semester Depan',
      hint: 'Target belajar berikutnya dan saran latihan di rumah.' },
    { key: 'catatan', label: 'Catatan Tutor',
      hint: 'Pesan pribadi tutor untuk ananda dan orang tua.' }
  ];

  var LAYOUT = {
    W: 794, H: 1123,
    identitas: { left: 58, top: 330, width: 684, height: 82 },   // di dalam kotak identitas pada latar
    kartu1: { left: 35, top: 432, width: 729, height: 513 },     // halaman 1
    kartu2: { left: 35, top: 266, width: 729, height: 679 }      // halaman 2 (menutup kotak identitas)
  };

  var GREEN = '#2E7D32', GREEN_DARK = '#1B5E20', GREEN_LINE = '#9CCC65', GREEN_SOFT = '#EEF7E4';
  var YELLOW = '#FBD54A';

  var BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus',
    'September', 'Oktober', 'November', 'Desember'];

  function findProgram(keyOrLabel) {
    var k = String(keyOrLabel || '').trim().toLowerCase();
    for (var i = 0; i < PROGRAMS.length; i++) {
      if (PROGRAMS[i].key === k || PROGRAMS[i].label.toLowerCase() === k) return PROGRAMS[i];
    }
    return null;
  }

  function esc(s) {
    return String(s == null ? '' : s)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function para(s) {
    var t = String(s == null ? '' : s).trim();
    return t ? esc(t).replace(/\r?\n/g, '<br>') : '<span class="empty">&ndash;</span>';
  }

  function formatTanggal(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m) return esc(iso || '');
    return Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1];
  }

  function stars(n, size) {
    var out = '';
    for (var i = 1; i <= 5; i++) {
      out += '<span style="color:' + (i <= n ? '#F5A623' : '#E3E6DD') + ';font-size:' + size + 'px;">&#9733;</span>';
    }
    return out;
  }

  function box(o) {
    return 'left:' + o.left + 'px;top:' + o.top + 'px;width:' + o.width + 'px;height:' + o.height + 'px;';
  }

  /**
   * data: { program, nama, level, tutor, periode, tanggal (yyyy-mm-dd),
   *         nilai: [{ nama?, bintang, ket }], kekuatan, perkembangan, fokus, catatan, raportId? }
   * settings: { background_src, kota, nama_penanggung_jawab, jabatan_penanggung_jawab, nama_lembaga }
   * Return: dokumen HTML dengan dua elemen .page (masing-masing satu halaman A4).
   */
  function render(data, settings) {
    data = data || {};
    settings = settings || {};
    var prog = findProgram(data.program) || PROGRAMS[0];
    var nilai = data.nilai || [];
    var bg = settings.background_src
      ? 'background-image:url(\'' + String(settings.background_src).replace(/'/g, '%27') + '\');'
      : '';

    // ---------- Halaman 1
    var rows = '';
    var n = prog.indikator.length;
    var rowH = Math.floor(366 / n);
    for (var i = 0; i < n; i++) {
      var ind = prog.indikator[i];
      var v = nilai[i] || {};
      var b = Math.max(0, Math.min(5, Number(v.bintang) || 0));
      rows += '<tr style="height:' + rowH + 'px;background:' + (i % 2 ? '#F7FBF2' : '#FFFFFF') + ';">' +
        '<td class="c no">' + (i + 1) + '</td>' +
        '<td class="c ind"><div class="ind-n">' + esc(v.nama || ind.nama) + '</div>' +
          '<div class="ind-d">' + esc(ind.desc) + '</div></td>' +
        '<td class="c nilai"><div class="st">' + stars(b, 19) + '</div>' +
          '<div class="lv' + (b ? '' : ' none') + '">' + (b ? esc(STAR_LABELS[b]) : 'Belum dinilai') + '</div></td>' +
        '<td class="c ket">' + para(v.ket) + '</td></tr>';
    }

    var legend = '';
    for (var s = 1; s <= 5; s++) {
      legend += '<span class="lg">' + stars(s, 9) + '&nbsp;' + esc(STAR_LABELS[s]) + '</span>';
    }

    var page1 =
      '<div class="page" style="' + bg + '">' + (bg ? '' : fallbackHeader(true)) +
      '<div class="abs identitas" style="' + box(LAYOUT.identitas) + '">' +
        '<table class="id"><tr>' +
          '<td class="k">Nama Ananda</td><td class="v big">' + esc(data.nama || '') + '</td>' +
          '<td class="k">Tutor</td><td class="v">' + esc(data.tutor || '') + '</td></tr>' +
        '<tr><td class="k">Program</td><td class="v">' + esc(prog.label) +
          (data.level ? ' &middot; ' + esc(data.level) : '') + '</td>' +
          '<td class="k">Periode</td><td class="v">' + esc(data.periode || '') + '</td></tr></table>' +
      '</div>' +
      '<div class="abs card" style="' + box(LAYOUT.kartu1) + '">' +
        '<table class="head"><tr><td>' + pill('Penilaian Perkembangan') + '</td>' +
          '<td style="text-align:right;"><span class="badge">' + esc(prog.label) + '</span></td></tr></table>' +
        '<table class="nilai-t"><thead><tr>' +
          '<th style="width:34px;text-align:center;">No</th><th style="width:206px;">Indikator</th>' +
          '<th style="width:150px;text-align:center;">Penilaian</th><th>Keterangan Tutor</th>' +
        '</tr></thead><tbody>' + rows + '</tbody></table>' +
        '<div class="legend">' + legend + '</div>' +
      '</div></div>';

    // ---------- Halaman 2
    var boxes = '';
    for (var r = 0; r < 2; r++) {
      boxes += '<tr>';
      for (var c = 0; c < 2; c++) {
        var cat = CATATAN[r * 2 + c];
        boxes += '<td style="width:50%;padding:' + (c ? '0 0 12px 6px' : '0 6px 12px 0') + ';vertical-align:top;">' +
          '<div class="note"><div class="note-h">' + esc(cat.label) + '</div>' +
          '<div class="note-b">' + para(data[cat.key]) + '</div></div></td>';
      }
      boxes += '</tr>';
    }
    var tempatTanggal = (settings.kota ? esc(settings.kota) + ', ' : '') + formatTanggal(data.tanggal);
    var pj = settings.nama_penanggung_jawab || '';

    var page2 =
      '<div class="page" style="' + bg + '">' + (bg ? '' : fallbackHeader(false)) +
      '<div class="abs card card2" style="' + box(LAYOUT.kartu2) + '">' +
        '<table class="head"><tr><td>' + pill('Catatan Perkembangan') + '</td>' +
          '<td style="text-align:right;" class="who"><b>' + esc(data.nama || '') + '</b><br>' +
          esc(prog.label) + (data.periode ? ' &middot; ' + esc(data.periode) : '') + '</td></tr></table>' +
        '<table class="notes">' + boxes + '</table>' +
        '<table class="ttd"><tr>' +
          '<td><div>&nbsp;</div><div>Tutor,</div><div class="sp"></div>' +
            '<div class="nm">' + esc(data.tutor || '') + '</div></td>' +
          '<td><div>' + tempatTanggal + '</div><div>' + esc(settings.jabatan_penanggung_jawab || 'Mengetahui,') + '</div>' +
            '<div class="sp"></div><div class="nm">' + (pj ? esc(pj) : '&nbsp;') + '</div></td>' +
        '</tr></table>' +
        '<div class="foot">Penilaian bintang menggambarkan tahap perkembangan ananda, bukan peringkat di kelas.' +
          (data.raportId ? ' &middot; No. ' + esc(data.raportId) : '') + '</div>' +
      '</div></div>';

    return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">' +
      '<title>Raport ' + esc(prog.label) + ' - ' + esc(data.nama || '') + '</title>' +
      '<style>' + css() + '</style></head><body>' + page1 + page2 + '</body></html>';
  }

  function pill(t) {
    return '<span class="pill"><span class="pill-i">&#9733;</span>' + esc(t) + '</span>';
  }

  function fallbackHeader(withIdentity) {
    return '<div class="abs fb-head"><div class="fb-t">Raport Pembelajaran Program Kelas</div>' +
      '<div class="fb-s">Taman Belajar Sedjati</div></div>' +
      (withIdentity ? '<div class="abs fb-id" style="' + box({ left: 35, top: 296, width: 729, height: 122 }) + '"></div>' : '');
  }

  function css() {
    var L = LAYOUT;
    return '' +
      '@page { size: A4; margin: 0; }' +
      '* { box-sizing: border-box; }' +
      'html, body { margin: 0; padding: 0; }' +
      'body { font-family: "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif; color: #1F2937; -webkit-print-color-adjust: exact; print-color-adjust: exact; }' +
      '.page { position: relative; width: ' + L.W + 'px; height: ' + L.H + 'px; overflow: hidden; background-color: #FDFEEB;' +
        ' background-size: 100% 100%; background-repeat: no-repeat; page-break-after: always; break-after: page; }' +
      '.page:last-child { page-break-after: auto; break-after: auto; }' +
      '@media screen { body { background: transparent; } .page { margin: 0 auto 18px; box-shadow: 0 4px 24px rgba(0,0,0,.14); } }' +
      '.abs { position: absolute; }' +
      'table { border-collapse: collapse; }' +
      '.empty { color: #9CA3AF; }' +

      '.identitas table.id { width: 100%; height: 100%; font-size: 12.5px; table-layout: fixed; }' +
      '.id td { padding: 3px 0; vertical-align: middle; }' +
      '.id .k { color: #5B6B4E; width: 92px; font-weight: 600; }' +
      '.id .k + .v { width: 300px; }' +
      '.id .v { color: #1F2937; font-weight: 700; padding-right: 14px; }' +
      '.id .v.big { font-size: 15.5px; color: ' + GREEN_DARK + '; font-weight: 800; }' +

      '.card { background: rgba(255,255,255,.93); border: 2px solid ' + GREEN_LINE + '; border-radius: 20px; padding: 16px 18px; }' +
      'table.head { width: 100%; margin-bottom: 12px; }' +
      '.pill { display: inline-block; background: ' + GREEN + '; color: #fff; font-weight: 800; font-size: 15px;' +
        ' padding: 6px 18px 6px 6px; border-radius: 999px; }' +
      '.pill-i { display: inline-block; width: 24px; height: 24px; line-height: 24px; text-align: center; border-radius: 50%;' +
        ' background: #fff; color: ' + GREEN + '; font-size: 14px; margin-right: 8px; }' +
      '.badge { display: inline-block; background: ' + YELLOW + '; color: ' + GREEN_DARK + '; font-weight: 800; font-size: 13px;' +
        ' padding: 6px 16px; border-radius: 999px; }' +
      '.who { font-size: 11.5px; color: #4B5563; line-height: 1.4; }' +
      '.who b { color: ' + GREEN_DARK + '; font-size: 13px; }' +

      'table.nilai-t { width: 100%; border-radius: 12px; overflow: hidden; }' +
      '.nilai-t th { background: ' + GREEN_SOFT + '; color: ' + GREEN_DARK + '; font-size: 11.5px; font-weight: 800; text-align: left;' +
        ' padding: 8px 10px; }' +
      '.nilai-t .c { padding: 6px 10px; vertical-align: middle; border-top: 1px solid #E7F0DC; font-size: 11.5px; }' +
      '.nilai-t .no { text-align: center; color: #6B7280; font-weight: 700; }' +
      '.ind-n { font-weight: 800; color: #111827; font-size: 12.5px; }' +
      '.ind-d { font-size: 9.5px; color: #6B7280; margin-top: 2px; line-height: 1.3; }' +
      '.nilai .st { text-align: center; line-height: 1; letter-spacing: 1px; }' +
      '.nilai .lv { text-align: center; font-size: 10px; font-weight: 800; color: ' + GREEN + '; margin-top: 4px; }' +
      '.nilai .lv.none { color: #9CA3AF; }' +
      '.nilai-t .ket { color: #374151; line-height: 1.4; }' +
      '.legend { margin-top: 9px; font-size: 9px; white-space: nowrap; color: #4B5563; text-align: center; }' +
      '.lg { display: inline-block; margin: 0 3px; white-space: nowrap; }' +
      '.card2 { background: rgba(255,255,255,.985); }' +

      'table.notes { width: 100%; table-layout: fixed; }' +
      '.note { border: 1.5px solid #D6E9C1; border-radius: 14px; overflow: hidden; background: #fff; height: 216px; }' +
      '.note-h { background: ' + GREEN_SOFT + '; color: ' + GREEN_DARK + '; font-weight: 800; font-size: 13px; padding: 8px 12px; }' +
      '.note-b { padding: 9px 12px; font-size: 12px; line-height: 1.55; color: #1F2937; height: 178px; overflow: hidden; }' +

      'table.ttd { width: 100%; margin-top: 8px; font-size: 12px; text-align: center; }' +
      '.ttd td { width: 50%; vertical-align: top; }' +
      '.ttd .sp { height: 46px; }' +
      '.ttd .nm { font-weight: 800; display: inline-block; min-width: 170px; border-bottom: 1.5px solid #374151; padding-bottom: 2px; }' +
      '.foot { position: absolute; left: 18px; right: 18px; bottom: 10px; font-size: 9px; color: #9CA3AF; text-align: center; }' +

      '.fb-head { left: 0; right: 0; top: 0; height: 250px; background: ' + GREEN + '; color: #fff; text-align: center; padding-top: 80px; }' +
      '.fb-t { font-size: 30px; font-weight: 800; }' +
      '.fb-s { display: inline-block; margin-top: 12px; background: ' + YELLOW + '; color: ' + GREEN_DARK + '; font-weight: 800; font-size: 18px; padding: 6px 22px; border-radius: 999px; }' +
      '.fb-id { border: 2px solid ' + GREEN_LINE + '; border-radius: 20px; background: rgba(255,255,255,.6); }';
  }

  return {
    PROGRAMS: PROGRAMS,
    STAR_LABELS: STAR_LABELS,
    CATATAN: CATATAN,
    LAYOUT: LAYOUT,
    findProgram: findProgram,
    formatTanggal: formatTanggal,
    render: render
  };
}

var RAPORT = raportLib_();
