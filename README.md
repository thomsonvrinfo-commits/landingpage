# SynthEdge landing page

Scroll-driven 3D landing page for **SynthEdge** – a live candle chart forms left → right as you scroll,
with the real product screens floating above it. React + Vite + Three.js. No backend, fully static.

**5 stops = 4 swipes:** Start → Replay → Journal → Edge → Begin (Log in, Start free, socials).
"Watch a replay" opens the product demo video.

## Run it locally

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # production build → dist/
npm run preview    # serve the production build
npm test           # scrolls all 5 stops in a fake browser and checks links, counter, video modal
```

Needs Node 18 or newer (`.nvmrc` says 20).

## Put it on Git

```bash
git init
git add .
git commit -m "SynthEdge landing page"
git branch -M main
git remote add origin https://github.com/<your-user>/synthedge-landing.git
git push -u origin main
```

## Deploy on Cloudflare Pages

1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git** → pick this repo.
2. Build settings:
   - **Framework preset:** Vite (or None)
   - **Build command:** `npm run build`
   - **Build output directory:** `dist`
   - **Environment variable:** `NODE_VERSION` = `20`
3. Save and deploy. Every push to `main` redeploys automatically.
4. **Custom domain:** Pages project → *Custom domains* → add `synthedgeapp.co.zw`
   (this replaces the current landing page, so do it when you are happy with the preview URL).

`public/_headers` already sets caching and basic security headers for Cloudflare Pages.

## Security

Static site: no logins or forms. It uses one first-party referral cookie for up to 60 days; no third-party scripts are used. What is already set up:

- `public/_headers` – HTTPS enforcement (HSTS), clickjacking protection, no MIME sniffing, locked-down browser permissions,
  and a strict **Content-Security-Policy in report-only mode**.
- `public/.well-known/security.txt` – where researchers report problems (update `Expires` once a year).
- `public/404.html` – proper "page not found" page instead of silently serving the home page.
- `.github/dependabot.yml` – weekly dependency update pull requests (`three` is ignored on purpose, it is pinned).
- `.github/workflows/ci.yml` – every push builds, runs `npm test` and `npm audit` on the production dependencies.
- Every external link uses `rel="noopener noreferrer"`; hidden scroll stops are `inert` for keyboard and screen readers.

**Turn the CSP on after one check:** deploy, open the site, scroll through all 5 stops, play the video, and look at the
browser console (F12). If there are no "Content-Security-Policy-Report-Only" warnings, change the header name in
`public/_headers` from `Content-Security-Policy-Report-Only` to `Content-Security-Policy` and redeploy.
If you later add analytics or any outside script, allow its domain in `script-src` / `connect-src`.

**Do in Cloudflare / GitHub (not code):** SSL mode *Full (strict)*, *Always Use HTTPS*, DNSSEC, Bot Fight Mode,
2FA on Cloudflare + GitHub + the domain registrar, branch protection on `main`, and SPF / DKIM / DMARC DNS records.

## Things you will want to edit

| What | Where |
|---|---|
| Log in / Start free / Instagram / Telegram / WhatsApp / **YouTube** / Privacy links | `src/config.js` |
| Email and phone shown at the end | `src/config.js` |
| Headlines and copy for each stop, the market tags, the 68% number | `src/content.js` |
| Product screens floating in the 3D scene | `public/panels/*.jpg` (keep the same ~1.39 : 1 shape) |
| Replay demo video + its poster frame | `public/media/replay-demo.mp4`, `replay-poster.jpg` |
| Info chips next to each screen, panel positions | top of `src/scene/createScene.js` |
| Colours, fonts, spacing | `src/styles.css` (`:root` variables at the top) |
| Page title, description, share image | `index.html`, `public/og.jpg` |
| Privacy Policy page (`/privacy`) | `public/privacy/index.html` |

### Add the YouTube icon
Open `src/config.js` and paste your channel URL into `youtube: ''`. The icon appears automatically.
While it is empty the icon is hidden, so there is never a dead link.

### Replace the replay video
Keep it small (the current one is under 1 MB). Example with ffmpeg:

```bash
ffmpeg -i input.mp4 -vf "scale=1280:-2,fps=24" -c:v libx264 -crf 25 -preset slow \
  -pix_fmt yuv420p -movflags +faststart -an public/media/replay-demo.mp4
```
If the new video has a different shape, change `aspect-ratio` on `.vm video` in `src/styles.css`.

## How it works

- `src/App.jsx` – owns the scroll progress, fades each text stop in and out, wires the video modal.
- `src/scene/createScene.js` – the Three.js world (candles, floor, floating screens, camera that follows the live candle).
  Pinned to `three@0.128.0` so the look stays exactly as designed – don't bump it without re-checking the visuals.
- Scrolling uses the browser's native scroll over five screen-high sections: firm snapping on desktop,
  soft "proximity" snapping on phones. Heights use `svh` so the mobile URL bar never shifts the stops.
- If WebGL is unavailable, the text, buttons and scrolling still work (no 3D scene).
- Respects `prefers-reduced-motion`.

## Folder map

```
index.html              meta tags, SEO, share image
src/config.js           all links
src/content.js          all copy
src/App.jsx             scroll + UI
src/components/         Nav, Stops, VideoModal, Icons
src/scene/createScene.js  the 3D scene
src/styles.css          design (graphite and bone, one blue accent)
public/                 panels, media, logo, favicon, og.jpg, 404.html, _headers, robots.txt, .well-known/
test/smoke.mjs          `npm test`
```
