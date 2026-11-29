/* Wedding invite · behaviour. Reads window.INVITE from js/config.js. No libraries. */
(() => {
  "use strict";

  const C = window.INVITE;
  if (!C) {
    console.error("js/config.js did not load, so the invite has no details to show.");
    return;
  }

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const get = (path) => path.split(".").reduce((o, k) => (o == null ? undefined : o[k]), C);

  /* ---------- small DOM helpers (text is always inserted as text, never as HTML) ---------- */
  function appendLines(node, text) {
    String(text).split("\n").forEach((line, i) => {
      if (i) node.appendChild(document.createElement("br"));
      node.appendChild(document.createTextNode(line));
    });
  }
  function setText(node, text) {
    node.textContent = "";
    appendLines(node, text == null ? "" : text);
  }
  function el(tag, attrs, ...children) {
    const node = document.createElement(tag);
    if (attrs) {
      for (const [key, value] of Object.entries(attrs)) {
        if (value == null || value === false) continue;
        node.setAttribute(key, value === true ? "" : value);
      }
    }
    children.flat().forEach((child) => {
      if (child == null || child === false) return;
      if (typeof child === "string") appendLines(node, child);
      else node.appendChild(child);
    });
    return node;
  }

  /* ---------- 1. Simple text from the config ---------- */
  if (C.pageTitle) document.title = C.pageTitle;
  $$("[data-text]").forEach((node) => {
    const value = get(node.dataset.text);
    if (value == null || value === "") node.hidden = true;
    else setText(node, value);
  });

  /* ---------- 2. Ganesh card: words that fade in one by one ---------- */
  function buildWords(node, value, start, step) {
    node.textContent = "";
    let i = 0;
    (Array.isArray(value) ? value : [value]).forEach((line) => {
      const lineEl = el("span", { class: "line" });
      String(line).split(/\s+/).filter(Boolean).forEach((word, wi) => {
        if (wi) lineEl.appendChild(document.createTextNode(" "));
        const w = el("span", { class: "w" }, word);
        w.style.setProperty("--d", (start + i * step).toFixed(2) + "s");
        lineEl.appendChild(w);
        i += 1;
      });
      node.appendChild(lineEl);
    });
    return start + i * step;
  }
  const afterInvocation = buildWords($("[data-words='ganesh.invocation']"), C.ganesh.invocation, 0.45, 0.3);
  buildWords($("[data-words='ganesh.shloka']"), C.ganesh.shloka, afterInvocation + 0.35, 0.32);

  const fontsReady = Promise.race([
    document.fonts ? document.fonts.ready : Promise.resolve(),
    new Promise((resolve) => setTimeout(resolve, 1500)),
  ]);

  /* ---------- 3. Monogram ---------- */
  const mono = $("[data-monogram]");
  const [initialA = "", initialB = ""] = C.scroll.monogram || [];
  mono.setAttribute("role", "img");
  mono.setAttribute("aria-label", `${initialA} and ${initialB} monogram`);
  mono.append(
    el("span", { class: "monogram__a", "aria-hidden": "true" }, initialA),
    el("span", { class: "monogram__b", "aria-hidden": "true" }, initialB),
    el("img", { class: "monogram__sprig", src: "assets/art/mono-sprig.webp", alt: "" }),
    el("img", { class: "monogram__dot", src: "assets/art/mono-dot.webp", alt: "" }),
  );

  /* ---------- 4. Petals (canvas), started by the scroll ---------- */
  const PETAL_COLOURS = [
    ["#a5133b", "#d2416a"], ["#c2185b", "#e9709a"], ["#d43d6b", "#f394b2"],
    ["#e47fa2", "#f8c5d6"], ["#f2a3be", "#fde4ed"], ["#97102f", "#c63a5d"],
  ];
  let petalSprites = null;
  function makePetalSprites() {
    return PETAL_COLOURS.map(([deep, light]) => {
      const c = document.createElement("canvas");
      const w = 40, h = 64;
      c.width = w;
      c.height = h;
      const x = c.getContext("2d");
      const g = x.createLinearGradient(0, 0, w, 0);
      g.addColorStop(0, deep);
      g.addColorStop(0.55, light);
      g.addColorStop(1, deep);
      x.fillStyle = g;
      x.beginPath();
      x.moveTo(w / 2, 1);
      x.bezierCurveTo(w * 1.08, h * 0.22, w * 0.98, h * 0.8, w / 2, h - 1);
      x.bezierCurveTo(w * 0.02, h * 0.8, -w * 0.08, h * 0.22, w / 2, 1);
      x.fill();
      x.globalAlpha = 0.25;
      x.strokeStyle = "#fff";
      x.lineWidth = 1.2;
      x.beginPath();
      x.moveTo(w / 2, h * 0.12);
      x.quadraticCurveTo(w * 0.56, h * 0.5, w / 2, h * 0.88);
      x.stroke();
      return c;
    });
  }
  let petalsRunning = false;
  function startPetals() {
    if (reducedMotion || petalsRunning) return;
    const canvas = $("[data-petals]");
    const ctx = canvas.getContext && canvas.getContext("2d");
    if (!ctx) return;
    petalsRunning = true;
    petalSprites = petalSprites || makePetalSprites();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    let W = 0, H = 0;
    const resize = () => {
      W = window.innerWidth;
      H = window.innerHeight;
      canvas.width = Math.round(W * dpr);
      canvas.height = Math.round(H * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const petals = [];
    const spawn = (y) => {
      const s = 0.75 + Math.random() * 0.75;
      petals.push({
        x: Math.random() * W, y,
        w: 9 * s, h: 15 * s,
        vy: 80 + Math.random() * 90,
        vx: -12 + Math.random() * 24,
        rot: Math.random() * Math.PI * 2,
        vr: (Math.random() * 2 - 1) * 1.8,
        flip: Math.random() * Math.PI * 2,
        vf: 1.8 + Math.random() * 3.2,
        sway: Math.random() * Math.PI * 2,
        swayAmp: 14 + Math.random() * 28,
        sprite: petalSprites[(Math.random() * petalSprites.length) | 0],
      });
    };
    // Some petals are already on screen, so the shower starts the moment the scroll is tapped.
    const density = Math.max(0.6, Math.min(1.6, W / 400));
    for (let i = 0; i < 46 * density; i += 1) spawn(-30 + Math.random() * H * 0.7);

    const SPAWN_MS = 4600, FADE_AT = 6400, FADE_MS = 900;
    const rate = 30 * density; // new petals per second
    const t0 = performance.now();
    let last = t0, carry = 0;
    const frame = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const age = now - t0;
      if (age < SPAWN_MS) {
        carry += dt * rate;
        while (carry >= 1) { spawn(-24 - Math.random() * 40); carry -= 1; }
      }
      ctx.clearRect(0, 0, W, H);
      for (let i = petals.length - 1; i >= 0; i -= 1) {
        const p = petals[i];
        p.sway += dt * 1.5;
        p.flip += dt * p.vf;
        p.rot += dt * p.vr;
        p.y += p.vy * dt;
        p.x += (p.vx + Math.sin(p.sway) * p.swayAmp) * dt;
        if (p.y > H + 30) { petals.splice(i, 1); continue; }
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(p.rot);
        ctx.scale(0.3 + 0.7 * Math.abs(Math.cos(p.flip)), 1);
        ctx.drawImage(p.sprite, -p.w / 2, -p.h / 2, p.w, p.h);
        ctx.restore();
      }
      const fade = age > FADE_AT ? Math.max(0, 1 - (age - FADE_AT) / FADE_MS) : 1;
      canvas.style.opacity = String(fade);
      if (petals.length && fade > 0) {
        requestAnimationFrame(frame);
      } else {
        ctx.clearRect(0, 0, W, H);
        canvas.style.opacity = "";
        window.removeEventListener("resize", resize);
        petalsRunning = false;
      }
    };
    requestAnimationFrame(frame);
  }

  /* ---------- 5. The scroll ---------- */
  const scrollCard = $(".card--scroll");
  const scroll = $("[data-scroll]");
  const opener = $("[data-scroll-open]");
  const datePill = $("[data-calendar]");
  function openScroll() {
    if (scroll.classList.contains("is-open")) return;
    const viaKeyboard = document.activeElement === opener && opener.matches(":focus-visible");
    scroll.classList.add("is-open");
    scrollCard.classList.add("is-open");
    $("[data-scroll-reveal]").removeAttribute("aria-hidden");
    datePill.tabIndex = 0;
    startPetals();
    if (viaKeyboard) setTimeout(() => datePill.focus(), 1400);
  }
  opener.addEventListener("click", openScroll);

  /* The phone's back button closes the full-screen viewer and the calendar choices: opening
     one adds a history entry, and closing it any other way takes that entry off again. */
  let overlayEntry = false;
  function addOverlayEntry() {
    if (overlayEntry) return;
    history.pushState({ inviteOverlay: true }, "");
    overlayEntry = true;
  }
  function dropOverlayEntry() {
    if (!overlayEntry) return;
    overlayEntry = false;
    history.back();
  }

  /* ---------- 6. Add to calendar ---------- */
  const sheet = $("[data-calendar-sheet]");
  (function setupCalendar() {
    const cal = C.calendar || {};
    const stamp = (date, time) => {
      const d = new Date(`${date}T${time}:00${cal.utcOffset || "+05:30"}`);
      return Number.isNaN(d.getTime()) ? "" : d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    };
    const dayOf = (date) => (/^\d{4}-\d{2}-\d{2}$/.test(date || "") ? new Date(`${date}T00:00:00Z`) : null);
    const ymd = (d) => d.toISOString().slice(0, 10).replace(/-/g, "");
    const clock = (t) => {
      const [h, m] = String(t).split(":").map(Number);
      return `${h % 12 || 12}:${String(m || 0).padStart(2, "0")} ${h < 12 ? "am" : "pm"}`;
    };
    const firstDay = dayOf(cal.date);
    let lastDay = dayOf(cal.endDate) || firstDay;
    if (firstDay && lastDay < firstDay) lastDay = firstDay;
    // No start time = an all-day event from date to endDate. Calendars count the end of an
    // all-day event as the day after the last day.
    const allDay = Boolean(firstDay) && !cal.startTime;
    let start = "", end = "", icsStart = "", icsEnd = "";
    if (allDay) {
      start = ymd(firstDay);
      end = ymd(new Date(lastDay.getTime() + 86400000));
      icsStart = `DTSTART;VALUE=DATE:${start}`;
      icsEnd = `DTEND;VALUE=DATE:${end}`;
    } else if (firstDay) {
      start = stamp(cal.date, cal.startTime);
      end = stamp(cal.endDate || cal.date, cal.endTime || cal.startTime) || start;
      icsStart = `DTSTART:${start}`;
      icsEnd = `DTEND:${end}`;
    }

    // What the calendar choices say will be saved, e.g. "19–20 Feb 2027 · all day".
    const whenNode = $("[data-calendar-when]");
    if (firstDay) {
      const fmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
      const days = lastDay > firstDay
        ? (fmt.formatRange ? fmt.formatRange(firstDay, lastDay) : `${fmt.format(firstDay)} – ${fmt.format(lastDay)}`)
        : fmt.format(firstDay);
      const hours = allDay ? "all day" : clock(cal.startTime) + (cal.endTime ? ` – ${clock(cal.endTime)}` : "");
      setText(whenNode, `${days} · ${hours}`);
    } else {
      setText(whenNode, C.scroll.date || "");
    }
    const pageUrl = /^https?:/.test(location.href) ? location.href.split("#")[0] : "";
    const details = [cal.details, pageUrl && `Invitation: ${pageUrl}`].filter(Boolean).join("\n\n");

    const g = new URL("https://calendar.google.com/calendar/render");
    g.searchParams.set("action", "TEMPLATE");
    g.searchParams.set("text", cal.title || "Wedding");
    if (start) g.searchParams.set("dates", `${start}/${end}`);
    if (details) g.searchParams.set("details", details);
    if (cal.location) g.searchParams.set("location", cal.location);
    $("[data-gcal]").href = g.toString();

    const esc = (s) => String(s || "").replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
    const now = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    // The reminder for an all-day event counts from midnight, so -PT15H is 9 am the day before.
    const remind = allDay ? "-PT15H" : "-P1D";
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Wedding Invite//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH",
      "BEGIN:VEVENT",
      `UID:${start || now}-${(cal.title || "wedding").replace(/\W+/g, "").toLowerCase()}@invite`,
      `DTSTAMP:${now}`, icsStart, icsEnd,
      `SUMMARY:${esc(cal.title)}`, `LOCATION:${esc(cal.location)}`, `DESCRIPTION:${esc(details)}`,
      ...(cal.remindDayBefore ? ["BEGIN:VALARM", `TRIGGER:${remind}`, "ACTION:DISPLAY", `DESCRIPTION:${esc(cal.title)}`, "END:VALARM"] : []),
      "END:VEVENT", "END:VCALENDAR",
    ].filter(Boolean).join("\r\n") + "\r\n";
    const icsUrl = "data:text/calendar;charset=utf-8," + encodeURIComponent(ics);
    const icsLink = $("[data-ics]");
    icsLink.href = icsUrl;
    icsLink.download = (cal.title || "wedding").replace(/[^\w]+/g, "-").replace(/^-|-$/g, "").toLowerCase() + ".ics";
    const isIOS = /iP(hone|od|ad)/.test(navigator.userAgent) ||
      (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    icsLink.addEventListener("click", (e) => {
      if (isIOS) { e.preventDefault(); window.location.href = icsUrl; }
      setTimeout(() => sheet.close(), 300);
    });
    $("[data-gcal]").addEventListener("click", () => setTimeout(() => sheet.close(), 300));
  })();
  datePill.addEventListener("click", () => {
    if (typeof sheet.showModal !== "function") {
      window.open($("[data-gcal]").href, "_blank", "noopener");
      return;
    }
    sheet.showModal();
    addOverlayEntry();
  });
  sheet.addEventListener("click", (e) => { if (e.target === sheet) sheet.close(); });
  sheet.addEventListener("close", dropOverlayEntry);

  /* ---------- 7. Celebrations ---------- */
  const events = (C.celebrations && C.celebrations.events) || [];
  const oneLine = (text) => String(text || "").replace(/\s*\n\s*/g, " ");
  function buildEventCard(ev) {
    const art = ["mehndi", "sangeet", "haldi", "vivah"].includes(ev.art) ? ev.art : "mehndi";
    const timings = el("div", { class: "event__timings" },
      (ev.timings || []).map((t) => el("p", null,
        t.label ? el("b", null, t.label) : null,
        t.label ? " - " : null,
        t.time || "")));
    return el("article", { class: `card card--event event--${art}` },
      el("img", { class: "event__art", src: `assets/art/fn-${art}.webp`, alt: "", loading: "lazy" }),
      el("div", { class: "event__text" },
        el("p", { class: "event__day" }, ev.day || ""),
        el("p", { class: "event__date" }, ev.dateLine || ""),
        ev.blurb ? el("p", { class: "event__blurb" }, ev.blurb) : null,
        el("h3", { class: "display event__name", "data-fit": true }, ev.name || ""),
        timings,
        ev.venue ? el("p", { class: "event__venue" }, ev.venue) : null));
  }
  function buildCaption(ev) {
    const theme = ev.theme || {};
    const dots = el("span", { class: "theme__dots", "aria-hidden": "true" },
      (theme.colours || []).slice(0, 4).map((colour) => {
        const dot = el("i");
        dot.style.setProperty("--c", colour);
        return dot;
      }));
    return el("div", { class: "event-caption" },
      el("p", { class: "event-caption__name" }, oneLine(ev.name)),
      ev.when ? el("p", { class: "event-caption__when" }, ev.when) : null,
      theme.name ? el("p", { class: "theme" }, dots,
        el("span", { class: "theme__text" }, el("small", null, "Colour theme"), el("em", null, theme.name))) : null);
  }
  const eventsTrack = $("[data-events]");
  events.forEach((ev, i) => {
    const card = buildEventCard(ev);
    const open = el("button", { class: "event__open", type: "button", "aria-label": `Open the ${oneLine(ev.name)} card full screen` });
    open.addEventListener("click", () => openViewer("events", i, open));
    card.appendChild(open);
    eventsTrack.appendChild(el("div", {
      class: "slide", role: "group", "aria-roledescription": "slide", "aria-label": `${i + 1} of ${events.length}: ${oneLine(ev.name)}`,
    }, card, buildCaption(ev)));
  });

  /* ---------- 8. Pre-wedding photos (the row stays hidden until photos are listed) ---------- */
  const shoot = C.prewedding || {};
  const photos = (shoot.photos || []).map((p) => (typeof p === "string" ? { src: p } : p)).filter((p) => p && p.src);
  const photoTrack = $("[data-photos]");
  photos.forEach((p, i) => {
    const btn = el("button", { class: "photo", type: "button", "aria-label": `Open photo ${i + 1} full size` },
      el("img", { src: p.src, alt: p.alt || `Pre-wedding photo ${i + 1}`, loading: "lazy" }));
    btn.addEventListener("click", () => openViewer("photos", i, btn));
    photoTrack.appendChild(el("div", { class: "slide" }, btn));
  });
  if (photos.length) $("[data-prewedding]").hidden = false;

  /* ---------- 9. Sideways rows: dots, arrows, snapping ---------- */
  function setupCarousel(root) {
    const track = $(".carousel__track", root);
    const slides = Array.from(track.children);
    const nav = $(".carousel__nav", root);
    if (slides.length < 2) { nav.hidden = true; return; }
    const prev = $("[data-prev]", root);
    const next = $("[data-next]", root);
    const dots = slides.map((_, i) => {
      const dot = el("button", { type: "button", "aria-label": `Show ${i + 1} of ${slides.length}` });
      dot.addEventListener("click", () => go(i));
      $("[data-dots]", root).appendChild(dot);
      return dot;
    });
    let current = -1;
    const centreOf = (i) => slides[i].offsetLeft - (track.clientWidth - slides[i].offsetWidth) / 2;
    function go(i) {
      const target = Math.max(0, Math.min(slides.length - 1, i));
      track.scrollTo({ left: centreOf(target), behavior: reducedMotion ? "auto" : "smooth" });
    }
    function update() {
      const mid = track.scrollLeft + track.clientWidth / 2;
      let best = 0, bestDist = Infinity;
      slides.forEach((s, i) => {
        const d = Math.abs(s.offsetLeft + s.offsetWidth / 2 - mid);
        if (d < bestDist) { bestDist = d; best = i; }
      });
      if (best === current) return;
      current = best;
      dots.forEach((d, i) => d.setAttribute("aria-current", String(i === best)));
      prev.disabled = best === 0;
      next.disabled = best === slides.length - 1;
    }
    let ticking = false;
    track.addEventListener("scroll", () => {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => { ticking = false; update(); });
    }, { passive: true });
    prev.addEventListener("click", () => go(current - 1));
    next.addEventListener("click", () => go(current + 1));
    window.addEventListener("resize", () => { current = -1; update(); });
    update();
  }
  $$("[data-carousel]").forEach(setupCarousel);

  /* ---------- 10. Full-screen viewer (function cards and photos) ---------- */
  const viewer = $("[data-viewer]");
  const viewerTrack = $("[data-viewer-track]");
  const vPrev = $("[data-viewer-prev]");
  const vNext = $("[data-viewer-next]");
  let viewerReturnFocus = null;

  function viewerIndex() {
    return Math.round(viewerTrack.scrollLeft / Math.max(1, viewerTrack.clientWidth));
  }
  function updateViewerButtons() {
    const n = viewerTrack.children.length;
    const i = viewerIndex();
    vPrev.hidden = n < 2 || i <= 0;
    vNext.hidden = n < 2 || i >= n - 1;
  }
  function openViewer(kind, index, returnFocus) {
    viewerTrack.textContent = "";
    if (kind === "events") {
      events.forEach((ev) => {
        const card = buildEventCard(ev);
        card.classList.add("in-view");
        viewerTrack.appendChild(el("div", { class: "viewer__slide" }, card));
      });
      viewer.setAttribute("aria-label", "Celebrations");
    } else {
      photos.forEach((p, i) => {
        viewerTrack.appendChild(el("div", { class: "viewer__slide" },
          el("img", { class: "viewer__photo", src: p.src, alt: p.alt || `Pre-wedding photo ${i + 1}` })));
      });
      viewer.setAttribute("aria-label", "Pre-wedding photos");
    }
    viewerReturnFocus = returnFocus || null;
    if (typeof viewer.showModal === "function") viewer.showModal();
    else viewer.setAttribute("open", "");
    document.documentElement.classList.add("is-locked");
    viewerTrack.scrollLeft = index * viewerTrack.clientWidth;
    requestAnimationFrame(() => {
      viewerTrack.scrollLeft = index * viewerTrack.clientWidth;
      fitAll(viewerTrack);
      updateViewerButtons();
    });
    addOverlayEntry();
  }
  function closeViewer() {
    if (!viewer.open) return;
    if (typeof viewer.close === "function") viewer.close();
    else viewer.removeAttribute("open");
    document.documentElement.classList.remove("is-locked");
    viewerTrack.textContent = "";
    dropOverlayEntry();
    if (viewerReturnFocus) viewerReturnFocus.focus({ preventScroll: true });
  }
  $("[data-viewer-close]").addEventListener("click", closeViewer);
  viewer.addEventListener("cancel", (e) => { e.preventDefault(); closeViewer(); });
  viewer.addEventListener("click", (e) => {
    if (e.target.classList.contains("viewer__slide") || e.target === viewerTrack) closeViewer();
  });
  const stepViewer = (d) => viewerTrack.scrollTo({
    left: (viewerIndex() + d) * viewerTrack.clientWidth, behavior: reducedMotion ? "auto" : "smooth",
  });
  vPrev.addEventListener("click", () => stepViewer(-1));
  vNext.addEventListener("click", () => stepViewer(1));
  viewer.addEventListener("keydown", (e) => {
    if (e.key === "ArrowLeft") stepViewer(-1);
    if (e.key === "ArrowRight") stepViewer(1);
  });
  viewerTrack.addEventListener("scroll", () => requestAnimationFrame(updateViewerButtons), { passive: true });
  window.addEventListener("popstate", () => {
    overlayEntry = false; // the back button already took the entry off
    if (viewer.open) closeViewer();
    if (sheet.open) sheet.close();
  });

  /* ---------- 11. Wishes → WhatsApp ---------- */
  (function setupWishes() {
    const list = $("[data-wishes]");
    (C.wishes.featured || []).slice(0, 2).forEach((w) => {
      list.appendChild(el("li", null, el("q", null, w.text || ""), el("cite", null, w.from || "")));
    });
    if (!list.children.length) list.hidden = true;

    const form = $("[data-wish-form]");
    const nameField = $("#wish-name");
    const textField = $("#wish-text");
    const note = $("[data-wish-note]");
    [nameField, textField].forEach((f) => f.addEventListener("input", () => f.classList.remove("is-invalid")));
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = nameField.value.trim();
      const message = textField.value.trim();
      nameField.classList.toggle("is-invalid", !name);
      textField.classList.toggle("is-invalid", !message);
      if (!name || !message) {
        setText(note, !message ? "Please write a few words for the couple." : "Please add your name.");
        (!message ? textField : nameField).focus();
        return;
      }
      const couple = (C.scroll.names || []).join(" & ");
      const text = `💌 Wishes for ${couple}\n\n${message}\n\n— ${name}`;
      const number = String(C.wishes.whatsapp || "").replace(/\D/g, "");
      const url = `https://wa.me/${number}?text=${encodeURIComponent(text)}`;
      const win = window.open(url, "_blank");
      if (win) win.opener = null;
      else window.location.href = url;
      setText(note, "WhatsApp is opening with your wish. Just tap send there.");
    });
  })();

  /* ---------- 12. Share your photos (uploads to the couple's album) ---------- */
  (function setupAlbum() {
    const input = $("[data-photo-input]");
    const zone = $("[data-dropzone]");
    const grid = $("[data-uploads]");
    const status = $("[data-upload-status]");
    const endpoint = String((C.photoAlbum && C.photoAlbum.uploadUrl) || "").trim();
    const validEndpoint = /^https:\/\//.test(endpoint);
    const MAX_FILES = 24, MAX_SIDE = 2560, PARALLEL = 2;
    const queue = [];
    let active = 0, done = 0, failed = 0;

    function showStatus(message, warn) {
      setText(status, message);
      status.classList.toggle("is-warn", Boolean(warn));
    }
    function refreshStatus() {
      const parts = [];
      if (done) parts.push(`✓ ${done} photo${done === 1 ? "" : "s"} added to the wedding album`);
      if (failed) parts.push(`${failed} could not be uploaded. Please try those again.`);
      if (active || queue.length) parts.unshift("Uploading…");
      showStatus(parts.join(" · "), failed > 0 && !done);
    }
    async function shrink(file) {
      try {
        const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
        const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
        if (scale === 1 && file.type === "image/jpeg" && file.size < 4e6) {
          if (bitmap.close) bitmap.close();
          return { blob: file, name: file.name, type: file.type };
        }
        const canvas = document.createElement("canvas");
        canvas.width = Math.round(bitmap.width * scale);
        canvas.height = Math.round(bitmap.height * scale);
        canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
        if (bitmap.close) bitmap.close();
        const blob = await new Promise((resolve, reject) =>
          canvas.toBlob((b) => (b ? resolve(b) : reject(new Error("could not encode photo"))), "image/jpeg", 0.87));
        return { blob, name: file.name.replace(/\.[^.]+$/, "") + ".jpg", type: "image/jpeg" };
      } catch (err) {
        return { blob: file, name: file.name, type: file.type || "application/octet-stream" };
      }
    }
    const toBase64 = (blob) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(",")[1] || "");
      reader.onerror = () => reject(reader.error);
      reader.readAsDataURL(blob);
    });
    function post(body) {
      return new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();
        xhr.open("POST", endpoint);
        // A text/plain POST with no upload listener is a "simple" request: Google Apps Script
        // accepts it. (Safari and Firefox send a CORS preflight first when a page listens to
        // upload progress, and Apps Script cannot answer that, so the upload would fail.)
        xhr.setRequestHeader("Content-Type", "text/plain;charset=utf-8");
        xhr.timeout = 180000;
        xhr.onload = () => {
          try {
            const res = JSON.parse(xhr.responseText);
            if (res && res.ok) resolve(res);
            else reject(new Error((res && res.error) || "upload refused"));
          } catch (err) {
            reject(new Error("unexpected reply from the album"));
          }
        };
        xhr.onerror = () => reject(new Error("network error"));
        xhr.ontimeout = () => reject(new Error("upload timed out"));
        xhr.send(body);
      });
    }
    // Without upload events, the bar follows the expected sending time while a photo is on
    // its way (its size over the speed of the earlier uploads, plus time for the album to
    // save it). It stops short of the end and only fills up, with a tick, once the album
    // replies that the photo is saved.
    let bytesPerSecond = 150 * 1024;
    async function upload(job) {
      const setProgress = (p) => job.tile.style.setProperty("--p", `${Math.round(p * 100)}%`);
      let timer = 0;
      try {
        setProgress(0.04);
        const prepared = await shrink(job.file);
        setProgress(0.1);
        const data = await toBase64(prepared.blob);
        const body = JSON.stringify({ name: prepared.name, type: prepared.type, data });
        setProgress(0.14);
        const started = performance.now();
        const expected = 1.5 + body.length / bytesPerSecond;
        timer = setInterval(() => {
          const t = (performance.now() - started) / 1000;
          setProgress(0.14 + 0.8 * (1 - Math.exp((-2 * t) / expected)));
        }, 150);
        await post(body);
        const seconds = (performance.now() - started) / 1000;
        bytesPerSecond = Math.min(8e6, Math.max(2e4, body.length / Math.max(0.2, seconds - 1)));
        clearInterval(timer);
        setProgress(1);
        job.tile.classList.add("is-done");
        job.tile.setAttribute("aria-label", "Uploaded");
        done += 1;
      } catch (err) {
        clearInterval(timer);
        job.tile.classList.add("is-failed");
        job.tile.setAttribute("aria-label", "Upload failed");
        failed += 1;
        console.warn("Photo upload failed:", err);
      }
    }
    function pump() {
      while (active < PARALLEL && queue.length) {
        const job = queue.shift();
        active += 1;
        upload(job).finally(() => { active -= 1; refreshStatus(); pump(); });
      }
      refreshStatus();
    }
    function addFiles(fileList) {
      const files = Array.from(fileList || [])
        .filter((f) => /^image\//.test(f.type) || /\.(heic|heif)$/i.test(f.name))
        .slice(0, MAX_FILES);
      if (!files.length) return;
      files.forEach((file) => {
        const img = el("img", { alt: "" });
        const url = URL.createObjectURL(file);
        img.onload = img.onerror = () => URL.revokeObjectURL(url);
        img.src = url;
        const tile = el("li", { class: "upload" }, img,
          el("span", { class: "upload__bar", "aria-hidden": "true" }, el("i")),
          el("span", { class: "upload__tick", "aria-hidden": "true" }, "✓"));
        grid.appendChild(tile);
        if (validEndpoint) queue.push({ file, tile });
        else tile.classList.add("is-failed");
      });
      if (!validEndpoint) {
        showStatus("The wedding album is not connected yet, so these photos were not uploaded.", true);
        console.warn("Add photoAlbum.uploadUrl in js/config.js to save guest photos (see tools/photo-album/README.md).");
        return;
      }
      pump();
    }
    input.addEventListener("change", () => { addFiles(input.files); input.value = ""; });
    ["dragenter", "dragover"].forEach((type) => zone.addEventListener(type, (e) => {
      e.preventDefault();
      zone.classList.add("is-over");
    }));
    ["dragleave", "dragend"].forEach((type) => zone.addEventListener(type, () => zone.classList.remove("is-over")));
    zone.addEventListener("drop", (e) => {
      e.preventDefault();
      zone.classList.remove("is-over");
      addFiles(e.dataTransfer && e.dataTransfer.files);
    });
  })();

  /* ---------- 13. RSVP and venue ---------- */
  const contacts = $("[data-contacts]");
  (C.rsvp.contacts || []).forEach((c) => {
    const li = el("li", null, `${c.name}: `);
    const dial = String(c.phone || "").replace(/[^\d+]/g, "");
    if (/^\+?\d{8,15}$/.test(dial)) li.appendChild(el("a", { href: `tel:${dial}` }, c.phone));
    else li.appendChild(document.createTextNode(c.phone || ""));
    contacts.appendChild(li);
  });
  const venue = C.venue || {};
  const mapsUrl = /^https:\/\//.test(venue.mapsUrl || "") ? venue.mapsUrl
    : "https://www.google.com/maps/search/?api=1&query=" +
      encodeURIComponent(venue.mapsQuery || String(venue.name || "").replace(/\n/g, " "));
  $("[data-maps]").href = mapsUrl;

  /* ---------- 14. Fit long names on one line ---------- */
  function fit(node) {
    node.style.removeProperty("--fit");
    const available = node.clientWidth;
    const needed = node.scrollWidth;
    if (available > 0 && needed > available + 0.5) {
      node.style.setProperty("--fit", ((available / needed) * 0.985).toFixed(4));
    }
  }
  function fitAll(root = document) { $$("[data-fit]", root).forEach(fit); }
  fontsReady.then(() => fitAll());
  window.addEventListener("load", () => fitAll());
  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => fitAll(), 150);
  });

  /* ---------- 15. Animate cards as they scroll into view ---------- */
  const ganeshText = $(".ganesh__text");
  const onVisible = (node) => {
    node.classList.add("in-view");
    if (node.classList.contains("card--ganesh")) fontsReady.then(() => ganeshText.classList.add("is-playing"));
  };
  const watched = $$(".invite > .card, [data-carousel]");
  if ("IntersectionObserver" in window) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) { onVisible(entry.target); io.unobserve(entry.target); }
      });
    }, { threshold: 0.2 });
    watched.forEach((node) => io.observe(node));
  } else {
    watched.forEach(onVisible);
  }
})();
