"""Positioning documentation: isolated real examples, exact source snippets."""
from pathlib import Path
from html import escape
from gabarit_demo import apply_shell
from standalone_demo import standalone
ROOT=Path(__file__).resolve().parents[1]
VARIANTS=[
 ('normal','Dans le flux','La barre occupe son emplacement normal ; elle défile avec le contenu.','es-navbar--opaque',False,False),
 ('sticky','Sticky en haut','La barre reste dans le flux, puis se fixe au bord supérieur de son conteneur pendant le défilement.','es-navbar--opaque es-navbar--sticky',False,False),
 ('fixed-top','Fixe en haut','La barre reste à l’écran ; le spacer synchronisé réserve la hauteur réelle et évite de masquer le contenu.','es-navbar--opaque es-navbar--fixed',True,False),
 ('fixed-bottom','Fixe en bas','La barre reste au bas du viewport ; le spacer doit être placé après le contenu.','es-navbar--opaque es-navbar--fixed es-navbar--bottom',True,True),
 ('floating','Flottante détachée','Des marges et quatre coins arrondis détachent visuellement la barre du bord. Le positionnement fixe reste indépendant.','es-navbar--fixed es-navbar--floating es-navbar--rounded es-navbar--shadow',True,False),
 ('upper-edge','Flottante collée en haut','Le bord supérieur reste droit, seuls les deux coins inférieurs sont arrondis.','es-navbar--fixed es-navbar--floating es-navbar--flush es-navbar--round-bottom es-navbar--shadow',True,False),
 ('lower-edge','Flottante collée en bas','Le bord inférieur reste droit, seuls les deux coins supérieurs sont arrondis.','es-navbar--fixed es-navbar--floating es-navbar--flush es-navbar--round-top es-navbar--bottom es-navbar--shadow',True,True),
]
def snippet(key,classes,fixed,bottom):
    spacer='<div class="es-navbar__spacer" id="navbar-offset" aria-hidden="true"></div>' if fixed else ''
    attrs=' data-es-navbar-spacer="navbar-offset"' if fixed else ''
    nav=f'''<nav class="es-navbar {classes}" data-es-navbar{attrs} aria-label="Navigation">
  <div class="es-navbar__inner">
    <a class="es-navbar__brand" href="#content">EnderStyle</a>
    <button class="es-button es-button--secondary es-navbar__toggle" data-es-navbar-toggle type="button" aria-controls="navbar-panel" aria-expanded="true" hidden>Menu</button>
    <div class="es-navbar__panel" id="navbar-panel">
      <ul class="es-navbar__links"><li><a class="es-navbar__link" href="#content">Accueil</a></li><li><a class="es-navbar__link" href="#end">Fin</a></li></ul>
    </div>
  </div>
</nav>'''
    content='<main id="content" class="es-container es-p-3"><h2>Contenu de la page</h2><p>Fais défiler cette zone pour observer le comportement de la barre.</p><div style="min-height:20rem"></div><p id="end">Fin de page</p></main>'
    return '\n'.join(filter(None,([content,spacer,nav] if bottom else [nav,spacer,content])))
def generate():
    cards=[]
    for key,title,desc,classes,fixed,bottom in VARIANTS:
        markup=snippet(key,classes,fixed,bottom)
        preview='<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><style>body{margin:0;min-height:100vh}</style></head><body class="es-surface">'+markup+'</body></html>'
        card=f'''<article class="doc-card" id="position-{key}"><header class="doc-meta"><div><h2>{escape(title)}</h2><p>{escape(desc)}</p></div></header><div class="doc-preview"><iframe title="Aperçu : {escape(title)}" loading="lazy" srcdoc="{escape(preview,quote=True)}" class="es-demo-frame" style="height:16rem;max-height:none"></iframe></div><details class="doc-code"><summary>Afficher le code HTML</summary><pre class="es-code-block"><code id="code-position-{key}" data-es-language="html">{escape(markup)}</code></pre><button type="button" class="es-button es-button--secondary" data-doc-copy="code-position-{key}" hidden>Copier le code</button><span role="status" aria-live="polite"></span></details></article>'''
        cards.append(card)
    source='''<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>EnderStyle — Positionnement</title><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><link rel="stylesheet" href="Assets/catalogue.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script><script defer src="Assets/catalogue.js"></script></head><body class="es-surface es-doc"><main class="doc-shell"><nav class="es-breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="catalogue.html">Catalogue</a></li><li><a href="navbar-variantes.html">Navbars</a></li><li aria-current="page">Positionnement</li></ol></nav><header class="doc-header"><div><p class="doc-eyebrow">ENDERSTYLE / NAVIGATION</p><h1>Positionnement des navbars</h1><p>Choisissez le comportement au défilement et la forme indépendamment. Les aperçus fonctionnent dans leur propre viewport, avec un code réutilisable.</p><p><a class="es-button" href="navbar-top.html?from=positionnement.html">Positionnement Navbar Top</a> <a class="es-button es-button--secondary" href="navbar-bottom.html?from=positionnement.html">Positionnement Navbar Bottom</a></p></div></header>'''+''.join(cards)+'</main></body></html>\n'
    return apply_shell(source,'positionnement.html')
def generate_demo(bottom):
    page='navbar-bottom.html' if bottom else 'navbar-top.html'
    side='Bottom' if bottom else 'Top'
    classes='es-navbar--fixed es-navbar--floating es-navbar--flush es-navbar--shadow es-navbar--expand-md '+('es-navbar--bottom es-navbar--round-top' if bottom else 'es-navbar--round-bottom')
    markup=snippet('bottom' if bottom else 'top',classes,True,bottom)
    intro=f'<section class="es-position-intro"><p>ENDERSTYLE / EXEMPLE AUTONOME</p><h1>Positionnement Navbar {side}</h1><p>Une barre indépendante ancrée au {"bas" if bottom else "haut"} de l’écran, avec les coins exposés arrondis. Fais défiler la page pour observer son comportement.</p></section><section class="es-grid"><article class="es-card es-span-md-6 es-p-4"><h2>Contenu de démonstration</h2><p>La navigation ne quitte pas cet exemple.</p></article><article class="es-card es-span-md-6 es-p-4"><h2>Défilement et espace réservé</h2><p>Le contenu ne passe pas sous la barre fixe.</p></article></section><div style="min-height:55vh"></div><p id="end">Fin de la démonstration.</p>'
    import re
    markup=re.sub(r'(<main id="content"[^>]*>).*?</main>',lambda m:m.group(1)+intro+'</main>',markup,flags=re.S)
    source=f'<!doctype html><html lang="fr" data-es-theme="dark"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Positionnement Navbar {side}</title><link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css"><script defer src="../Dist/Js/EnderStyle.min.js"></script></head><body class="es-surface es-position-demo">'+markup+'</body></html>\n'
    return standalone(source,page)

if __name__=='__main__':
    import argparse
    p=argparse.ArgumentParser();p.add_argument('--check',action='store_true');args=p.parse_args()
    for name,source in [('positionnement.html',generate()),('navbar-top.html',generate_demo(False)),('navbar-bottom.html',generate_demo(True))]:
        dst=ROOT/'Demo'/name;data=source.encode('utf-8')
        if args.check:
            if dst.read_bytes()!=data:raise RuntimeError(name+' stale')
        else:dst.write_bytes(data)
    print(len(VARIANTS),'positionnement examples, 2 standalone demos')
