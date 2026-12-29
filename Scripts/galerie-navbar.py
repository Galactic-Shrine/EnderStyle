"""Generate the actual EnderStyle navbar examples and their matching source snippets."""
from pathlib import Path
from gabarit_demo import apply_shell
import argparse, html, json

ROOT=Path(__file__).resolve().parents[1]
ICONS=json.loads((ROOT/"Src/Icons/catalogue.json").read_text(encoding="utf-8"))
def icon(name):
    paths="".join(f'<path d="{d}"/>' for d in ICONS[name])
    return f'<svg class="es-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">{paths}</svg>'

def links(slug,items,klass="es-navbar__links"):
    return '<ul class="'+klass+'">\n'+''.join(
        f'  <li><a class="es-navbar__link" href="#{slug}"'+(' aria-current="page"' if i==0 else '')+f'>{html.escape(label)}</a></li>\n'
        for i,label in enumerate(items))+'</ul>'

def action(slug,label="Connexion",icon_name=None):
    text=(icon(icon_name)+" " if icon_name else "")+html.escape(label)
    return f'<ul class="es-navbar__actions"><li><a class="es-button es-button--secondary" href="#{slug}">{text}</a></li></ul>'

def menu(slug):
    return f'''<ul class="es-navbar__actions">
  <li><details class="es-dropdown es-dropdown--end" data-es-dropdown>
    <summary>{icon("user")} Mon compte</summary>
    <div class="es-dropdown__panel">
      <h3 class="es-dropdown__heading">Espace personnel</h3>
      <a class="es-dropdown__item" href="#{slug}">Tableau de bord</a>
      <a class="es-dropdown__item" href="#{slug}">Paramètres</a>
    </div>
  </details></li>
</ul>'''

def search(slug):
    return f'''<form role="search" class="es-navbar__search" action="#{slug}">
  <input class="es-input" name="q" type="search" aria-label="Rechercher" placeholder="Rechercher">
  <button type="submit" class="es-button es-button--secondary" aria-label="Lancer la recherche">{icon("search")}</button>
</form>'''

def modal_search(slug,shortcut=False):
    shortcut_attr=' data-es-dialog-shortcut="Alt+S"' if shortcut else ''
    shortcut_label='<kbd class="es-navbar__search-shortcut" aria-hidden="true">Alt S</kbd>' if shortcut else ''
    return f'''<div class="es-navbar__search" role="search">
  <button type="button" class="es-button es-navbar__search-trigger" data-es-dialog-open="search-{slug}"{shortcut_attr} hidden>{icon("search")}<span class="es-navbar__search-label">Rechercher…</span>{shortcut_label}</button>
  <dialog class="es-dialog" id="search-{slug}" aria-labelledby="search-title-{slug}">
    <header class="es-dialog__header"><h2 class="es-dialog__title" id="search-title-{slug}">Recherche de démonstration</h2></header>
    <div class="es-dialog__body"><label for="query-{slug}">Rechercher</label><input id="query-{slug}" class="es-input" type="search" list="suggestions-{slug}" placeholder="Rechercher…" autofocus><datalist id="suggestions-{slug}"><option value="Accueil"></option><option value="Documentation"></option><option value="Composants"></option></datalist></div>
    <form method="dialog" class="es-dialog__footer"><button class="es-button es-button--secondary">Fermer</button></form>
  </dialog>
</div>'''

def navbar(slug,brand,classes="",attrs="",items=("Accueil","Fonctionnalités","À propos"),extra="",sub="",brand_mode="text"):
    panel=f"panel-{slug}"
    text=html.escape(brand)
    brand_html=f'<span class="es-navbar__brand-text">{text}</span>'
    if brand_mode=="logo":
        brand_html=f'<img class="es-navbar__logo" src="Assets/Ender-logo.png" width="2172" height="724" alt="{text}">'
    elif brand_mode=="both":
        brand_html=f'<img class="es-navbar__logo" src="Assets/Ender-emblem.png" width="1254" height="1254" alt=""> <span class="es-navbar__brand-text">{text}</span>' 
    content=links(slug,items)
    if extra: content+="\n"+extra
    if sub: content+="\n"+sub
    return f'''<nav class="es-navbar{(" "+classes) if classes else ""}" data-es-navbar aria-label="{html.escape(brand)}"{(" "+attrs) if attrs else ""}>
  <div class="es-navbar__inner">
    <a class="es-navbar__brand" href="#{slug}">{brand_html}</a>
    <button class="es-button es-button--secondary es-navbar__toggle" type="button" data-es-navbar-toggle aria-controls="{panel}" aria-expanded="true" hidden>{icon("menu")} Menu</button>
    <div class="es-navbar__panel" id="{panel}">
{chr(10).join("      "+line for line in content.splitlines())}
    </div>
  </div>
</nav>'''

