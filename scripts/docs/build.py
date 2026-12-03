#!/usr/bin/env python3
"""Builds website/docs/** from the page fragments in ./pages.

Each fragment starts with `desc:` (and optionally `h1:`) lines, then `---`, then the page body in HTML.
Shortcuts inside a body:
  [[shot NAME | alt text | caption]]   screenshot from website/assets/img/screens/{light,dark}-NAME.webp
  <fields> Label :: text </fields>     a field list; add "(optional)" after a label to mark it optional
The sidebar and page order come from NAV below. Run: python3 scripts/docs/build.py

Alongside the HTML it writes a Markdown copy of every page (website/docs/<slug>.md) plus website/llms.txt and
website/llms-full.txt, so AI agents can read the docs without parsing the page chrome.
"""
import html, os, re, sys
from html.parser import HTMLParser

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
    <link rel="alternate" type="text/markdown" href="{md_url(slug)}" title="This page in Markdown" />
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
            <h2>Product</h2>
            <ul>
              <li><a href="/#features">Features</a></li>
              <li><a href="/#tour">Tour</a></li>
              <li><a href="/#download">Download</a></li>
              <li><a href="/#faq">FAQ</a></li>
            </ul>
          </div>
          <div>
            <h2>Project</h2>
            <ul>
              <li><a href="/docs/">Documentation</a></li>
              <li><a href="{REPO}">Source code</a></li>
              <li><a href="{REPO}/releases">Releases</a></li>
              <li><a href="{REPO}/issues">Issues</a></li>
            </ul>
          </div>
          <div>
            <h2>Legal</h2>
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


# ---------------------------------------------------------------------------
# Markdown copies for AI agents and LLM tools: /docs/<slug>.md, /llms.txt and
# /llms-full.txt (see https://llmstxt.org). They're generated from the same
# fragments as the HTML pages, so they never drift apart.

SITE_URL = 'https://smartpos.co'

LLMS_INTRO = f'''# SmartPOS

> SmartPOS is a free, open-source (GPL-3.0) desktop point of sale for shops, cafés and small businesses. It runs on
> macOS 11+, Windows 10+ and Linux, works fully offline, and has no subscription, license key, account or paid tier.
> The interface is available in English, Arabic (RTL) and Spanish.

- Website: {SITE_URL}/
- Download (latest release, all platforms): {REPO}/releases/latest
- Source code and issue tracker: {REPO}
- Built with Tauri, Svelte and PouchDB. Data is stored in a local database on the computer running the app; there is
  no SmartPOS cloud. Several tills can sync through a CouchDB server you host yourself.

Features: sales at the till (barcode scanning, several open orders, quick-cash buttons), products and stock (units,
variants, photos, categories, low-stock alerts, stock movement history), purchases and suppliers, customers with credit
sales and statements, cash registers (open with a float, close with a count), sale and purchase returns, damaged and
expired stock, reports (sales, purchases, expenses, payments, customers, suppliers, tax), gift cards, expenses, staff
accounts (admin, manager and staff roles, QR staff cards), CSV import, barcodes (Code 128, Code 39, EAN-8, EAN-13,
UPC), ESC/POS network and shared receipt printers, ZATCA QR codes on receipts, backups to a file or to your own Google
Drive, and signed automatic updates.
'''


class _Node:
    def __init__(self, tag, attrs):
        self.tag, self.attrs, self.kids = tag, dict(attrs), []


class _Tree(HTMLParser):
    VOID = {'br', 'img', 'hr', 'input', 'meta', 'link'}

    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.root = _Node('root', [])
        self.stack = [self.root]

    def handle_starttag(self, tag, attrs):
        node = _Node(tag, attrs)
        self.stack[-1].kids.append(node)
        if tag not in self.VOID:
            self.stack.append(node)

    def handle_endtag(self, tag):
        for i in range(len(self.stack) - 1, 0, -1):
            if self.stack[i].tag == tag:
                del self.stack[i:]
                break

    def handle_data(self, data):
        self.stack[-1].kids.append(data)


MD_BLOCK = {'p', 'h1', 'h2', 'h3', 'h4', 'ul', 'ol', 'pre', 'table', 'div', 'figure', 'dl', 'blockquote'}


def _abs(href):
    return SITE_URL + href if href.startswith('/') else href


def _wrap(text, mark):
    inner = text.strip()
    if not inner:
        return text
    lead = ' ' if text[:1].isspace() else ''
    trail = ' ' if text[-1:].isspace() else ''
    return f'{lead}{mark}{inner}{mark}{trail}'


def _inline(node):
    if isinstance(node, str):
        return re.sub(r'\s+', ' ', node)
    text = ''.join(_inline(k) for k in node.kids)
    tag = node.tag
    if tag in ('b', 'strong'):
        return _wrap(text, '**')
    if tag in ('i', 'em'):
        return _wrap(text, '*')
    if tag in ('code', 'kbd'):
        return _wrap(text, '`')
    if tag == 'a':
        return f'[{text.strip()}]({_abs(node.attrs.get("href", ""))})'
    if tag == 'img':
        return f'![{node.attrs.get("alt", "")}]({_abs(node.attrs.get("src", ""))})'
    return text


def _raw(node):
    return node if isinstance(node, str) else ''.join(_raw(k) for k in node.kids)


def _clean(text):
    return re.sub(r'\s+', ' ', text).strip()


def _md_list(node):
    out, n = [], 0
    for li in node.kids:
        if isinstance(li, str) or li.tag != 'li':
            continue
        n += 1
        marker = f'{n}. ' if node.tag == 'ol' else '- '
        body = '\n\n'.join(_blocks(li)).replace('\n', '\n' + ' ' * len(marker))
        out.append(marker + body)
    return '\n'.join(out)


