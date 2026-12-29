"""Standalone demonstrations directory using actual local screenshots."""
from pathlib import Path
from html import escape
from gabarit_demo import apply_shell
ROOT=Path(__file__).resolve().parents[1]
GROUPS=[('Navigation',[
 ('Navbar fixe','Une barre de navigation complète, avec marque, recherche et menus.','navbar.html','navbar-variantes.html','navbar.png'),
 ('Positionnement Navbar Top','Barre flottante fixée en haut avec coins inférieurs arrondis.','navbar-top.html','positionnement.html','navbar-top.png'),
 ('Positionnement Navbar Bottom','Barre flottante fixée en bas avec coins supérieurs arrondis.','navbar-bottom.html','positionnement.html','navbar-bottom.png')]),('Pages complètes',[
 ('Construction','Exemple autonome du thème de construction historique.','construction-exemple.html','construction.html','construction.png')]),('Intégration',[('Import map native (HTTP)','Chargement de deux modules JavaScript natifs sans bundle. À ouvrir via HTTP.','importmap-exemple.html','installation.html','importmap.png')])]
def generate():
 sections=[]
 for category,examples in GROUPS:
  cards=[]
  for title,desc,demo,doc,img in examples:
   assert (ROOT/'Demo'/demo).exists() and (ROOT/'Demo'/doc).exists() and (ROOT/'Demo/Assets/Examples'/img).exists()
   cards.append(f'''<article class="es-card es-span-md-6 es-span-lg-4"><a href="{demo}?from=examples.html" aria-label="Ouvrir {escape(title)}"><img src="Assets/Examples/{img}" alt="" width="960" height="600" class="es-example-thumb"></a><div class="es-card__body"><h3 class="es-card__title">{escape(title)}</h3><p>{escape(desc)}</p><div class="es-flex es-flex-wrap es-gap-2"><a class="es-button" href="{demo}?from=examples.html">Ouvrir la démonstration</a><a class="es-button es-button--secondary" href="{doc}">Documentation</a></div></div></article>''')
  sections.append(f'<section class="es-mb-6"><h2>{escape(category)}</h2><div class="es-grid">'+''.join(cards)+'</div></section>')
 source='''<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EnderStyle — Exemples</title><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><link rel="stylesheet" href="Assets/catalogue.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><style>.es-example-thumb{display:block;width:100%;height:auto;aspect-ratio:8/5;object-fit:cover;border-block-end:1px solid var(--Es-Theme-Border);border-radius:.65rem .65rem 0 0}.es-grid>.es-card{min-width:0}.es-card__body{overflow-wrap:anywhere}</style></head><body class="es-surface es-doc"><main class="doc-shell"><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / EXEMPLES</p><h1>Exemples et démonstrations</h1><p>Explorez des pages autonomes, construites avec EnderStyle et présentées dans leur propre mise en page. Les références techniques restent accessibles dans la documentation.</p><p><a class="es-button es-button--secondary" href="catalogue.html">Documentation des composants</a></p></div></header>'''+''.join(sections)+'</main></body></html>\n'
 return apply_shell(source,'examples.html')
if __name__=='__main__':
 import argparse
 p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args();dst=ROOT/'Demo/examples.html';data=generate().encode('utf-8')
 if args.check:
  if dst.read_bytes()!=data:raise RuntimeError('Examples stale')
 else:dst.write_bytes(data)
 print('Examples:',sum(len(e) for _,e in GROUPS))
