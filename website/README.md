# smartpos.co website

Static site for [smartpos.co](https://smartpos.co). Plain HTML, CSS and JavaScript, so there's no build step and no dependencies.

```
website/
├── index.html          landing page (features, tour, download, FAQ)
├── docs/               documentation, one folder per page (/docs/pos/ etc.), generated, see below
├── privacy.html
├── 404.html
├── favicon.ico  robots.txt  sitemap.xml  site.webmanifest
└── assets/
    ├── css/site.css    plus docs.css for the documentation pages
    ├── js/site.js      theme toggle, OS detection, gallery tabs, live release links (docs.js: docs menu)
    ├── fonts/          Instrument Sans, plus Inter Display as the non-Apple fallback for the SF Pro Display hero headline (self-hosted, OFL)
    ├── icons/
    └── img/            og.png, logo mark, app screenshots (WebP, light + dark)
```

## Preview locally

```sh
cd website && python3 -m http.server 8765
```

Then open http://localhost:8765. Paths are root-relative (`/assets/...`), so serve the folder as the site root rather than opening the file directly.

## Deploy

Upload the contents of `website/` to the web root of smartpos.co. Any static host works (Cloudflare Pages, Netlify, GitHub Pages, S3, nginx/Apache). Point the host's "not found" page at `404.html`.

## Documentation

The pages in `docs/` are plain HTML, generated from the fragments in `../scripts/docs/pages/` so the sidebar, header and footer stay the same on every page. To change the docs, edit a fragment (or add one and list it in `NAV` in `scripts/docs/build.py`), then run:

```sh
python3 scripts/docs/build.py
```

The old docs lived at `docs.smartpos.co`. To keep old links working, redirect that host to the new pages, for example with a Cloudflare redirect rule or your host's redirect settings:

| Old URL | New URL |
| --- | --- |
| `docs.smartpos.co/` | `smartpos.co/docs/` |
| `/installation` | `/docs/installation/` |
| `/guide/dashboard` | `/docs/` |
| `/guide/pos-screen` | `/docs/pos/` |
| `/guide/house-keepings` | `/docs/house-keeping/` |
| `/guide/alerts-reports` | `/docs/reports/` |
| `/guide/sales-purchases` | `/docs/sales/` |
| `/guide/<page>` (all others) | `/docs/<page>/` |

## Downloads

The download section calls `https://api.github.com/repos/MianSaleem/SmartPOS/releases/latest` and links straight to the `.dmg`, `.exe`, `.msi`, `.AppImage`, `.deb` and `.rpm` files from the latest published release. If that request fails (no public release yet, rate limit, offline), the buttons fall back to the GitHub releases page.

If the repository moves, update `REPO` in `assets/js/site.js` and the `github.com/MianSaleem/SmartPOS` links in the HTML files.

## Screenshots

The screenshots come from the real app running with **Settings → Load Demo Data**, captured at 1440×900 @2x and converted with `cwebp -q 82 -resize 2000 0`. Each one has a `light-` and a `dark-` version; the page shows the one that matches the visitor's theme.