def _md_table(node):
    rows = []

    def walk(n):
        for k in n.kids:
            if isinstance(k, str):
                continue
            if k.tag == 'tr':
                rows.append([_clean(_inline(c)).replace('|', '\\|') for c in k.kids if not isinstance(c, str) and c.tag in ('th', 'td')])
            else:
                walk(k)

    walk(node)
    if not rows:
        return ''
    width = max(len(r) for r in rows)
    rows = [r + [''] * (width - len(r)) for r in rows]
    lines = ['| ' + ' | '.join(rows[0]) + ' |', '|' + ' --- |' * width]
    lines += ['| ' + ' | '.join(r) + ' |' for r in rows[1:]]
    return '\n'.join(lines)


def _blocks(node):
    """Renders a node's children as a list of Markdown blocks. Runs of inline content become paragraphs."""
    out, inline = [], []

    def flush():
        text = _clean(''.join(inline))
        if text:
            out.append(text)
        inline.clear()

    for k in node.kids:
        if isinstance(k, str) or k.tag not in MD_BLOCK:
            inline.append(_inline(k))
            continue
        flush()
        tag, cls = k.tag, k.attrs.get('class', '')
        if tag in ('h1', 'h2', 'h3', 'h4'):
            out.append('#' * int(tag[1]) + ' ' + _clean(_inline(k)))
        elif tag in ('ul', 'ol'):
            out.append(_md_list(k))
        elif tag == 'pre':
            out.append('```\n' + _raw(k).strip('\n') + '\n```')
        elif tag == 'table':
            out.append(_md_table(k))
        elif tag == 'div' and 'callout' in cls:
            out.append('\n'.join(('> ' + line).rstrip() for line in '\n\n'.join(_blocks(k)).splitlines()))
        else:
            out.extend(_blocks(k))
    flush()
    return [b for b in out if b]


def md_url(slug):
    return '/docs/' + (slug or 'index') + '.md'


def markdown(slug, title, meta, body):
    # Same shortcuts as the HTML build, rewritten to plain HTML the converter understands.
    def md_shot(m):
        parts = [p.strip() for p in m.group(1).split('|')]
        cap = f'<p><i>{parts[2]}</i></p>' if len(parts) > 2 and parts[2] else ''
        return f'<p><img src="/assets/img/screens/light-{parts[0]}.webp" alt="{html.escape(parts[1])}"></p>{cap}'

    def md_fields(m):
        items = []
        for line in m.group(1).strip().splitlines():
            label, desc = [s.strip() for s in line.split('::', 1)]
            opt = ''
            if label.endswith('(optional)'):
                label, opt = label[: -len('(optional)')].strip(), ' (optional)'
            items.append(f'<li><b>{label}</b>{opt}: {desc}</li>')
        return '<ul>' + ''.join(items) + '</ul>'

    body = re.sub(r'\[\[shot (.*?)\]\]', md_shot, body)
    body = re.sub(r'<fields>(.*?)</fields>', md_fields, body, flags=re.S)
    # Docs index cards: <a><b>Title</b><span>Summary</span></a> becomes a list item.
    body = re.sub(r'<a href="([^"]+)"><b>(.*?)</b><span>(.*?)</span></a>', r'<li><a href="\1">\2</a>: \3</li>', body)
    body = re.sub(r'<div class="doc-cards">(.*?)</div>', r'<ul>\1</ul>', body, flags=re.S)
    tree = _Tree()
    tree.feed(body)
    tree.close()
    h1 = meta.get('h1', title)
    head = f'# {h1}\n\n> {meta["desc"]}\n\nWeb page: {SITE_URL}{url(slug)}\n\n'
    return head + '\n\n'.join(_blocks(tree.root)) + '\n'


def llms_index():
    out = [LLMS_INTRO]
    for group, items in NAV:
        out.append(f'## Docs: {group}\n')
        for slug, title in items:
            out.append(f'- [{title}]({SITE_URL}{md_url(slug)}): {parse(slug)[0]["desc"]}')
        out.append('')
    out.append('## Optional\n')
    out.append(f'- [Full documentation in one file]({SITE_URL}/llms-full.txt): every docs page above, concatenated')
    out.append(f'- [Privacy policy]({SITE_URL}/privacy.html): what the website and the app collect')
    out.append(f'- [Releases and changelog]({REPO}/releases): installers for every version')
    return '\n'.join(out) + '\n'


def write(path, text):
    with open(path, 'w', encoding='utf-8') as f:
        f.write(text)


def main():
    out_root = os.path.join(SITE, 'docs')
    full = [LLMS_INTRO]
    for i, (slug, title, group) in enumerate(ORDER):
        meta, body = parse(slug)
        prev = ORDER[i - 1][:2] if i > 0 else None
        nxt = ORDER[i + 1][:2] if i + 1 < len(ORDER) else None
        out_dir = os.path.join(out_root, slug) if slug else out_root
        os.makedirs(out_dir, exist_ok=True)
        write(os.path.join(out_dir, 'index.html'), page(slug, title, group, meta, body, prev, nxt))
        md = markdown(slug, title, meta, body)
        write(os.path.join(SITE, md_url(slug).lstrip('/')), md)
        full.append(md)
    write(os.path.join(SITE, 'llms.txt'), llms_index())
    write(os.path.join(SITE, 'llms-full.txt'), '\n---\n\n'.join(full))
    print('built', len(ORDER), 'pages, their Markdown copies, llms.txt and llms-full.txt')


if __name__ == '__main__':
    main()
