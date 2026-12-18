/*
 * Tes ujung-ke-ujung di browser sungguhan (Playwright + Chromium), ukuran HP.
 *   node tests/e2e.test.js
 * Set SHOTS=folder untuk menyimpan tangkapan layar.
 */
'use strict';
const assert = require('assert');
const path = require('path');
let pw;
try { pw = require('playwright'); } catch (e) { pw = require(process.env.PLAYWRIGHT_PATH || '/opt/node-tools/node_modules/playwright'); }

const PAGE = 'file://' + path.resolve(__dirname, '..', 'index.html');
const SHOTS = process.env.SHOTS || '';
const SHEET = 'https://script.google.com/macros/s/TEST/exec';
let checks = 0;
const ok = (c, m) => { checks++; assert.ok(c, m); console.log('  ✓ ' + m); };
async function shot(page, name) { if (SHOTS) { await page.waitForTimeout(500); await page.screenshot({ path: path.join(SHOTS, name + '.png'), fullPage: false }); } }
async function noOverflow(page, label) {
  const r = await page.evaluate(() => ({ sw: document.documentElement.scrollWidth, w: window.innerWidth }));
  ok(r.sw <= r.w, `${label}: tidak ada geser horizontal (${r.sw} ≤ ${r.w})`);
}

// Jawab soal yang sedang tampil. wrong = sengaja salah dulu.
async function answer(page, wrong) {
  const type = await page.evaluate(() => window.TJ.App.run.cur.q.type);
  await page.evaluate(({ wrong }) => {
    const q = window.TJ.App.run.cur.q;
    const $$ = s => Array.from(document.querySelectorAll(s));
    if (q.type === 'sambung' || q.type === 'tebak') {
      const idx = q.options.findIndex(o => wrong ? !o.correct : o.correct);
      $$('#q-body .opt')[idx].click();
    } else if (q.type === 'susun') {
      if (wrong) { const t = $$('#q-body .tile').find(x => q.words[+x.dataset.w] !== q.words[0]); if (t) t.click(); }
      for (let pos = 0; pos < q.words.length; pos++) $$('#q-body .tile:not(.used)').find(x => q.words[+x.dataset.w] === q.words[pos]).click();
    } else if (q.type === 'urutkan') {
      if (wrong) { const t = $$('#q-body .pool-item').find(x => q.items[+x.dataset.it].text !== q.items[0].text); t.click(); }
      for (let pos = 0; pos < q.items.length; pos++) $$('#q-body .pool-item:not(.used)').find(x => q.items[+x.dataset.it].text === q.items[pos].text).click();
    } else if (q.type === 'cocok') {
      if (wrong) { $$('#q-body [data-side=L]')[0].click(); $$('#q-body [data-side=R]').find(x => x.dataset.key !== $$('#q-body [data-side=L]')[0].dataset.key).click(); }
      q.pairs.forEach(p => {
        $$('#q-body [data-side=L]').find(x => x.dataset.key === p.key).click();
        $$('#q-body [data-side=R]').find(x => x.dataset.key === p.key).click();
      });
    }
  }, { wrong });
  await page.waitForSelector('#next-btn', { state: 'visible' });
  return type;
}

