"""Verify the locale generator and fallback between immutable release languages."""
from pathlib import Path
import json,re,sys,unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Site'))
from build import build_files, validate, write
from localize import apply_languages, key, read_pack, LANGUAGES, language_selector, localized_href, Localizer, example_strings, read_examples_pack
from versions import compose


class Locales(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.current=build_files(standalone=True)

    def test_exact_packs_and_search_indices(self):
        pages={name for name in self.current if name.endswith('.html') and '/' not in name}
        french=read_pack('fr')
        active=[lang for lang in LANGUAGES if lang=='fr' or f'{lang}/index.html' in self.current]
        self.assertTrue({'fr','en','es','pt'}<=set(active))
        for lang in active[1:]:
            self.assertEqual(set(read_pack(lang)),set(french))
            self.assertEqual({name.removeprefix(lang+'/') for name in self.current if name.startswith(lang+'/') and name.endswith('.html')},pages)
            self.assertIn(f'<html lang="{lang}"'.encode(),self.current[lang+'/typography.html'])
            self.assertIn(f'EnderDocSearch.index.{lang}.js'.encode(),self.current[lang+'/typography.html'])
            search=json.loads(self.current[f'Assets/EnderDocSearch.index.{lang}.js'].decode().split(' = ',1)[1].strip().removesuffix(';'))
            self.assertEqual(pages,{record['href'] for record in search})
            for target in active:
                self.assertIn(f'hreflang="{target}"'.encode(),self.current[lang+'/typography.html'])

    def test_all_public_sass_options_resolve_to_a_localized_guide_heading(self):
        root=Path(__file__).resolve().parents[1]
        variables='\n'.join(p.read_text(encoding='utf-8') for p in sorted((root/'Src/Scss/Configuration/Variables').glob('*.scss')))
        grid=(root/'Src/Scss/Layout/_Grid.scss').read_text(encoding='utf-8')
        names={f'$config-{n}' for n in re.findall(r'^\$([\w-]+):.*!default;',variables,re.M)}
        names.update(f'$grid-{n}' for n in re.findall(r'^\$([\w-]+):.*!default;',grid,re.M))
        for lang in LANGUAGES:
            if lang!='fr' and f'{lang}/index.html' not in self.current:continue
            suffix='' if lang=='fr' else '.'+lang
            data=self.current[f'Assets/EnderDocSearch.index{suffix}.js'].decode()
            index=json.loads(data.split(' = ',1)[1].strip().removesuffix(';'))
            guide=[r for r in index if r['href']=='scss-guide.html' and r.get('anchor')]
            aliases={v for r in guide for v in r.get('aliases','').split() if v.startswith(('$config-','$grid-'))}
            self.assertEqual(names,aliases,lang)
            page=self.current[('' if lang=='fr' else lang+'/')+'scss-guide.html'].decode()
            for r in guide:
                self.assertIn(f'id="{r["anchor"]}"',page)

    def test_incomplete_packs_are_not_advertised_even_in_preview(self):
        html=b'<html lang="fr"><head></head><body><nav id="doc-shell-navbar"><ul class="es-navbar__actions"></ul></nav><main><h1>Bonjour</h1><p>Autre texte</p></main></body></html>'
        records=[{'href':'index.html','page':'Bonjour','title':'Bonjour','heading':False}]
        files={'index.html':html,'Assets/EnderDocSearch.index.js':('globalThis.EnderDocSearchIndex = '+json.dumps(records)+';').encode()}
        packs={'en':{key('Bonjour'):'Hello',key('Autre texte'):'Other text'},'es':{key('Bonjour'):'Hola'},'pt':{}}
        with patch('localize.read_pack',side_effect=lambda lang:packs.get(lang,{})):
            apply_languages(files,write)
        self.assertIn('en/index.html',files)
        self.assertNotIn('es/index.html',files)
        self.assertNotIn('pt/index.html',files)
        self.assertNotIn(b'hreflang="es"',files['index.html'])
        self.assertNotIn(b'hreflang="pt"',files['index.html'])
        for lang in ('it','ja','de'):
            self.assertNotIn(f'{lang}/index.html',files)
            self.assertNotIn(f'hreflang="{lang}"'.encode(),files['index.html'])

    def test_demo_texts_and_copied_html_use_same_translation_preserving_structure(self):
        from html import escape, unescape
        snippet='<nav class="es-navbar" data-es-navbar id="navigation"><button aria-label="Ouvrir">Accueil</button><input value="x" placeholder="Rechercher"></nav>'
        source='<div class="doc-preview">'+snippet+'</div><pre><code data-es-language="html">'+escape(snippet)+'</code></pre>'
        pack={key('Accueil'):'Home',key('Ouvrir'):'Open',key('Rechercher'):'Search'}
        legacy=Localizer(pack,'en');legacy.feed(source);self.assertIn('lang="fr"',''.join(legacy.out))
        parser=Localizer(pack,'en',examples=True);parser.feed(source);result=''.join(parser.out)
        self.assertFalse(parser.missing)
        self.assertNotIn('lang="fr"',result)
        preview=re.search(r'<div class="doc-preview">(.*?)</div>',result).group(1)
        copied=unescape(re.search(r'<code data-es-language="html">(.*?)</code>',result).group(1))
        self.assertEqual(preview,copied)
        self.assertIn('class="es-navbar" data-es-navbar id="navigation"',preview)
        self.assertIn('aria-label="Open">Home',preview)
        self.assertIn('value="x" placeholder="Search"',preview)
        self.assertEqual(set(example_strings({'test.html':source.encode()})),set(pack))

    def test_new_locale_navigation_and_dynamic_search_packs(self):
        root=Path(__file__).resolve().parents[1]
        for lang,flag in [('it','it'),('ja','jp'),('de','de')]:
            with self.subTest(lang=lang):
                self.assertEqual(localized_href('fr',lang,'typography.html'),f'{lang}/typography.html')
                self.assertEqual(localized_href(lang,'fr','typography.html'),'../typography.html')
                selector=language_selector(lang,'typography.html',list(LANGUAGES))
                self.assertIn(f'/{flag}.svg',selector)
                self.assertIn(f'hreflang="{lang}"',selector)
                for name in ('EnderDocSearch','EnderIconSearch'):
                    source=root/'Src/Js/Documentation'
                    base=json.loads((source/f'{name}.fr.json').read_text(encoding='utf-8'))
                    pack=json.loads((source/f'{name}.{lang}.json').read_text(encoding='utf-8'))
                    self.assertEqual(set(base),set(pack))
                    for key_,value in pack.items():
                        self.assertTrue(value.strip())
                        self.assertEqual(sorted(re.findall(r'\{\w+\}',base[key_])),sorted(re.findall(r'\{\w+\}',value)))
                self.assertTrue((root/f'Dist/Images/Flags/4x3/{flag}.svg').is_file())

    def test_historical_versions_without_new_locales_keep_same_french_page(self):
        # Remove new locales from this synthetic historical fixture without
        # publishing or changing any actual tagged snapshot.
        historical={}
        for name,content in self.current.items():
            if name.startswith(('es/','pt/','it/','ja/','de/')):continue
            if name.endswith('.html'):
                text=content.decode()
                text=re.sub(r'<a[^>]*hreflang="(?:es|pt|it|ja|de)"[^>]*>.*?</a>','',text)
                text=re.sub(r'<link[^>]*hreflang="(?:es|pt|it|ja|de)"[^>]*>','',text)
                content=text.encode()
            historical[name]=content
        versions=compose(self.current,{'0.1.0-alpha.0':historical},{'0.1.0-alpha.0':{'npm':True,'composer':True,'cdn':True}})
        validate(versions)
        for lang in ('es','pt','it','ja','de'):
            if lang+'/typography.html' not in self.current:continue
            page=versions[lang+'/typography.html']
            self.assertIn(b'href="../versions/0.1.0-alpha.0/typography.html"',page)
            self.assertIn(b'0.1.0-alpha.0 (FR)',page)
            self.assertNotIn(f'versions/0.1.0-alpha.0/{lang}/typography.html',versions)
        self.assertIn('Ver el paquete'.encode(),versions['es/index.html'])
        self.assertIn('Ver o pacote'.encode(),versions['pt/index.html'])
        self.assertNotIn('Paquete oficial previsto'.encode(),versions['es/npm.html'])
        self.assertNotIn('Pacote oficial previsto'.encode(),versions['pt/npm.html'])
        self.assertNotIn(b'hreflang="es"',versions['versions/0.1.0-alpha.0/typography.html'])


if __name__=='__main__':unittest.main()
