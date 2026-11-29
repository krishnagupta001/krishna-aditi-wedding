# Krishna & Aditi · wedding invite

The website is the **`site`** folder. Everything else here (`reference`, `tools`) is the
working material it was made from and does not get uploaded.

Live address once uploaded: **https://krishnagupta001.github.io/krishna-aditi-wedding/**

## What's on the invite

1. Shri Ganesh, with the shloka fading in word by word
2. The scroll with your A & K emblem: tap it, it unrolls and petals fall. Tapping the date offers
   "Add to calendar" (20 Feb 2027, 10 am – 11 pm, at the venue)
3. The families
4. The celebrations, swiped sideways: Haldi, Sangeet & Engagement, Shubh Vivah, Reception,
   Bidaai, each with its dress code. Tapping a card opens it full screen
5. RSVP numbers (tap to call)
6. The venue, with "Open in Google Maps"

A pre-wedding photo row is built in but stays hidden until you add photos (see below).

## Change any detail

Every name, date, time, dress code, phone number and the Maps link is in
**`site/js/config.js`**. Open it in any text editor, change the text between the quotes,
keep the quotes and commas, and save. `\n` inside a text starts a new line on the card.

The WhatsApp link preview (title and one line of text) is in the top part of
`site/index.html`, in the lines starting `<meta property="og:`.

## Add the pre-wedding photos

1. Put the photos in a new folder `site/assets/photos/` (JPG, ideally 1500–2000 px on the
   long side, so they load quickly on phones).
2. In `site/js/config.js`, list them under `prewedding`:
   `photos: ["assets/photos/1.jpg", "assets/photos/2.jpg", "assets/photos/3.jpg"],`
3. The row appears by itself after the celebrations.

## Upload to GitHub (first time)

1. Open your repository **krishnagupta001/krishna-aditi-wedding** on github.com.
2. Click **Add file → Upload files**.
3. On your Mac, open the **`site`** folder, press **Cmd+A** to select everything inside it,
   and drag it all into the upload box. Drag what is *inside* `site`, not the `site` folder
   itself: otherwise `index.html` ends up one level down and the page will not load.
4. Click **Commit changes**.
5. **Settings → Pages**: under Branch choose **main** and **/ (root)**, then **Save**.
6. Wait 1–2 minutes and open the live address above.

Open it on your phone and check it before you share the link: WhatsApp keeps the first
preview it sees for a link.

## Update it later

Upload only the files you changed (for example `js/config.js`) the same way. When GitHub
asks, the new file replaces the old one. For a file in a subfolder, open that folder on
GitHub first (for example `js`) and upload there, or drag the whole folder again.

## Preview on this Mac

In Terminal:

    cd ~/Desktop/invite/site
    python3 -m http.server 8765

then open http://localhost:8765/ (in Chrome, Cmd+Option+I then Cmd+Shift+M shows it at
phone size).

## Tools (only needed to change the artwork)

- `tools/extract_art.py` cuts the artwork out of the reference PDF in `reference/`.
- `tools/prepare_emblem.py` makes `site/assets/emblem.webp` from your emblem picture in
  `reference/user/`.
- `tools/test/interactions.mjs` and `tools/test/screenshots.mjs` check the site in Chrome.
