// Checks every interaction of the invite in headless Chrome, at each phone size and a
// desktop width, plus prefers-reduced-motion. Exits non-zero on the first failed check
// summary, console error, page error or failed request.
//
//   node tools/test/interactions.mjs
import {
  DESKTOP, PHONES, launchChrome, loadPlaywright, phoneContextOptions, serveSite, sleep,
} from "./lib.mjs";
import { PHOTO_FIXTURE, routePhotoFixture } from "./fixtures.mjs";

const LIVE = "https://krishnagupta001.github.io/krishna-aditi-wedding/";
const pw = loadPlaywright();
const browser = await launchChrome(pw);
const site = await serveSite();
const failures = [];
let checks = 0;

function check(label, ok, detail = "") {
  checks += 1;
  if (!ok) failures.push(`${label}${detail ? ` (${detail})` : ""}`);
}

async function openPage(vp, extra = {}, { photos = false } = {}) {
  const context = await browser.newContext(phoneContextOptions(vp, extra));
  if (photos) {
    await context.route("**/js/config.js", async (route) => {
      const res = await route.fetch();
      const body = (await res.text()) +
        `\nwindow.INVITE.prewedding.photos = ${JSON.stringify(PHOTO_FIXTURE.map((p) => p.src))};\n`;
      await route.fulfill({ response: res, body });
    });
    await routePhotoFixture(context);
  }
  const page = await context.newPage();
  const problems = [];
  page.on("console", (m) => { if (m.type() === "error") problems.push(`console error: ${m.text()}`); });
  page.on("pageerror", (e) => problems.push(`page error: ${e.message}`));
  page.on("response", (r) => {
    if (r.status() >= 400 && r.url().startsWith(site.url)) problems.push(`HTTP ${r.status()} ${r.url()}`);
  });
  page.on("requestfailed", (r) => {
    if (r.url().startsWith(site.url)) problems.push(`request failed: ${r.url()}`);
  });
  await page.goto(site.url, { waitUntil: "load" });
  await page.evaluate(() => document.fonts.ready);
  return { context, page, problems };
}

async function scrollTo(page, selector) {
  await page.locator(selector).first().evaluate((el) => {
    const r = el.getBoundingClientRect();
    window.scrollBy({ top: r.top + r.height / 2 - innerHeight / 2, behavior: "instant" });
  });
  await sleep(250);
}

// Text that overflows its box, or sticks out of its card, at the current size.
async function layoutProblems(page) {
  return page.evaluate(() => {
    const out = [];
    const cards = Array.from(document.querySelectorAll(".card"));
    for (const card of cards) {
      const box = card.getBoundingClientRect();
      if (!box.width) continue;
      const texts = card.querySelectorAll(".card__body *, .event__text *, .ganesh__text *, .scroll__reveal *, .scroll__hint");
      for (const t of texts) {
        if (t.closest("[hidden]") || !t.textContent.trim()) continue;
        const r = t.getBoundingClientRect();
        if (!r.width) continue;
        const name = `${card.className.split(" ").find((c) => c.startsWith("card--") || c.startsWith("event--"))} ${t.tagName.toLowerCase()}.${t.className || ""} "${t.textContent.trim().slice(0, 24)}"`;
        if (r.left < box.left - 0.5 || r.right > box.right + 0.5 || r.top < box.top - 0.5 || r.bottom > box.bottom + 0.5) {
          out.push(`outside its card: ${name}`);
        }
      }
      for (const f of card.querySelectorAll("[data-fit]")) {
        if (f.closest("[hidden]")) continue;
        if (f.scrollWidth > f.clientWidth + 1) out.push(`does not fit on its line: "${f.textContent.trim()}" ${f.scrollWidth}>${f.clientWidth}`);
      }
    }
    return out;
  });
}

async function canvasHasPaint(page) {
  return page.evaluate(() => {
    const c = document.querySelector("[data-petals]");
    if (!c.width || !c.height) return false;
    const ctx = c.getContext("2d");
    const data = ctx.getImageData(0, 0, c.width, c.height).data;
    for (let i = 3; i < data.length; i += 4 * 97) if (data[i] > 0) return true;
    return false;
  });
}