(async () => {
  const browser = await pw.chromium.launch();
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  page.on('console', m => { if (m.type() === 'error' && !/everyayah|ERR_|net::/.test(m.text())) errors.push(m.text()); });

  // Tiruan Google Apps Script (papan online)
  const posted = [];
  await page.route('https://script.google.com/**', async route => {
    const req = route.request(); const u = new URL(req.url());
    const headers = { 'Access-Control-Allow-Origin': '*', 'Content-Type': 'application/json' };
    if (req.method() === 'POST') { posted.push(JSON.parse(req.postData())); return route.fulfill({ status: 200, headers, body: '{"ok":true}' }); }
    if (u.searchParams.get('action') === 'ping') return route.fulfill({ status: 200, headers, body: '{"ok":true,"app":"tahfidz-juz30"}' });
    const rows = [{ name: 'Fatimah', kelas: 'TPQ A', avatar: '🦄', points: 999 }].concat(posted.map(p => ({ name: p.name, kelas: p.kelas, avatar: p.avatar, points: p.points })));
    return route.fulfill({ status: 200, headers, body: JSON.stringify({ ok: true, rows }) });
  });

  console.log('Beranda & pemain');
  await page.goto(PAGE);
  await page.waitForSelector('#s-players.active');
  await shot(page, '01-pemain');
  await noOverflow(page, 'layar pemain');
  await page.click('[data-go=new]');
  await page.fill('#f-name', 'Aisyah');
  await page.fill('#f-kelas', 'TPQ A');
  await page.click('.avatar-opt[data-av="🐰"]');
  await page.click('#player-form button[type=submit]');
  await page.waitForSelector('#s-home.active');
  ok((await page.textContent('#h-name')) === 'Aisyah', 'pemain baru masuk beranda');
  ok((await page.textContent('#h-hafal')) === '10', 'hafalan bawaan 10 surat pendek');
  await shot(page, '02-beranda');
  await noOverflow(page, 'beranda');

  console.log('Tantangan Harian (semua benar)');
  await page.click('#daily-card');
  await page.waitForSelector('#s-quiz.active');
  const seen = new Set();
  for (let k = 0; k < 10; k++) {
    const t = await answer(page, false);
    seen.add(t);
    if (k === 0) await shot(page, '03-umpan-balik');
    await page.click('#next-btn');
  }
  await page.waitForSelector('#s-result.active');
  ok(seen.size >= 4, `harian memuat beragam jenis soal (${[...seen].join(', ')})`);
  const pts = +(await page.textContent('.r-points')).replace(/\D/g, '');
  ok(pts >= 100 + 20, `skor harian sempurna + bonus (${pts})`);
  ok((await page.textContent('.r-stats')).includes('10/10'), '10/10 benar');
  await shot(page, '04-hasil');
  await page.click('#home-btn');
  ok(await page.$eval('#daily-card', el => el.classList.contains('done')), 'kartu harian selesai');
  ok((await page.textContent('#h-streak')) === '1', 'streak 1 hari');
  await page.click('#daily-card');
  ok(await page.isVisible('#s-home.active'), 'harian tidak bisa diulang hari yang sama');

  console.log('Latihan bebas: tiap jenis soal');
  for (const type of ['sambung', 'cocok', 'susun', 'urutkan', 'tebak']) {
    await page.click('[data-go=setup]');
    await page.waitForSelector('#s-setup.active');
    await page.click('[data-pick=none]');
    ok(await page.$eval('#start-btn', b => b.disabled), 'tombol mulai nonaktif tanpa surat');
    for (const s of [78, 109, 112]) await page.click(`.surah-chip[data-s="${s}"]`);
    for (const t of ['sambung', 'cocok', 'susun', 'urutkan', 'tebak']) {
      const on = await page.$eval(`.type-card[data-t=${t}]`, el => el.classList.contains('on'));
      if (on !== (t === type)) await page.click(`.type-card[data-t=${t}]`);
    }
    await page.click('#count-row [data-c="5"]');
    if (type === 'sambung') { await shot(page, '05-pilih-latihan'); await noOverflow(page, 'pilih latihan'); }
    await page.click('#start-btn');
    await page.waitForSelector('#s-quiz.active');
    await page.waitForTimeout(350);
    await shot(page, '06-soal-' + type);
    await noOverflow(page, 'soal ' + type);
    for (let k = 0; k < 5; k++) {
      const surahs = await page.evaluate(() => { const q = window.TJ.App.run.cur.q; return (q.pairs ? q.pairs.map(p => p.ref.s) : [q.ref.s]); });
      ok(surahs.every(s => [78, 109, 112].includes(s)), `${type}: soal dari surat pilihan`);
      const t = await answer(page, k === 0);
      ok(t === type, `jenis soal ${type}`);
      if (k === 0) {
        ok(await page.$eval('#feedback', el => el.classList.contains('bad')), `${type}: jawaban salah → umpan balik semangat`);
        await shot(page, '07-salah-' + type);
      }
      await page.click('#next-btn');
    }
    await page.waitForSelector('#s-result.active');
    ok((await page.textContent('.r-stats')).includes('4/5'), `${type}: 4/5 benar`);
    ok((await page.$$('.wrong-list li')).length === 1, `${type}: ayat yang perlu diulang ditampilkan`);
    await page.click('#home-btn');
  }

  console.log('Keluar di tengah latihan');
  await page.click('[data-go=setup]');
  await page.click('#start-btn');
  await page.click('#quit-btn');
  await page.click('#modal [data-r="1"]');
  await page.waitForSelector('#s-home.active');
  ok(true, 'keluar latihan kembali ke beranda');

  console.log('Hafalanku & prestasi');
  await page.click('[data-go=hafalan]');
  await page.click('[data-hpick=all]');
  ok((await page.$$('.hafal-row.on')).length === 37, 'semua 37 surat ditandai');
  await page.click('.hafal-row[data-h="78"]');
  ok((await page.$$('.hafal-row.on')).length === 36, 'hapus tanda satu surat');
  await shot(page, '08-hafalanku');
  await page.click('#s-hafalan [data-back]');
  await page.waitForSelector('#s-home.active');
  await page.click('[data-go=badges]');
  ok((await page.$$('.badge.got')).length >= 5, 'lencana didapat');
  await shot(page, '09-prestasi');
  await page.goBack();
  await page.waitForSelector('#s-home.active');

  console.log('Papan peringkat (HP ini & online)');
  await page.click('[data-go=players]');
  await page.click('[data-go=new]');
  await page.fill('#f-name', 'Umar');
  await page.click('#player-form button[type=submit]');
  await page.waitForSelector('#s-home.active');
  await page.click('[data-go=board]');
  await page.waitForSelector('#s-board.active');
  ok((await page.$$('.board-row')).length === 1, 'papan harian HP: 1 anak sudah main');
  await page.click('[data-period=all]');
  ok((await page.$$('.board-row')).length === 2, 'papan semua: 2 anak');
  ok((await page.textContent('.board-row.top0')).includes('Aisyah'), 'Aisyah peringkat 1');
  await shot(page, '10-peringkat');
  await page.click('[data-src=online]');
  ok((await page.textContent('#board-list')).includes('belum aktif'), 'papan online belum diatur');

  await page.goBack();
  await page.click('[data-go=settings]');
  await page.fill('#set-url', SHEET);
  await page.click('#save-url');
  await page.waitForFunction(() => document.querySelector('#url-msg').textContent.includes('Terhubung'));
  ok(true, 'URL Apps Script dites & disimpan');
  await shot(page, '11-pengaturan');
  await page.goBack();
  await page.click('[data-go=setup]');
  await page.click('[data-pick=short]');
  await page.click('#count-row [data-c="5"]');
  await page.click('#start-btn');
  for (let k = 0; k < 5; k++) { await answer(page, false); await page.click('#next-btn'); }
  await page.waitForFunction(() => document.querySelector('#sync-msg') && document.querySelector('#sync-msg').textContent.includes('terkirim'));
  ok(posted.length === 1 && posted[0].name === 'Umar' && posted[0].mode === 'latihan' && posted[0].points > 0, 'skor dikirim ke spreadsheet');
  ok(posted[0].snapshot && posted[0].snapshot.hafalanCount === 10 && /An-Nas/.test(posted[0].snapshot.hafalan) && posted[0].snapshot.points === posted[0].points, 'capaian hafalan ikut dikirim');
  await page.click('#s-result [data-go=board]');
  await page.waitForSelector('.board-row');
  ok((await page.textContent('#board-list')).includes('Fatimah'), 'papan online tampil dari spreadsheet');
  await shot(page, '12-peringkat-online');

  console.log('Ukuran layar');
  for (const w of [320, 360, 412, 768]) {
    await page.setViewportSize({ width: w, height: 760 });
    for (const s of ['home', 'setup', 'board']) { await page.evaluate(s => window.TJ.App.go(s), s); await noOverflow(page, `${s} @${w}px`); }
  }
  await page.setViewportSize({ width: 320, height: 640 });
  await page.evaluate(() => window.TJ.App.go('setup'));
  await page.click('[data-pick=all]');
  await page.click('#count-row [data-c="10"]');
  await page.click('#start-btn');
  for (let k = 0; k < 10; k++) { await noOverflow(page, `soal ${k + 1} @320px`); await answer(page, false); await page.click('#next-btn'); }

  console.log('Data rusak');
  await page.evaluate(() => localStorage.setItem('tahfidz-juz30:v1', '{rusak'));
  await page.reload();
  await page.waitForSelector('#s-players.active');
  ok(true, 'data rusak tidak membuat game macet');

  ok(errors.length === 0, 'tidak ada error JavaScript' + (errors.length ? ': ' + errors.join(' | ') : ''));
  await browser.close();
  console.log(`e2e.test.js: ${checks} pemeriksaan lulus ✓`);
})().catch(e => { console.error(e); process.exit(1); });
