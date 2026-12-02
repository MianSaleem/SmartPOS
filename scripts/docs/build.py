#!/usr/bin/env python3
"""Builds website/docs/** from the page fragments in ./pages.

Each fragment starts with `desc:` (and optionally `h1:`) lines, then `---`, then the page body in HTML.
Shortcuts inside a body:
  [[shot NAME | alt text | caption]]   screenshot from website/assets/img/screens/{light,dark}-NAME.webp
  <fields> Label :: text </fields>     a field list; add "(optional)" after a label to mark it optional
The sidebar and page order come from NAV below. Run: python3 scripts/docs/build.py
"""
import html, os, re, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.normpath(os.path.join(HERE, '..', '..', 'website'))
SCREENS = os.path.join(SITE, 'assets/img/screens')
REPO = 'https://github.com/MianSaleem/SmartPOS'

NAV = [
    ('Get started', [('', 'Introduction'), ('installation', 'Install SmartPOS'), ('first-steps', 'First steps')]),
    ('Selling', [('pos', 'Point of sale'), ('registers', 'Cash registers'), ('sales', 'Sales'), ('gift-cards', 'Gift cards')]),
    ('Inventory', [('products', 'Products'), ('categories-units', 'Categories & units'), ('purchases', 'Purchases'), ('house-keeping', 'Returns & stock adjustments')]),
    ('People & money', [('customers-suppliers', 'Customers & suppliers'), ('payments-expenses', 'Payments & expenses'), ('users', 'Users & roles')]),
    ('Insights', [('reports', 'Alerts & reports')]),
    ('Setup', [('settings', 'Settings'), ('taxes', 'Taxes'), ('printers', 'Printers & receipts'), ('import', 'Import from CSV'), ('backups', 'Backups & sync'), ('shortcuts', 'Keyboard shortcuts')]),
]
ORDER = [(slug, title, group) for group, items in NAV for slug, title in items]


def url(slug):
    return '/docs/' + (slug + '/' if slug else '')


def parse(slug):
    path = os.path.join(HERE, 'pages', (slug or 'index') + '.html')
    raw = open(path, encoding='utf-8').read()
    head, body = raw.split('\n---\n', 1)
    meta = dict(line.split(': ', 1) for line in head.strip().splitlines())
    return meta, body


def shot(m):
    parts = [p.strip() for p in m.group(1).split('|')]
    name, alt = parts[0], parts[1]
    cap = parts[2] if len(parts) > 2 else ''
    has_dark = os.path.exists(os.path.join(SCREENS, f'dark-{name}.webp'))
    img = lambda theme, cls: (
        f'<img{cls} src="/assets/img/screens/{theme}-{name}.webp" width="2000" height="1250" loading="lazy" alt="{html.escape(alt)}" />'
    )
    imgs = img('light', ' class="shot-light"' if has_dark else '')
    if has_dark:
        imgs += '\n      ' + img('dark', ' class="shot-dark"').replace(f'alt="{html.escape(alt)}"', 'alt=""')
    cap_html = f'\n    <figcaption>{cap}</figcaption>' if cap else ''
    return f'<figure>\n    <div class="shot">\n      {imgs}\n    </div>{cap_html}\n  </figure>'


def fields(m):
    rows = []
    for line in m.group(1).strip().splitlines():
        label, desc = [s.strip() for s in line.split('::', 1)]
        small = ''
        if label.endswith('(optional)'):
            label, small = label[: -len('(optional)')].strip(), '<small>Optional</small>'
        rows.append(f'    <div><dt>{label}{small}</dt><dd>{desc}</dd></div>')
    return '<dl class="fields">\n' + '\n'.join(rows) + '\n  </dl>'


def render_body(body):
    body = re.sub(r'\[\[shot (.*?)\]\]', shot, body)
    body = re.sub(r'<fields>(.*?)</fields>', fields, body, flags=re.S)
    body = re.sub(r'<table>', '<div class="table-wrap"><table>', body)
    body = re.sub(r'</table>', '</table></div>', body)
    return body


def toc(body):
    items = re.findall(r'<h2 id="([^"]+)">(.*?)</h2>', body)
    if len(items) < 2:
        return ''
    lis = '\n'.join(f'          <li><a href="#{i}">{re.sub("<[^>]+>", "", t)}</a></li>' for i, t in items)
    return f'''      <aside class="docs-toc" aria-label="On this page">
        <h2>On this page</h2>
        <ul>
{lis}
        </ul>
      </aside>'''


