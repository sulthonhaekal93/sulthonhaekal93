/* Membuat pratinjau tanpa akun Google, dari kode Apps Script yang sama:
 *   node tools/build-preview.js          -> preview/formulir-tutor.html
 *   node tools/build-preview.js --pdf    -> + preview/contoh-raport-*.pdf
 *
 * Butuh paket npm html2canvas@1.4.1 dan jspdf@2.5.1 (bisa ditemukan lewat NODE_PATH),
 * dan untuk --pdf: Playwright + Chromium. Contoh PDF dibuat lewat jalur yang sama
 * dengan formulir tutor (html2canvas + jsPDF di browser).
 * Tidak perlu disalin ke Apps Script. */
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { SETTINGS, SAMPLES } = require('./samples');

const root = path.join(__dirname, '..');
const read = f => fs.readFileSync(path.join(root, 'apps-script', f), 'utf8');
const outDir = path.join(root, 'preview');
fs.mkdirSync(outDir, { recursive: true });

const ctx = {};
vm.createContext(ctx);
vm.runInContext(read('Render.gs'), ctx);
const rendererSource = 'var RAPORT = (' + ctx.raportLib_.toString() + ')();';

const lib = name => fs.readFileSync(require.resolve(name), 'utf8').replace(/<\/script/gi, '<\\/script');
const background = 'data:image/jpeg;base64,' +
  fs.readFileSync(path.join(root, 'assets', 'background-raport.jpg')).toString('base64');

// PdfMaker.html dengan pustaka CDN diganti salinan lokal (pratinjau bisa jalan offline).
const pdfMaker = read('PdfMaker.html')
  .replace(/<script src="[^"]*html2canvas[^"]*"><\/script>/, () => '<script>' + lib('html2canvas/dist/html2canvas.min.js') + '</script>')
  .replace(/<script src="[^"]*jspdf[^"]*"><\/script>/, () => '<script>' + lib('jspdf/dist/jspdf.umd.min.js') + '</script>');
if (/<script src="https:\/\/cdnjs/.test(pdfMaker)) throw new Error('Pustaka CDN belum diganti.');

// google.script.run tiruan: "simpan" mengunduh PDF ke komputer (di Apps Script: masuk ke Drive admin).
const settings = Object.assign({}, SETTINGS, { background_src: background });
const mock = `<script>
(function () {
  var seed = ${JSON.stringify(Object.assign({}, SAMPLES[0], { bintang: SAMPLES[0].nilai.map(v => v.bintang) }))};
  try { if (!localStorage.getItem('raportSedjati.draft.v1')) localStorage.setItem('raportSedjati.draft.v1', JSON.stringify(seed)); } catch (e) {}
  var api = {
    getBootstrap: function () { return window.__SETTINGS__; },
    submitReport: function (d) {
      var bin = atob(d.pdfBase64), arr = new Uint8Array(bin.length);
      for (var i = 0; i < bin.length; i++) arr[i] = bin.charCodeAt(i);
      var a = document.createElement('a');
      a.href = URL.createObjectURL(new Blob([arr], { type: 'application/pdf' }));
      a.download = 'Raport - ' + d.nama + '.pdf';
      document.body.appendChild(a); a.click(); a.remove();
      return { ok: true, raportId: d.raportId };
    }
  };
  function runner(ok, fail) {
    var r = { withSuccessHandler: function (f) { return runner(f, fail); }, withFailureHandler: function (f) { return runner(ok, f); } };
    Object.keys(api).forEach(function (k) {
      r[k] = function () { var a = arguments; setTimeout(function () { try { ok && ok(api[k].apply(null, a)); } catch (e) { fail && fail(e); } }, 300); };
    });
    return r;
  }
  window.google = { script: { get run() { return runner(); } } };
})();
</script>
<script>window.__SETTINGS__ = ${JSON.stringify(settings)};</script>`;

const banner = '<div style="background:#FEF9C3;color:#713F12;font:600 13px system-ui;padding:8px 16px;text-align:center">' +
  'PRATINJAU CONTOH: data fiktif. Di versi Apps Script, tombol "Simpan Raport" menyimpan PDF ke Google Drive admin; ' +
  'di pratinjau ini PDF diunduh ke komputer.</div>';

const html = read('Index.html')
  .replace('<?!= rendererSource_() ?>', () => rendererSource)
  .replace("<?!= include_('PdfMaker') ?>", () => pdfMaker)
  .replace('<body>', () => '<body>\n' + banner)
  .replace('<script>var RAPORT', () => mock + '\n<script>var RAPORT');
if (/<\?/.test(html)) throw new Error('Masih ada scriptlet Apps Script yang belum diganti.');
const formPath = path.join(outDir, 'formulir-tutor.html');
fs.writeFileSync(formPath, html);
console.log('Pratinjau formulir:', formPath);

if (process.argv.includes('--pdf')) {
  (async () => {
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    const page = await browser.newPage({ viewport: { width: 1400, height: 1000 } });
    await page.goto('file://' + formPath);
    await page.waitForFunction(() => window.makeRaportPdf && window.RAPORT);
    for (const s of SAMPLES) {
      const b64 = await page.evaluate(([d, st]) => makeRaportPdf(RAPORT.render(d, st)), [s, settings]);
      const file = path.join(outDir, 'contoh-raport-' + s.program + '.pdf');
      fs.writeFileSync(file, Buffer.from(b64, 'base64'));
      console.log('Contoh PDF:', file, Math.round(b64.length * 0.75 / 1024) + ' KB');
    }
    await browser.close();
  })().catch(e => { console.error(e); process.exit(1); });
}
