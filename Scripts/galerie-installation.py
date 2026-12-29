"""Generate the installation guide and real native import map example."""
from pathlib import Path
from html import escape
import argparse
from gabarit_demo import apply_shell
from standalone_demo import standalone
ROOT=Path(__file__).resolve().parents[1]
MAP='''<script type="importmap">
{
  "imports": {
    "enderstyle": "../Dist/Js/Modules/EnderStyle.mjs",
    "enderstyle/": "../Dist/Js/Modules/"
  }
}
</script>'''
CSS='<link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css">'
CLASSIC='<script defer src="../Dist/Js/EnderStyle.min.js"></script>'
SELECTIVE='''<script type="module">
  import Dropdown from 'enderstyle/Dropdown.mjs';
  import Theme from 'enderstyle/Theme.mjs';
  // Automatic initialization, or use Dropdown.init and Theme.set.
</script>'''
ALL='''<script type="module">
  import { Dropdown, Theme } from 'enderstyle';
  // All components are loaded by the aggregate entrypoint.
</script>'''

def section(key,title,description,code,lang='html'):
    return f'''<article class="doc-card" id="{key}"><header class="doc-meta"><div><h2>{escape(title)}</h2><p>{escape(description)}</p></div></header><pre class="es-code-block"><code id="code-{key}" data-es-language="{lang}">{escape(code)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="code-{key}" hidden>Copier le code</button><span role="status" aria-live="polite"></span></article>'''

def guide():
    sections=[section('classic','Chargement classique','Applicable aux fichiers HTML ouverts depuis le disque et aux sites web. Le bundle active les composants déclarés en HTML.',CSS+'\n'+CLASSIC),section('importmap','Import map native — tous les composants','Le navigateur résout le nom du module à partir de la table. Placez la carte avant le premier script module. Les chemins sont relatifs au document HTML ; adaptez-les à votre arborescence.',CSS+'\n'+MAP+'\n'+ALL),section('selective','Import map native — composants à la carte','Ne chargez que les modules dont vous avez besoin. Ils partagent la même implémentation que le bundle classique ; ne chargez pas les deux formats sur une même page.',CSS+'\n'+MAP+'\n'+SELECTIVE),section('http','Essai sur serveur HTTP local','Les navigateurs imposent des restrictions aux modules chargés en file://. Servez la racine du projet en HTTP, puis ouvrez http://127.0.0.1:8000/Demo/importmap-exemple.html. Aucun CDN ni bundler requis.','python -m http.server 8000 --bind 127.0.0.1','text')]
    sections.extend([
        section('font-css','Police personnalisée — CSS','EnderStyle utilise les polices système par défaut. Déclarez une police web ou locale, puis définissez la variable CSS ; aucun téléchargement Shrine Sans n’est imposé.', ':root { --Es-Font-Family: "Ma police", system-ui, sans-serif; }', 'css'),
        section('font-scss','Police personnalisée — SCSS','Configurez la pile à la compilation sans modifier les sources du framework.', '@use "EnderStyle" with ($config-font-family: (Georgia, serif));', 'scss'),
        section('font-shrine','Shrine Sans — facultative','La documentation officielle utilise Shrine Sans. Cette police de Galactic-Shrine (Sanctuary SE) est proposée sous une licence d’utilisation distincte : modification et redistribution interdites. Chargez la feuille facultative après EnderStyle.', CSS+'\n<link rel="stylesheet" href="../Dist/Css/EnderStyle-ShrineSans.min.css">'),
    ])
    source='''<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EnderStyle — Installation</title>'''+CSS+'''<link rel="stylesheet" href="Assets/catalogue.css">'''+CLASSIC+'''<script defer src="Assets/catalogue.js"></script></head><body class="es-surface es-doc"><main class="doc-shell"><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / DÉMARRAGE</p><h1>Installation et import maps</h1><p>EnderStyle repose sur HTML5, SCSS et JavaScript natif. Installez la distribution locale en conservant ses dossiers, puis choisissez le bundle classique ou les modules ES natifs.</p><p><a class="es-button" href="importmap-exemple.html?from=installation.html">Démonstration import map (HTTP)</a></p></div></header>'''+''.join(sections)+'''<article class="doc-card"><h2>Modules disponibles</h2><p>Theme, Navigation, Dialog, Tabs, Status, Dropdown, Navbar, Drawer, Range, Syntax, Table, Spoiler, Overlay et Carousel. Les fichiers .mjs sont destinés au navigateur ; le CSS reste indépendant du moteur de rendu HTML.</p><p>La distribution officielle GitHub, npm, Composer et CDN reste à publier. Aucun lien officiel fictif.</p></article></main></body></html>\n'''
    return apply_shell(source,'installation.html')

def demo():
    module='''<script type="module">
import Dropdown, { init } from 'enderstyle/Dropdown.mjs';
import Theme, { set } from 'enderstyle/Theme.mjs';
const ready = init === Dropdown.init && set === Theme.set;
document.querySelector('#module-status').hidden = !ready;
document.documentElement.dataset.importmapReady = String(ready);
</script>'''
    source='''<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EnderStyle — Import map native</title>'''+CSS+MAP+module+'''</head><body class="es-surface"><main class="es-container es-p-4" id="demo"><header><p>ENDERSTYLE / EXEMPLE AUTONOME</p><h1>Import map native</h1><p>Deux modules JavaScript autonomes, aucun bundle ni dépendance externe.</p><p id="module-status" class="es-badge es-badge--success" hidden>Modules ES actifs</p></header><div class="es-grid es-mt-4"><article class="es-card es-span-md-6 es-p-4"><h2>Thème</h2><div data-es-theme-switcher role="group" aria-label="Thème de la démo"><button class="es-button" data-es-theme-control="light" type="button">Clair</button> <button class="es-button" data-es-theme-control="dark" type="button">Sombre</button> <button class="es-button" data-es-theme-control="ender" type="button">Ender</button></div></article><article class="es-card es-span-md-6 es-p-4"><h2>Menu déroulant</h2><details class="es-dropdown" data-es-dropdown id="module-dropdown"><summary class="es-button">Menu</summary><div class="es-dropdown__panel"><a class="es-dropdown__item" href="#demo">Option fictive</a></div></details><p>Ouvrez le menu puis appuyez sur Échap.</p></article></div><p id="outside">Cette page doit être ouverte via un serveur HTTP pour exécuter les imports natifs.</p></main></body></html>\n'''
    return standalone(source,'importmap-exemple.html')

if __name__=='__main__':
    parser=argparse.ArgumentParser();parser.add_argument('--check',action='store_true');args=parser.parse_args()
    for name,value in [('installation.html',guide()),('importmap-exemple.html',demo())]:
        path=ROOT/'Demo'/name; data=value.encode('utf-8')
        if args.check:
            if path.read_bytes()!=data: raise RuntimeError('Stale '+name)
        else: path.write_bytes(data)
    print('Installation: classic + full/selective import map + HTTP example')