for (const vp of [...PHONES, DESKTOP]) {
  const L = (s) => `${vp.name}: ${s}`;
  const { context, page, problems } = await openPage(vp);

  // Page structure: the cards in order, removed cards gone, pre-wedding row hidden
  const order = await page.evaluate(() => Array.from(document.querySelectorAll(".invite > section"))
    .filter((s) => !s.hidden).map((s) => s.className.split(" ").find((c) => c.startsWith("card--")) || s.getAttribute("aria-labelledby")));
  check(L("cards in order"), JSON.stringify(order) === JSON.stringify(
    ["card--ganesh", "card--scroll", "card--families", "celebrations-title", "card--rsvp", "card--venue"]), JSON.stringify(order));
  const gone = await page.evaluate(() => [".card--blessings", ".card--wishes", ".card--album"].filter((s) => document.querySelector(s)));
  check(L("removed cards are gone"), gone.length === 0, gone.join(", "));
  check(L("pre-wedding row hidden without photos"), await page.locator("[data-prewedding]").isHidden());

  // Head: title, link preview, search engines
  const head = await page.evaluate(() => ({
    title: document.title,
    ogUrl: document.querySelector('meta[property="og:url"]')?.content,
    ogImage: document.querySelector('meta[property="og:image"]')?.content,
    ogDesc: document.querySelector('meta[property="og:description"]')?.content,
    robots: document.querySelector('meta[name="robots"]')?.content,
  }));
  check(L("page title"), head.title === "Krishna & Aditi · Wedding Invitation", head.title);
  check(L("og:url"), head.ogUrl === LIVE, head.ogUrl);
  check(L("og:image"), head.ogImage === `${LIVE}assets/og-image.jpg`, head.ogImage);
  check(L("og:description"), /19–21 Feb 2027/.test(head.ogDesc || ""), head.ogDesc);
  check(L("robots noindex"), /noindex/.test(head.robots || ""), head.robots);

  // 1 · Ganesh: the shloka fades in word by word
  await sleep(600);
  const early = await page.evaluate(() => Array.from(document.querySelectorAll(".ganesh__text .w")).map((w) => +getComputedStyle(w).opacity));
  check(L("shloka split into words"), early.length >= 9, `${early.length} words`);
  check(L("shloka not all visible at once"), early.some((o) => o < 0.5), early.join(","));
  await sleep(6800);
  const late = await page.evaluate(() => Array.from(document.querySelectorAll(".ganesh__text .w")).map((w) => +getComputedStyle(w).opacity));
  check(L("every shloka word faded in"), late.every((o) => o > 0.99), late.join(","));

  // 2 · Scroll: monogram only, tap to unroll, petals, date button
  await scrollTo(page, ".card--scroll");
  const emblem = await page.locator(".scroll .emblem").evaluate((img) => ({
    src: img.getAttribute("src"), loaded: img.complete && img.naturalWidth > 0, alt: img.alt,
    shown: img.getBoundingClientRect().height,
  }));
  check(L("A & K emblem on the scroll"), emblem.src === "assets/emblem.webp" && emblem.loaded && /A & K/.test(emblem.alt) && emblem.shown > 60,
    JSON.stringify(emblem));
  // Closed, the paper shows its top 46.6cqw (see .scroll__paper in style.css) and the bottom
  // rod starts at 50.4cqw: the whole emblem must sit above both.
  const closed = await page.evaluate(() => {
    const card = document.querySelector(".card--scroll").getBoundingClientRect();
    const paper = document.querySelector(".scroll__paper").getBoundingClientRect();
    const img = document.querySelector(".scroll .emblem").getBoundingClientRect();
    const rod = document.querySelector(".scroll__rod--bottom").getBoundingClientRect();
    return { imgBottom: img.bottom, visibleBottom: paper.top + 0.466 * card.width, rodTop: rod.top };
  });
  check(L("whole emblem shows on the closed scroll"),
    closed.imgBottom <= closed.visibleBottom + 1 && closed.imgBottom <= closed.rodTop + 1, JSON.stringify(closed));
  check(L("names hidden before the tap"), await page.evaluate(() => +getComputedStyle(document.querySelector(".scroll__names")).opacity) < 0.05);
  check(L("date button not reachable before the tap"), (await page.locator("[data-calendar]").getAttribute("tabindex")) === "-1");
  await page.locator("[data-scroll-open]").click();
  await sleep(300);
  check(L("petals start right after the tap"), await canvasHasPaint(page));
  await sleep(2700);
  check(L("petals still falling at 3 s"), await canvasHasPaint(page));
  const names = await page.locator(".scroll__name").allTextContents();
  check(L("scroll names"), names.join("|") === "Krishna|Aditi", names.join("|"));
  await sleep(5200);
  check(L("petals finished by about 8 s"), !(await canvasHasPaint(page)));
  check(L("scroll open"), await page.locator("[data-scroll]").evaluate((n) => n.classList.contains("is-open")));
  check(L("date button reachable after the tap"), (await page.locator("[data-calendar]").getAttribute("tabindex")) === "0");

  // Calendar choices
  await page.locator("[data-calendar]").click();
  await sleep(400);
  check(L("calendar choices open"), await page.locator("[data-calendar-sheet]").evaluate((d) => d.open));
  const gcal = new URL(await page.locator("[data-gcal]").getAttribute("href"));
  check(L("Google Calendar title"), gcal.searchParams.get("text") === "Krishna & Aditi's Wedding", gcal.searchParams.get("text"));
  check(L("Google Calendar time 10:00–23:00 IST"), gcal.searchParams.get("dates") === "20270220T043000Z/20270220T173000Z", gcal.searchParams.get("dates"));
  check(L("Google Calendar venue"), /The Grandeur Banquet and Resort/.test(gcal.searchParams.get("location") || ""));
  check(L("Google Calendar schedule"), /21 Feb: Bidaai 8:00 am/.test(gcal.searchParams.get("details") || ""));
  const ics = decodeURIComponent((await page.locator("[data-ics]").getAttribute("href")).split(",")[1]);
  check(L(".ics start and end"), /DTSTART:20270220T043000Z/.test(ics) && /DTEND:20270220T173000Z/.test(ics));
  const when = await page.locator("[data-calendar-when]").textContent();
  check(L("calendar choices show the time"), /20 Feb 2027 · 10:00 am – 11:00 pm/.test(when), when);
  await page.keyboard.press("Escape");
  await sleep(300);
  check(L("Esc closes the calendar choices"), !(await page.locator("[data-calendar-sheet]").evaluate((d) => d.open)));
  await page.locator("[data-calendar]").click();
  await sleep(300);
  await page.goBack();
  await sleep(400);
  check(L("back button closes the calendar choices"), !(await page.locator("[data-calendar-sheet]").evaluate((d) => d.open)));
  check(L("back button stays on the invite"), page.url() === site.url, page.url());

  // 3 · Families
  const families = await page.locator(".families").innerText();
  check(L("families text"), /Shri Updesh Babu and Smt\. Pramila Gupta/.test(families) && /KRISHNA GUPTA/i.test(families) &&
    /ADITI GUPTA/i.test(families) && /D\/o Shri Manish Gupta/.test(families) && /Soniya Gupta/.test(families), families.replace(/\n/g, " / "));

  // 4 · Celebrations: five cards in order, captions, dress codes, arrows, dots, full screen
  await scrollTo(page, ".carousel--events");
  const slides = await page.evaluate(() => Array.from(document.querySelectorAll(".carousel--events .slide")).map((s) => ({
    name: s.querySelector(".event-caption__name")?.textContent,
    when: s.querySelector(".event-caption__when")?.textContent,
    theme: s.querySelector(".theme__text em")?.textContent || null,
    dots: s.querySelectorAll(".theme__dots i").length,
    day: s.querySelector(".event__day")?.textContent,
    timings: s.querySelector(".event__timings")?.textContent,
    blurb: s.querySelector(".event__blurb")?.textContent,
  })));
  const expected = [
    ["Haldi", "19 Feb, 11:00 am", "Shades of yellow", 3, "19th", "11:00 am onwards"],
    ["Sangeet & Engagement", "19 Feb, 7:00 pm", "Black, navy & gold", 3, "19th", "7:00 pm onwards"],
    ["Shubh Vivah", "20 Feb, 10:00 am", "Royal pastels", 4, "20th", "10:00 am onwards"],
    ["Reception", "20 Feb, 7:00 pm", "Black, navy & gold", 3, "20th", "7:00 pm onwards"],
    ["Bidaai", "21 Feb, 8:00 am", null, 0, "21st", "8:00 am onwards"],
  ];
  check(L("five functions"), slides.length === 5, String(slides.length));
  expected.forEach(([name, when, theme, dots, day, timings], i) => {
    const s = slides[i] || {};
    check(L(`function ${i + 1} ${name}`), s.name === name && s.when === when && s.theme === theme &&
      s.dots === dots && s.day === day && s.timings === timings, JSON.stringify(s));
  });
  check(L("Shubh Vivah lists the Baraat"), /Ghudchadhi, Baraat/.test(slides[2]?.blurb || ""), slides[2]?.blurb);
  const current = () => page.evaluate(() => Array.from(document.querySelectorAll(".carousel--events [data-dots] button"))
    .findIndex((b) => b.getAttribute("aria-current") === "true"));
  check(L("row starts at the first card"), (await current()) === 0);
  check(L("previous arrow disabled at the start"), await page.locator(".carousel--events [data-prev]").isDisabled());
  await page.locator(".carousel--events [data-next]").click();
  await sleep(900);
  check(L("next arrow moves one card"), (await current()) === 1, String(await current()));
  await page.locator(".carousel--events [data-dots] button").nth(4).click();
  await sleep(900);
  check(L("dot jumps to the last card"), (await current()) === 4, String(await current()));
  check(L("next arrow disabled at the end"), await page.locator(".carousel--events [data-next]").isDisabled());
  const snapped = await page.evaluate(() => {
    const t = document.querySelector(".carousel--events .carousel__track");
    const s = t.children[4];
    return Math.abs(s.offsetLeft + s.offsetWidth / 2 - (t.scrollLeft + t.clientWidth / 2));
  });
  check(L("last card centred"), snapped < 3, `${snapped}px off`);

  // Full-screen viewer: close button, Esc, back button
  await page.locator(".event__open").nth(4).click();
  await sleep(600);
  const viewer = page.locator("[data-viewer]");
  check(L("tap opens the card full screen"), await viewer.evaluate((d) => d.open));
  check(L("full screen has all five cards"), (await page.locator(".viewer__slide").count()) === 5);
  const shownIndex = await page.evaluate(() => {
    const t = document.querySelector("[data-viewer-track]");
    return Math.round(t.scrollLeft / t.clientWidth);
  });
  check(L("full screen opens on the tapped card"), shownIndex === 4, String(shownIndex));
  check(L("page does not scroll behind full screen"), await page.evaluate(() => document.documentElement.classList.contains("is-locked")));
  await page.locator("[data-viewer-close]").click();
  await sleep(400);
  check(L("close button closes full screen"), !(await viewer.evaluate((d) => d.open)));
  await page.locator(".event__open").nth(4).click();
  await sleep(500);
  await page.keyboard.press("Escape");
  await sleep(400);
  check(L("Esc closes full screen"), !(await viewer.evaluate((d) => d.open)));
  await page.locator(".event__open").nth(4).click();
  await sleep(500);
  await page.goBack();
  await sleep(500);
  check(L("back button closes full screen"), !(await viewer.evaluate((d) => d.open)));
  check(L("back button stays on the invite (full screen)"), page.url() === site.url, page.url());
  check(L("page scrolls again after full screen"), !(await page.evaluate(() => document.documentElement.classList.contains("is-locked"))));

  // 5 · RSVP: tap to call
  await scrollTo(page, ".card--rsvp");
  const tels = await page.locator(".rsvp__list a").evaluateAll((as) => as.map((a) => a.getAttribute("href")));
  check(L("RSVP phone links"), JSON.stringify(tels) === JSON.stringify(["tel:+918864941100", "tel:+918279847762", "tel:+917906060516"]), JSON.stringify(tels));
  const rsvp = await page.locator(".rsvp__list").innerText();
  check(L("RSVP names"), /Shri Updesh Babu/.test(rsvp) && /Shri Ayush Gupta/.test(rsvp) && /Shri Krishna Gupta/.test(rsvp));

  // 6 · Venue: Google Maps
  await scrollTo(page, ".card--venue");
  const maps = page.locator("[data-maps]");
  check(L("Maps button opens the venue link"), (await maps.getAttribute("href")) === "https://maps.app.goo.gl/McGYtVHEicjzkRVF8");
  check(L("Maps opens in a new tab"), (await maps.getAttribute("target")) === "_blank");
  const venue = await page.locator(".venue").innerText();
  check(L("venue text"), /GRANDEUR/i.test(venue) && /Nidhauli Road, Etah/.test(venue), venue.replace(/\n/g, " / "));

  // Every card fully drawn: nothing cut off or overflowing (after all the cards have animated in)
  await page.evaluate(() => window.scrollTo(0, 0));
  for (const sel of [".card--families", ".carousel--events", ".card--rsvp", ".card--venue"]) {
    await scrollTo(page, sel);
    await sleep(500);
  }
  await sleep(1500);
  const layout = await layoutProblems(page);
  check(L("no text cut off or overflowing"), layout.length === 0, layout.join("; "));

  // Full-screen cards also fit
  await scrollTo(page, ".carousel--events");
  await page.locator(".carousel--events [data-dots] button").nth(0).click();
  await sleep(800);
  await page.locator(".event__open").nth(0).click();
  await sleep(700);
  const viewerLayout = await layoutProblems(page);
  check(L("full-screen cards fit"), viewerLayout.length === 0, viewerLayout.join("; "));
  await page.keyboard.press("Escape");
  await sleep(300);

  check(L("no console errors, page errors or failed requests"), problems.length === 0, problems.join("; "));
  await context.close();
  console.log(`${vp.name}: done`);
}