def sidebar(active):
    out = []
    for group, items in NAV:
        out.append(f'          <h2>{html.escape(group)}</h2>\n          <ul>')
        for slug, title in items:
            cur = ' aria-current="page"' if slug == active else ''
            out.append(f'            <li><a href="{url(slug)}"{cur}>{html.escape(title)}</a></li>')
        out.append('          </ul>')
    return '\n'.join(out)


SPRITE = '''    <svg width="0" height="0" style="position: absolute" aria-hidden="true">
      <defs>
        <symbol id="i-github" viewBox="0 0 36 36" fill="currentColor">
          <path
            d="M18 2C9.16 2 2 9.16 2 18c0 7.07 4.58 13.07 10.94 15.18.8.15 1.1-.35 1.1-.77v-2.72c-4.45.97-5.39-2.15-5.39-2.15-.73-1.85-1.78-2.34-1.78-2.34-1.45-.99.11-.97.11-.97 1.6.11 2.45 1.65 2.45 1.65 1.43 2.44 3.75 1.74 4.66 1.33.15-1.03.56-1.74 1.02-2.14-3.55-.4-7.29-1.78-7.29-7.91 0-1.75.62-3.18 1.65-4.3-.17-.4-.71-2.03.16-4.23 0 0 1.34-.43 4.4 1.64A15.3 15.3 0 0 1 18 9.74c1.36 0 2.73.18 4 .54 3.06-2.07 4.4-1.64 4.4-1.64.87 2.2.32 3.83.16 4.23 1.03 1.12 1.64 2.55 1.64 4.3 0 6.15-3.74 7.5-7.3 7.9.57.49 1.08 1.47 1.08 2.96v4.39c0 .43.29.93 1.1.77C29.42 31.06 34 25.07 34 18 34 9.16 26.84 2 18 2"
          />
        </symbol>
        <symbol id="i-sun" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round">
          <circle cx="12" cy="12" r="4" /><path d="M12 2v2m0 16v2M4.9 4.9l1.4 1.4m11.4 11.4 1.4 1.4M2 12h2m16 0h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
        </symbol>
        <symbol id="i-moon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">
          <path d="M20.5 14.2A8.5 8.5 0 1 1 9.8 3.5a7 7 0 0 0 10.7 10.7Z" />
        </symbol>
        <symbol id="i-chevron" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="m6 9 6 6 6-6" />
        </symbol>
      </defs>
    </svg>'''


