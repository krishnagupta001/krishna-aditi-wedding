// Screenshots of every card at phone sizes (and a desktop width), each saved next to a
// side-by-side picture with its reference card from the PDF, for visual sign-off.
//
//   node tools/test/screenshots.mjs                 all sizes, real wedding details
//   node tools/test/screenshots.mjs 390x844         one size
//   node tools/test/screenshots.mjs --sample 390x844
//        calibration run: the page gets the reference's own sample details
//        (tools/test/fixtures/sample-config.js), so every line can be measured against the
//        reference with tools/analysis/compare_lines.py
//
// Output: tools/test/screenshots/<size>/<card>.png and <card>.compare.png
//         (calibration: tools/test/screenshots/calibration/<size>/)
import fs from "node:fs";
import path from "node:path";
import {
  DESKTOP, PHONES, REFERENCE, ROOT, launchChrome, loadPlaywright, phoneContextOptions, serveSite, sleep,
} from "./lib.mjs";
import { PHOTO_FIXTURE, routePhotoFixture } from "./fixtures.mjs";

const args = process.argv.slice(2);
const sample = args.includes("--sample");
const only = args.filter((a) => !a.startsWith("-"));
const sizes = [...PHONES, DESKTOP].filter((vp) => !only.length || only.includes(vp.name));
const OUT = path.join(ROOT, "tools", "test", "screenshots", ...(sample ? ["calibration"] : []));
const ART_REFERENCE = {
  mehndi: "c05_mehndi.jpeg", sangeet: "c05_sangeet.jpeg", haldi: "c05_haldi.jpeg",
  vivah: "c05_vivah.jpeg", bidaai: "c03_blessings.jpeg",
};
const slug = (s) => String(s).toLowerCase().replace(/&/g, " ").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");

const pw = loadPlaywright();
const browser = await launchChrome(pw);
const site = await serveSite();
const captures = [];
let consoleErrors = 0;

async function waitForImages(page) {
  await page.evaluate(() => Promise.all(Array.from(document.images)
    .map((img) => (img.complete ? null : new Promise((r) => { img.onload = img.onerror = r; setTimeout(r, 3000); })))));
}
async function show(page, selector) {
  await page.locator(selector).first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    window.scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: "instant" });
  });
  await sleep(150);
  await waitForImages(page);
}

