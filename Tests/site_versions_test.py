"""Check that development and historical sites remain independent."""
from pathlib import Path
import sys, unittest
sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'Site'))
from versions import compose
from build import build_files, validate

class Versions(unittest.TestCase):
    def test_isolated_pages_and_assets(self):
        current=build_files(standalone=True)
        historic=dict(current)
        historic['Dist/Js/EnderStyle.js']=b'/* old snapshot */'
        merged=compose(current,{'0.9.0-alpha.0':historic})
        validate(merged)
        old='versions/0.9.0-alpha.0/'
        self.assertIn(b'href="versions/0.9.0-alpha.0/installation.html"',merged['installation.html'])
        self.assertIn(b'href="../../../en/installation.html"',merged[old+'en/installation.html'])
        self.assertIn(b'href="en/installation.html"',merged[old+'installation.html'])
        self.assertEqual(merged[old+'Dist/Js/EnderStyle.js'],b'/* old snapshot */')
        self.assertNotEqual(merged['Dist/Js/EnderStyle.js'],merged[old+'Dist/Js/EnderStyle.js'])
        self.assertNotIn(b'es-site-version-menu',merged[old+'navbar-top.html'])
    def test_candidate_guides_do_not_claim_previous_registry_publication(self):
        current=build_files(standalone=True)
        old='1.0.0-alpha.2'
        historic=dict(current)
        published={old:{'npm':True,'composer':True,'cdn':True}}
        merged=compose(current,{old:historic},published,current_version='1.0.0-alpha.3')
        self.assertIn('Paquet officiel prévu'.encode('utf-8'),merged['npm.html'])
        self.assertIn('Paquet officiel prévu'.encode('utf-8'),merged['Assets/EnderDocSearch.index.js'])
        self.assertNotIn('Paquet officiel prévu'.encode('utf-8'),merged['versions/'+old+'/npm.html'])
        self.assertIn(b'1.0.0-alpha.2',merged['index.html'])
    def test_release_groups_and_semver_order(self):
        tiny={'index.html': b'<nav id="doc-shell-navbar"><ul><li class="es-site-language"></li></ul></nav>'}
        archives={ver:tiny for ver in ('1.0.0-alpha.2','1.0.0-alpha.10','2.0.0-beta.1','1.1.0','1.0.0','2.0.0-rc.1')}
        merged=compose(tiny,archives,current_version='2.0.0-rc.2')
        html=merged['index.html'].decode()
        self.assertIn('Versions stables',html)
        self.assertIn('Préversions',html)
        self.assertLess(html.index('versions/1.1.0/'),html.index('versions/1.0.0/'))
        self.assertLess(html.index('data-es-version-group="stable"'),html.index('data-es-version-group="prerelease"'))
        self.assertLess(html.index('versions/2.0.0-rc.1/'),html.index('versions/2.0.0-beta.1/'))
        self.assertLess(html.index('versions/1.0.0-alpha.10/'),html.index('versions/1.0.0-alpha.2/'))
        self.assertNotIn('2.0.0-rc.2',html)
        self.assertEqual(html.count('aria-current="page"'),1)
        self.assertIn('Développement',html)
        only=compose(tiny,{'1.0.0-alpha.2':tiny})['index.html'].decode()
        self.assertNotIn('data-es-version-group="stable"',only)
        self.assertIn('data-es-version-group="prerelease"',only)

if __name__=='__main__':unittest.main()
