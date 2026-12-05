// Generator ikon level (A0..C1) dan tahap Modul (fondasi..lanjut) untuk LLL v6.
// Gaya dan palet sama dengan pose Kala (kala_poses.py): viewBox 512, garis tinta 8-12 px, maksimal 6 warna fill,
// SVG 1.1 bersih (tanpa <filter>, tanpa class, tanpa teks).
// Pakai: node ikon_level_tahap.mjs <folder-keluaran>
import fs from "node:fs";
import path from "node:path";

const out = path.resolve(process.argv[2] ?? ".");
fs.mkdirSync(out, { recursive: true });

const G = "#2FA16B", P = "#F6F2E9", K = "#1F2420", O = "#F0A65A", R = "#F2A0A0", Y = "#F2C14E";
const SW = 11;

const svg = (title, body) =>
  `<?xml version="1.0" encoding="UTF-8"?>\n<svg xmlns="http://www.w3.org/2000/svg" version="1.1" width="512" height="512" viewBox="0 0 512 512"><title>${title}</title>${body}</svg>\n`;

// Ubin medali bersudut membulat sebagai dasar semua ikon
const tile = `<rect x="56" y="56" width="400" height="400" rx="72" fill="${P}" stroke="${K}" stroke-width="${SW}"/>`;
const ground = `<path d="M96 420 Q96 372 150 372 L362 372 Q416 372 416 420 L416 420 Q416 436 400 436 L112 436 Q96 436 96 420 Z" fill="${O}" stroke="${K}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`;

const leaf = (x, y, rot, s = 1) =>
  `<g transform="translate(${x} ${y}) rotate(${rot}) scale(${s})"><path d="M0 0 Q-6 -52 40 -76 Q64 -22 0 0 Z" fill="${G}" stroke="${K}" stroke-width="${SW - 2}" stroke-linejoin="round"/></g>`;
const stem = (x, y1, y2, w = 14) =>
  `<path d="M${x} ${y1} L${x} ${y2}" fill="none" stroke="${K}" stroke-width="${w + 8}" stroke-linecap="round"/><path d="M${x} ${y1} L${x} ${y2}" fill="none" stroke="${G}" stroke-width="${w}" stroke-linecap="round"/>`;
const dot = (x, y, r, c) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}" stroke="${K}" stroke-width="8"/>`;

const levels = {
  // A0: biji kecil di tanah
  a0: svg("Level A0", tile + ground + `<ellipse cx="256" cy="360" rx="30" ry="22" fill="${Y}" stroke="${K}" stroke-width="${SW - 2}"/><path d="M244 352 Q256 340 268 352" fill="none" stroke="${K}" stroke-width="8" stroke-linecap="round"/>`),
  // A1: tunas dengan dua daun
  a1: svg("Level A1", tile + stem(256, 372, 280) + leaf(256, 292, 0, 1) + leaf(256, 292, 0, 1).replace("rotate(0", "rotate(0").replace("scale(1)", "scale(-1 1)") + ground),
  // A2: tanaman dengan empat daun
  a2: svg("Level A2", tile + stem(256, 372, 214) + leaf(256, 330, 0, 1.1) + leaf(256, 330, 0, 1.1).replace("scale(1.1)", "scale(-1.1 1.1)") + leaf(256, 262, 0, 0.9) + leaf(256, 262, 0, 0.9).replace("scale(0.9)", "scale(-0.9 0.9)") + ground),
  // B1: tanaman berbunga kuncup
  b1: svg("Level B1", tile + stem(256, 372, 200) + leaf(256, 340, 0, 1.1) + leaf(256, 340, 0, 1.1).replace("scale(1.1)", "scale(-1.1 1.1)") + leaf(256, 276, 0, 0.9) + leaf(256, 276, 0, 0.9).replace("scale(0.9)", "scale(-0.9 0.9)") + dot(256, 190, 26, R) + dot(256, 190, 11, Y) + ground),
  // B2: pohon kecil bermahkota bulat
  b2: svg("Level B2", tile + `<path d="M244 372 L248 270 L268 270 L272 372 Z" fill="${O}" stroke="${K}" stroke-width="${SW - 1}" stroke-linejoin="round"/><circle cx="256" cy="212" r="92" fill="${G}" stroke="${K}" stroke-width="${SW}"/>` + dot(214, 218, 12, Y) + dot(292, 190, 12, Y) + dot(268, 252, 12, Y) + ground),
  // C1: pohon besar berbuah dan satu burung kecil
  c1: svg("Level C1", tile + `<path d="M236 372 L240 262 L276 262 L280 372 Z" fill="${O}" stroke="${K}" stroke-width="${SW - 1}" stroke-linejoin="round"/><circle cx="196" cy="236" r="62" fill="${G}" stroke="${K}" stroke-width="${SW}"/><circle cx="316" cy="236" r="62" fill="${G}" stroke="${K}" stroke-width="${SW}"/><circle cx="256" cy="180" r="76" fill="${G}" stroke="${K}" stroke-width="${SW}"/>` + dot(182, 244, 13, R) + dot(330, 232, 13, R) + dot(252, 170, 13, R) + dot(290, 270, 13, Y) + `<path d="M120 142 Q140 116 164 142 Q184 116 204 142" fill="none" stroke="${K}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round" transform="translate(-14 -6) scale(.9)"/>` + ground),
};

