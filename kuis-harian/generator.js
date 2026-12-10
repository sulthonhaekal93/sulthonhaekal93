/* Mesin soal Kebun Kuis Harian.
   - window.Q        : pembuat objek soal (dipakai file soal-*.js)
   - window.BANK.tahap(kel, materi, tahap) : 20 soal dasar untuk satu tahap
     Literasi  : bacaan + soal (urut sesuai bacaan)
     Numerasi  : 5 soal tulisan tangan + 15 soal hitung acak (angka selalu baru)
     Bahasa, Rukun Iman & Islam, Adab : 5 soal tulisan tangan + 15 soal dari bank kosakata/fakta */
(function () {
  const Q = window.Q = {
    pg: (q, o, b) => ({ t: "pg", q, o, a: 0, b }),
    bs: (q, a, b) => ({ t: "bs", q, a: !!a, b }),
    isi: (q, a, b) => ({ t: "isi", q, a: String(a), b }),
    urut: (q, o, b) => ({ t: "urut", q, o, b }),
    pas: (q, p, b) => ({ t: "pas", q, p, b }),
    acak: (q, a) => ({ t: "acak", q, a }),
  };
  const { pg, bs, isi, urut, pas, acak } = Q;

  /* ---------- alat bantu ---------- */
  const R = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
  const pick = a => a[Math.floor(Math.random() * a.length)];
  const shuf = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const uniq = a => a.filter((v, i) => a.indexOf(v) === i);
  const fmt = n => (n < 0 ? "−" : "") + String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
  const par = n => n < 0 ? "(" + fmt(n) + ")" : fmt(n);
  const ans = n => uniq([String(n), fmt(n).replace("−", "-")]).join("|");
  const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
  const lcm = (a, b) => a / gcd(a, b) * b;
  const frac = (n, d) => { const g = gcd(n, d); return (n / g) + "/" + (d / g); };
  const dec = (v, k = 1) => { const s = (v / Math.pow(10, k)).toFixed(k).replace(/0+$/, "").replace(/\.$/, ""); return s.replace(".", ","); };
  const decAns = (v, k = 1) => { const s = dec(v, k); return uniq([s, s.replace(",", ".")]).join("|"); };
  const NAMA = ["Ani", "Budi", "Citra", "Dodi", "Eka", "Fajar", "Gita", "Hasan", "Intan", "Joko", "Laila", "Rafi", "Salma", "Tono", "Umar", "Zahra"];
  const BENDA = ["kelereng", "permen", "pensil", "buku", "kue", "apel", "stiker", "balon"];

  function near(a, k = 3, neg = false) {
    const c = shuf([1, -1, 2, -2, 10, -10, 3, -3, 5, -5, 20, 100].map(d => a + d)).filter(v => v !== a && (neg || v >= 0));
    return uniq(c).slice(0, k);
  }
  const pgN = (q, a, ds) => pg(q, [fmt(a)].concat(uniq((ds || near(a, 3, a < 0)).filter(v => v !== a)).slice(0, 3).map(fmt)));
  const isiN = (q, a) => isi(q, ans(a));
  const bsEq = (e, a) => { const ok = Math.random() < 0.5; let v = a; if (!ok) v = pick(near(a, 4, a < 0)); return bs(`${e} = ${fmt(v)}`, v === a); };
  function pasOps(title, make, k = 4) {
    const items = []; let guard = 0;
    while (items.length < k && guard++ < 80) { const [e, a] = make(); if (!items.some(x => x[1] === a || x[0] === e)) items.push([e, a]); }
    return pas(title, items.map(([e, a]) => [e, typeof a === "number" ? fmt(a) : a]));
  }
  function urutN(title, gen, desc, k = 4) {
    const s = []; let guard = 0;
    while (s.length < k && guard++ < 80) { const v = gen(); if (!s.includes(v)) s.push(v); }
    s.sort((a, b) => desc ? b - a : a - b);
    return urut(title, s.map(fmt));
  }
  const pgS = (q, right, wrong) => pg(q, uniq([right].concat(wrong)).slice(0, 4));

  /* ---------- Numerasi ---------- */
  const add = (lo, hi, max) => () => { const a = R(lo, hi), b = R(lo, Math.max(lo, Math.min(hi, max - a))); return [`${a} + ${b}`, a + b]; };
  const sub = (lo, hi) => () => { const a = R(lo + 1, hi), b = R(lo, a - 1); return [`${a} − ${b}`, a - b]; };
  const mul = (as, bmax) => () => { const a = pick(as), b = R(1, bmax); return [`${a} × ${b}`, a * b]; };

  const NUM = {
    benih: [
      [ // Tahap 1: bilangan sampai 20, + dan − sampai 10
        () => { const n = R(3, 9), e = pick(["🍎", "⭐", "🐟", "🌸", "🎈", "🍌"]); return pgN(`Ada berapa gambar? ${e.repeat(n)}`, n, near(n).filter(v => v > 0)); },
        () => { const [e, a] = add(1, 6, 10)(); return isiN(`${e} = ?`, a); },
        () => { const [e, a] = sub(1, 10)(); return isiN(`${e} = ?`, a); },
        () => { const n = R(1, 18); return pgN(`Bilangan sesudah ${n} adalah ....`, n + 1, [n - 1, n + 2, n].filter(v => v >= 0)); },
        () => { const n = R(2, 19); return pgN(`Bilangan sebelum ${n} adalah ....`, n - 1, [n + 1, n - 2, n].filter(v => v >= 0)); },
        () => { let a = R(1, 20), b = R(1, 20); if (a === b) b = a === 20 ? 19 : a + 1; return bs(`${a} lebih besar dari ${b}.`, a > b); },
        () => urutN("Urutkan dari yang terkecil!", () => R(1, 20)),
        () => pasOps("Pasangkan soal dengan jawabannya!", add(1, 6, 10)),
        () => { const [e, a] = add(1, 5, 10)(); return pgN(`${e} = ....`, a); },
        () => { const nm = pick(NAMA), it = pick(BENDA), a = R(2, 6), b = R(1, 10 - a); return isiN(`${nm} punya ${a} ${it}. Ia diberi ${b} ${it} lagi. Berapa ${it} ${nm} sekarang?`, a + b); },
        () => { const nm = pick(NAMA), it = pick(BENDA), a = R(5, 10), b = R(1, a - 1); return isiN(`${nm} punya ${a} ${it}. Sebanyak ${b} ${it} diberikan kepada adik. Berapa sisa ${it} ${nm}?`, a - b); },
      ],
      [ // Tahap 2: sampai 20 dan 50
        () => { const [e, a] = add(2, 12, 20)(); return isiN(`${e} = ?`, a); },
        () => { const [e, a] = sub(2, 20)(); return isiN(`${e} = ?`, a); },
        () => { const a = R(2, 10), c = R(a + 2, 20); return isiN(`${a} + ... = ${c}`, c - a); },
        () => { const n = R(11, 49), t = Math.floor(n / 10), u = n % 10; return pgS(`Bilangan ${n} terdiri dari ....`, `${t} puluhan ${u} satuan`, [`${u} puluhan ${t} satuan`, `${t + 1} puluhan ${u} satuan`, `${t} puluhan ${u === 9 ? 8 : u + 1} satuan`, `${t} puluhan ${t} satuan`]); },
        () => { const st = pick([2, 5, 10]), s = R(1, 10), q = [0, 1, 2, 3].map(i => s + i * st); return isiN(`Lanjutkan pola bilangan: ${q.join(", ")}, ...`, s + 4 * st); },
        () => urutN("Urutkan dari yang terbesar!", () => R(1, 50), true),
        () => pasOps("Pasangkan soal dengan jawabannya!", sub(2, 20)),
        () => { const nm = pick(NAMA), it = pick(BENDA), a = R(8, 15), b = R(2, 9); return isiN(`${nm} punya ${a} ${it}. Kakak memberi ${b} ${it} lagi. Berapa ${it} ${nm} sekarang?`, a + b); },
        () => { const [e, a] = add(3, 12, 20)(); return bsEq(e, a); },
        () => { const s = uniq([R(10, 50), R(10, 50), R(10, 50), R(10, 50)]); const m = Math.max(...s); return pgS("Bilangan yang paling besar adalah ....", String(m), s.filter(v => v !== m).map(String).concat([String(Math.min(...s) - 1)])); },
      ],
      [ // Tahap 3: sampai 100
        () => { const ta = R(1, 7), tb = R(1, 8 - ta), ua = R(0, 5), ub = R(0, 9 - ua), a = ta * 10 + ua, b = tb * 10 + ub; return isiN(`${a} + ${b} = ?`, a + b); },
        () => { let a, b; do { a = R(15, 59); b = R(15, 99 - a); } while ((a % 10) + (b % 10) < 10 || a + b > 99); return isiN(`${a} + ${b} = ?`, a + b); },
        () => { const a = R(30, 99), b = R(10, a - 5); return isiN(`${a} − ${b} = ?`, a - b); },
        () => { let t, u; do { t = R(2, 9); u = R(1, 9); } while (t === u); const n = t * 10 + u; return pgS(`Nilai angka ${t} pada bilangan ${n} adalah ....`, String(t * 10), [String(t), String(n), String(u * 10)]); },
        () => { const n = R(10, 99); return bs(`${n} adalah bilangan genap.`, n % 2 === 0); },
        () => urutN("Urutkan dari yang terkecil!", () => R(10, 100)),
        () => pasOps("Pasangkan soal dengan jawabannya!", () => { const a = R(1, 6), b = R(1, 9 - a); return [`${a * 10} + ${b * 10}`, (a + b) * 10]; }),
        () => { const nm = pick(NAMA), a = R(30, 70), b = R(10, 29); return isiN(`Di kebun ada ${a} pohon. ${nm} menanam ${b} pohon lagi. Berapa jumlah pohon sekarang?`, a + b); },
        () => { const a = R(40, 90), b = R(10, 35); return isiN(`Di kelas ada ${a} buku. Sebanyak ${b} buku dipinjam. Berapa buku yang tersisa?`, a - b); },
        () => { const s = uniq([R(10, 99), R(10, 99), R(10, 99), R(10, 99)]); const m = Math.min(...s); return pgS("Bilangan yang paling kecil adalah ....", String(m), s.filter(v => v !== m).map(String).concat([String(Math.max(...s) + 1)])); },
        () => { const st = pick([3, 4, 5, 10]), s = R(2, 20), q = [0, 1, 2, 3].map(i => s + i * st); return isiN(`Lanjutkan pola bilangan: ${q.join(", ")}, ...`, s + 4 * st); },
      ],
      [ // Tahap 4: perkalian dasar, pembagian, uang, jam
        () => { const [e, a] = mul([2, 3, 4, 5, 10], 10)(); return isiN(`${e} = ?`, a); },
        () => { const n = R(2, 5), k = R(2, 5); return pgS(`${Array(k).fill(n).join(" + ")} sama dengan ....`, `${k} × ${n}`, [`${k} + ${n}`, `${k + 1} × ${n}`, `${k} × ${n + 1}`]); },
        () => { const k = R(2, 5), e = R(2, 5); return isiN(`${k * e} permen dibagi sama rata kepada ${k} anak. Berapa permen yang didapat setiap anak?`, e); },
        () => { const a = R(1, 5) * 1000, b = R(1, 5) * 1000; return isi(`Rp${fmt(a)} + Rp${fmt(b)} = Rp ....`, uniq([String(a + b), fmt(a + b), "rp" + fmt(a + b)]).join("|")); },
        () => { const h = R(1, 11); return pgS(`Jarum pendek menunjuk angka ${h} dan jarum panjang menunjuk angka 12. Pukul berapa?`, `Pukul ${h}`, [`Pukul 12`, `Pukul ${h + 1}`, `Pukul ${h === 1 ? 6 : h - 1}`]); },
        () => { const h = R(1, 11); return pgS(`Jarum pendek di antara angka ${h} dan ${h + 1}, jarum panjang menunjuk angka 6. Pukul berapa?`, `Pukul ${h} lewat 30 menit`, [`Pukul ${h + 1} lewat 30 menit`, `Pukul 6`, `Pukul ${h}`]); },
        () => pasOps("Pasangkan perkalian dengan hasilnya!", mul([2, 3, 4, 5], 10)),
        () => { const [e, a] = mul([2, 5, 10], 10)(); return bsEq(e, a); },
        () => { const k = R(2, 6), n = R(2, 6); return isiN(`Ada ${k} kotak. Setiap kotak berisi ${n} kue. Berapa jumlah kue seluruhnya?`, k * n); },
        () => { const a = R(20, 60), b = R(5, 19), c = R(2, 9); return isiN(`${a} + ${b} − ${c} = ?`, a + b - c); },
      ],
    ],
    tunas: [
      [ // Tahap 1: bilangan ribuan, + dan − tiga angka, pembulatan
        () => { const a = R(100, 599), b = R(100, 399); return isiN(`${a} + ${b} = ?`, a + b); },
        () => { const a = R(300, 999), b = R(100, a - 50); return isiN(`${a} − ${b} = ?`, a - b); },
        () => { let n, d; do { n = R(1000, 9999); d = String(n).split(""); } while (uniq(d).length < 4); const i = R(0, 3), nm = ["Ribuan", "Ratusan", "Puluhan", "Satuan"]; return pgS(`Nilai tempat angka ${d[i]} pada bilangan ${fmt(n)} adalah ....`, nm[i], nm.filter((_, j) => j !== i)); },
        () => { let n, d; do { n = R(1000, 9999); d = String(n).split(""); } while (uniq(d).length < 4 || d.includes("0")); const i = R(0, 3), v = +d[i] * Math.pow(10, 3 - i); return pgN(`Nilai angka ${d[i]} pada bilangan ${fmt(n)} adalah ....`, v, [0, 1, 2, 3].filter(j => j !== i).map(j => +d[i] * Math.pow(10, 3 - j))); },
        () => { let n; do { n = R(101, 999); } while (n % 10 === 0); const r = Math.round(n / 10) * 10; return pgN(`${n} dibulatkan ke puluhan terdekat menjadi ....`, r, uniq([r + 10, r - 10, Math.round(n / 100) * 100, n - n % 10 === r ? r + 10 : n - n % 10]).filter(v => v !== r)); },
        () => { let n; do { n = R(1001, 9999); } while (n % 100 === 0); const r = Math.round(n / 100) * 100; return pgN(`${fmt(n)} dibulatkan ke ratusan terdekat menjadi ....`, r, [r + 100, r - 100, Math.round(n / 1000) * 1000].filter(v => v !== r)); },
        () => urutN("Urutkan dari yang terkecil!", () => R(1000, 9999)),
        () => { const a = R(1000, 9999), d = String(a).split(""); const b = +[d[0], d[2], d[1], d[3]].join("") === a ? a + 10 : +[d[0], d[2], d[1], d[3]].join(""); return bs(`${fmt(a)} lebih besar dari ${fmt(b)}.`, a > b); },
        () => pasOps("Pasangkan soal dengan jawabannya!", () => { const a = R(1, 5), b = R(1, 9 - a); return [`${a * 100} + ${b * 100}`, (a + b) * 100]; }),
        () => { const a = R(120, 480), b = R(110, 390); return isiN(`Perpustakaan punya ${a} buku cerita dan ${b} buku pelajaran. Berapa jumlah bukunya?`, a + b); },
        () => { const a = R(500, 950), b = R(120, 450); return isiN(`Panitia menyiapkan ${a} kursi. Sebanyak ${b} kursi sudah diduduki. Berapa kursi yang masih kosong?`, a - b); },
      ],
      [ // Tahap 2: perkalian dan pembagian
        () => { const [e, a] = mul([6, 7, 8, 9], 10)(); return isiN(`${e} = ?`, a); },
        () => { const a = R(12, 49), b = R(2, 9); return isiN(`${a} × ${b} = ?`, a * b); },
        () => { const b = R(2, 9), q = R(2, 10); return isiN(`${b * q} : ${b} = ?`, q); },
        () => { const a = R(3, 9), b = R(3, 9); return isiN(`... × ${b} = ${a * b}`, a); },
        () => pasOps("Pasangkan perkalian dengan hasilnya!", mul([6, 7, 8, 9], 9)),
        () => { const k = R(3, 9), n = R(12, 30); return isiN(`Setiap kotak berisi ${n} pensil. Berapa pensil dalam ${k} kotak?`, k * n); },
        () => { const k = R(3, 8), n = R(4, 12); return isiN(`${k * n} buku dibagi sama banyak ke ${k} rak. Berapa buku di setiap rak?`, n); },
        () => { const [e, a] = mul([6, 7, 8, 9], 10)(); return bsEq(e, a); },
        () => { const b = R(3, 9), q = R(3, 9); return pgN(`${b * q} : ${b} = ....`, q); },
        () => { const a = R(2, 9), b = R(2, 9), c = R(2, 20); return isiN(`${a} × ${b} + ${c} = ?`, a * b + c); },
      ],
      [ // Tahap 3: pecahan, keliling, luas, satuan
        () => { const d = R(5, 9), ns = shuf(Array.from({ length: d - 1 }, (_, i) => i + 1)).slice(0, 4), m = Math.max(...ns); return pgS("Pecahan yang paling besar adalah ....", `${m}/${d}`, ns.filter(v => v !== m).map(v => `${v}/${d}`)); },
        () => { const [n, d] = pick([[1, 2], [1, 3], [2, 3], [1, 4], [3, 4], [2, 5]]), k = R(2, 4); return pgS(`Pecahan yang senilai dengan ${n}/${d} adalah ....`, `${n * k}/${d * k}`, [`${n + k}/${d + k}`, `${n}/${d * k}`, `${n * k}/${d}`]); },
        () => { const d = R(5, 12), a = R(1, d - 2), b = R(1, d - 1 - a); return isi(`${a}/${d} + ${b}/${d} = ? (tulis dalam bentuk a/b)`, uniq([frac(a + b, d), `${a + b}/${d}`]).join("|")); },
        () => { const s = R(3, 15); return isiN(`Keliling persegi dengan sisi ${s} cm adalah ... cm.`, 4 * s); },
        () => { const s = R(3, 12); return isiN(`Luas persegi dengan sisi ${s} cm adalah ... cm².`, s * s); },
        () => { const p = R(5, 15), l = R(2, p - 1); return isiN(`Luas persegi panjang dengan panjang ${p} cm dan lebar ${l} cm adalah ... cm².`, p * l); },
        () => { const p = R(5, 15), l = R(2, p - 1); return isiN(`Keliling persegi panjang dengan panjang ${p} cm dan lebar ${l} cm adalah ... cm.`, 2 * (p + l)); },
        () => { const [a, b, f] = pick([["m", "cm", 100], ["jam", "menit", 60], ["kg", "g", 1000], ["menit", "detik", 60], ["hari", "jam", 24], ["minggu", "hari", 7]]), n = R(2, 9); return isiN(`${n} ${a} = ... ${b}`, n * f); },
        () => { const ds = shuf([2, 3, 4, 5, 6, 8, 10]).slice(0, 4).sort((x, y) => y - x); return urut("Urutkan pecahan dari yang terkecil!", ds.map(d => `1/${d}`)); },
        () => pasOps("Pasangkan satuan yang sama nilainya!", () => { const [a, b, f] = pick([["m", "cm", 100], ["jam", "menit", 60], ["kg", "g", 1000], ["hari", "jam", 24]]), n = R(2, 5); return [`${n} ${a}`, `${fmt(n * f)} ${b}`]; }),
      ],
      [ // Tahap 4: KPK, FPB, faktor, kelipatan, desimal, waktu
        () => { let a, b; do { a = R(2, 12); b = R(2, 12); } while (a === b); return isiN(`KPK dari ${a} dan ${b} adalah ....`, lcm(a, b)); },
        () => { const g = R(2, 9); let m, n; do { m = R(2, 6); n = R(2, 6); } while (m === n || gcd(m, n) !== 1); return isiN(`FPB dari ${g * m} dan ${g * n} adalah ....`, g); },
        () => { const n = pick([12, 16, 18, 20, 24, 30, 36]), fs = []; for (let i = 2; i < n; i++) if (n % i === 0) fs.push(i); const f = pick(fs), non = shuf(Array.from({ length: n - 3 }, (_, i) => i + 2).filter(v => n % v)).slice(0, 3); return pgN(`Bilangan berikut yang merupakan faktor dari ${n} adalah ....`, f, non); },
        () => { const k = R(3, 9), m = k * R(3, 9), non = shuf([m + 1, m - 1, m + 2, m - 2, m + k + 1].filter(v => v % k)).slice(0, 3); return pgN(`Bilangan berikut yang merupakan kelipatan ${k} adalah ....`, m, non); },
        () => { const a = R(11, 59), b = R(11, 39); return isi(`${dec(a)} + ${dec(b)} = ?`, decAns(a + b)); },
        () => { const vs = uniq([R(10, 99), R(10, 99), R(1, 9) * 10, R(10, 99)]).slice(0, 4), m = Math.max(...vs); return pgS("Bilangan desimal yang paling besar adalah ....", dec(m, 2), vs.filter(v => v !== m).map(v => dec(v, 2))); },
        () => { let a, b; do { a = R(3, 10); b = R(3, 10); } while (a === b || lcm(a, b) === a * b && a * b > 60); return isiN(`Lampu merah berkedip setiap ${a} detik dan lampu biru setiap ${b} detik. Jika sekarang keduanya berkedip bersamaan, setelah berapa detik keduanya berkedip bersamaan lagi?`, lcm(a, b)); },
        () => { const g = R(3, 8); let m, n; do { m = R(2, 6); n = R(2, 6); } while (m === n || gcd(m, n) !== 1); return isiN(`Ibu punya ${g * m} apel dan ${g * n} jeruk. Buah dibagikan ke dalam kantong dengan isi yang sama banyak. Berapa kantong paling banyak yang dapat dibuat?`, g); },
        () => { const h = R(6, 10), m = pick([0, 15, 30, 45]), d = pick([25, 35, 40, 50, 75]); const t = h * 60 + m + d, f = x => `${String(Math.floor(x / 60)).padStart(2, "0")}.${String(x % 60).padStart(2, "0")}`; return pgS(`Andi berangkat pukul ${f(h * 60 + m)}. Perjalanan memakan waktu ${d} menit. Andi tiba pukul ....`, f(t), [f(t + 10), f(t - 10), f(t + 60)]); },
        () => pasOps("Pasangkan dengan KPK-nya!", () => { const a = R(2, 6), b = R(a + 1, 9); return [`KPK ${a} dan ${b}`, lcm(a, b)]; }),
      ],
    ],
    bunga: [
      [ // Tahap 1: bilangan besar, bilangan bulat negatif, operasi campuran
        () => { const a = R(1000, 2499), b = R(2, 4); return isiN(`${fmt(a)} × ${b} = ?`, a * b); },
        () => { const b = R(2, 9), q = R(120, 999); return isiN(`${fmt(b * q)} : ${b} = ?`, q); },
        () => { const a = R(-15, -1), b = R(1, 20); return isiN(`${fmt(a)} + ${b} = ?`, a + b); },
        () => { const a = R(-10, 10), b = R(1, 15); return isiN(`${fmt(a)} − ${b} = ?`, a - b); },
        () => { const a = R(-10, 10), b = R(1, 12); return isiN(`${fmt(a)} − ${par(-b)} = ?`, a + b); },
        () => { const a = R(2, 20), b = R(2, 9), c = R(2, 9); return isiN(`${a} + ${b} × ${c} = ?`, a + b * c); },
        () => { const a = R(2, 12), b = R(2, 9), c = R(2, 6); return isiN(`(${a} + ${b}) × ${c} = ?`, (a + b) * c); },
        () => { const a = R(2, 12), b = R(2, 9), c = R(2, 9), ok = Math.random() < 0.5; return bs(`${a} + ${b} × ${c} = ${ok ? a + b * c : (a + b) * c}`, ok); },
        () => urutN("Urutkan bilangan bulat dari yang terkecil!", () => R(-12, 12)),
        () => pasOps("Pasangkan soal dengan jawabannya!", () => { const a = R(-9, -1), b = R(1, 12); return [`${fmt(a)} + ${b}`, a + b]; }),
        () => { const a = R(-8, -1), b = R(3, 12); return isiN(`Suhu di puncak gunung pada pagi hari ${fmt(a)}°C. Siang hari suhunya naik ${b}°C. Berapa derajat suhu siang hari?`, a + b); },
      ],
      [ // Tahap 2: pecahan, desimal, persen
        () => { let n1, d1, n2, d2; do { d1 = pick([2, 3, 4, 5, 6, 8]); d2 = pick([2, 3, 4, 5, 6, 8, 10]); n1 = R(1, d1 - 1); n2 = R(1, d2 - 1); } while (d1 === d2 || n1 * d2 + n2 * d1 >= d1 * d2); return isi(`${n1}/${d1} + ${n2}/${d2} = ? (tulis pecahan paling sederhana)`, frac(n1 * d2 + n2 * d1, d1 * d2)); },
        () => { let n1, d1, n2, d2; do { d1 = pick([2, 3, 4, 5, 6, 8]); d2 = pick([2, 3, 4, 5, 6, 8, 10]); n1 = R(1, d1 - 1); n2 = R(1, d2 - 1); } while (d1 === d2 || n1 * d2 - n2 * d1 <= 0); return isi(`${n1}/${d1} − ${n2}/${d2} = ? (tulis pecahan paling sederhana)`, frac(n1 * d2 - n2 * d1, d1 * d2)); },
        () => { const T = [["0,5", "1/2"], ["0,25", "1/4"], ["0,75", "3/4"], ["0,2", "1/5"], ["0,4", "2/5"], ["0,6", "3/5"], ["0,8", "4/5"], ["0,125", "1/8"]], s = shuf(T); return pgS(`${s[0][0]} dalam bentuk pecahan paling sederhana adalah ....`, s[0][1], s.slice(1, 4).map(x => x[1])); },
        () => { const p = pick([10, 20, 25, 50, 75]), n = 20 * R(1, 25); return isiN(`${p}% dari ${fmt(n)} adalah ....`, p * n / 100); },
        () => { const T = shuf([["1/2", "50%"], ["1/4", "25%"], ["3/4", "75%"], ["1/5", "20%"], ["2/5", "40%"], ["1/10", "10%"], ["3/5", "60%"]]).slice(0, 4); return pas("Pasangkan pecahan dengan persennya!", T); },
        () => { const d = pick([2, 3, 4, 5, 6, 8]), n = R(1, d - 1), k = d * R(2, 6); return isiN(`${n}/${d} × ${k} = ?`, n * k / d); },
        () => { const T = [["1/2", "50%"], ["1/4", "25%"], ["3/4", "75%"], ["1/5", "20%"], ["2/5", "40%"], ["1/10", "10%"]], a = pick(T), ok = Math.random() < 0.5, b = ok ? a : pick(T.filter(x => x !== a)); return bs(`Pecahan ${a[0]} sama dengan ${b[1]}.`, ok); },
        () => { const p = pick([20, 25, 40, 50]), n = 20 * R(2, 10); return isiN(`Di kelas ada ${n} siswa. Sebanyak ${p}% siswa memakai kacamata. Berapa siswa yang memakai kacamata?`, p * n / 100); },
        () => { const a = R(101, 899), b = R(101, 899); return isi(`${dec(a, 2)} + ${dec(b, 2)} = ?`, decAns(a + b, 2)); },
        () => urut("Urutkan dari yang terkecil!", shuf([["0,3", 30], ["1/2", 50], ["0,75", 75], ["1/5", 20], ["40%", 40], ["9/10", 90]]).slice(0, 4).sort((x, y) => x[1] - y[1]).map(x => x[0])),
      ],
      [ // Tahap 3: pangkat, akar, bangun datar dan ruang
        () => { const n = R(11, 25); return isiN(`${n}² = ?`, n * n); },
        () => { const n = R(2, 10); return isiN(`${n}³ = ?`, n * n * n); },
        () => { const n = R(4, 25); return isiN(`√${n * n} = ?`, n); },
        () => { const n = R(2, 10); return pgN(`Akar pangkat tiga dari ${fmt(n * n * n)} adalah ....`, n, near(n).filter(v => v > 0)); },
        () => { const a = 2 * R(2, 10), t = R(3, 15); return isiN(`Luas segitiga dengan alas ${a} cm dan tinggi ${t} cm adalah ... cm².`, a * t / 2); },
        () => { const r = pick([7, 14, 21]); return isiN(`Luas lingkaran dengan jari-jari ${r} cm (π = 22/7) adalah ... cm².`, 22 * r * r / 7); },
        () => { const d = pick([7, 14, 21, 28, 35]); return isiN(`Keliling lingkaran dengan diameter ${d} cm (π = 22/7) adalah ... cm.`, 22 * d / 7); },
        () => { const s = R(2, 12); return isiN(`Volume kubus dengan panjang rusuk ${s} cm adalah ... cm³.`, s * s * s); },
        () => { const p = R(4, 12), l = R(2, 8), t = R(2, 10); return isiN(`Volume balok dengan panjang ${p} cm, lebar ${l} cm, dan tinggi ${t} cm adalah ... cm³.`, p * l * t); },
        () => pasOps("Pasangkan bilangan berpangkat dengan hasilnya!", () => { const n = R(2, 15); return [`${n}²`, n * n]; }),
        () => { const n = R(3, 12), ok = Math.random() < 0.5; return bs(`${n}² = ${ok ? n * n : n * 2}`, ok); },
      ],
      [ // Tahap 4: statistika, kecepatan, skala, perbandingan, diskon
        () => { let d; do { d = [R(-12, 12), R(-12, 12), R(-12, 12), R(-12, 12)]; d.push(-d.reduce((a, b) => a + b, 0)); } while (Math.abs(d[4]) > 15); const m = R(70, 85); return isiN(`Nilai ulangan 5 anak: ${shuf(d.map(x => m + x)).join(", ")}. Berapa nilai rata-ratanya?`, m); },
        () => { const md = R(5, 9), others = shuf([4, 5, 6, 7, 8, 9, 10].filter(v => v !== md)).slice(0, 4), data = shuf([md, md, md].concat(others)); return pgS(`Modus dari data ${data.join(", ")} adalah ....`, String(md), others.slice(0, 3).map(String)); },
        () => { const d = uniq([R(50, 99), R(50, 99), R(50, 99), R(50, 99), R(50, 99)]); while (d.length < 5) d.push(d[d.length - 1] + 1); const s = d.slice().sort((a, b) => a - b); return isiN(`Nilai tengah (median) dari data ${d.join(", ")} adalah ....`, s[2]); },
        () => { const v = pick([40, 50, 60, 70, 80]), t = R(2, 5); return isiN(`Mobil melaju dengan kecepatan rata-rata ${v} km/jam selama ${t} jam. Jarak yang ditempuh adalah ... km.`, v * t); },
        () => { const v = pick([40, 50, 60, 70, 80]), t = R(2, 5); return isiN(`Sebuah bus menempuh jarak ${v * t} km dalam ${t} jam. Kecepatan rata-ratanya ... km/jam.`, v); },
        () => { const v = pick([40, 50, 60, 75]), t = R(2, 5); return isiN(`Jarak ${v * t} km ditempuh dengan kecepatan rata-rata ${v} km/jam. Waktu tempuhnya ... jam.`, t); },
        () => { const k = pick([100000, 200000, 250000, 500000]), c = R(2, 9), km = c * k / 100000; return pgS(`Pada peta berskala 1 : ${fmt(k)}, jarak dua kota ${c} cm. Jarak sebenarnya adalah ....`, `${dec(km * 10)} km`, [`${dec(km * 100)} km`, `${dec(km)} km`, `${fmt(c * k / 100)} m`]); },
        () => { const h = R(5, 30) * 10000, p = pick([10, 20, 25, 50]), v = h * (100 - p) / 100; return isi(`Harga sepatu Rp${fmt(h)} mendapat diskon ${p}%. Berapa rupiah yang harus dibayar? (tulis angka saja)`, uniq([String(v), fmt(v), "rp" + fmt(v)]).join("|")); },
        () => { const [a, b] = pick([[2, 3], [3, 4], [1, 2], [2, 5], [3, 5]]), k = R(2, 8), nm = shuf(NAMA); return isiN(`Perbandingan kelereng ${nm[0]} dan ${nm[1]} adalah ${a} : ${b}. Jumlah kelereng mereka ${(a + b) * k}. Berapa kelereng ${nm[0]}?`, a * k); },
        () => { const q = pick([10, 20, 25, 40, 50]), t = R(4, 20); return isiN(`Bak berisi ${fmt(q * t)} liter diisi air ${q} liter per menit. Bak akan penuh dalam waktu ... menit.`, t); },
      ],
    ],
  };

  function numGen(kel, t, n) {
    const makers = (NUM[kel] || [])[t - 1] || [];
    const out = [], seen = new Set();
    let round = shuf(makers), guard = 0;
    while (out.length < n && makers.length && guard++ < n * 20) {
      if (!round.length) round = shuf(makers);
      try { const q = round.pop()(); const key = q.t + q.q + JSON.stringify(q.o || q.p || ""); if (!seen.has(key)) { seen.add(key); out.push(q); } } catch (e) { }
    }
    return out;
  }

  /* ---------- Bahasa, Iman, Adab dari bank relasi ---------- */
  const disp = s => String(s).split("|")[0];
  const low = s => /^[A-Z][a-z]/.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
  const fill = (t, X, Y) => t.replace(/\{X\}/g, disp(X)).replace(/\{Y\}/g, disp(Y)).replace(/\{x\}/g, low(disp(X))).replace(/\{y\}/g, low(disp(Y))).replace(/\.\.$/, ".").replace(/\.\.\"$/, ".\"");
  const cap = s => s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();

  function relItems(c) {
    const P = c.swap ? c.p.map(([a, b]) => [b, a]) : c.p;
    const out = [];
    if (c.baku) {
      P.forEach(([ok, w1, w2]) => {
        const others = P.filter(x => x[0] !== ok).map(x => x[1]);
        const f = pick(["pg", "pg", "bs", "isi"]);
        if (f === "pg") out.push(pg("Kata baku yang benar adalah ....", [ok, w1, w2, pick(others)]));
        else if (f === "bs") { const right = Math.random() < 0.5; out.push(bs(`Penulisan kata \"${right ? ok : w1}\" sudah baku.`, right)); }
        else out.push(isi(`Bentuk baku dari kata \"${w1}\" adalah ....`, ok.toLowerCase()));
      });
      return { items: out, pas: null };
    }
    const Ys = P.map(p => disp(p[1])), Xs = P.map(p => disp(p[0]));
    const uniqY = uniq(Ys).length === Ys.length, uniqX = uniq(Xs).length === Xs.length;
    P.forEach(([X, Y]) => {
      const fm = [];
      if (c.acak) fm.push("acak", "acak", "f");
      else {
        fm.push("f");
        if (c.b && uniqY && uniqX) fm.push("b");
        if (c.bs && uniq(Ys).length > 1) fm.push("bs");
        if (c.isi === "f") fm.push("isif");
        if (c.isi === "b" && uniqX) fm.push("isib");
      }
      const f = pick(fm);
      const otherY = uniq(Ys.filter(y => y !== disp(Y))), otherX = uniq(Xs.filter(x => x !== disp(X)));
      if (f === "acak") out.push(acak(disp(X), disp(Y).toUpperCase()));
      else if (f === "f" && otherY.length) out.push(pg(fill(c.f, X, Y), [c.acak ? cap(disp(Y)) : disp(Y)].concat(shuf(otherY).slice(0, 3).map(v => c.acak ? cap(v) : v))));
      else if (f === "b") out.push(pg(fill(c.b, X, Y), [disp(X)].concat(shuf(otherX).slice(0, 3))));
      else if (f === "bs") { const ok = Math.random() < 0.5; out.push(bs(fill(c.bs, X, ok ? Y : pick(otherY)), ok)); }
      else if (f === "isif") out.push(isi(fill(c.f, X, Y), String(Y).toLowerCase()));
      else if (f === "isib") out.push(isi(fill(c.b, X, Y), String(X).toLowerCase()));
    });
    let pasQ = null;
    if (c.pas) {
      const cand = []; shuf(P).forEach(p => { if (!cand.some(q => disp(q[1]) === disp(p[1]) || disp(q[0]) === disp(p[0]))) cand.push(p); });
      if (cand.length >= 3) pasQ = pas(c.pas, cand.slice(0, 4).map(([a, b]) => [disp(a), disp(b)]));
    }
    return { items: out, pas: pasQ };
  }

  function relGen(kel, mid, t, n) {
    const cats = ((window.SOAL_RELASI || {})[kel] || {})[mid] || [];
    const order = cats.filter(c => c.l === t).concat(cats.filter(c => c.l < t).sort((a, b) => b.l - a.l), cats.filter(c => c.l > t));
    const out = [], pasList = [];
    for (const c of order) {
      const { items, pas: p } = relItems(c);
      if (p) pasList.push(p);
      out.push(...shuf(items));
      if (out.length >= n + 4 && c.l !== t) break;
    }
    const nPas = Math.min(2, pasList.length);
    return shuf(pasList.slice(0, nPas).concat(out.slice(0, n - nPas)));
  }

  /* ---------- satu tahap = 20 soal ---------- */
  const N_TAHAP = 4, PER_TAHAP = 20;
  function tahap(kel, mid, t) {
    if (mid === "lit") {
      const sets = ((window.SOAL_LITERASI || {})[kel] || [])[t - 1] || [];
      return [].concat(...sets.map((s, i) => s.q.map(q => Object.assign({}, q, { b: s.b, pid: kel + t + "-" + i }))));
    }
    const hand = (((window.SOAL_DASAR || {})[kel] || {})[mid] || []).slice((t - 1) * 5, t * 5);
    const gen = mid === "num" ? numGen(kel, t, PER_TAHAP - hand.length) : relGen(kel, mid, t, PER_TAHAP - hand.length);
    return shuf(hand.concat(gen));
  }

  window.BANK = { tahap, N_TAHAP, PER_TAHAP, shuf, numGen, relGen };
})();
