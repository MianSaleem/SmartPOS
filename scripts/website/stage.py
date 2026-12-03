#!/usr/bin/env python3
"""Copies website/ to a deploy folder, inlines the stylesheets into every HTML page and versions asset URLs.

A <link rel="stylesheet"> blocks the first render until the CSS has downloaded. The site's CSS is small
(about 6 KB gzipped for site.css), so putting it in a <style> tag removes that request from the critical path
and the page can paint as soon as the HTML arrives. The source files keep their <link> tags, so local
preview and editing work as before; only the deployed copy is changed.

Run: python3 scripts/website/stage.py _site
"""
import hashlib, os, re, shutil, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SITE = os.path.normpath(os.path.join(HERE, '..', '..', 'website'))
SKIP = shutil.ignore_patterns('README.md', '.DS_Store')
LINK = re.compile(r'<link rel="stylesheet" href="/assets/css/([\w-]+\.css)" />')


def load_css(name, cache={}):
    if name not in cache:
        css = open(os.path.join(SITE, 'assets', 'css', name), encoding='utf-8').read()
        # url('../fonts/x') is relative to the CSS file; once inlined it would resolve against the page.
        css = re.sub(r"url\((['\"]?)\.\./", r'url(\1/assets/', css)
        css = re.sub(r'/\*.*?\*/', '', css, flags=re.S)
        css = '\n'.join(line.strip() for line in css.splitlines() if line.strip())
        if '../' in css:
            sys.exit(f'{name}: relative url() left after rewriting, check it before inlining')
        cache[name] = css
    return cache[name]


def main():
    if len(sys.argv) != 2:
        sys.exit('usage: stage.py OUT_DIR')
    out = os.path.abspath(sys.argv[1])
    shutil.rmtree(out, ignore_errors=True)
    shutil.copytree(SITE, out, ignore=SKIP)
    pages = 0
    for root, _, files in os.walk(out):
        for f in files:
            if not f.endswith('.html'):
                continue
            path = os.path.join(root, f)
            src = open(path, encoding='utf-8').read()
            dst = LINK.sub(lambda m: f'<style>\n{load_css(m.group(1))}\n</style>', src)
            if dst != src:
                open(path, 'w', encoding='utf-8').write(dst)
                pages += 1
    versioned = version_assets(out)
    print(f'staged {out}, inlined CSS in {pages} pages, versioned {versioned} asset URLs')


# _headers caches /assets/* for a year, so every reference to an asset gets ?v=<content hash>. When a file
# changes its URL changes too, and browsers fetch the new copy instead of keeping the old one for a year.
ASSET_URL = re.compile(r'((?:https://smartpos\.co)?/assets/[\w./-]+\.\w+)(?![\w?])')
VERSIONED_EXT = ('.html', '.webmanifest', '.md', '.txt')


def version_assets(out):
    hashes, count = {}, 0

    def tag(m):
        nonlocal count
        rel = m.group(1).split('/assets/', 1)[1]
        file = os.path.join(out, 'assets', rel)
        if not os.path.isfile(file):
            return m.group(0)
        if rel not in hashes:
            hashes[rel] = hashlib.sha256(open(file, 'rb').read()).hexdigest()[:8]
        count += 1
        return f'{m.group(1)}?v={hashes[rel]}'

    for root, _, files in os.walk(out):
        for f in files:
            if f.endswith(VERSIONED_EXT):
                path = os.path.join(root, f)
                src = open(path, encoding='utf-8').read()
                dst = ASSET_URL.sub(tag, src)
                if dst != src:
                    open(path, 'w', encoding='utf-8').write(dst)
    return count


if __name__ == '__main__':
    main()
