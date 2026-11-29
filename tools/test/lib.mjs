// Shared helpers for the invite's browser checks: find playwright-core and Chrome,
// serve site/ on a private port, and phone sizes to test.
import { createRequire } from "node:module";
import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "../..");
export const SITE = path.join(ROOT, "site");
export const REFERENCE = path.join(ROOT, "reference", "extracted");
export const CHROME = process.env.CHROME_PATH || "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome";

export const PHONES = [
  { name: "360x640", width: 360, height: 640 },
  { name: "375x667", width: 375, height: 667 },
  { name: "390x844", width: 390, height: 844 },
  { name: "430x932", width: 430, height: 932 },
];
export const DESKTOP = { name: "desktop-1440x900", width: 1440, height: 900 };

// An Android phone user agent, so the page treats the browser as a phone (not as an iPad,
// which macOS Chrome with touch emulation would otherwise look like).
export const PHONE_UA =
  "Mozilla/5.0 (Linux; Android 14; Pixel 8) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Mobile Safari/537.36";

export function loadPlaywright() {
  const require = createRequire(import.meta.url);
  const tried = [process.env.PLAYWRIGHT_CORE, "playwright-core", "/tmp/invite-pw/node_modules/playwright-core"].filter(Boolean);
  for (const id of tried) {
    try {
      return require(id);
    } catch {
      // try the next location
    }
  }
  throw new Error(
    "playwright-core was not found. Install it outside the workspace, for example:\n" +
    "  mkdir -p /tmp/invite-pw && npm install --prefix /tmp/invite-pw playwright-core",
  );
}

export async function launchChrome(pw) {
  if (!fs.existsSync(CHROME)) throw new Error(`Google Chrome not found at ${CHROME} (set CHROME_PATH)`);
  return pw.chromium.launch({ executablePath: CHROME, headless: true });
}

export function phoneContextOptions(vp, extra = {}) {
  const phone = vp.width < 700;
  return {
    viewport: { width: vp.width, height: vp.height },
    deviceScaleFactor: extra.deviceScaleFactor || (phone ? 3 : 1),
    isMobile: phone,
    hasTouch: phone,
    userAgent: phone ? PHONE_UA : undefined,
    ignoreHTTPSErrors: true, // the local stand-in album uses a self-signed certificate
    ...extra,
  };
}

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".json": "application/json",
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
};

// Plain static file server for site/ (like any static host), on a free port.
export function serveSite(root = SITE) {
  const server = http.createServer((req, res) => {
    const url = new URL(req.url, "http://localhost");
    let file = path.normalize(path.join(root, decodeURIComponent(url.pathname)));
    if (!file.startsWith(root)) {
      res.writeHead(403).end();
      return;
    }
    if (url.pathname.endsWith("/")) file = path.join(file, "index.html");
    fs.readFile(file, (err, data) => {
      if (err) {
        res.writeHead(404, { "content-type": "text/plain" }).end("not found");
        return;
      }
      res.writeHead(200, {
        "content-type": TYPES[path.extname(file).toLowerCase()] || "application/octet-stream",
        "cache-control": "no-store",
      });
      res.end(data);
    });
  });
  return new Promise((resolve) => {
    server.listen(0, "127.0.0.1", () => {
      resolve({ url: `http://127.0.0.1:${server.address().port}/`, close: () => new Promise((r) => server.close(r)) });
    });
  });
}

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