def page(slug, title, group, meta, body, prev, nxt):
    page_title = 'SmartPOS Docs' if not slug else f'{title} — SmartPOS Docs'
    desc = html.escape(meta['desc'], quote=True)
    canon = 'https://smartpos.co' + url(slug)
    h1 = meta.get('h1', title)
    pager = '      <nav class="pager" aria-label="Previous and next page">\n'
    if prev:
        pager += f'        <a class="prev" href="{url(prev[0])}"><small>Previous</small>{html.escape(prev[1])}</a>\n'
    if nxt:
        pager += f'        <a class="next" href="{url(nxt[0])}"><small>Next</small>{html.escape(nxt[1])}</a>\n'
    pager += '      </nav>'
    year = '2026'
    return f'''<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>{html.escape(page_title)}</title>
    <meta name="description" content="{desc}" />
    <link rel="canonical" href="{canon}" />
    <meta property="og:type" content="article" />
    <meta property="og:site_name" content="SmartPOS" />
    <meta property="og:title" content="{html.escape(page_title, quote=True)}" />
    <meta property="og:description" content="{desc}" />
    <meta property="og:url" content="{canon}" />
    <meta property="og:image" content="https://smartpos.co/assets/img/og.png" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="theme-color" content="#f6f5f1" media="(prefers-color-scheme: light)" />
    <meta name="theme-color" content="#0d0d0c" media="(prefers-color-scheme: dark)" />
    <link rel="icon" href="/favicon.ico" sizes="any" />
    <link rel="icon" href="/assets/icons/favicon.svg" type="image/svg+xml" />
    <link rel="apple-touch-icon" href="/assets/icons/apple-touch-icon.png" />
    <link rel="manifest" href="/site.webmanifest" />
    <link rel="preload" href="/assets/fonts/instrument-sans.woff2" as="font" type="font/woff2" crossorigin />
    <link rel="stylesheet" href="/assets/css/site.css" />
    <link rel="stylesheet" href="/assets/css/docs.css" />
    <script>
      document.documentElement.classList.add('js');
      try {{
        var t = localStorage.getItem('theme');
        if (t === 'dark' || t === 'light') document.documentElement.setAttribute('data-theme', t);
      }} catch (e) {{}}
    </script>
  </head>
  <body>
{SPRITE}

    <a class="skip" href="#main">Skip to content</a>

    <header class="site-header">
      <div class="wrap nav">
        <a class="brand" href="/" aria-label="SmartPOS home">
          <img class="brand-logo on-light" src="/assets/img/smartpos-logo-dark.png" width="168" height="24" alt="SmartPOS" />
          <img class="brand-logo on-dark" src="/assets/img/smartpos-logo-light.png" width="168" height="24" alt="SmartPOS" />
        </a>
        <nav class="nav-links" aria-label="Primary">
          <a href="/#features">Features</a>
          <a href="/#tour">Tour</a>
          <a href="/docs/" aria-current="page">Docs</a>
          <a href="/#open-source">Open source</a>
          <a href="/#faq">FAQ</a>
        </nav>
        <div class="nav-end">
          <a class="icon-btn" href="{REPO}" aria-label="SmartPOS on GitHub">
            <svg aria-hidden="true"><use href="#i-github" /></svg>
          </a>
          <button class="icon-btn theme-toggle" type="button" aria-label="Toggle dark mode">
            <svg class="i-moon" aria-hidden="true"><use href="#i-moon" /></svg>
            <svg class="i-sun" aria-hidden="true"><use href="#i-sun" /></svg>
          </button>
          <a class="btn btn-primary btn-sm" href="/#download">Download</a>
        </div>
      </div>
    </header>

    <div class="wrap docs">
      <aside class="docs-side">
        <button class="docs-menu-btn" type="button" aria-expanded="false" aria-controls="docs-nav">
          <span>Docs menu</span>
          <svg aria-hidden="true"><use href="#i-chevron" /></svg>
        </button>
        <nav class="docs-nav" id="docs-nav" aria-label="Documentation">
{sidebar(slug)}
        </nav>
      </aside>

      <main id="main" class="doc">
        <span class="eyebrow">{html.escape(group)}</span>
        <h1>{h1}</h1>
{render_body(body).rstrip()}

{pager}
        <p class="doc-foot">
          Something wrong or missing on this page? <a href="{REPO}/issues/new?title=Docs:%20{html.escape(title).replace(' ', '%20').replace('&amp;', '%26')}">Open an issue on GitHub</a>.
        </p>
      </main>
{toc(body)}
    </div>

    <footer class="site-footer">
      <div class="wrap">
        <div class="foot">
          <div>
            <a class="brand" href="/" aria-label="SmartPOS home" style="color: var(--ink)">
              <img class="brand-logo on-light" src="/assets/img/smartpos-logo-dark.png" width="168" height="24" alt="SmartPOS" />
              <img class="brand-logo on-dark" src="/assets/img/smartpos-logo-light.png" width="168" height="24" alt="SmartPOS" />
            </a>
            <p class="blurb">A free, open-source point of sale for small and medium businesses.</p>
          </div>
          <div>
            <h4>Product</h4>
            <ul>
              <li><a href="/#features">Features</a></li>
              <li><a href="/#tour">Tour</a></li>
              <li><a href="/#download">Download</a></li>
              <li><a href="/#faq">FAQ</a></li>
            </ul>
          </div>
          <div>
            <h4>Project</h4>
            <ul>
              <li><a href="/docs/">Documentation</a></li>
              <li><a href="{REPO}">Source code</a></li>
              <li><a href="{REPO}/releases">Releases</a></li>
              <li><a href="{REPO}/issues">Issues</a></li>
            </ul>
          </div>
          <div>
            <h4>Legal</h4>
            <ul>
              <li><a href="/privacy.html">Privacy</a></li>
              <li><a href="{REPO}/blob/main/LICENSE">GPL-3.0 License</a></li>
            </ul>
          </div>
        </div>
        <div class="legal">
          <span>© <span data-year>{year}</span> <a href="https://tecdiary.com">Tecdiary IT Solutions</a></span>
          <span>Released under the GNU General Public License v3.0</span>
        </div>
      </div>
    </footer>
    <script src="/assets/js/site.js" defer></script>
    <script src="/assets/js/docs.js" defer></script>
  </body>
</html>
'''


def main():
    out_root = os.path.join(SITE, 'docs')
    for i, (slug, title, group) in enumerate(ORDER):
        meta, body = parse(slug)
        prev = ORDER[i - 1][:2] if i > 0 else None
        nxt = ORDER[i + 1][:2] if i + 1 < len(ORDER) else None
        out_dir = os.path.join(out_root, slug) if slug else out_root
        os.makedirs(out_dir, exist_ok=True)
        with open(os.path.join(out_dir, 'index.html'), 'w', encoding='utf-8') as f:
            f.write(page(slug, title, group, meta, body, prev, nxt))
    print('built', len(ORDER), 'pages')


if __name__ == '__main__':
    main()
