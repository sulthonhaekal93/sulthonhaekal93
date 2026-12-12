/* Membuat pratinjau tanpa akun Google, dari kode Apps Script yang sama:
 *   node tools/build-preview.js            -> preview/formulir-tutor.html
 *   node tools/build-preview.js --pdf      -> + contoh PDF di preview/ (butuh Playwright + Chromium)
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

// Jalankan Render.gs persis seperti di Apps Script.
const ctx = {};
vm.createContext(ctx);
vm.runInContext(read('Render.gs'), ctx);
const RAPORT = ctx.RAPORT;
const rendererSource = 'var RAPORT = (' + ctx.raportLib_.toString() + ')();';

// google.script.run tiruan: pengaturan contoh; "kirim" membuka jendela cetak (Simpan sebagai PDF).
const mock = `<script>
(function () {
  var seed = ${JSON.stringify(Object.assign({}, SAMPLES[0], { bintang: SAMPLES[0].nilai.map(v => v.bintang) }))};
  try { if (!localStorage.getItem('raportSedjati.draft.v1')) localStorage.setItem('raportSedjati.draft.v1', JSON.stringify(seed)); } catch (e) {}
  try { if (!localStorage.getItem('raportSedjati.kodeTutor')) localStorage.setItem('raportSedjati.kodeTutor', 'CONTOH'); } catch (e) {}
  var api = {
    getBootstrap: function () { return ${JSON.stringify(SETTINGS)}; },
    submitReport: function (d) { return { ok: true, raportId: 'CONTOH-001', pdf: null, printPreview: true }; }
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
</script>`;

const banner = '<div style="background:#FEF9C3;color:#713F12;font:600 13px system-ui;padding:8px 16px;text-align:center">' +
  'PRATINJAU CONTOH — data fiktif, tidak tersimpan ke mana pun. Tombol kirim membuka jendela cetak (pilih "Simpan sebagai PDF").</div>';

let html = read('Index.html')
  .replace('<?!= rendererSource_() ?>', () => rendererSource)
  .replace('<body>', () => '<body>\n' + banner)
  .replace('<script>var RAPORT', () => mock + '\n<script>var RAPORT');
if (/<\?/.test(html)) throw new Error('Masih ada scriptlet Apps Script yang belum diganti.');
const formPath = path.join(outDir, 'formulir-tutor.html');
fs.writeFileSync(formPath, html);
console.log('Pratinjau formulir:', formPath);

const docs = SAMPLES.map(s => {
  const name = 'contoh-raport-' + s.program + '.html';
  fs.writeFileSync(path.join(outDir, name), RAPORT.render(s, SETTINGS));
  return { s, html: path.join(outDir, name) };
});

if (process.argv.includes('--pdf')) {
  (async () => {
    const { chromium } = require('playwright');
    const browser = await chromium.launch();
    const page = await browser.newPage();
    for (const d of docs) {
      await page.goto('file://' + d.html);
      const pdf = path.join(outDir, 'contoh-raport-' + d.s.program + '.pdf');
      await page.pdf({ path: pdf, format: 'A4', preferCSSPageSize: true, printBackground: true });
      console.log('Contoh PDF:', pdf);
    }
    await browser.close();
  })().catch(e => { console.error(e); process.exit(1); });
}
