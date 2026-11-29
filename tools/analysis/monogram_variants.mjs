// Contact sheet of monogram layouts for the real initials, using the site's fonts and the
// ornaments cut from the PDF, to choose the letter and ornament positions by eye.
//   node tools/analysis/monogram_variants.mjs  ->  tools/analysis/monogram_variants.png
import fs from "node:fs";
import path from "node:path";
import { ROOT, SITE, launchChrome, loadPlaywright } from "../test/lib.mjs";

const img = (f) => `data:image/webp;base64,${fs.readFileSync(path.join(SITE, "assets", "art", f)).toString("base64")}`;
// [label, a: {left, top, size}, b: {left, top, size}, sprig: {left, top, w}, dot: {left, top}]
const A = { l: -2.2, t: 1.1, s: 22 };
const B = { l: 8.4, t: -1.6, s: 22 };
const DOT = { l: -2.0, t: 18.4 };
const variants = [
  ["sprig on apex", A, B, { l: 16.6, t: -1.5, w: 4.2 }, DOT],
  ["sprig apex, lower", A, B, { l: 16.9, t: -0.6, w: 4.2 }, DOT],
  ["sprig apex, smaller", A, B, { l: 16.8, t: -0.9, w: 3.7 }, DOT],
  ["sprig right of apex", A, B, { l: 18.0, t: -0.9, w: 4.2 }, DOT],
  ["sprig on crossbar end", A, B, { l: 19.6, t: 6.0, w: 4.2 }, DOT],
  ["previous (floating)", A, B, { l: 20.3, t: -0.4, w: 4.2 }, DOT],
];
const cell = (v) => {
  const [label, a, b, sp, d] = v;
  return `<figure><div class="card"><div class="mono">
    <span style="left:${a.l}cqw;top:${a.t}cqw;font-size:${a.s}cqw">K</span>
    <span class="i" style="left:${b.l}cqw;top:${b.t}cqw;font-size:${b.s}cqw">A</span>
    <img src="${img("mono-sprig.webp")}" style="width:${sp.w}cqw;left:${sp.l}cqw;top:${sp.t}cqw">
    <img src="${img("mono-dot.webp")}" style="width:2.75cqw;left:${d.l}cqw;top:${d.t}cqw">
  </div></div><figcaption>${label}</figcaption></figure>`;
};
const html = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&display=block">
<style>body{margin:0;padding:16px;background:#e2d5b9;display:grid;grid-template-columns:repeat(3,300px);gap:16px;font:14px Helvetica}
figure{margin:0}.card{width:300px;height:300px;background:#fefaee;container-type:inline-size;position:relative;overflow:hidden;display:grid;place-items:center}
.mono{position:relative;width:21.4cqw;height:21.9cqw;color:#3a381f;font-family:"Cormorant Garamond";font-weight:500;transform:scale(2.6);outline:1px dashed rgba(0,0,0,.08)}
.mono span{position:absolute;line-height:1}.mono .i{font-style:italic}.mono img{position:absolute}</style>
${variants.map(cell).join("")}`;

const pw = loadPlaywright();
const browser = await launchChrome(pw);
const page = await browser.newPage({ viewport: { width: 980, height: 700 }, deviceScaleFactor: 2 });
await page.setContent(html, { waitUntil: "networkidle" });
await page.evaluate(() => document.fonts.ready);
await page.screenshot({ path: path.join(ROOT, "tools", "analysis", "monogram_variants.png"), fullPage: true });
await browser.close();
console.log("wrote tools/analysis/monogram_variants.png");
