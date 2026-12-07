// Rebuild compatibility images from the approved, editable SVG. Run from the repo root.
import fs from "node:fs";
import sharp from "sharp";

const source = fs.readFileSync("public/icon.svg");
fs.mkdirSync("public/brand", { recursive: true });
for (const size of [192, 512]) {
  await sharp(source).resize(size, size).png().toFile(`public/brand/literary-book-quill-v1-${size}.png`);
}
await sharp(source).resize(180, 180).png().toFile("public/brand/literary-book-quill-v1-apple-180.png");
await sharp(source).resize(512, 512).png().toFile("app/icon.png");

const svg = source.toString();
const inner = svg.slice(svg.indexOf("</title>") + 8, svg.lastIndexOf("</svg>")).replace(/<rect[^>]+\/>/, "");
// All gold artwork fits inside the central 80%-diameter circle. The background is opaque.
const mask = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 128 128"><rect width="128" height="128" fill="#123D32"/><g transform="translate(19.2 19.2) scale(0.7)">${inner}</g></svg>`;
fs.writeFileSync("public/brand/literary-book-quill-v1-maskable.svg", mask);
await sharp(Buffer.from(mask)).resize(512, 512).png().toFile("public/brand/literary-book-quill-v1-maskable-512.png");

const sizes = [16, 32, 48];
const images = await Promise.all(sizes.map(size => sharp(source).resize(size, size).png().toBuffer()));
let offset = 6 + sizes.length * 16;
const header = Buffer.alloc(offset);
header.writeUInt16LE(1, 2);
header.writeUInt16LE(sizes.length, 4);
images.forEach((bytes, index) => {
  const entry = 6 + index * 16;
  header[entry] = sizes[index]; header[entry + 1] = sizes[index];
  header.writeUInt16LE(1, entry + 4); header.writeUInt16LE(32, entry + 6);
  header.writeUInt32LE(bytes.length, entry + 8); header.writeUInt32LE(offset, entry + 12);
  offset += bytes.length;
});
fs.writeFileSync("app/favicon.ico", Buffer.concat([header, ...images]));