async function newPage(vp, { photos = false } = {}) {
  const context = await browser.newContext(phoneContextOptions(vp));
  if (sample || photos) {
    await context.route("**/js/config.js", async (route) => {
      const res = await route.fetch();
      let body = sample
        ? fs.readFileSync(path.join(ROOT, "tools", "test", "fixtures", "sample-config.js"), "utf8")
        : await res.text();
      if (photos) body += `\nwindow.INVITE.prewedding.photos = ${JSON.stringify(PHOTO_FIXTURE.map((p) => p.src))};\n`;
      await route.fulfill({ response: res, body });
    });
  }
  if (photos) await routePhotoFixture(context);
  const page = await context.newPage();
  page.on("console", (m) => {
    if (m.type() === "error") { consoleErrors += 1; console.log(`${vp.name}: console error: ${m.text()}`); }
  });
  page.on("pageerror", (e) => { consoleErrors += 1; console.log(`${vp.name}: page error: ${e}`); });
  await page.goto(site.url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return { context, page };
}

for (const vp of sizes) {
  const dir = path.join(OUT, vp.name);
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
  const shotter = (page) => async (id, ref, target, opts = {}) => {
    const file = path.join(dir, `${id}.png`);
    const animations = opts.animations || "disabled";
    if (target === "viewport") await page.screenshot({ path: file, animations });
    else await page.locator(target).first().screenshot({ path: file, animations });
    captures.push({ vp, id, file, ref, note: opts.note || "" });
  };

  const { context, page } = await newPage(vp);
  const shot = shotter(page);

  // 1 · Ganesh (the words of the shloka have all faded in after about 7 seconds)
  await show(page, ".card--ganesh");
  await sleep(7500);
  await shot("01-ganesh", "c01_ganesh.jpeg", ".card--ganesh");

  // 2 · Scroll: closed, petals falling, open, calendar choices
  await show(page, ".card--scroll");
  await sleep(2000);
  await shot("02a-scroll-closed", "c02_scroll_closed.jpeg", ".card--scroll");
  await page.locator("[data-scroll-open]").click();
  await sleep(1300);
  await shot("02b-scroll-petals", "g_petals.jpeg", "viewport", { animations: "allow", note: "1.3 s after the tap" });
  await sleep(6500);
  await shot("02c-scroll-open", "c02_scroll_open.jpeg", ".card--scroll");
  await page.locator("[data-calendar]").click();
  await sleep(600);
  await shot("02d-calendar-choices", "g_calendar.jpeg", "viewport", { note: "the website's own choices sheet" });
  await page.keyboard.press("Escape");
  await sleep(300);

  // 3 · Families
  await show(page, ".card--families");
  await sleep(2000);
  await shot("03-families", "c04_families.jpeg", ".card--families");

  // 4 · Celebrations row (the Haldi card in front, as in the guide), then each card full screen
  const events = await page.evaluate(() => window.INVITE.celebrations.events.map((e) => ({ art: e.art, name: e.name })));
  const haldi = Math.max(0, events.findIndex((e) => e.art === "haldi"));
  await show(page, "section.row");
  await sleep(1200);
  await page.locator(".carousel--events [data-dots] button").nth(haldi).click();
  await sleep(1000);
  await shot("04a-celebrations-row", "g_haldi_swipe.jpeg", "viewport");
  for (let i = 0; i < events.length; i += 1) {
    await page.locator(".carousel--events [data-dots] button").nth(i).click();
    await sleep(900);
    await shot(`04${"bcdefgh"[i]}-${slug(events[i].name)}-in-row`, ART_REFERENCE[events[i].art],
      ".carousel--events .slide >> nth=" + i, { note: "card with its caption and colour theme" });
    await page.locator(".event__open").nth(i).click();
    await sleep(700);
    await shot(`04${"bcdefgh"[i]}-${slug(events[i].name)}-full-screen`, ART_REFERENCE[events[i].art],
      `.viewer__slide >> nth=${i} >> .card`, { note: `${events[i].art} artwork` });
    await page.locator("[data-viewer-close]").click();
    await sleep(400);
  }

  // 5 · RSVP, 6 · Venue
  await show(page, ".card--rsvp");
  await sleep(2000);
  await shot("05-rsvp", "c09_rsvp.jpeg", ".card--rsvp");
  await show(page, ".card--venue");
  await sleep(2000);
  await shot("06-venue", "c10_venue.jpeg", ".card--venue");
  await context.close();

  // Pre-wedding row: hidden while no photos are listed; shown here with the test-only photo fixture.
  if (!sample) {
    const withPhotos = await newPage(vp, { photos: true });
    const shot2 = shotter(withPhotos.page);
    await show(withPhotos.page, "[data-prewedding]");
    await sleep(1300);
    await shot2("07a-prewedding-row-fixture", "p1.jpeg", "viewport",
      { note: "test-only photo fixture; the live page hides this row until photos are added" });
    await withPhotos.page.locator(".carousel--photos .photo").first().click();
    await sleep(800);
    await shot2("07b-prewedding-photo-full-size-fixture", "p1.jpeg", "viewport", { note: "test-only photo fixture" });
    await withPhotos.context.close();
  }
  console.log(`${vp.name}: ${captures.filter((c) => c.vp === vp).length} screenshots`);
}

// Side-by-side pictures: website on the left, reference on the right, same height.
const composer = await (await browser.newContext({ viewport: { width: 1400, height: 1200 } })).newPage();
const dataUrl = (file) => `data:image/${file.endsWith(".png") ? "png" : "jpeg"};base64,${fs.readFileSync(file).toString("base64")}`;
for (const c of captures) {
  const refFile = path.join(REFERENCE, c.ref);
  if (!fs.existsSync(refFile)) continue;
  const html = `<!doctype html><meta charset="utf-8"><style>
    body{margin:0;padding:24px;background:#e9e1cf;font:600 20px/1.3 -apple-system,Helvetica,sans-serif;color:#3a381f;display:flex;gap:28px;width:max-content}
    figure{margin:0} img{display:block;height:1100px;width:auto;border-radius:10px;box-shadow:0 2px 10px rgba(0,0,0,.18)}
    figcaption{margin:0 0 12px;max-width:640px} small{display:block;font-weight:400;font-size:15px}</style>
    <figure><figcaption>Website · ${c.vp.name}${sample ? " · reference's sample details" : ""}<small>${c.id}${c.note ? " · " + c.note : ""}</small></figcaption><img src="${dataUrl(c.file)}"></figure>
    <figure><figcaption>Reference (sample names and dates)<small>reference/extracted/${c.ref}</small></figcaption><img src="${dataUrl(refFile)}"></figure>`;
  await composer.setContent(html, { waitUntil: "load" });
  await composer.screenshot({ path: c.file.replace(/\.png$/, ".compare.png"), fullPage: true });
}
await composer.context().close();
fs.writeFileSync(path.join(OUT, "index.json"), JSON.stringify(captures.map((c) => ({
  size: c.vp.name, card: c.id, note: c.note, screenshot: path.relative(ROOT, c.file),
  compare: path.relative(ROOT, c.file.replace(/\.png$/, ".compare.png")), reference: `reference/extracted/${c.ref}`,
})), null, 2));

await browser.close();
await site.close();
console.log(`done: ${captures.length} screenshots in ${path.relative(ROOT, OUT)}, console errors: ${consoleErrors}`);
if (consoleErrors) process.exitCode = 1;
