// Contact sheet: the reference's printed shloka next to candidate Google fonts, each scaled to
// the reference line width, to pick the closest Devanagari face.
//   node tools/analysis/font_candidates.mjs   ->  tools/analysis/font_candidates.png
import fs from "node:fs";
import path from "node:path";
import { ROOT, launchChrome, loadPlaywright } from "../test/lib.mjs";

const candidates = [
  ["Noto Sans Devanagari", 600], ["Hind", 600], ["Hind", 700], ["Martel Sans", 600], ["Martel Sans", 700],
  ["Mukta", 600], ["Mukta", 700],
];
const families = [...new Set(candidates.map(([f]) => f))]
  .map((f) => `family=${f.replace(/ /g, "+")}:wght@500;600;700`).join("&");
const crop = fs.readFileSync(path.join(ROOT, "tools", "analysis", "ganesh_text_crop.png")).toString("base64");
const lines = ["ॐ श्री गणेशाय नमः", "वक्रतुण्ड महाकाय सूर्यकोटि समप्रभ।", "निर्विघ्नं कुरु मे देव सर्वकार्येषु सर्वदा॥"];
const html = `<!doctype html><meta charset="utf-8">
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?${families}&display=block">
<style>body{margin:0;padding:16px;background:#e6e0cb;font:14px Helvetica;width:700px}
.c{display:flex;gap:12px;align-items:center;margin:6px 0;padding:4px 0;border-top:1px solid #c9bd9b}
.c b{width:150px;flex:none}.t{width:520px;text-align:center;color:#65432f}.t p{display:table;margin:0 auto;white-space:nowrap;line-height:1.35}
.t p:first-child{margin-bottom:14px}
img{width:520px;margin-left:162px}</style>
<img src="data:image/png;base64,${crop}">
${candidates.map(([f, w]) => `<div class="c"><b>${f} ${w}</b><div class="t" style="font-family:'${f}';font-weight:${w}">
${lines.map((l, i) => `<p data-i="${i}">${l}</p>`).join("")}</div></div>`).join("")}
<script>
// widths of the reference lines as a share of the crop width (measured from the reference)
const target = [0.661, 0.916, 0.929];
document.fonts.ready.then(() => {
  document.querySelectorAll(".t p").forEach((p) => {
    p.style.fontSize = "20px";
    const w = p.getBoundingClientRect().width;
    p.style.fontSize = (20 * target[p.dataset.i] * 520 / w).toFixed(2) + "px";
  });
  // font sizes in cqw of the card: the 520px crop is 620 of the card's 1164 px
  window.sizes = Array.from(document.querySelectorAll(".c")).map((c) => c.querySelector("b").textContent + ": " +
    Array.from(c.querySelectorAll("p")).map((p) => (parseFloat(p.style.fontSize) / 520 * 620 / 1164 * 100).toFixed(2) + "cqw").join(", "));
  document.body.dataset.ready = "1";
});
</script>`;

const pw = loadPlaywright();
const browser = await launchChrome(pw);
const page = await browser.newPage({ viewport: { width: 740, height: 900 }, deviceScaleFactor: 2 });
await page.setContent(html, { waitUntil: "networkidle" });
await page.waitForSelector("body[data-ready]");
await page.screenshot({ path: path.join(ROOT, "tools", "analysis", "font_candidates.png"), fullPage: true });
console.log((await page.evaluate(() => window.sizes)).join("\n"));
await browser.close();
console.log("wrote tools/analysis/font_candidates.png");
