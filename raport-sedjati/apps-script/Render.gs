/**
 * Raport Sedjati — definisi program, indikator, dan tampilan raport.
 *
 * File ini SENGAJA tidak memakai API Apps Script apa pun, sehingga kode yang
 * sama dipakai di tiga tempat:
 *   1. server (Code.gs) untuk membuat PDF,
 *   2. browser tutor untuk pratinjau langsung (dikirim lewat Index.html),
 *   3. alat pratinjau di komputer (tools/build-preview.js).
 *
 * Untuk mengubah indikator / keterangan bintang, cukup ubah PROGRAMS atau
 * STAR_LABELS di bawah ini.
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
    return t ? esc(t).replace(/\r?\n/g, '<br>') : '<span style="color:#9CA3AF">&ndash;</span>';
  }

  function formatTanggal(iso) {
    var m = /^(\d{4})-(\d{2})-(\d{2})/.exec(String(iso || ''));
    if (!m) return esc(iso || '');
    return Number(m[3]) + ' ' + BULAN[Number(m[2]) - 1] + ' ' + m[1];
  }

  function stars(n, size) {
    var out = '';
    for (var i = 1; i <= 5; i++) {
      out += '<span style="color:' + (i <= n ? '#F59E0B' : '#E5E7EB') + ';font-size:' + size +
        'px;line-height:1;">&#9733;</span>';
    }
    return out;
  }

  /**
   * data: { program, nama, level, tutor, periode, tanggal (yyyy-mm-dd), hadir, totalPertemuan,
   *         nilai: [{ nama?, bintang, ket }], kekuatan, perkembangan, fokus, catatan, raportId? }
   * settings: { nama_lembaga, alamat, kota, logo_src, nama_penanggung_jawab, jabatan_penanggung_jawab }
   * Return: dokumen HTML lengkap. Tata letak memakai tabel (bukan flex/grid)
   * karena konverter PDF Apps Script hanya mendukung CSS dasar.
   */
  function render(data, settings) {
    data = data || {};
    settings = settings || {};
    var prog = findProgram(data.program) || PROGRAMS[0];
    var c = prog.color, soft = prog.soft;
    var lembaga = settings.nama_lembaga || 'Taman Belajar Sedjati';
    var nilai = data.nilai || [];

    var logo = settings.logo_src
      ? '<img src="' + esc(settings.logo_src) + '" style="width:64px;height:64px;" alt="">'
      : '<table cellspacing="0" cellpadding="0" style="width:64px;height:64px;"><tr>' +
        '<td style="width:64px;height:64px;background:#15803D;color:#fff;text-align:center;' +
        'vertical-align:middle;font-weight:bold;font-size:20px;border-radius:14px;">TBS</td></tr></table>';

    var kehadiran = '';
    if (data.hadir !== '' && data.hadir != null && data.totalPertemuan) {
      kehadiran = esc(data.hadir) + ' dari ' + esc(data.totalPertemuan) + ' pertemuan';
    } else if (data.hadir !== '' && data.hadir != null) {
      kehadiran = esc(data.hadir) + ' pertemuan';
    }

    var rows = '';
    for (var i = 0; i < prog.indikator.length; i++) {
      var ind = prog.indikator[i];
      var v = nilai[i] || {};
      var b = Math.max(0, Math.min(5, Number(v.bintang) || 0));
      var bg = i % 2 ? '#FAFAF9' : '#FFFFFF';
      rows +=
        '<tr>' +
        '<td style="' + cell(bg) + 'width:26px;text-align:center;color:#6B7280;">' + (i + 1) + '</td>' +
        '<td style="' + cell(bg) + 'width:210px;">' +
          '<div style="font-weight:bold;color:#111827;">' + esc(v.nama || ind.nama) + '</div>' +
          '<div style="font-size:9px;color:#6B7280;margin-top:2px;">' + esc(ind.desc) + '</div></td>' +
        '<td style="' + cell(bg) + 'width:118px;text-align:center;">' +
          '<div>' + stars(b, 17) + '</div>' +
          '<div style="font-size:9px;color:' + (b ? c : '#9CA3AF') + ';font-weight:bold;margin-top:3px;">' +
          (b ? esc(STAR_LABELS[b]) : 'Belum dinilai') + '</div></td>' +
        '<td style="' + cell(bg) + 'color:#374151;">' + para(v.ket) + '</td>' +
        '</tr>';
    }

    var legend = '';
    for (var s = 1; s <= 5; s++) {
      legend += '<td style="padding:0 8px 0 0;font-size:8.5px;color:#6B7280;white-space:nowrap;">' +
        stars(s, 8) + '&nbsp;' + esc(STAR_LABELS[s]) + '</td>';
    }

    function box(key) {
      var cat = null;
      for (var j = 0; j < CATATAN.length; j++) if (CATATAN[j].key === key) cat = CATATAN[j];
      var pad = (key === 'kekuatan' || key === 'fokus') ? '0 6px 12px 0' : '0 0 12px 6px';
      return '<td style="width:50%;vertical-align:top;padding:' + pad + ';">' +
        '<table cellspacing="0" cellpadding="0" style="width:100%;border:1px solid #E5E7EB;border-radius:10px;">' +
        '<tr><td style="background:' + soft + ';color:' + c + ';font-weight:bold;font-size:11.5px;' +
        'padding:8px 11px;border-radius:10px 10px 0 0;">' + esc(cat.label) + '</td></tr>' +
        '<tr><td style="padding:9px 11px 11px 11px;font-size:11px;line-height:1.55;color:#1F2937;height:96px;' +
        'vertical-align:top;">' + para(data[key]) + '</td></tr></table></td>';
    }

    var tempatTanggal = (settings.kota ? esc(settings.kota) + ', ' : '') + formatTanggal(data.tanggal);
    var pj = settings.nama_penanggung_jawab || '';

    return '<!DOCTYPE html><html lang="id"><head><meta charset="utf-8">' +
      '<title>Raport ' + esc(prog.label) + ' - ' + esc(data.nama || '') + '</title>' +
      '<style>' +
      '@page { size: A4; margin: 0; }' +
      'body { font-family: Arial, Helvetica, sans-serif; font-size: 10.5px; color: #1F2937; margin: 0; padding: 36px 46px 30px; }' +
      'table { border-collapse: separate; }' +
      '</style></head><body>' +

      // ---- Kop
      '<table cellspacing="0" cellpadding="0" style="width:100%;border-bottom:3px solid ' + c + ';">' +
      '<tr><td style="width:76px;padding:0 0 10px 0;vertical-align:middle;">' + logo + '</td>' +
      '<td style="vertical-align:middle;padding:0 0 10px 0;">' +
        '<div style="font-size:17px;font-weight:bold;color:#14532D;letter-spacing:.5px;">' +
        esc(lembaga.toUpperCase()) + '</div>' +
        (settings.alamat ? '<div style="font-size:9px;color:#6B7280;margin-top:2px;">' + esc(settings.alamat) + '</div>' : '') +
        '<div style="font-size:12px;font-weight:bold;color:#1F2937;margin-top:5px;">Laporan Perkembangan Belajar</div></td>' +
      '<td style="text-align:right;vertical-align:middle;padding:0 0 10px 0;">' +
        '<span style="display:inline-block;background:' + c + ';color:#fff;font-weight:bold;font-size:11px;' +
        'padding:6px 12px;border-radius:20px;">' + esc(prog.label) + '</span>' +
        '<div style="font-size:9.5px;color:#6B7280;margin-top:6px;">' + esc(data.periode || '') + '</div></td></tr></table>' +

      // ---- Identitas
      '<table cellspacing="0" cellpadding="0" style="width:100%;margin-top:12px;background:#F9FAFB;' +
      'border:1px solid #E5E7EB;border-radius:10px;"><tr><td style="padding:10px 12px;">' +
      '<table cellspacing="0" cellpadding="0" style="width:100%;font-size:11px;">' +
      idRow('Nama Ananda', '<b style="font-size:12px;color:#111827;">' + esc(data.nama || '') + '</b>',
        'Tutor', esc(data.tutor || '')) +
      idRow('Program', esc(prog.label) + (data.level ? ' &middot; ' + esc(data.level) : ''),
        'Kehadiran', kehadiran || '<span style="color:#9CA3AF">&ndash;</span>') +
      '</table></td></tr></table>' +

      // ---- Penilaian
      sectionTitle('Penilaian Perkembangan', c) +
      '<table cellspacing="0" cellpadding="0" style="width:100%;border:1px solid #E5E7EB;border-radius:10px;">' +
      '<tr>' +
      head('No', 'center') + head('Indikator', 'left') + head('Penilaian', 'center') + head('Keterangan Tutor', 'left') +
      '</tr>' + rows + '</table>' +
      '<table cellspacing="0" cellpadding="0" style="margin-top:6px;"><tr>' + legend + '</tr></table>' +

      // ---- Catatan
      sectionTitle('Catatan Perkembangan', c) +
      '<table cellspacing="0" cellpadding="0" style="width:100%;">' +
      '<tr>' + box('kekuatan') + box('perkembangan') + '</tr>' +
      '<tr>' + box('fokus') + box('catatan') + '</tr></table>' +

      // ---- Tanda tangan
      '<table cellspacing="0" cellpadding="0" style="width:100%;margin-top:14px;font-size:11px;"><tr>' +
      '<td style="width:50%;text-align:center;vertical-align:top;">' +
        '<div>&nbsp;</div><div>Tutor,</div><div style="height:44px;"></div>' +
        '<div style="font-weight:bold;text-decoration:underline;">' + esc(data.tutor || '') + '</div></td>' +
      '<td style="width:50%;text-align:center;vertical-align:top;">' +
        '<div>' + tempatTanggal + '</div><div>' + esc(settings.jabatan_penanggung_jawab || 'Mengetahui,') + '</div>' +
        '<div style="height:44px;"></div>' +
        '<div style="font-weight:bold;text-decoration:underline;">' +
        (pj ? esc(pj) : '&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;&nbsp;') +
        '</div></td></tr></table>' +

      '<div style="margin-top:18px;border-top:1px solid #E5E7EB;padding-top:7px;font-size:8.5px;color:#9CA3AF;">' +
      'Penilaian bintang menggambarkan tahap perkembangan ananda, bukan peringkat di kelas.' +
      (data.raportId ? ' &middot; No. ' + esc(data.raportId) : '') + '</div>' +
      '</body></html>';

    function cell(bg) {
      return 'background:' + bg + ';padding:8px 9px;border-top:1px solid #F3F4F6;vertical-align:middle;font-size:10.5px;';
    }
    function head(t, align) {
      return '<td style="background:' + soft + ';color:' + c + ';font-weight:bold;font-size:10px;' +
        'padding:8px 9px;text-align:' + align + ';">' + t + '</td>';
    }
    function idRow(l1, v1, l2, v2) {
      var lab = 'color:#6B7280;padding:3px 8px 3px 0;white-space:nowrap;width:80px;';
      return '<tr><td style="' + lab + '">' + l1 + '</td><td style="padding:3px 16px 3px 0;">' + v1 + '</td>' +
        '<td style="' + lab + '">' + l2 + '</td><td style="padding:3px 0;">' + v2 + '</td></tr>';
    }
  }

  function sectionTitle(t, c) {
    return '<div style="margin:14px 0 8px 0;font-size:12.5px;font-weight:bold;color:#111827;">' +
      '<span style="display:inline-block;width:4px;height:12px;background:' + c + ';margin-right:6px;' +
      'vertical-align:-1px;"></span>' + t + '</div>';
  }

  return {
    PROGRAMS: PROGRAMS,
    STAR_LABELS: STAR_LABELS,
    CATATAN: CATATAN,
    findProgram: findProgram,
    formatTanggal: formatTanggal,
    render: render
  };
}

var RAPORT = raportLib_();
