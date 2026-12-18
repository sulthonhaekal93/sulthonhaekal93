/*
 * TAMPILAN & ALUR PERMAINAN — Tahfidz Juz 30
 */
(function () {
  'use strict';
  const Q = TJ.Quiz, S = TJ.Store;
  const LS = (() => { try { const k = '__t'; localStorage.setItem(k, k); localStorage.removeItem(k); return localStorage; } catch (e) { const m = {}; return { getItem: k => (k in m ? m[k] : null), setItem: (k, v) => { m[k] = String(v); }, removeItem: k => { delete m[k]; } }; } })();

  let st = S.load(LS);
  const persist = () => S.save(LS, st);
  const sheetUrl = () => (st.settings.sheetUrl || (window.TJ_CONFIG && window.TJ_CONFIG.SHEET_API_URL) || '').trim();
  const online = TJ.Online.create({ getUrl: sheetUrl, storage: LS, fetch: (u, o) => fetch(u, o) });

  const $ = s => document.querySelector(s);
  const $$ = s => Array.from(document.querySelectorAll(s));
  const esc = s => String(s == null ? '' : s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
  const ayahMark = n => `<span class="ayah-no">${arNum(n)}</span>`;
  const me = () => st.players[st.current];
  const today = () => Q.today();
  const reduceMotion = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* ================= suara & getar ================= */
  let actx = null;
  function tone(freqs, dur, type) {
    if (!st.settings.sound) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      freqs.forEach((f, k) => {
        const o = actx.createOscillator(), g = actx.createGain();
        o.type = type || 'sine'; o.frequency.value = f;
        const t0 = actx.currentTime + k * dur;
        g.gain.setValueAtTime(0.0001, t0); g.gain.exponentialRampToValueAtTime(0.18, t0 + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
        o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
      });
    } catch (e) { /* tanpa suara */ }
  }
  const sfx = {
    tap: () => tone([660], 0.06, 'triangle'),
    good: () => tone([523, 784], 0.12),
    bad: () => { tone([196, 165], 0.14, 'square'); try { navigator.vibrate && navigator.vibrate(90); } catch (e) { /* */ } },
    win: () => tone([523, 659, 784, 1047], 0.13)
  };

  let audioEl = null;
  function playAyah(n, i, btn) {
    try {
      if (audioEl) { audioEl.pause(); }
      audioEl = new Audio(Q.audioUrl(n, i));
      if (btn) btn.classList.add('playing');
      audioEl.onended = audioEl.onerror = () => { if (btn) btn.classList.remove('playing'); };
      audioEl.play().catch(() => { if (btn) btn.classList.remove('playing'); toast('Audio belum bisa diputar (cek internet)'); });
    } catch (e) { toast('Audio tidak tersedia'); }
  }
  const audioBtn = (n, i, label) => `<button class="audio-btn" data-audio="${n}:${i}" aria-label="Dengarkan ayat">🔊${label ? ' ' + label : ''}</button>`;
  document.addEventListener('click', e => {
    const b = e.target.closest('[data-audio]');
    if (b) { const [n, i] = b.dataset.audio.split(':').map(Number); playAyah(n, i, b); }
  });

  /* ================= umum ================= */
  let toastT = null;
  function toast(msg) {
    const t = $('#toast'); t.textContent = msg; t.hidden = false;
    clearTimeout(toastT); toastT = setTimeout(() => { t.hidden = true; }, 2600);
  }
  function confirmBox(msg, yes, no) {
    return new Promise(res => {
      const m = $('#modal');
      m.innerHTML = `<div class="modal-card"><p>${esc(msg)}</p><div class="btn-row"><button class="btn btn-light" data-r="0">${esc(no || 'Batal')}</button><button class="btn btn-primary" data-r="1">${esc(yes || 'Ya')}</button></div></div>`;
      m.hidden = false;
      m.onclick = e => { const b = e.target.closest('[data-r]'); if (!b && e.target !== m) return; m.hidden = true; m.onclick = null; res(!!(b && b.dataset.r === '1')); };
    });
  }
  function confetti() {
    if (reduceMotion) return;
    const box = document.createElement('div'); box.className = 'confetti';
    const colors = ['#f59e0b', '#22c55e', '#3b82f6', '#ec4899', '#a855f7', '#ef4444'];
    for (let k = 0; k < 60; k++) {
      const c = document.createElement('i');
      c.style.left = Math.random() * 100 + '%'; c.style.background = colors[k % colors.length];
      c.style.animationDelay = (Math.random() * 0.6) + 's'; c.style.animationDuration = (1.8 + Math.random() * 1.4) + 's';
      c.style.transform = `rotate(${Math.random() * 360}deg)`;
      box.appendChild(c);
    }
    document.body.appendChild(box); setTimeout(() => box.remove(), 3600);
  }
  function applyFont() { document.documentElement.style.setProperty('--ar-scale', st.settings.fontScale || 1); }

  /* ================= navigasi ================= */
  let screen = null;
  const renderers = {};
  function go(name, opts) {
    if (!me() && !['players', 'new'].includes(name)) name = 'players';
    $$('.screen').forEach(s => s.classList.remove('active'));
    const el = $('#s-' + name); el.classList.add('active');
    const prev = screen; screen = name;
    if (renderers[name]) renderers[name](opts || {});
    window.scrollTo(0, 0);
    if (!(opts && opts.fromPop) && prev && name !== 'home' && name !== 'players') { try { history.pushState({ s: name }, ''); } catch (e) { /* bingkai terbatas */ } }
  }
  window.addEventListener('popstate', async () => {
    if (screen === 'quiz') {
      try { history.pushState({ s: 'quiz' }, ''); } catch (e) { /* */ }
      quitQuiz();
      return;
    }
    if (screen !== 'home' && screen !== 'players') go(me() ? 'home' : 'players', { fromPop: true });
  });
  document.addEventListener('click', e => {
    const g = e.target.closest('[data-go]');
    if (g) { sfx.tap(); if (g.dataset.go === 'new') editing = null; go(g.dataset.go); }
    const b = e.target.closest('[data-back]');
    if (b) { sfx.tap(); if (history.state && history.state.s) history.back(); else go('home'); }
  });

  /* ================= pemain ================= */
  renderers.players = () => {
    const list = Object.values(st.players).sort((a, b) => b.points - a.points);
    $('#player-list').innerHTML = list.length ? list.map(p => `
      <button class="player-item" data-pid="${esc(p.id)}">
        <span class="avatar-md">${esc(p.avatar)}</span>
        <span class="pi-text"><b>${esc(p.name)}</b><small>${esc(p.kelas || 'Santri')} · ⭐ ${p.points}</small></span>
        <span class="pi-go">➜</span>
      </button>`).join('') : '<p class="empty">Belum ada pemain. Yuk tambah namamu dulu! 😊</p>';
  };
  $('#player-list').addEventListener('click', e => {
    const b = e.target.closest('[data-pid]'); if (!b) return;
    sfx.tap(); st.current = b.dataset.pid; persist(); go('home');
  });

  let editing = null; let chosenAvatar = S.AVATARS[0];
  renderers.new = () => {
    const p = editing ? st.players[editing] : null;
    $('#new-title').textContent = p ? 'Ubah Profil' : 'Pemain Baru';
    $('#f-name').value = p ? p.name : '';
    $('#f-kelas').value = p ? p.kelas : '';
    chosenAvatar = p ? p.avatar : S.AVATARS[Math.floor(Math.random() * S.AVATARS.length)];
    drawAvatars();
  };
  function drawAvatars() {
    $('#avatar-grid').innerHTML = S.AVATARS.map(a => `<button type="button" class="avatar-opt${a === chosenAvatar ? ' on' : ''}" data-av="${a}">${a}</button>`).join('');
  }
  $('#avatar-grid').addEventListener('click', e => { const b = e.target.closest('[data-av]'); if (!b) return; sfx.tap(); chosenAvatar = b.dataset.av; drawAvatars(); });
  $('#player-form').addEventListener('submit', e => {
    e.preventDefault();
    const name = S.cleanName($('#f-name').value);
    if (!name) { toast('Isi nama dulu ya'); return; }
    if (editing && st.players[editing]) {
      const p = st.players[editing];
      p.name = name; p.kelas = S.cleanName($('#f-kelas').value); p.avatar = chosenAvatar;
    } else {
      const p = S.newPlayer(name, $('#f-kelas').value, chosenAvatar);
      st.players[p.id] = p; st.current = p.id;
    }
    editing = null; persist(); sfx.good(); go('home');
  });

  /* ================= beranda ================= */
  renderers.home = () => {
    const p = me(); const d = today();
    $('#h-avatar').textContent = p.avatar;
    $('#h-name').textContent = p.name;
    $('#h-points').textContent = p.points;
    $('#h-streak').textContent = S.currentStreak(p, d);
    $('#h-hafal').textContent = p.hafalan.length;
    const done = S.dailyDone(p, d);
    $('#daily-card').classList.toggle('done', done);
    if (done) {
      $('#daily-text').innerHTML = `Alhamdulillah, selesai! ⭐ ${p.daily.scores[d]} poin`;
      $('#daily-sub').textContent = `🔥 ${S.currentStreak(p, d)} hari beruntun · Tantangan baru besok, in syaa Allah`;
    } else {
      $('#daily-text').textContent = `${Q.DAILY_COUNT} soal campuran dari hafalanmu`;
      $('#daily-sub').textContent = S.currentStreak(p, d) ? `Jaga 🔥 ${S.currentStreak(p, d)} hari beruntunmu! Bonus +${Q.DAILY_BONUS} poin` : `Selesaikan untuk bonus +${Q.DAILY_BONUS} poin ➜`;
    }
  };
  $('#daily-card').addEventListener('click', () => {
    const p = me(); const d = today();
    if (S.dailyDone(p, d)) { toast('Tantangan hari ini sudah selesai. Sampai jumpa besok! 🌙'); return; }
    if (!p.hafalan.length) { toast('Tandai dulu surat yang kamu hafal di Hafalanku'); go('hafalan'); return; }
    sfx.tap();
    startQuiz({ mode: 'harian', questions: Q.makeDaily(d, p.hafalan), surahs: p.hafalan.slice(), types: Q.TYPES.map(t => t.id) });
  });

  /* ================= pilih latihan ================= */
  const SHORT = [93, 94, 95, 96, 97, 98, 99, 100, 101, 102, 103, 104, 105, 106, 107, 108, 109, 110, 111, 112, 113, 114];
  const ORDER = Q.NUMS.slice().reverse(); // An-Nas dulu, seperti urutan menghafal
  let setup = null;
  renderers.setup = () => {
    const p = me();
    const last = p.lastSetup || {};
    setup = {
      surahs: new Set((last.surahs && last.surahs.length ? last.surahs : p.hafalan).filter(n => Q.SURAH[n])),
      types: new Set(last.types && last.types.length ? last.types : Q.TYPES.map(t => t.id)),
      count: last.count || 10
    };
    drawSetup();
  };
  function drawSetup() {
    const p = me();
    $('#surah-grid').innerHTML = ORDER.map(n => {
      const s = Q.SURAH[n]; const on = setup.surahs.has(n); const hafal = p.hafalan.includes(n);
      return `<button class="surah-chip${on ? ' on' : ''}" data-s="${n}" aria-pressed="${on}">
        <span class="sc-no">${n}</span><span class="sc-ar ar">${esc(s.ar)}</span><span class="sc-name">${esc(s.name)}${hafal ? ' 📖' : ''}</span><small>${s.ayat.length} ayat</small></button>`;
    }).join('');
    $('#type-grid').innerHTML = Q.TYPES.map(t => {
      const on = setup.types.has(t.id);
      return `<button class="type-card${on ? ' on' : ''}" data-t="${t.id}" style="--tc:${t.color}" aria-pressed="${on}"><span class="tc-icon">${t.icon}</span><b>${t.name}</b><small>${t.desc}</small><span class="tc-check">${on ? '✔' : ''}</span></button>`;
    }).join('');
    $('#count-row').innerHTML = [5, 10, 15].map(c => `<button class="${setup.count === c ? 'on' : ''}" data-c="${c}">${c} soal</button>`).join('');
    const ns = setup.surahs.size, nt = setup.types.size;
    $('#setup-msg').textContent = !ns ? 'Pilih minimal 1 surat' : !nt ? 'Pilih minimal 1 jenis soal' : `${ns} surat · ${nt} jenis soal · ${setup.count} soal`;
    $('#start-btn').disabled = !ns || !nt;
  }
  $('#surah-grid').addEventListener('click', e => { const b = e.target.closest('[data-s]'); if (!b) return; sfx.tap(); const n = +b.dataset.s; setup.surahs.has(n) ? setup.surahs.delete(n) : setup.surahs.add(n); drawSetup(); });
  $('#type-grid').addEventListener('click', e => { const b = e.target.closest('[data-t]'); if (!b) return; sfx.tap(); const t = b.dataset.t; setup.types.has(t) ? setup.types.delete(t) : setup.types.add(t); drawSetup(); });
  $('#count-row').addEventListener('click', e => { const b = e.target.closest('[data-c]'); if (!b) return; sfx.tap(); setup.count = +b.dataset.c; drawSetup(); });
  $$('[data-pick]').forEach(b => b.addEventListener('click', () => {
    sfx.tap();
    const k = b.dataset.pick;
    setup.surahs = new Set(k === 'all' ? Q.NUMS : k === 'none' ? [] : k === 'short' ? SHORT : me().hafalan);
    drawSetup();
  }));
  $('#start-btn').addEventListener('click', () => {
    const p = me();
    const surahs = Array.from(setup.surahs), types = Q.TYPES.map(t => t.id).filter(t => setup.types.has(t));
    if (!surahs.length || !types.length) return;
    p.lastSetup = { surahs, types, count: setup.count }; persist();
    startQuiz({ mode: 'latihan', questions: Q.makeSession({ surahs, types, count: setup.count }), surahs, types });
  });

  /* ================= kuis ================= */
  let run = null;
  function startQuiz(o) {
    run = Object.assign({ idx: 0, points: 0, combo: 0, bestCombo: 0, correct: 0, items: [], wrong: [], date: today() }, o);
    go('quiz');
    showQuestion();
  }

  function typeLabel(t) { const x = Q.TYPE_BY_ID[t]; return `<span style="--tc:${x.color}">${x.icon} ${x.name}</span>`; }
  const surahRef = r => `${esc(r.name)} · ayat ${r.no}`;

  function showQuestion() {
    const q = run.questions[run.idx];
    run.cur = { q, mistakes: 0, done: false };
    $('#q-bar').style.width = (run.idx / run.questions.length * 100) + '%';
    $('#q-score').textContent = run.points;
    $('#q-type').innerHTML = typeLabel(q.type);
    $('#q-count').textContent = `Soal ${run.idx + 1}/${run.questions.length}`;
    const cb = $('#q-combo'); cb.hidden = run.combo < 2; cb.textContent = `⚡ Kombo ${run.combo}`;
    $('#feedback').hidden = true;
    const body = $('#q-body');
    body.className = 'q-body q-' + q.type;
    body.innerHTML = RENDER[q.type](q);
    body.classList.remove('enter'); void body.offsetWidth; body.classList.add('enter');
  }

  const ctxBlock = t => t ? `<p class="ar ctx">${esc(t)} …</p>` : '';

  const RENDER = {
    sambung: q => `
      <p class="q-ask">Lanjutkan ayat berikut! <small>(${surahRef(q.ref)})</small></p>
      <div class="ayah-card">${ctxBlock(q.context)}<p class="ar big">${esc(q.prompt)} ${ayahMark(q.ref.no)}</p>${audioBtn(q.ref.s, q.ref.i, 'Dengar')}</div>
      <div class="options">${q.options.map((o, k) => `<button class="opt ar" data-k="${k}">${esc(o.text)}</button>`).join('')}</div>`,
    tebak: q => `
      <p class="q-ask">Ayat ini dari surat apa?</p>
      <div class="ayah-card"><p class="ar big">${esc(q.prompt)}</p>${audioBtn(q.ref.s, q.ref.i, 'Dengar')}</div>
      <div class="options grid2">${q.options.map((o, k) => `<button class="opt name" data-k="${k}"><span class="ar">${esc(o.ar)}</span><b>${esc(o.name)}</b></button>`).join('')}</div>`,
    susun: q => `
      <p class="q-ask">Susun kata-kata menjadi ayat yang benar! <small>(${surahRef(q.ref)})</small></p>
      ${q.context ? `<div class="ayah-card slim"><small class="lbl">Ayat sebelumnya:</small>${ctxBlock(q.context)}</div>` : '<div class="ayah-card slim"><small class="lbl">Ini ayat pertama surat ' + esc(q.ref.name) + '</small></div>'}
      <div class="build ar" id="build" dir="rtl"><span class="build-ph">Ketuk kata sesuai urutan…</span></div>
      <div class="tiles ar" dir="rtl">${q.tiles.map(k => `<button class="tile" data-w="${k}">${esc(q.words[k])}</button>`).join('')}</div>`,
    urutkan: q => `
      <p class="q-ask">Ketuk ayat sesuai urutannya! <small>(${esc(q.ref.name)} · mulai ayat ${q.ref.no})</small></p>
      <div class="ordered" id="ordered"></div>
      <div class="ayah-pool">${q.shuffled.map(k => `<button class="pool-item ar" data-it="${k}">${esc(q.items[k].text)}</button>`).join('')}</div>`,
    cocok: q => {
      const P = {}; q.pairs.forEach(p => { P[p.key] = p; });
      return `
      <p class="q-ask">Pasangkan <b>awal ayat</b> dengan <b>akhir ayat</b>-nya!</p>
      <div class="match" dir="rtl">
        <div class="match-col"><div class="col-lbl">Awal ayat</div>${q.lefts.map(k => `<button class="m-item ar" data-side="L" data-key="${k}">${esc(P[k].left)}</button>`).join('')}</div>
        <div class="match-col"><div class="col-lbl">Akhir ayat</div>${q.rights.map(k => `<button class="m-item ar" data-side="R" data-key="${k}">${esc(P[k].right)}</button>`).join('')}</div>
      </div>`;
    }
  };

  function shake(el) { el.classList.remove('shake'); void el.offsetWidth; el.classList.add('shake'); }
  function wrongTap(el) {
    const c = run.cur; c.mistakes++; sfx.bad(); shake(el);
    if (c.mistakes >= 3) hintNext();
  }
  function hintNext() {
    const c = run.cur, q = c.q;
    $$('.hint').forEach(x => x.classList.remove('hint'));
    if (q.type === 'susun') {
      const want = q.words[c.pos];
      const t = $$('#q-body .tile:not(.used)').find(x => q.words[+x.dataset.w] === want); if (t) t.classList.add('hint');
    } else if (q.type === 'urutkan') {
      const want = q.items[c.pos].text;
      const t = $$('#q-body .pool-item:not(.used)').find(x => q.items[+x.dataset.it].text === want); if (t) t.classList.add('hint');
    } else if (q.type === 'cocok') {
      const k = c.sel ? c.sel.dataset.key : q.lefts.find(x => !c.matched.has(x));
      $$('#q-body .m-item').filter(x => x.dataset.key === k && !x.classList.contains('ok')).forEach(x => x.classList.add('hint'));
    }
  }

  $('#q-body').addEventListener('click', e => {
    if (!run || !run.cur || run.cur.done) return;
    const c = run.cur, q = c.q;
    if (e.target.closest('[data-audio]')) return;

    if (q.type === 'sambung' || q.type === 'tebak') {
      const b = e.target.closest('.opt'); if (!b) return;
      const o = q.options[+b.dataset.k];
      $$('#q-body .opt').forEach((x, k) => { x.disabled = true; if (q.options[k].correct) x.classList.add('ok'); });
      if (!o.correct) b.classList.add('no');
      finish({ correct: o.correct });
      return;
    }
    if (q.type === 'susun') {
      const b = e.target.closest('.tile'); if (!b || b.classList.contains('used')) return;
      c.pos = c.pos || 0;
      if (q.words[+b.dataset.w] === q.words[c.pos]) {
        sfx.tap(); b.classList.add('used'); b.classList.remove('hint');
        const ph = $('#build .build-ph'); if (ph) ph.remove();
        const w = document.createElement('span'); w.className = 'bw'; w.textContent = q.words[c.pos]; $('#build').appendChild(w);
        c.pos++;
        if (c.pos >= q.words.length) { $('#build').classList.add('complete'); finish({ mistakes: c.mistakes }); }
        else if (c.mistakes >= 3) hintNext();
      } else wrongTap(b);
      return;
    }
    if (q.type === 'urutkan') {
      const b = e.target.closest('.pool-item'); if (!b || b.classList.contains('used')) return;
      c.pos = c.pos || 0;
      const it = q.items[+b.dataset.it];
      if (it.text === q.items[c.pos].text) {
        sfx.tap(); b.classList.add('used'); b.classList.remove('hint');
        const row = document.createElement('div'); row.className = 'ord-row ar';
        row.innerHTML = `${esc(q.items[c.pos].text)} ${ayahMark(q.items[c.pos].i + 1)}`;
        $('#ordered').appendChild(row);
        c.pos++;
        if (c.pos >= q.items.length) finish({ mistakes: c.mistakes });
        else if (c.mistakes >= 3) hintNext();
      } else wrongTap(b);
      return;
    }
    if (q.type === 'cocok') {
      const b = e.target.closest('.m-item'); if (!b || b.classList.contains('ok')) return;
      c.matched = c.matched || new Set();
      if (!c.sel || c.sel.dataset.side === b.dataset.side) {
        if (c.sel) c.sel.classList.remove('sel');
        c.sel = b; b.classList.add('sel'); sfx.tap();
        if (c.mistakes >= 3) hintNext();
        return;
      }
      const a = c.sel; c.sel = null; a.classList.remove('sel');
      if (a.dataset.key === b.dataset.key) {
        const color = c.matched.size % 4;
        [a, b].forEach(x => { x.classList.remove('hint'); x.classList.add('ok', 'pair' + color); x.disabled = true; });
        c.matched.add(a.dataset.key); sfx.good();
        if (c.matched.size >= q.pairs.length) finish({ mistakes: c.mistakes });
        else if (c.mistakes >= 3) hintNext();
      } else { wrongTap(b); shake(a); }
    }
  });

  const PRAISE = ['MasyaAllah, benar! 🌟', 'Barakallahu fiik! ✨', 'Mumtaz! 💯', 'Alhamdulillah, tepat! 🎉', 'Hebat, hafalanmu kuat! 💪'];
  const ENCOURAGE = ['Belum tepat, yuk ingat lagi 💚', 'Tidak apa-apa, ayo murojaah lagi ya 🤲', 'Hampir! Perhatikan jawabannya 👀'];

  function finish(res) {
    const c = run.cur, q = c.q; c.done = true;
    const perfect = Q.isPerfect(q, res);
    let pts = Q.points(q, res);
    if (perfect) { run.combo++; run.correct++; } else run.combo = 0;
    if (perfect && run.combo >= 3) pts += Q.COMBO_BONUS;
    run.bestCombo = Math.max(run.bestCombo, run.combo);
    run.points += pts;
    const r = q.answerRef || q.ref;
    run.items.push({ type: q.type, s: q.ref.s, i: q.ref.i, perfect });
    if (!perfect) run.wrong.push(q);
    perfect ? sfx.good() : (q.type === 'sambung' || q.type === 'tebak') ? sfx.bad() : sfx.good();
    $('#q-score').textContent = run.points;
    $('#q-bar').style.width = ((run.idx + 1) / run.questions.length * 100) + '%';

    let detail = '';
    if (q.type === 'sambung') detail = ayahBlock(r.s, r.i, 'Ayat berikutnya');
    else if (q.type === 'tebak') detail = `<p class="fb-big">Surat <b>${esc(Q.SURAH[q.answer].name)}</b> <span class="ar">${esc(Q.SURAH[q.answer].ar)}</span> · ayat ${q.ref.no}</p>${ayahBlock(q.ref.s, q.ref.i)}`;
    else if (q.type === 'susun') detail = ayahBlock(q.ref.s, q.ref.i);
    else if (q.type === 'urutkan') detail = `<p class="fb-small">${esc(q.ref.name)} ayat ${q.items[0].i + 1}–${q.items[q.items.length - 1].i + 1}</p>${audioBtn(q.ref.s, q.items[0].i, 'Dengar ayat pertama')}`;
    else if (q.type === 'cocok') detail = q.pairs.map(p => `<p class="ar fb-ayah sm">${esc(p.full)} ${ayahMark(p.ref.no)}</p><p class="fb-small">${esc(p.ref.name)} · ayat ${p.ref.no}</p>`).join('');

    const msg = perfect ? PRAISE[run.idx % PRAISE.length]
      : (q.type === 'sambung' || q.type === 'tebak') ? ENCOURAGE[run.idx % ENCOURAGE.length]
      : `Selesai dengan ${c.mistakes} kali salah. Terus murojaah ya! 💚`;
    const fb = $('#feedback');
    fb.className = 'feedback ' + (perfect ? 'good' : 'bad');
    fb.innerHTML = `
      <div class="fb-head"><span class="fb-msg">${msg}</span><span class="fb-pts">+${pts}</span></div>
      <div class="fb-detail">${detail}</div>
      <button class="btn btn-primary btn-block btn-big" id="next-btn">${run.idx + 1 < run.questions.length ? 'Lanjut ➜' : 'Lihat Hasil 🏁'}</button>`;
    setTimeout(() => { fb.hidden = false; const nb = $('#next-btn'); if (nb) nb.focus({ preventScroll: true }); }, perfect ? 350 : 650);
  }
  function ayahBlock(n, i, label) {
    return `${label ? `<small class="lbl">${label}:</small>` : ''}<p class="ar fb-ayah">${esc(Q.text(n, i))} ${ayahMark(i + 1)}</p>
      <p class="fb-arti">“${esc(Q.arti(n, i))}” <small>(QS. ${esc(Q.SURAH[n].name)}: ${i + 1})</small></p>${audioBtn(n, i, 'Dengar')}`;
  }
  $('#feedback').addEventListener('click', e => {
    if (!e.target.closest('#next-btn')) return;
    sfx.tap();
    run.idx++;
    if (run.idx < run.questions.length) showQuestion(); else endQuiz(false);
  });

  async function quitQuiz() {
    if (!run) { go('home'); return; }
    const answered = run.items.length;
    if (run.mode === 'harian' && answered > 0) {
      const ok = await confirmBox(`Keluar dari Tantangan Harian? Skormu dihitung sampai soal ini (${run.points} poin) dan tidak bisa diulang hari ini.`, 'Keluar', 'Lanjut main');
      if (ok) endQuiz(true);
    } else {
      const ok = await confirmBox('Keluar dari latihan? Poin latihan ini tidak disimpan.', 'Keluar', 'Lanjut main');
      if (ok) { run = null; go('home'); }
    }
  }
  $('#quit-btn').addEventListener('click', quitQuiz);

  function endQuiz(early) {
    const p = me(); const r = run;
    const answered = r.items.length;
    if (r.mode === 'harian') r.points += Q.DAILY_BONUS;
    const result = { mode: r.mode, date: r.date, points: r.points, answered, correct: r.correct, bestCombo: r.bestCombo, items: r.items };
    const newBadges = S.recordSession(p, result);
    persist();
    const percent = answered ? Math.round(r.correct / answered * 100) : 0;
    const stars = Q.stars(percent);
    online.submit({
      app: 'tahfidz-juz30', playerId: p.id, name: p.name, kelas: p.kelas, avatar: p.avatar,
      mode: r.mode, date: r.date, points: r.points, correct: r.correct, answered,
      surahs: r.surahs.map(n => Q.SURAH[n].name).join(', '), types: r.types.map(t => Q.TYPE_BY_ID[t].name).join(', '), time: Date.now(),
      wrong: r.wrong.map(q => { const i = q.type === 'sambung' ? q.answerRef.i : q.ref.i; return `${Q.SURAH[q.ref.s].name}:${i + 1}`; }).join(', '),
      snapshot: S.snapshot(p, r.date)
    }).then(s => {
      const el = $('#sync-msg'); if (!el || s.disabled) return;
      el.textContent = s.left ? '📶 Skor disimpan, akan dikirim ke papan kelas saat internet tersedia.' : '✅ Skor terkirim ke papan peringkat kelas!';
    }).catch(() => { const el = $('#sync-msg'); if (el) el.textContent = '📶 Skor disimpan, akan dikirim saat online.'; });

    const wrongList = r.wrong.slice(0, 8).map(q => {
      const n = q.ref.s, i = q.type === 'sambung' ? q.answerRef.i : q.ref.i;
      return `<li><span class="ar">${esc(Q.text(n, i))}</span><small>${esc(Q.SURAH[n].name)} · ayat ${i + 1} · ${Q.TYPE_BY_ID[q.type].name}</small></li>`;
    }).join('');
    const title = early ? 'Tantangan diakhiri' : stars === 3 ? 'MasyaAllah, luar biasa!' : stars === 2 ? 'Barakallah, bagus sekali!' : stars === 1 ? 'Alhamdulillah, terus semangat!' : 'Ayo murojaah lagi, kamu pasti bisa!';
    $('#result-body').innerHTML = `
      <div class="result-card">
        <div class="r-avatar">${esc(p.avatar)}</div>
        <h2>${title}</h2>
        <div class="stars">${[1, 2, 3].map(k => `<span class="${k <= stars ? 'on' : ''}" style="animation-delay:${k * 0.2}s">★</span>`).join('')}</div>
        <div class="r-points">+${r.points} <small>poin</small></div>
        ${r.mode === 'harian' ? `<div class="r-daily">☀️ Tantangan Harian (+${Q.DAILY_BONUS} bonus) · 🔥 ${S.currentStreak(p, r.date)} hari beruntun</div>` : ''}
        <div class="r-stats">
          <div><b>${r.correct}/${answered}</b><span>Benar sempurna</span></div>
          <div><b>${percent}%</b><span>Ketepatan</span></div>
          <div><b>${r.bestCombo}</b><span>Kombo terbaik</span></div>
        </div>
        <p id="sync-msg" class="hint-text"></p>
      </div>
      ${newBadges.length ? `<div class="card new-badges"><div class="step-title">🎉 Lencana baru!</div>${newBadges.map(b => `<div class="badge-row"><span class="b-icon">${b.icon}</span><span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></span></div>`).join('')}</div>` : ''}
      ${wrongList ? `<div class="card"><div class="step-title">📝 Ayat yang perlu dimurojaah lagi</div><ul class="wrong-list">${wrongList}</ul></div>` : ''}
      <div class="btn-col">
        ${r.mode === 'latihan' ? '<button class="btn btn-primary btn-big" id="again-btn">🔁 Main lagi</button>' : ''}
        <button class="btn btn-light btn-big" data-go="board">🏆 Lihat peringkat</button>
        <button class="btn btn-light btn-big" id="home-btn">🏠 Beranda</button>
      </div>`;
    const again = $('#again-btn');
    if (again) again.onclick = () => { sfx.tap(); startQuiz({ mode: 'latihan', questions: Q.makeSession({ surahs: r.surahs, types: r.types, count: r.questions.length }), surahs: r.surahs, types: r.types }); };
    $('#home-btn').onclick = () => { sfx.tap(); go('home'); };
    run = null;
    go('result');
    if (stars >= 2 || newBadges.length) { sfx.win(); confetti(); }
  }

  /* ================= peringkat ================= */
  const boardState = { src: 'local', period: 'today', kelas: false };
  renderers.board = () => {
    boardState.src = TJ.Online.validUrl(sheetUrl()) ? 'online' : 'local';
    drawBoard();
  };
  function drawBoard() {
    const hasOnline = TJ.Online.validUrl(sheetUrl());
    $('#board-src').innerHTML = `<button class="${boardState.src === 'online' ? 'on' : ''}" data-src="online">🏫 Kelas (online)</button><button class="${boardState.src === 'local' ? 'on' : ''}" data-src="local">📱 HP ini</button>`;
    $('#board-period').innerHTML = [['today', '☀️ Harian'], ['week', '📅 Minggu ini'], ['all', '🌟 Semua']].map(([k, l]) => `<button class="${boardState.period === k ? 'on' : ''}" data-period="${k}">${l}</button>`).join('');
    const p = me();
    $('#board-kelas-wrap').hidden = !(boardState.src === 'online' && p.kelas);
    $('#board-kelas').checked = boardState.kelas;
    const list = $('#board-list');
    if (boardState.src === 'online') {
      if (!hasOnline) {
        list.innerHTML = '<div class="empty card">🏫 Papan peringkat kelas belum aktif.<br><small>Minta ustadz/ustadzah memasang URL Google Spreadsheet di menu ⚙️ Pengaturan, supaya kamu bisa berlomba dengan teman-teman dari HP masing-masing.</small></div>';
        return;
      }
      list.innerHTML = '<p class="empty">Memuat… ⏳</p>';
      const key = JSON.stringify(boardState);
      online.board(boardState.period, today(), boardState.kelas ? p.kelas : '').then(rows => {
        if (JSON.stringify(boardState) !== key || screen !== 'board') return;
        drawRows(rows.map(r => ({ name: r.name, kelas: r.kelas, avatar: r.avatar, points: r.points, isMe: r.name === p.name && (r.kelas || '') === (p.kelas || '') })));
      }).catch(err => { list.innerHTML = `<p class="empty">Gagal memuat 😕<br><small>${esc(err.message)}</small></p>`; });
    } else {
      drawRows(S.localBoard(st, boardState.period, today()).map(r => Object.assign(r, { isMe: r.id === p.id })));
    }
  }
  function drawRows(rows) {
    const medal = ['🥇', '🥈', '🥉'];
    $('#board-list').innerHTML = rows.length ? rows.map((r, k) => `
      <div class="board-row${k < 3 ? ' top top' + k : ''}${r.isMe ? ' me-row' : ''}">
        <span class="rank">${medal[k] || k + 1}</span>
        <span class="avatar-sm">${esc(r.avatar || '🙂')}</span>
        <span class="br-name"><b>${esc(r.name)}</b><small>${esc(r.kelas || '')}</small></span>
        <span class="br-pts">${r.points}</span>
      </div>`).join('')
      : `<p class="empty">${boardState.period === 'today' ? 'Belum ada yang menyelesaikan Tantangan Harian hari ini. Jadilah yang pertama! ☀️' : 'Belum ada skor. Yuk mulai murojaah! 🚀'}</p>`;
  }
  $('#board-src').addEventListener('click', e => { const b = e.target.closest('[data-src]'); if (!b) return; sfx.tap(); boardState.src = b.dataset.src; drawBoard(); });
  $('#board-period').addEventListener('click', e => { const b = e.target.closest('[data-period]'); if (!b) return; sfx.tap(); boardState.period = b.dataset.period; drawBoard(); });
  $('#board-kelas').addEventListener('change', e => { boardState.kelas = e.target.checked; drawBoard(); });

  /* ================= hafalanku ================= */
  renderers.hafalan = () => drawHafalan();
  function drawHafalan() {
    const p = me();
    $('#hafalan-list').innerHTML = ORDER.map(n => {
      const s = Q.SURAH[n]; const on = p.hafalan.includes(n); const m = S.surahMastery(p, n);
      const cls = m == null ? '' : m >= 80 ? 'm-good' : m >= 50 ? 'm-mid' : 'm-low';
      return `<button class="hafal-row${on ? ' on' : ''}" data-h="${n}" aria-pressed="${on}">
        <span class="hr-check">${on ? '✔' : ''}</span>
        <span class="hr-name"><b>${n}. ${esc(s.name)}</b><small>${esc(s.arti)} · ${s.ayat.length} ayat</small></span>
        <span class="hr-ar ar">${esc(s.ar)}</span>
        <span class="hr-m ${cls}">${m == null ? '–' : m + '%'}</span>
      </button>`;
    }).join('');
  }
  $('#hafalan-list').addEventListener('click', e => {
    const b = e.target.closest('[data-h]'); if (!b) return;
    sfx.tap(); const p = me(); const n = +b.dataset.h;
    p.hafalan = p.hafalan.includes(n) ? p.hafalan.filter(x => x !== n) : p.hafalan.concat(n);
    const nb = S.checkBadges(p, null); persist(); drawHafalan();
    nb.forEach(x => { toast(`🎉 Lencana baru: ${x.icon} ${x.name}`); sfx.win(); confetti(); });
  });
  $$('[data-hpick]').forEach(b => b.addEventListener('click', () => {
    sfx.tap(); const p = me();
    p.hafalan = b.dataset.hpick === 'all' ? Q.NUMS.slice() : [];
    const nb = S.checkBadges(p, null); persist(); drawHafalan();
    nb.forEach(x => toast(`🎉 Lencana baru: ${x.icon} ${x.name}`));
  }));

  /* ================= prestasi ================= */
  renderers.badges = () => {
    const p = me();
    const acc = p.answered ? Math.round(p.correct / p.answered * 100) : 0;
    const types = Q.TYPES.map(t => {
      const x = p.byType[t.id]; const v = x && x.a ? Math.round(x.c / x.a * 100) : null;
      return `<div class="type-stat"><span>${t.icon} ${t.name}</span><div class="meter"><i style="width:${v || 0}%;background:${t.color}"></i></div><b>${v == null ? '–' : v + '%'}</b></div>`;
    }).join('');
    const weak = Object.keys(p.weak).sort((a, b) => p.weak[b] - p.weak[a]).slice(0, 6).map(k => {
      const [n, i] = k.split(':').map(Number); if (!Q.SURAH[n] || !Q.SURAH[n].ayat[i]) return '';
      return `<li><span class="ar">${esc(Q.text(n, i))}</span><small>${esc(Q.SURAH[n].name)} · ayat ${i + 1}</small> ${audioBtn(n, i)}</li>`;
    }).join('');
    $('#badges-body').innerHTML = `
      <div class="stat-row">
        <div class="stat"><b>${p.sessions}</b><span>Latihan</span></div>
        <div class="stat"><b>${acc}%</b><span>Ketepatan</span></div>
        <div class="stat"><b>${p.daily.best}</b><span>🔥 Rekor hari</span></div>
      </div>
      <div class="card"><div class="step-title">🎖️ Lencana (${Object.keys(p.badges).length}/${S.BADGES.length})</div>
        <div class="badge-grid">${S.BADGES.map(b => `<div class="badge${p.badges[b.id] ? ' got' : ''}"><span class="b-icon">${b.icon}</span><b>${esc(b.name)}</b><small>${esc(b.desc)}</small></div>`).join('')}</div></div>
      <div class="card"><div class="step-title">📊 Ketepatan per jenis soal</div>${types}</div>
      ${weak ? `<div class="card"><div class="step-title">📝 Ayat yang sering tertukar</div><ul class="wrong-list">${weak}</ul></div>` : ''}`;
  };

  /* ================= pengaturan ================= */
  renderers.settings = () => {
    $('#set-font').value = st.settings.fontScale || 1;
    $('#set-sound').checked = !!st.settings.sound;
    $('#set-url').value = st.settings.sheetUrl || '';
    $('#set-url').placeholder = (window.TJ_CONFIG && window.TJ_CONFIG.SHEET_API_URL) ? 'Sudah diatur di config.js' : 'https://script.google.com/macros/s/.../exec';
    $('#font-preview').textContent = Q.text(112, 0);
    $('#url-msg').textContent = online.pending() ? `${online.pending()} skor menunggu dikirim.` : '';
  };
  $('#set-font').addEventListener('input', e => { st.settings.fontScale = +e.target.value; applyFont(); persist(); });
  $('#set-sound').addEventListener('change', e => { st.settings.sound = e.target.checked; persist(); sfx.tap(); });
  $('#edit-player').addEventListener('click', () => { editing = st.current; go('new'); });
  $('#delete-player').addEventListener('click', async () => {
    const p = me();
    if (await confirmBox(`Hapus pemain "${p.name}" beserta semua poinnya dari HP ini?`, 'Hapus', 'Batal')) {
      delete st.players[p.id]; st.current = null; persist(); go('players');
    }
  });
  $('#save-url').addEventListener('click', async () => {
    const u = $('#set-url').value.trim(); const msg = $('#url-msg');
    if (!u) { st.settings.sheetUrl = ''; persist(); msg.textContent = 'URL dihapus. Papan online memakai config.js (jika diisi).'; return; }
    msg.textContent = 'Mengetes koneksi… ⏳';
    try { await online.ping(u); st.settings.sheetUrl = u; persist(); msg.textContent = '✅ Terhubung! Papan peringkat kelas aktif.'; online.flush(); }
    catch (e) { msg.textContent = '❌ ' + e.message; }
  });
  $('#flush-btn').addEventListener('click', async () => {
    const r = await online.flush();
    $('#url-msg').textContent = TJ.Online.validUrl(sheetUrl()) ? `Terkirim ${r.sent}, tersisa ${r.left}.` : 'Papan online belum diatur.';
  });

  /* ================= mulai ================= */
  applyFont();
  window.addEventListener('online', () => online.flush());
  try { history.replaceState({ s: null }, ''); } catch (e) { /* */ }
  go(me() ? 'home' : 'players');
  if (TJ.Online.validUrl(sheetUrl())) online.flush();
  if ('serviceWorker' in navigator && /^https?:$/.test(location.protocol)) {
    navigator.serviceWorker.register('sw.js').catch(() => { /* offline tidak aktif */ });
  }
  // untuk tes
  window.TJ.App = { get run() { return run; }, get state() { return st; }, go };
})();