const brick = (x, y, w, h, c) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="14" fill="${c}" stroke="${K}" stroke-width="${SW - 1}" stroke-linejoin="round"/>`;

const tahap = {
  // Fondasi: tumpukan tiga buku sebagai dasar
  fondasi: svg("Tahap Fondasi", tile + brick(110, 330, 292, 66, G) + brick(138, 252, 236, 66, O) + brick(172, 174, 168, 66, Y) + `<path d="M130 362 L382 362 M158 284 L354 284 M192 206 L320 206" fill="none" stroke="${K}" stroke-opacity=".18" stroke-width="9" stroke-linecap="round"/>`),
  // Transisi: jembatan lengkung di atas air
  transisi: svg("Tahap Transisi", tile + `<path d="M96 370 Q256 330 416 370 L416 420 L96 420 Z" fill="${G}" fill-opacity=".28"/><path d="M96 330 Q96 250 170 250 L342 250 Q416 250 416 330 L416 346 L360 346 Q360 292 256 292 Q152 292 152 346 L96 346 Z" fill="${O}" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/>` + `<path d="M96 346 L152 346 M360 346 L416 346" fill="none" stroke="${K}" stroke-width="${SW}" stroke-linecap="round"/>` + `<path d="M120 400 Q150 384 180 400 Q210 416 240 400 Q270 384 300 400 Q330 416 360 400 Q384 388 400 400" fill="none" stroke="${G}" stroke-width="12" stroke-linecap="round"/>`),
  // Pendalaman: kaca pembesar di atas buku terbuka
  pendalaman: svg("Tahap Pendalaman", tile + `<path d="M104 390 L104 250 Q180 226 256 262 L256 392 Q180 360 104 390 Z" fill="${G}" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/><path d="M408 390 L408 250 Q332 226 256 262 L256 392 Q332 360 408 390 Z" fill="${P}" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/>` + `<path d="M296 290 L318 290 M296 318 L330 318 M296 346 L312 346" fill="none" stroke="${K}" stroke-opacity=".2" stroke-width="9" stroke-linecap="round"/>` + `<circle cx="216" cy="190" r="62" fill="${Y}" fill-opacity=".9" stroke="${K}" stroke-width="${SW}"/><path d="M262 236 L326 300" fill="none" stroke="${K}" stroke-width="26" stroke-linecap="round"/><path d="M262 236 L326 300" fill="none" stroke="${O}" stroke-width="10" stroke-linecap="round"/>`),
  // Lanjut: gunung dengan bendera di puncak
  lanjut: svg("Tahap Lanjut", tile + `<path d="M92 414 L212 214 L270 306 L322 232 L420 414 Z" fill="${G}" stroke="${K}" stroke-width="${SW}" stroke-linejoin="round"/><path d="M212 214 L176 274 L212 258 L236 282 Z" fill="${P}" stroke="${K}" stroke-width="${SW - 3}" stroke-linejoin="round"/>` + `<path d="M212 214 L212 128" fill="none" stroke="${K}" stroke-width="12" stroke-linecap="round"/><path d="M216 132 L286 154 L216 180 Z" fill="${R}" stroke="${K}" stroke-width="${SW - 3}" stroke-linejoin="round"/>`),
};

for (const [k, v] of Object.entries(levels)) fs.writeFileSync(path.join(out, `level-${k}.svg`), v);
for (const [k, v] of Object.entries(tahap)) fs.writeFileSync(path.join(out, `tahap-${k}.svg`), v);
console.log("ditulis:", Object.keys(levels).length + Object.keys(tahap).length, "file ke", out);
