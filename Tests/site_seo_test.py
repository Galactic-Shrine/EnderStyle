"""Search indexing metadata without changing the historical page body."""
from pathlib import Path
import re, sys, unittest
from xml.etree import ElementTree as ET
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Site'))
from seo import apply, LANGUAGES

DOMAIN = 'enderstyle.example.test'
ORIGIN = 'https://' + DOMAIN + '/'


def fixture(versions=('', 'versions/1.0.0/', 'versions/1.0.0-alpha.3/')):
    files = {}
    for prefix in versions:
        langs = LANGUAGES[:4] if 'alpha' in prefix else LANGUAGES
        for lang in langs:
            locale = '' if lang == 'fr' else lang+'/'
            for page in ('index.html','colors.html','about.html'):
                main = f'<main>{page} {lang}</main>'
                links = ''.join(f'<link rel="alternate" hreflang="{l}" href="{page}">' for l in langs)
                files[prefix+locale+page] = f'<html lang="{lang}"><head>{links}</head><body><nav id="doc-shell-navbar"></nav>{main}</body></html>'.encode()
    return files


def canonical(data):
    return re.search(rb'rel="canonical" href="([^"]+)"',data).group(1).decode()


def alternates(data):
    return dict((l.decode(),h.decode()) for l,h in re.findall(rb'hreflang="([^"]+)" href="([^"]+)"',data))


class SEO(unittest.TestCase):
    def test_stable_preferred_for_identical_docs_and_root_home(self):
        files = fixture()
        original = dict(files)
        apply(files, DOMAIN, '1.0.0')
        self.assertEqual(canonical(files['index.html']), ORIGIN)
        self.assertEqual(canonical(files['versions/1.0.0/index.html']), ORIGIN)
        for lang in LANGUAGES:
            locale='' if lang=='fr' else lang+'/'
            name=locale+'colors.html'; stable='versions/1.0.0/'+name
            self.assertEqual(canonical(files[name]),ORIGIN+stable)
            self.assertEqual(canonical(files[stable]),ORIGIN+stable)
            self.assertEqual(alternates(files[name]),alternates(files[stable]))
            self.assertEqual(alternates(files[stable])['x-default'],ORIGIN+'versions/1.0.0/colors.html')
            self.assertEqual(alternates(files[stable])[lang],ORIGIN+stable)
        for name,data in original.items():
            self.assertEqual(data.split(b'</head>')[1],files[name].split(b'</head>')[1])

    def test_distinct_development_and_old_languages_remain_distinct(self):
        files=fixture(); files['about.html']=files['about.html'].replace(b'about.html fr',b'new about')
        apply(files,DOMAIN,'1.0.0')
        self.assertEqual(canonical(files['about.html']),ORIGIN+'about.html')
        self.assertEqual(canonical(files['en/about.html']),ORIGIN+'en/about.html')
        old='versions/1.0.0-alpha.3/en/about.html'
        self.assertEqual(canonical(files[old]),ORIGIN+old)
        self.assertEqual(set(alternates(files[old])),{'fr','en','es','pt','x-default'})
        self.assertTrue(all('alpha.3/' in url for url in alternates(files[old]).values()))

    def test_sitemap_canonicals_only_and_robots_allow(self):
        files=fixture(); apply(files,DOMAIN,'1.0.0')
        urls=[e.text for e in ET.fromstring(files['sitemap.xml']).iter('{http://www.sitemaps.org/schemas/sitemap/0.9}loc')]
        self.assertEqual(len(urls),21)
        self.assertEqual(len(urls),len(set(urls)))
        for url in urls:
            name=url.removeprefix(ORIGIN); name=name+'index.html' if not name or name.endswith('/') else name
            self.assertEqual(canonical(files[name]),url)
        self.assertFalse(any('alpha' in u for u in urls))
        self.assertIn(b'Allow: /',files['robots.txt'])
        self.assertNotIn(b'Disallow:',files['robots.txt'])
        self.assertIn((ORIGIN+'sitemap.xml').encode(),files['robots.txt'])

    def test_no_stable_and_different_current_version(self):
        files=fixture(('', 'versions/1.0.0-alpha.3/'));apply(files,DOMAIN,'1.0.0-alpha.4')
        self.assertEqual(canonical(files['en/colors.html']),ORIGIN+'en/colors.html')
        self.assertIn((ORIGIN+'en/colors.html').encode(),files['sitemap.xml'])
        files=fixture();apply(files,DOMAIN,'1.1.0-alpha.1')
        self.assertEqual(canonical(files['en/colors.html']),ORIGIN+'en/colors.html')
        self.assertEqual(canonical(files['versions/1.0.0/en/colors.html']),ORIGIN+'versions/1.0.0/en/colors.html')

if __name__=='__main__':unittest.main()