EXAMPLES=[
("simple","01","Navigation standard","Une marque et des liens ; la structure de base, en pleine largeur.","Composition",navbar("simple","EnderStyle","es-navbar--opaque",items=("Accueil","Documentation","À propos"))),
("center-links","02","Navigation centrée","Liens centrés dans leur zone et action indépendante à droite.","Composition",navbar("center-links","Portfolio","es-navbar--opaque es-navbar--center-links",items=("Projets","Équipe","Contact"),extra=action("center-links","Connexion"))),
("center-brand","03","Marque au centre","Le centre géométrique de la barre est réservé à la marque ; liens à gauche, actions à droite.","Composition",navbar("center-brand","Studio","es-navbar--opaque es-navbar--brand-center",items=("Créations","Services"),extra=action("center-brand","Compte","user"))),
("search-account","04","Portail avec recherche","Recherche native, formulaire utilisable et menu de compte aligné à droite.","Composition",navbar("search-account","Portail","es-navbar--opaque",items=("Accueil","Services"),extra=search("search-account")+"\n"+menu("search-account"))),
("double-level","05","Deux niveaux","Un menu principal et une seconde rangée dédiée à une section de l'application.","Composition",navbar("double-level","Console","es-navbar--opaque",items=("Tableau de bord","Projets"),extra=action("double-level","Paramètres","settings"),sub=links("double-level",("Vue d’ensemble","Activité","Historique","Exports"),"es-navbar__subnav"))),
("glass","06","Verre translucide","Fond à 50 %, flou de 10 px ; le motif derrière la barre rend la transparence visible.","Apparence",navbar("glass","EnderStyle",items=("Accueil","Composants","Démos"),extra=menu("glass"))),
("floating","07","Barre arrondie et ombrée","Bordure arrondie et ombre ; un rendu flottant sans positionnement fixe obligatoire.","Apparence",navbar("floating","Atelier","es-navbar--opaque es-navbar--rounded es-navbar--shadow es-navbar--expand-md",items=("Design","Code","Ressources"),extra=action("floating","Démarrer","arrow-right"))),
("primary","08","Violet principal","Couleur accent indépendante du thème du reste de la page.","Couleur",navbar("primary","Développeurs","es-navbar--rounded",'data-es-navbar-tone="primary"',items=("Documentation","SDK","API"),extra=action("primary","Connexion"))),
("green","09","Vert","Palette verte de contraste élevé et état actif distinct.","Couleur",navbar("green","Équipe","es-navbar--rounded",'data-es-navbar-tone="success"',items=("Projets","Membres","Activité"),extra=action("green","Ajouter","plus"))),
("danger","10","Rouge profond","Barre colorée et éléments d'action contrastés.","Couleur",navbar("danger","Assistance","es-navbar--rounded",'data-es-navbar-tone="danger"',items=("Accueil","Demandes","Aide"),extra=action("danger","Contact"))),
("blue","11","Bleu","Navigation d'information, sans modifier le thème global.","Couleur",navbar("blue","Centre d'aide","es-navbar--rounded",'data-es-navbar-tone="info"',items=("Guides","Questions","Support"),extra=action("blue","Rechercher","search"))),
("gold","12","Or","Palette claire à texte sombre pour une lecture confortable.","Couleur",navbar("gold","Organisation","es-navbar--rounded",'data-es-navbar-tone="gold"',items=("Accueil","Équipes","Offres"),extra=action("gold","Compte","user"))),
("gradient","13","Dégradé","Couleurs de départ et de fin personnalisables ; état actif et leur contraste sont conservés.","Apparence",navbar("gradient","Experience","es-navbar--gradient es-navbar--rounded es-navbar--shadow",items=("Explorer","Galerie","À propos"),extra=action("gradient","En savoir plus","external"))),
("ender","14","Identité Ender","Le thème Ender est appliqué uniquement à cette navbar par un attribut data-es-theme.","Thème",navbar("ender","Ender","es-navbar--opaque es-navbar--shadow es-navbar--rounded",'data-es-theme="ender" id="theme-ender-example"',items=("Framework","Odyssey","EnderStyle"),extra=menu("ender"))),
("logo-only","15","Logo image seul","Le vrai logo Ender est une image HTML avec texte alternatif, seul dans la marque.","Marque",navbar("logo-only","Ender","es-navbar--opaque",items=("Accueil","Framework","Documentation"),brand_mode="logo")),
("logo-text","16","Logo et nom","Emblème authentique Ender à côté du nom ; le texte reste le nom accessible.","Marque",navbar("logo-text","Ender","es-navbar--opaque es-navbar--rounded",items=("Accueil","Projets","Documentation"),extra=action("logo-text","Compte","user"),brand_mode="both")),
("edge-top","17","Bord supérieur : arrondi en bas","Barre collée en haut ; les deux coins supérieurs restent carrés, les deux inférieurs sont arrondis.","Forme",navbar("edge-top","Ender","es-navbar--opaque es-navbar--floating es-navbar--flush es-navbar--round-bottom",items=("Accueil","Framework","Documentation"),brand_mode="both")),
("edge-bottom","18","Bord inférieur : arrondi en haut","Barre collée en bas ; arrondi limité aux deux coins supérieurs. Essai fixe réel sur la page dédiée.","Forme",navbar("edge-bottom","Ender","es-navbar--opaque es-navbar--floating es-navbar--flush es-navbar--round-top",items=("Accueil","Framework","Documentation"),brand_mode="both")),
("square","19","Coins carrés","Finition carrée explicite, indépendamment du positionnement ou de la couleur.","Forme",navbar("square","EnderStyle","es-navbar--opaque es-navbar--square",items=("Accueil","Composants","Démos"))),
("clear-glass","20","Verre et boutons transparents","Liens sans fond, texte actif coloré et recherche dans un dialogue natif.","Apparence",navbar("clear-glass","EnderStyle","es-navbar--clear-controls es-navbar--center-search",items=("Accueil","Docs"),extra=modal_search("clear-glass")+"\n"+menu("clear-glass"),brand_mode="both")),
("clear-opaque","21","Barre opaque et boutons transparents","Même traitement des boutons sur une barre opaque, avec recherche et action.","Apparence",navbar("clear-opaque","EnderStyle","es-navbar--opaque es-navbar--clear-controls es-navbar--center-search",items=("Accueil","Composants"),extra=modal_search("clear-opaque")+"\n"+action("clear-opaque","Compte","user"))),
("clear-rounded","22","Verre arrondi et boutons transparents","Barre translucide arrondie, recherche compacte et liens actifs sans aplat de couleur.","Apparence",navbar("clear-rounded","EnderStyle","es-navbar--rounded es-navbar--clear-controls es-navbar--center-search",items=("Accueil","Docs"),extra=modal_search("clear-rounded")+"\n"+menu("clear-rounded"),brand_mode="both")),
("clear-glass-key","23","Verre : raccourci de recherche","Recherche centrée et repère Alt S ; le raccourci fonctionne lorsque la navbar reçoit le focus.","Apparence",navbar("clear-glass-key","EnderStyle","es-navbar--clear-controls es-navbar--center-search",items=("Accueil","Docs"),extra=modal_search("clear-glass-key",True)+"\n"+menu("clear-glass-key"),brand_mode="both")),
("clear-opaque-key","24","Opaque : raccourci de recherche","Même recherche centrée et repère Alt S sur une barre opaque.","Apparence",navbar("clear-opaque-key","EnderStyle","es-navbar--opaque es-navbar--clear-controls es-navbar--center-search",items=("Accueil","Composants"),extra=modal_search("clear-opaque-key",True)+"\n"+action("clear-opaque-key","Compte","user"))),
("clear-rounded-key","25","Arrondie : raccourci de recherche","Variante arrondie avec recherche centrée et indication du raccourci clavier.","Apparence",navbar("clear-rounded-key","EnderStyle","es-navbar--rounded es-navbar--clear-controls es-navbar--center-search",items=("Accueil","Docs"),extra=modal_search("clear-rounded-key",True)+"\n"+menu("clear-rounded-key"),brand_mode="both")),
]
def controls(target=None):
    attr=f' data-es-theme-target="{target}"' if target else ''
    return f'<div data-es-theme-switcher{attr} class="gallery-theme" role="group" aria-label="{"Thème local" if target else "Thème de la page"}">'+''.join(f'<button class="es-button es-button--secondary" type="button" data-es-theme-control="{key}">{label}</button>' for key,label in (("dark","Sombre"),("light","Clair"),("ender","Ender"),("auto","Système")))+'</div>'

