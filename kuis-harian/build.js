// Menggabungkan index.html dan semua file soal menjadi satu file apps-script/Index.html
// Jalankan: node build.js
const fs = require("fs"), path = require("path");
const dir = __dirname;
let html = fs.readFileSync(path.join(dir, "index.html"), "utf8");
html = html.replace(/<script src="([\w.-]+\.js)"><\/script>/g, (_, f) => {
  const js = fs.readFileSync(path.join(dir, f), "utf8").replace(/<\/script/gi, "<\\/script");
  return "<script>/* " + f + " */\n" + js + "\n</script>";
});
if (/<script src=/.test(html)) throw new Error("Masih ada script eksternal yang belum digabung");
fs.mkdirSync(path.join(dir, "apps-script"), { recursive: true });
fs.writeFileSync(path.join(dir, "apps-script", "Index.html"), html);
console.log("apps-script/Index.html dibuat (" + Math.round(html.length / 1024) + " KB)");