// Keyboard: open the scroll with Enter and reach the date button
{
  const { context, page, problems } = await openPage(PHONES[2], { hasTouch: false, isMobile: false });
  await scrollTo(page, ".card--scroll");
  await page.locator("[data-scroll-open]").focus();
  await page.keyboard.press("Enter");
  await sleep(1800);
  check("keyboard: Enter opens the scroll", await page.locator("[data-scroll]").evaluate((n) => n.classList.contains("is-open")));
  const focused = await page.evaluate(() => document.activeElement?.matches("[data-calendar]"));
  check("keyboard: focus moves to the date button", focused);
  await page.keyboard.press("Enter");
  await sleep(400);
  check("keyboard: Enter on the date opens the calendar choices", await page.locator("[data-calendar-sheet]").evaluate((d) => d.open));
  check("keyboard: no errors", problems.length === 0, problems.join("; "));
  await context.close();
}

// Reduced motion: no petals, scroll opens straight away, everything visible
{
  const { context, page, problems } = await openPage(PHONES[2], { reducedMotion: "reduce" });
  const hidden = await page.evaluate(() => Array.from(document.querySelectorAll(".ganesh__text .w")).filter((w) => +getComputedStyle(w).opacity < 0.99).length);
  check("reduced motion: shloka shown at once", hidden === 0, `${hidden} words hidden`);
  await scrollTo(page, ".card--scroll");
  await page.locator("[data-scroll-open]").click();
  await sleep(400);
  check("reduced motion: no petals", !(await canvasHasPaint(page)));
  check("reduced motion: scroll opens", await page.locator("[data-scroll]").evaluate((n) => n.classList.contains("is-open")));
  await scrollTo(page, ".card--families");
  const faded = await page.evaluate(() => Array.from(document.querySelectorAll(".card--families .fade")).every((f) => +getComputedStyle(f).opacity > 0.99));
  check("reduced motion: card text visible without animation", faded);
  check("reduced motion: no errors", problems.length === 0, problems.join("; "));
  await context.close();
}