def render():
    head='''<!doctype html>
<html lang="fr" data-es-theme="dark">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>EnderStyle — Galerie des navbars</title>
<link rel="stylesheet" href="../Dist/Css/EnderStyle.min.css">
<script defer src="../Dist/Js/EnderStyle.min.js"></script>
<style>
body.es-surface{margin:0;min-height:100vh}
.gallery-shell{width:min(100% - 2rem,1400px);margin-inline:auto;padding-block:2rem 5rem}
.gallery-header{display:flex;align-items:flex-start;justify-content:space-between;gap:1.75rem;flex-wrap:wrap;margin-bottom:1.5rem}
.gallery-eyebrow{font-size:.78rem;letter-spacing:.13em;text-transform:uppercase;color:var(--Es-Theme-Accent);font-weight:700}
.gallery-header h1{font-size:clamp(2rem,5vw,3.8rem);line-height:1.1;margin:.6rem 0}.gallery-header p{max-width:65ch;color:var(--Es-Theme-Muted)}
.gallery-theme{display:flex;flex-wrap:wrap;gap:.35rem}.gallery-theme button[aria-pressed=true]{background:var(--Es-Theme-Accent);color:var(--Es-Theme-On-Accent)}
.gallery-index{display:flex;flex-wrap:wrap;gap:.5rem;margin-block:1.5rem 2rem}
.gallery-index a{color:var(--Es-Theme-Text);font-size:.84rem;text-decoration:none;padding:.35rem .6rem;border-radius:.4rem;border:1px solid var(--Es-Theme-Border)}
.gallery-index a:hover{background:var(--Es-Theme-Panel);color:var(--Es-Theme-Accent)}
.gallery-card{margin-block:1.4rem;scroll-margin-top:1rem;border:1px solid var(--Es-Theme-Border);border-radius:.85rem;background:var(--Es-Theme-Panel);min-width:0}
.gallery-meta{padding:1.15rem 1.25rem 1rem;display:flex;flex-wrap:wrap;justify-content:space-between;align-items:flex-start;gap:.7rem}
.gallery-meta h2{margin:.1rem 0 .45rem;font-size:1.25rem}.gallery-meta p{margin:0;color:var(--Es-Theme-Muted);font-size:.9rem}
.gallery-preview{position:relative;min-height:6.5rem;padding:1.05rem;box-sizing:border-box;border-block:1px solid var(--Es-Theme-Border);
background:repeating-linear-gradient(130deg,color-mix(in srgb,var(--Es-Theme-Accent) 11%,var(--Es-Theme-Surface)) 0 24px,var(--Es-Theme-Surface) 24px 48px)}
.gallery-preview:has(details[open]){z-index:3}
.gallery-preview .es-navbar{max-inline-size:100%}.gallery-preview .es-navbar__subnav{list-style:none;padding-inline-start:0;margin:0}
.gallery-code{padding:.75rem 1.25rem}.gallery-code summary{cursor:pointer;color:var(--Es-Theme-Accent);font-weight:600;min-height:2rem}
.gallery-code textarea{font:13px/1.5 Consolas,monospace;width:100%;min-height:15rem;resize:vertical;box-sizing:border-box;margin:.35rem 0 .7rem;tab-size:2}
.gallery-code .es-code-block{margin:.35rem 0 .7rem;max-block-size:22rem}.gallery-code [hidden]{display:none!important}.gallery-code [role=status]{color:var(--Es-Theme-Muted);font-size:.85rem;margin-inline-start:.5rem}
.gallery-card .gallery-local-controls{padding:0 1.25rem 1rem}
@media(max-width:48rem){.gallery-shell{width:calc(100% - 1rem)}.gallery-preview{padding:.65rem}.gallery-meta,.gallery-code{padding-inline:.75rem}.gallery-header{gap:.4rem}}
</style>
</head>
<body class="es-surface"><main class="gallery-shell">
<nav class="es-breadcrumb" aria-label="Fil d’Ariane"><ol><li><a href="index.html">Accueil</a></li><li><a href="navigation.html">Navigation</a></li><li aria-current="page">Galerie navbar</li></ol></nav>
<header class="gallery-header"><div><p class="gallery-eyebrow">ENDERSTYLE / BIBLIOTHÈQUE DE COMPOSANTS</p>
<h1>Barres de navigation</h1><p>Vingt-cinq variantes indépendantes, une API commune. Compare les dispositions, thèmes et effets, puis récupère le HTML exact de ton exemple. Les menus sont interactifs, la hauteur standard reste 50–54 px.</p>
<p><a href="navbar.html?from=navbar-variantes.html" style="color:var(--Es-Theme-Accent)">Tester la navbar fixe en situation réelle →</a> · <a href="positionnement.html" style="color:var(--Es-Theme-Accent)">Tester les barres en haut et en bas →</a></p></div>'''+controls()+'''</header>
'''
    index='<nav class="gallery-index" aria-label="Exemples">'+''.join(f'<a href="#{slug}">{number}. {html.escape(title)}</a>' for slug,number,title,*_ in EXAMPLES)+'</nav>\n'
    cards=[]
    for slug,number,title,description,category,markup in EXAMPLES:
        local=f'<div class="gallery-local-controls"><p>Thème de cet exemple uniquement :</p>{controls("theme-ender-example")}</div>' if slug=="ender" else ""
        cards.append(f'''<section class="gallery-card" id="{slug}">
  <header class="gallery-meta"><div><h2>{number} · {html.escape(title)}</h2><p>{html.escape(description)}</p></div><span class="es-badge es-badge--info">{category}</span></header>
  {local}
  <div class="gallery-preview" data-gallery-preview="{slug}">
{markup}
  </div>
  <details class="gallery-code"><summary>Afficher le code HTML</summary>
    <pre class="es-code-block" hidden id="highlight-{slug}"><code data-es-language="html">{html.escape(markup)}</code></pre>
    <textarea readonly class="es-textarea" id="code-{slug}" aria-label="HTML {html.escape(title)}">{html.escape(markup)}</textarea>
    <button type="button" class="es-button es-button--secondary" hidden data-copy-code="code-{slug}">Copier le code</button><span role="status" aria-live="polite"></span>
  </details>
</section>''')
    script='''<script>
/* Demo-only copy and syntax view; native source remains selectable with JS disabled. */
document.addEventListener('DOMContentLoaded',()=>{
  document.querySelectorAll('.gallery-code').forEach(section=>{
    const pre=section.querySelector('pre'),code=pre?.querySelector('code'),field=section.querySelector('textarea');
    if(code&&field&&globalThis.EnderStyle?.syntax){code.textContent=field.value;EnderStyle.syntax.highlight(code,'html');pre.hidden=false;field.hidden=true;}
  });
});
document.querySelectorAll('button[data-copy-code]').forEach(button=>{
  button.hidden=false;
  button.addEventListener('click',async()=>{
    const field=document.getElementById(button.dataset.copyCode);
    const status=button.nextElementSibling;
    if(navigator.clipboard && typeof navigator.clipboard.writeText==='function'){
      try{await navigator.clipboard.writeText(field.value);status.textContent='Code copié.';return;}catch{}
    }
    field.hidden=false;field.focus();field.select();status.textContent='Code sélectionné. Copiez avec Ctrl+C.';
  });
});
</script>'''
    return head+index+"\n".join(cards)+"\n</main>"+script+"</body></html>\n"

if __name__=="__main__":
    parser=argparse.ArgumentParser()
    parser.add_argument("--check",action="store_true")
    args=parser.parse_args()
    target=ROOT/"Demo/navbar-variantes.html"
    raw=apply_shell(render(),target.name).encode()
    if args.check:
        if target.read_bytes()!=raw: raise SystemExit("Gallery differs from source generator.")
        print(f"Verified {len(EXAMPLES)} exact HTML examples.")
    else:
        target.write_bytes(raw)
        print(f"Generated {len(EXAMPLES)} navbar examples.")
