"""Documentation presentation built with EnderStyle components; never touch index."""
from html import escape
import re
from pathlib import Path
GROUPS = (
    ('Démarrage',(('index.html','Accueil'),('installation.html','Installation'),('catalogue.html','Catalogue'),('examples.html','Exemples'),('construction.html','Construction'),('odyssey.html','Odyssey'))),
    ('Mise en page',(('grid.html','Grille'),('utilities.html','Utilitaires'))),
    ('Navigation',(('navbar-variantes.html','Navbars'),('positionnement.html','Positionnement'),('navigation.html','Navigation'),('dropdown.html','Menus déroulants'),('overlays.html','Infobulles et popovers'),('sidebar.html','Navigation latérale'))),
    ('Composants',(('components.html','Composants'),('buttons.html','Boutons'),('media.html','Médias et carrousels'),('lists.html','Listes et avatars'),('loading.html','Chargement'),('controls.html','Contrôles avancés'),('interactions.html','Interactions'),('spoilers.html','Spoilers'),('syntax.html','Coloration syntaxique'))),
    ('Ressources',(('icons.html','Icônes'),('brands.html','Marques'),('flags.html','Drapeaux'))),
)
OPEN='<!-- es-doc-layout:open -->'; CLOSE='<!-- es-doc-layout:close -->'
LEFT='<!-- es-doc-layout:left -->'; RIGHT='<!-- es-doc-layout:right -->'
STYLE='<link rel="stylesheet" href="Assets/documentation.css" data-es-doc-layout-style>'
SCRIPT='<script defer src="Assets/documentation.js" data-es-doc-layout-script></script>'
LOCALES=tuple(p.stem+'.js' for p in sorted((Path(__file__).resolve().parents[1]/'Src/Js/Documentation').glob('EnderDocSearch.*.json')))
SEARCHSTYLE='<link rel="stylesheet" href="Assets/documentation-search.css" data-es-doc-search-style>'
SEARCH='\n'.join(f'<script defer src="Assets/{name}" data-es-doc-search-script></script>' for name in (*LOCALES,'EnderDocSearch.index.js','EnderDocSearch.js'))

def navigation(page):
    groups=[]
    for group, links in GROUPS:
        children=''.join(f'<li><a class="es-sidebar__link" href="{href}"'+(' aria-current="page"' if href==page else '')+f'>{escape(label)}</a></li>' for href,label in links)
        groups.append(f'<section><h2 class="es-sidebar__title">{escape(group)}</h2><ul class="es-sidebar__list">{children}</ul></section>')
    return '<aside class="es-sidebar es-sidebar--sticky es-doc-sidebar" aria-label="Documentation"><details class="es-doc-disclosure" open><summary>Documentation</summary><nav aria-label="Rubriques de documentation">'+''.join(groups)+'</nav></details></aside>'

def before_main(page):
    return OPEN+'\n<div class="es-sidebar-layout es-doc-layout">\n'+LEFT+'\n'+navigation(page)+'\n'+LEFT+'\n'

def after_main():
    return '\n'+RIGHT+'\n<aside class="es-sidebar es-sidebar--sticky es-doc-toc" aria-label="Sommaire de la page" hidden><details class="es-doc-disclosure" open><summary>Sur cette page</summary><nav aria-label="Sections de la page"><ul class="es-sidebar__list" data-es-doc-toc></ul></nav></details></aside>\n'+RIGHT+'\n</div>\n'+CLOSE

def strip_layout(source):
    source=source.replace(STYLE+'\n','').replace(SCRIPT+'\n','').replace(SEARCHSTYLE+'\n','')
    source=re.sub(r'<script defer src="Assets/EnderDocSearch\.[a-zA-Z0-9.-]+" data-es-doc-search-script></script>\n?', '',source)
    source=re.sub(re.escape(OPEN)+r'.*?'+re.escape(LEFT)+r'.*?'+re.escape(LEFT)+r'\n?', '',source,flags=re.S)
    source=re.sub(r'\n?'+re.escape(RIGHT)+r'.*?'+re.escape(CLOSE), '',source,flags=re.S)
    return source

def apply_search_assets(source):
    source=source.replace(SEARCHSTYLE+'\n','')
    source=re.sub(r'<script defer src="Assets/EnderDocSearch\.[a-zA-Z0-9.-]+" data-es-doc-search-script></script>\n?', '',source)
    return source.replace('</head>',SEARCHSTYLE+'\n'+SEARCH+'\n</head>',1)

def apply_layout(source,page):
    if page in ('index.html','examples.html','navbar.html','navbar-edges.html'):
        return apply_search_assets(strip_layout(source))
    source=strip_layout(source)
    main=re.search(r'<main\b[^>]*>.*?</main>',source,re.S)
    if not main:raise ValueError('Missing main: '+page)
    source=source[:main.start()]+before_main(page)+main.group(0)+after_main()+source[main.end():]
    return apply_search_assets(source.replace('</head>',STYLE+'\n'+SCRIPT+'\n</head>',1))