// Pre-wedding row comes back when photos are added (test-only fixture)
{
  const { context, page, problems } = await openPage(PHONES[2], {}, { photos: true });
  check("photos: row shown once photos are listed", await page.locator("[data-prewedding]").isVisible());
  const order = await page.evaluate(() => Array.from(document.querySelectorAll(".invite > section")).filter((s) => !s.hidden)
    .map((s) => s.className.split(" ").find((c) => c.startsWith("card--")) || s.getAttribute("aria-labelledby")));
  check("photos: row sits after the celebrations", order[4] === "shoot-title", JSON.stringify(order));
  await scrollTo(page, ".carousel--photos");
  await sleep(900);
  await page.locator(".carousel--photos .photo").nth(1).click();
  await sleep(600);
  check("photos: tap opens the photo full size", await page.locator("[data-viewer]").evaluate((d) => d.open));
  const img = await page.evaluate(() => {
    const t = document.querySelector("[data-viewer-track]");
    const i = Math.round(t.scrollLeft / t.clientWidth);
    return t.children[i]?.querySelector("img")?.getAttribute("src");
  });
  check("photos: full size shows the tapped photo", img === PHOTO_FIXTURE[1].src, img);
  await page.keyboard.press("Escape");
  await sleep(300);
  check("photos: no errors", problems.length === 0, problems.join("; "));
  await context.close();
}

await browser.close();
await site.close();
if (failures.length) {
  console.log(`\nFAILED ${failures.length} of ${checks} checks:`);
  failures.forEach((f) => console.log(`  ✗ ${f}`));
  process.exitCode = 1;
} else {
  console.log(`\nall ${checks} checks passed`);
}
