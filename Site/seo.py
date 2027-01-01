"""Deterministic search-engine metadata for the complete public site."""
from collections import defaultdict
from html import escape
from urllib.parse import quote
from xml.etree import ElementTree as ET
import re

LANGUAGES = ('fr', 'en', 'es', 'pt', 'it', 'ja', 'de')
STABLE = re.compile(r'versions/(\d+\.\d+\.\d+)/')
PAGE = re.compile(r'(?:versions/([^/]+)/)?(?:(en|es|pt|it|ja|de)/)?([^/]+\.html)$')
META = re.compile(r'<link\b[^>]*\brel="(?:canonical|alternate)"[^>]*>', re.I)
MAIN = re.compile(r'<main\b[^>]*>.*?</main>', re.S | re.I)
SITEMAP_NS = 'http://www.sitemaps.org/schemas/sitemap/0.9'


def public_url(origin, path):
    if path == 'index.html' or path.endswith('/index.html'):
        path = path[:-len('index.html')]
    return origin + quote(path, safe='/.-_')


def apply(files, domain, current_version):
    """Use same-language canonical URLs and reciprocal hreflang, never noindex.

    Source tags stay immutable. Only generated head metadata is added in the
    final composed site; standalone snapshots do not contain site-wide SEO.
    """
    if not re.fullmatch(r'[A-Za-z0-9.-]+', domain):
        raise ValueError('Invalid public site domain')
    origin = 'https://' + domain + '/'
    pages = {name: data.decode('utf-8') for name, data in files.items() if PAGE.fullmatch(name)}
    groups = defaultdict(dict)
    for name in pages:
        version, lang, page = PAGE.fullmatch(name).groups()
        groups[version or '', page][lang or 'fr'] = name
    versions = sorted({m[1] for n in pages if (m := STABLE.match(n))}, key=lambda v: tuple(map(int,v.split('.'))), reverse=True)
    stable = versions[0] if versions else ''
    preferred = {name: name for name in pages}

    def main(name):
        m = MAIN.search(pages[name])
        return m.group() if m else None

    # Collapse duplicates only if the corresponding main content is identical
    # in every locale. An actually different development page remains distinct.
    if stable and current_version == stable:
        for (version, page), current in groups.items():
            if version:
                continue
            released = groups.get((stable,page), {})
            if set(current) != set(released) or not all(main(current[l]) is not None and main(current[l]) == main(released[l]) for l in current):
                continue
            for lang in current:
                if page == 'index.html':
                    preferred[released[lang]] = current[lang]
                else:
                    preferred[current[lang]] = released[lang]

    for name, source in pages.items():
        version, lang, page = PAGE.fullmatch(name).groups()
        canonical = preferred[name]
        cv, _, cp = PAGE.fullmatch(canonical).groups()
        family = groups[cv or '', cp]
        head, end, tail = source.partition('</head>')
        if not end:
            raise ValueError('Missing HTML head: '+name)
        has_locales = 'hreflang=' in head
        # Preserve non-language alternate links (feeds, etc.).
        def clean(m):
            tag = m.group()
            return '' if 'rel="canonical"' in tag.lower() or 'hreflang=' in tag.lower() else tag
        head = META.sub(clean, head)
        links = [f'<link rel="canonical" href="{escape(public_url(origin, canonical), quote=True)}">']
        if has_locales:
            for locale in LANGUAGES:
                if locale in family:
                    links.append(f'<link rel="alternate" hreflang="{locale}" href="{escape(public_url(origin,preferred[family[locale]]), quote=True)}">')
            if 'fr' in family:
                links.append(f'<link rel="alternate" hreflang="x-default" href="{escape(public_url(origin,preferred[family["fr"]]),quote=True)}">')
        files[name] = (head + ''.join(links) + end + tail).encode('utf-8')

    # Include the principal landing pages and stable documentation. Historical
    # prereleases and standalone component demos remain crawlable but receive no
    # priority in the sitemap. If no stable exists yet, use current doc pages.
    urls = set()
    for name, source in pages.items():
        version, _, page = PAGE.fullmatch(name).groups()
        if 'id="doc-shell-navbar"' not in source:
            continue
        if (not version and (page == 'index.html' or not stable)) or (version in versions):
            urls.add(public_url(origin, preferred[name]))
    urlset = ET.Element('urlset', xmlns=SITEMAP_NS)
    for url in sorted(urls):
        element = ET.SubElement(urlset, 'url')
        ET.SubElement(element,'loc').text = url
    ET.indent(urlset)
    files['sitemap.xml'] = ET.tostring(urlset, encoding='utf-8', xml_declaration=True) + b'\n'
    files['robots.txt'] = ('User-agent: *\nAllow: /\nSitemap: '+origin+'sitemap.xml\n').encode('utf-8')
    return files
