"""Verify the locale generator and fallback between immutable release languages."""
from pathlib import Path
import json,re,sys,unittest
from unittest.mock import patch
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Site'))
from build import build_files, validate, write
from localize import apply_languages, key, read_pack
from versions import compose


class Locales(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.current=build_files(standalone=True)

    def test_exact_packs_and_search_indices(self):
        pages={name for name in self.current if name.endswith('.html') and '/' not in name}
        french=read_pack('fr')
        for lang in ('en','es','pt'):
            self.assertEqual(set(read_pack(lang)),set(french))
            self.assertEqual({name.removeprefix(lang+'/') for name in self.current if name.startswith(lang+'/') and name.endswith('.html')},pages)
            self.assertIn(f'<html lang="{lang}"'.encode(),self.current[lang+'/typography.html'])
            self.assertIn(f'EnderDocSearch.index.{lang}.js'.encode(),self.current[lang+'/typography.html'])
            search=json.loads(self.current[f'Assets/EnderDocSearch.index.{lang}.js'].decode().split(' = ',1)[1].strip().removesuffix(';'))
            self.assertEqual(pages,{record['href'] for record in search})
            for target in ('fr','en','es','pt'):
                self.assertIn(f'hreflang="{target}"'.encode(),self.current[lang+'/typography.html'])

    def test_all_public_sass_options_resolve_to_a_localized_guide_heading(self):
        root=Path(__file__).resolve().parents[1]
        variables=(root/'Src/Scss/Configuration/_Variables.scss').read_text(encoding='utf-8')
        grid=(root/'Src/Scss/Layout/_Grid.scss').read_text(encoding='utf-8')
        names={f'$config-{n}' for n in re.findall(r'^\$([\w-]+):.*!default;',variables,re.M)}
        names.update(f'$grid-{n}' for n in re.findall(r'^\$([\w-]+):.*!default;',grid,re.M))
        for lang in ('fr','en','es','pt'):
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

    def test_historical_versions_without_new_locales_keep_same_french_page(self):
        # Remove new locales from this synthetic historical fixture without
        # publishing or changing any actual tagged snapshot.
        historical={}
        for name,content in self.current.items():
            if name.startswith(('es/','pt/')):continue
            if name.endswith('.html'):
                text=content.decode()
                text=re.sub(r'<a[^>]*hreflang="(?:es|pt)"[^>]*>.*?</a>','',text)
                text=re.sub(r'<link[^>]*hreflang="(?:es|pt)"[^>]*>','',text)
                content=text.encode()
            historical[name]=content
        versions=compose(self.current,{'0.1.0-alpha.0':historical},{'0.1.0-alpha.0':{'npm':True,'composer':True,'cdn':True}})
        validate(versions)
        for lang in ('es','pt'):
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
